"""Check literal translation keys in the six JS modules, including templates.

The lexical scanner is shared in spirit with the Heating Curve Monitor Card.
It is not a full JavaScript parser. Dynamic runtime choices must translate their
finite alternatives explicitly. The editor's fixed forwarding helpers are
checked at their call sites; unknown dynamic expressions fail closed.
"""
import ast
import re
from collections import Counter, defaultdict
from typing import NamedTuple


class Token(NamedTuple):
    kind: str
    value: str
    line: int


IDENTIFIER = re.compile(r'[A-Za-z_$][\w$]*')
QUOTED = re.compile(r"'(?:\\[\s\S]|[^'\\\r\n])*'|\"(?:\\[\s\S]|[^\"\\\r\n])*\"")
REGEX = re.compile(r'/(?:\\[^\n]|\[(?:\\[^\n]|[^\]\\\n])*\]|[^/\\\[\n])+/[A-Za-z]*')
# A slash after these tokens may begin a regex, rather than division.
REGEX_PREFIXES = {'', '(', '[', '{', ',', ':', ';', '=', '=>', '?', '!', '&', '|', 'return'}


def tokens(source):
    """Skip comments, strings' contents, regexes and literal template text."""
    i = 0
    line = 1
    result = []

    def advance(end):
        nonlocal i, line
        line += source.count('\n', i, end)
        i = end

    def scan(interpolation=False):
        nonlocal i, line
        depth = 0
        previous = ''
        while i < len(source):
            c = source[i]
            if c.isspace():
                advance(i + 1)
                continue
            if source.startswith('//', i):
                end = source.find('\n', i)
                advance(len(source) if end < 0 else end)
                continue
            if source.startswith('/*', i):
                end = source.find('*/', i + 2)
                if end < 0:
                    raise ValueError(f'line {line}: unterminated comment')
                advance(end + 2)
                continue
            if c == '`':
                result.append(Token('template', '`', line))
                advance(i + 1)
                while i < len(source) and source[i] != '`':
                    if source[i] == '\\':
                        advance(min(i + 2, len(source)))
                    elif source.startswith('${', i):
                        result.append(Token('punct', '{', line))
                        advance(i + 2)
                        scan(interpolation=True)
                    else:
                        advance(i + 1)
                if i == len(source):
                    raise ValueError(f'line {line}: unterminated template')
                result.append(Token('template', '`', line))
                advance(i + 1)
                previous = '`'
                continue
            if c in "'\"":
                match = QUOTED.match(source, i)
                if not match:
                    raise ValueError(f'line {line}: unterminated string')
                result.append(Token('string', match.group(), line))
                advance(match.end())
                previous = 'string'
                continue
            if c == '/' and previous in REGEX_PREFIXES:
                match = REGEX.match(source, i)
                if match:
                    result.append(Token('regex', match.group(), line))
                    advance(match.end())
                    previous = 'regex'
                    continue
            match = IDENTIFIER.match(source, i)
            if match:
                previous = match.group()
                result.append(Token('identifier', previous, line))
                advance(match.end())
                continue
            value = '=>' if source.startswith('=>', i) else c
            result.append(Token('punct', value, line))
            advance(i + len(value))
            if c == '{':
                depth += 1
            elif c == '}':
                if interpolation and depth == 0:
                    return
                depth -= 1
            previous = value
        if interpolation:
            raise ValueError(f'line {line}: unterminated interpolation')

    scan()
    return result


# Each helper receives one or more literal translation keys at these positions.
KEY_ARGUMENTS = {
    't': (1,),
    'fnTranslate': (0,),
    'fnAddControl': (0,),
    'fnGlobalField': (0,),
    'fnStationField': (1,),
    'fnDetails': (1, 3),  # Description is optional.
    'fnOptions': None,  # Every option is a translation key.
}

# Only these existing editor forwarding paths may pass a variable key. The
# corresponding callers are themselves checked by KEY_ARGUMENTS. A new path
# must use literals or be deliberately reviewed and tested here.
EDITOR_FORWARDING = {
    ('t', 1, ('sKey',), 'fnTranslate'): 1,
    ('t', 1, ('sKey',), 'fnOptions'): 1,
    ('fnTranslate', 0, ('sLabel',), 'fnAddControl'): 2,
    ('fnTranslate', 0, ('sTitle',), 'fnDetails'): 1,
    ('fnTranslate', 0, ('sDescription',), 'fnDetails'): 1,
    ('fnAddControl', 0, ('sKey',), 'fnGlobalField'): 1,
    ('fnAddControl', 0, ('sKey',), 'fnStationField'): 1,
}


def definition_ranges(stream):
    """Locate the audited const helper definitions, not arbitrary variable calls."""
    ranges = {}
    for i in range(len(stream) - 2):
        if stream[i].value != 'const' or stream[i+1].value not in KEY_ARGUMENTS or stream[i+2].value != '=':
            continue
        name = stream[i+1].value
        if name in ranges:
            raise ValueError(f'line {stream[i].line}: duplicate translation helper {name}')
        depth = 0
        for j in range(i+3, len(stream)):
            token = stream[j]
            if token.kind != 'punct':
                continue
            if token.value in ('(', '[', '{'):
                depth += 1
            elif token.value in (')', ']', '}'):
                depth -= 1
            elif token.value == ';' and depth == 0:
                ranges[name] = (i+3, j)
                break
        else:
            raise ValueError(f'line {stream[i].line}: unterminated translation helper {name}')
    return ranges



def call_arguments(stream, start):
    """Split a call at top-level commas, preserving nested expressions."""
    stack = ['(']
    args = [[]]
    matching = {')': '(', ']': '[', '}': '{'}
    for token in stream[start + 1:]:
        value = token.value
        if token.kind == 'punct':
            if value in ('(', '[', '{'):
                stack.append(value)
            elif value in matching:
                if not stack or stack.pop() != matching[value]:
                    raise ValueError(f'line {token.line}: unbalanced translation call')
                if not stack:
                    return args if any(args) else []
            elif value == ',' and len(stack) == 1:
                args.append([])
                continue
        args[-1].append(token)
    raise ValueError(f'line {stream[start].line}: unterminated translation call')


def collect_keys(source, filename):
    """Resolve static keys and report every source location; reject unknown calls."""
    stream = tokens(source)
    values = [token.value for token in stream]
    found = defaultdict(list)
    forwarded = Counter()
    ranges = definition_ranges(stream)
    for i, token in enumerate(stream):
        name = token.value
        if token.kind != 'identifier':
            continue
        if name == 'TRANSLATIONS':
            # Direct dictionary accesses also need coverage (e.g. status aliases).
            if filename == 'card.js' and values[i-2:i+3] == ['BRANDS', ',', 'TRANSLATIONS', ',', 'LANGUAGES']:
                continue
            if filename == 'core.js' and 't' in ranges and ranges['t'][0] <= i < ranges['t'][1] and values[i+1:i+4] == ['[', 'sKey', ']']:
                continue
            if i+2 < len(stream) and values[i+1] == '.' and stream[i+2].kind == 'identifier':
                found[values[i+2]].append(f'{filename}:{token.line} (TRANSLATIONS)')
                continue
            if i+3 < len(stream) and values[i+1] == '[' and stream[i+2].kind == 'string' and values[i+3] == ']':
                found[ast.literal_eval(values[i+2])].append(f'{filename}:{token.line} (TRANSLATIONS)')
                continue
            raise ValueError(f'{filename}:{token.line}: unresolved translation dictionary access')
        if name not in KEY_ARGUMENTS:
            continue
        previous = values[i - 1] if i else ''
        following = values[i + 1] if i + 1 < len(values) else ''
        # `t` is also a time-coordinate object property, unrelated to i18n.
        if name == 't' and (previous == '.' or following == ':'):
            continue
        if following == '=' and previous == 'const' and (
            (name == 't' and filename == 'core.js') or
            (name != 't' and filename == 'editor.js')
        ):
            continue
        if name == 't' and filename == 'card.js' and values[i-2:i+3] == ['lang', ',', 't', ',', 'numberFormat']:
            continue  # Node-only test export; not a runtime translation call.
        if following != '(':
            raise ValueError(f'{filename}:{token.line}: unsupported reference to translation helper {name}')
        args = call_arguments(stream, i + 1)
        indexes = KEY_ARGUMENTS[name]
        if indexes is None:
            indexes = range(len(args))
        for index in indexes:
            if index >= len(args):
                if name == 'fnDetails' and index == 3:
                    continue
                raise ValueError(f'{filename}:{token.line}: {name} missing translation argument')
            arg = args[index]
            if len(arg) == 1 and arg[0].kind == 'string':
                try:
                    key = ast.literal_eval(arg[0].value)
                except (SyntaxError, ValueError) as error:
                    raise ValueError(f'{filename}:{token.line}: invalid translation key literal') from error
                if not key and name == 'fnDetails' and index == 3:
                    continue
                found[key].append(f'{filename}:{token.line} ({name})')
                continue
            owner = next((helper for helper, (start, end) in ranges.items() if start <= i < end), None)
            signature = (name, index, tuple(part.value for part in arg), owner)
            if filename == 'editor.js' and signature in EDITOR_FORWARDING:
                forwarded[signature] += 1
                if forwarded[signature] <= EDITOR_FORWARDING[signature]:
                    continue
            raise ValueError(f'{filename}:{token.line}: {name} translation key must be a literal string')
    return found


def referenced_keys(src):
    """Find all source keys, including editor field/section/option labels."""
    locations = defaultdict(list)
    for path in sorted(src.rglob('*.js')):
        filename = path.relative_to(src).as_posix()
        for key, sites in collect_keys(path.read_text(encoding='utf-8'), filename).items():
            locations[key].extend(sites)
    return locations


def validate_coverage(translations, src):
    """Fail even if a key is absent from every language in the JSON file."""
    locations = referenced_keys(src)
    missing = sorted(locations.keys() - translations.keys())
    if missing:
        raise ValueError('Missing source translation keys:\n' + '\n'.join(
            f'{key!r}: {", ".join(locations[key])}' for key in missing
        ))
    return locations


def validate_catalog(translations, languages, src):
    """Require every referenced key, every language, and matching placeholders."""
    if not isinstance(languages, dict) or 'en' not in languages or not all(
        re.fullmatch(r'[a-z]{2}', code) and isinstance(name, str) and name.strip()
        for code, name in languages.items()
    ):
        raise ValueError('Invalid language registry')
    if not isinstance(translations, dict) or not translations:
        raise ValueError('Empty translations')
    for key, labels in translations.items():
        if not isinstance(labels, dict) or set(labels) != set(languages) or not all(
            isinstance(value, str) and value.strip() for value in labels.values()
        ):
            raise ValueError(f'Incomplete translations: {key}')
        placeholders = Counter(re.findall(r'\{[A-Za-z_][A-Za-z_0-9]*\}', labels['en']))
        for language, value in labels.items():
            if Counter(re.findall(r'\{[A-Za-z_][A-Za-z_0-9]*\}', value)) != placeholders:
                raise ValueError(f'Translation placeholder mismatch: {key} ({language})')
    return validate_coverage(translations, src)

#!/usr/bin/env python3
"""Validate the offline logo registry and generate its Markdown gallery."""
from pathlib import Path
import html
import json
import re
import unicodedata

IMAGE_MIMES = {'.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml'}


def normalize_alias(value):
    value = ''.join(c for c in unicodedata.normalize('NFKD', value) if not unicodedata.category(c).startswith('M'))
    return ' '.join(''.join(c if c.isalnum() else ' ' for c in value.lower()).split())


def validate_registry(brands, logo_dir):
    """Reject orphaned assets, invalid paths and ambiguous IDs, names or aliases."""
    if not isinstance(brands, list) or not brands:
        raise ValueError('brands.json must contain a nonempty array')
    ids, names, aliases, files = set(), set(), {}, set()
    for brand in brands:
        if not isinstance(brand, dict):
            raise ValueError('Every brand must be an object')
        brand_id, name, filename = (brand.get(key) for key in ('id', 'name', 'file'))
        if not isinstance(brand_id, str) or not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', brand_id) or brand_id in {'auto', 'generic'}:
            raise ValueError(f'Invalid or reserved brand ID: {brand_id}')
        if brand_id in ids:
            raise ValueError(f'Duplicate brand ID: {brand_id}')
        ids.add(brand_id)
        if not isinstance(name, str) or not name.strip() or normalize_alias(name) in names:
            raise ValueError(f'Empty or duplicate brand name: {name}')
        names.add(normalize_alias(name))
        if not isinstance(filename, str) or not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*\.(?:webp|png|jpe?g|svg)', filename):
            raise ValueError(f'Invalid logo filename: {filename}')
        if filename in files:
            raise ValueError(f'Duplicate logo filename: {filename}')
        files.add(filename)
        path = logo_dir / filename
        if not path.is_file() or path.is_symlink() or path.suffix not in IMAGE_MIMES:
            raise ValueError(f'Missing or unsupported logo: {filename}')
        if not isinstance(brand.get('source_file'), str) or not brand['source_file'].strip():
            raise ValueError(f'Missing source_file: {brand_id}')
        if not isinstance(brand.get('aliases'), list):
            raise ValueError(f'aliases must be an array: {brand_id}')
        for alias in brand['aliases']:
            if not isinstance(alias, str) or not normalize_alias(alias):
                raise ValueError(f'Invalid alias: {brand_id}')
            key = normalize_alias(alias)
            if key in aliases and aliases[key] != brand_id:
                raise ValueError(f'Ambiguous alias {alias!r}: {aliases[key]} / {brand_id}')
            aliases[key] = brand_id
    actual = {p.name for p in logo_dir.iterdir() if p.is_file() and p.suffix.lower() in {'.webp', '.png', '.jpg', '.jpeg', '.svg', '.gif', '.avif', '.bmp', '.ico', '.tiff'}}
    if actual - files:
        raise ValueError('Unregistered logo files: ' + ', '.join(sorted(actual - files)))
    return brands


def gallery_markdown(brands):
    """Keep the documentation derived from the exact assets included in the build."""
    lines = ['# Bundled station logos', '', '[Back to README](../README.md) · [Contributing](../CONTRIBUTING.md) · [Logo notices](LOGOS.md)', '',
             f'{len(brands)} embedded logo files. This gallery is generated from `src/brands.json` by `tools/build.py`. Empty aliases mean a manually selected variant.', '',
             '| Logo | Brand / variant | ID | Automatic aliases |', '| --- | --- | --- | --- |']
    def cell(value):
        return html.escape(value).replace('|', '&#124;').replace('\n', ' ')
    for brand in sorted(brands, key=lambda item: (item['name'].casefold(), item['id'])):
        lines.append(f'| <img src="../src/logos/{brand["file"]}" alt="{cell(brand["name"])}" width="64" /> | {cell(brand["name"])} | `{brand["id"]}` | {cell(", ".join(brand["aliases"])) or "Manual only"} |')
    lines += ['', 'Third-party trademarks are not covered by the MIT software license. See [source records](../LOGO-SOURCES.txt).', '']
    return '\n'.join(lines)


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1]
    brands = validate_registry(json.loads((root / 'src/brands.json').read_text(encoding='utf-8')), root / 'src/logos')
    print(f'Validated {len(brands)} logo records')

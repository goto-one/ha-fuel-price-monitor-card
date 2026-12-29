"""Offline source-to-catalog regression tests; no network or third-party packages."""
import copy
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
from translation_keys import collect_keys, referenced_keys, validate_catalog


class TranslationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.src = ROOT / 'src'
        cls.languages = json.loads((cls.src / 'languages.json').read_text(encoding='utf-8'))
        cls.translations = json.loads((cls.src / 'translations.json').read_text(encoding='utf-8'))

    def test_production_coverage(self):
        found = validate_catalog(self.translations, self.languages, self.src)
        self.assertEqual(set(found), set(self.translations))
        self.assertEqual(len(self.languages), 10)
        for key in ('current', 'closed_since_date', 'history_source', 'statistics', 'design_description'):
            self.assertIn(key, found)

    def test_missing_key_in_every_language(self):
        translations = copy.deepcopy(self.translations)
        del translations['current']
        with self.assertRaisesRegex(ValueError, r"'current': card\.js:\d+"):
            validate_catalog(translations, self.languages, self.src)

    def test_missing_editor_field(self):
        translations = copy.deepcopy(self.translations)
        del translations['logo_size']
        with self.assertRaisesRegex(ValueError, r"'logo_size': editor\.js:\d+ \(fnGlobalField\)"):
            validate_catalog(translations, self.languages, self.src)

    def test_missing_editor_option(self):
        translations = copy.deepcopy(self.translations)
        del translations['statistics']
        with self.assertRaisesRegex(ValueError, r"'statistics': editor\.js:\d+ \(fnOptions\)"):
            validate_catalog(translations, self.languages, self.src)

    def test_missing_locale(self):
        translations = copy.deepcopy(self.translations)
        del translations['open']['pl']
        with self.assertRaisesRegex(ValueError, 'Incomplete translations: open'):
            validate_catalog(translations, self.languages, self.src)

    def test_empty_translation(self):
        translations = copy.deepcopy(self.translations)
        translations['current']['de'] = '   '
        with self.assertRaisesRegex(ValueError, 'Incomplete translations: current'):
            validate_catalog(translations, self.languages, self.src)

    def test_mismatched_placeholder(self):
        translations = copy.deepcopy(self.translations)
        translations['closed_since_date']['de'] = 'Geschlossen seit {date}'
        with self.assertRaisesRegex(ValueError, r'placeholder mismatch: closed_since_date \(de\)'):
            validate_catalog(translations, self.languages, self.src)

    def test_nested_templates_and_ignored_literals(self):
        source = """// t(lang, 'comment')
/* fnOptions('comment2') */
const literal = "t(lang, 'string')";
const regex = /t\\(sLanguage, 'regex'\\)/g;
const html = `t(sLanguage, 'template text') ${esc(t(lang({language: 'auto'}, oHass), 'first'))} ${ok ? `${fnTranslate('second')}` : ''}`;
"""
        self.assertEqual(set(collect_keys(source, 'sample.js')), {'first', 'second'})

    def test_all_editor_helper_argument_positions(self):
        source = """
fnAddControl('fuel', v, 'text', (o, v) => { o.fuel = v; });
fnStationField(oStation, 'name', 'text');
fnGlobalField('sort', 'select', {options: fnOptions('manual', 'price')});
fnDetails('section-id', 'title', `body ${fnTranslate('body')}`, 'description');
fnDetails('another-id', 'advanced', 'body');
fnDetails('empty-id', 'advanced', '', '');
"""
        self.assertEqual(set(collect_keys(source, 'editor.js')), {
            'fuel', 'name', 'sort', 'manual', 'price', 'title', 'body', 'description', 'advanced'
        })

    def test_dynamic_keys_rejected(self):
        for source in ("t(sLanguage, sKey)", "t(sLanguage, 'prefix_' + value)",
                       "fnTranslate(sTitle)", "fnGlobalField(sKey, 'number')",
                       "fnStationField(station, key, 'text')", "fnOptions(...keys)",
                       "fnDetails('id', dynamicTitle, body)", "fnDetails('id', 'title', body, dynamicDescription)"):
            with self.subTest(source=source), self.assertRaisesRegex(ValueError, 'literal string'):
                collect_keys(source, 'editor.js')

    def test_forwarding_outside_audited_helper_rejected(self):
        source = "const fnTranslate = sKey => esc(t(sLanguage, sKey));\nt(sLanguage, sKey);"
        with self.assertRaisesRegex(ValueError, r'editor.js:2: t translation key'):
            collect_keys(source, 'editor.js')

    def test_direct_dictionary_access_and_time_coordinates(self):
        source = "const data = {t: 100}; const x = data.t; const a = TRANSLATIONS.open; const b = TRANSLATIONS['closed'];"
        self.assertEqual(set(collect_keys(source, 'sample.js')), {'open', 'closed'})
        with self.assertRaisesRegex(ValueError, 'unresolved translation dictionary access'):
            collect_keys('TRANSLATIONS[sKey]', 'sample.js')

    def test_build_rejects_missing_key_before_writing_artifact(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / 'repository'
            shutil.copytree(ROOT, target, ignore=shutil.ignore_patterns('__pycache__', '.git'))
            translations = copy.deepcopy(self.translations)
            del translations['closed_since_date']
            (target / 'src/translations.json').write_text(json.dumps(translations), encoding='utf-8')
            asset = target / 'fuel-price-monitor-card.js'
            before = asset.read_bytes()
            result = subprocess.run([sys.executable, 'tools/build.py'], cwd=target, capture_output=True, text=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertRegex(result.stderr, r"'closed_since_date': closed-stations\.js:\d+")
            self.assertEqual(asset.read_bytes(), before)


if __name__ == '__main__':
    unittest.main()

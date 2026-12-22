"""Offline brand registry regression tests."""
import copy
import json
from pathlib import Path
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
from logo_registry import validate_registry, gallery_markdown


class RegistryTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.logos = Path(self.temp.name)
        self.brands = [
            {'id': 'example', 'name': 'Example', 'file': 'example.webp', 'aliases': ['example'], 'source_file': 'example.png'},
            {'id': 'other', 'name': 'Other', 'file': 'other.webp', 'aliases': ['other'], 'source_file': 'other.png'},
        ]
        for brand in self.brands:
            (self.logos / brand['file']).write_bytes(b'test image placeholder')

    def test_valid(self):
        self.assertEqual(validate_registry(self.brands, self.logos), self.brands)

    def test_missing(self):
        (self.logos / 'other.webp').unlink()
        with self.assertRaisesRegex(ValueError, 'Missing'):
            validate_registry(self.brands, self.logos)

    def test_orphan(self):
        (self.logos / 'orphan.webp').touch()
        with self.assertRaisesRegex(ValueError, 'Unregistered'):
            validate_registry(self.brands, self.logos)

    def test_duplicate_id(self):
        self.brands[1]['id'] = 'example'
        with self.assertRaisesRegex(ValueError, 'Duplicate brand ID'):
            validate_registry(self.brands, self.logos)

    def test_ambiguous_alias(self):
        self.brands[1]['aliases'] = ['Éxample']
        with self.assertRaisesRegex(ValueError, 'Ambiguous alias'):
            validate_registry(self.brands, self.logos)

    def test_duplicate_name(self):
        self.brands[1]['name'] = 'Example'
        with self.assertRaisesRegex(ValueError, 'duplicate brand name'):
            validate_registry(self.brands, self.logos)

    def test_invalid_filename(self):
        self.brands[1]['file'] = '../other.webp'
        with self.assertRaisesRegex(ValueError, 'Invalid logo filename'):
            validate_registry(self.brands, self.logos)

    def test_production_registry_and_generated_gallery(self):
        brands = json.loads((ROOT / 'src/brands.json').read_text(encoding='utf-8'))
        validate_registry(brands, ROOT / 'src/logos')
        self.assertEqual(gallery_markdown(brands), (ROOT / 'docs/LOGO_GALLERY.md').read_text(encoding='utf-8'))
        self.assertIn(f'{len(brands)} embedded logo files', gallery_markdown(brands))


if __name__ == '__main__':
    unittest.main()

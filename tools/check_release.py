#!/usr/bin/env python3
"""Verify tag, package, built JS, HACS filename and release-note heading agree."""
import json
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parents[1]
version = json.loads((root / 'package.json').read_text(encoding='utf-8'))['version']
expected = 'v' + version
if len(sys.argv) != 2 or not re.fullmatch(r'v\d+\.\d+\.\d+', sys.argv[1]) or sys.argv[1] != expected:
    sys.exit(f'Release tag must match package version {expected}')
if f'const VERSION = \'{version}\';' not in (root / 'src/core.js').read_text(encoding='utf-8'):
    sys.exit('Source version mismatch')
asset = 'fuel-price-monitor-card.js'
if json.loads((root / 'hacs.json').read_text(encoding='utf-8')).get('filename') != asset:
    sys.exit('HACS filename mismatch')
if not (root / asset).read_text(encoding='utf-8').startswith(f'/* Fuel Price Monitor Card {expected} |'):
    sys.exit('Generated asset version mismatch')
if (root / 'docs/RELEASE_NOTES.md').read_text(encoding='utf-8').splitlines()[0] != f'# Fuel Price Monitor Card {expected}':
    sys.exit('Release notes version mismatch')
if not re.search(r'^## ' + re.escape(version) + r'\b', (root / 'CHANGELOG.md').read_text(encoding='utf-8'), re.M):
    sys.exit('Missing changelog entry')
print(f'Release metadata validated: {expected}')

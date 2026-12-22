#!/usr/bin/env python3
"""Import a locally supplied, licensed raster logo; optional Pillow dependency."""
import argparse
import io
import json
from pathlib import Path
import tempfile
from logo_registry import validate_registry


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('image', type=Path, help='Local image file (PNG/JPEG/WebP)')
    parser.add_argument('--id', required=True, help='Stable lowercase brand ID')
    parser.add_argument('--name', required=True, help='Displayed brand name')
    parser.add_argument('--alias', action='append', default=[], help='Repeat for each automatic alias; omit for manual variants')
    parser.add_argument('--source', required=True, help='Original source URL or provenance')
    parser.add_argument('--rights', required=True, help='Redistribution permission/license and attribution')
    args = parser.parse_args()
    if not all(value.strip() for value in (args.name, args.source, args.rights)):
        parser.error("Name, source and rights must not be empty")
    try:
        from PIL import Image, ImageOps
    except ImportError:
        parser.error('Install Pillow for the optional import tool: python -m pip install Pillow')
    root = Path(__file__).resolve().parents[1]
    registry = root / 'src/brands.json'
    logo_dir = root / 'src/logos'
    brands = validate_registry(json.loads(registry.read_text(encoding='utf-8')), logo_dir)
    import re
    if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', args.id) or args.id in {'auto', 'generic'}:
        parser.error('Invalid or reserved brand ID')
    filename = args.id + '.webp'
    target = logo_dir / filename
    if target.exists() or any(b['id'] == args.id for b in brands):
        parser.error('Existing brand ID/file; edit that logo deliberately instead of overwriting it')
    with Image.open(args.image) as original:
        if original.format not in {'PNG', 'JPEG', 'WEBP'} or getattr(original, 'is_animated', False):
            parser.error('Use a static PNG, JPEG or WebP image')
        image = ImageOps.exif_transpose(original).convert('RGBA')
        image.thumbnail((256, 256), Image.Resampling.LANCZOS)
        buffer = io.BytesIO()
        image.save(buffer, 'WEBP', lossless=True, method=6)
    brands.append({'id': args.id, 'name': args.name, 'aliases': args.alias, 'file': filename, 'source_file': args.image.name})
    # Validate in a temporary directory before modifying repository files.
    with tempfile.TemporaryDirectory() as directory:
        staged = Path(directory)
        import shutil
        for path in logo_dir.iterdir():
            if path.is_file():
                shutil.copyfile(path, staged / path.name)
        (staged / filename).write_bytes(buffer.getvalue())
        validate_registry(brands, staged)
    target.write_bytes(buffer.getvalue())
    registry.write_text(json.dumps(brands, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
    with (root / 'LOGO-SOURCES.txt').open('a', encoding='utf-8', newline='\n') as record:
        record.write(f'\nfile: {filename}\noriginal: {args.image.name}\nsource: {args.source}\nrights/attribution: {args.rights}\ntransformation: WebP, max 256 px, aspect ratio retained\n')
    print(f'Added {filename}. Review the logo and rights, then run python tools/build.py and the tests.')


if __name__ == '__main__':
    main()

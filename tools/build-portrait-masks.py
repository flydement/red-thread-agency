"""Bake clothing (red) and hair (green) masks for every 360x480 portrait tile.

Usage: python tools/build-portrait-masks.py SELFIE_MULTICLASS_256.tflite [atlas ...]
Build-time only; the browser just loads assets/portraits/masks/<atlas>.webp when an outfit is recoloured.
"""
from pathlib import Path
import sys
import mediapipe as mp
import numpy as np
from PIL import Image, ImageFilter

root = Path(__file__).resolve().parents[1] / 'assets/portraits'
out = root / 'masks'
out.mkdir(exist_ok=True)
vision = mp.tasks.vision
seg = vision.ImageSegmenter.create_from_options(vision.ImageSegmenterOptions(
    base_options=mp.tasks.BaseOptions(model_asset_path=sys.argv[1]),
    output_category_mask=False, output_confidence_masks=True))
names = sys.argv[2:] or [p.stem for p in sorted((root / 'unified').glob('*.webp'))]
W, H, HALF = 360, 480, (180, 240)


def layer(values):
    """Soft confidence, steepened so an edge is about two pixels wide."""
    soft = np.clip((values - .5) * 2.2 + .5, 0, 1)
    img = Image.fromarray((soft * 255).astype(np.uint8)).resize(HALF, Image.LANCZOS)
    return np.array(img.filter(ImageFilter.GaussianBlur(.6)))


for name in names:
    atlas = Image.open(root / 'unified' / f'{name}.webp').convert('RGB')
    cols, rows = atlas.width // W, atlas.height // H
    sheet = np.zeros((rows * HALF[1], cols * HALF[0], 3), np.uint8)
    for y in range(rows):
        for x in range(cols):
            tile = np.array(atlas.crop((x * W, y * H, (x + 1) * W, (y + 1) * H)))
            masks = seg.segment(mp.Image(image_format=mp.ImageFormat.SRGB, data=tile)).confidence_masks
            conf = [np.squeeze(m.numpy_view()).astype(np.float32) for m in masks]
            box = np.s_[y * HALF[1]:(y + 1) * HALF[1], x * HALF[0]:(x + 1) * HALF[0]]
            sheet[box][..., 0] = layer(conf[4])
            sheet[box][..., 1] = layer(conf[1])
    # Lossless 16-level steps keep the two channels from bleeding into each other.
    sheet = (np.round(sheet / 17.0) * 17).astype(np.uint8)
    Image.fromarray(sheet).save(out / f'{name}.webp', lossless=True, quality=100, method=4)
print(len(names), 'atlases', sum(p.stat().st_size for p in out.glob('*.webp')) // 1024, 'KB')

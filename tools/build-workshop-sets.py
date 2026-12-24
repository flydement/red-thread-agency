"""Recolour the red workshop product photos into the other workshop sets (build-time only)."""
from pathlib import Path
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[1] / 'assets/m3-catalog'
# name: (tint, lightness of the cloth, contrast)
SETS = {'moon': ((150, 190, 184), .66, .95), 'ink': ((52, 58, 96), .24, 1.05)}
for name, (tint, mid, contrast) in SETS.items():
    out = root / f'studio-{name}'
    out.mkdir(exist_ok=True)
    for path in sorted((root / 'studio219').glob('*.webp')):
        rgb = np.asarray(Image.open(path).convert('RGB')).astype(float) / 255
        r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
        # Wine cloth: red clearly above green, with green and blue close together. Gold keeps green well above blue.
        red = np.clip((r - g - .07) / .10, 0, 1) * np.clip(1 - (g - b - .03) / .06, 0, 1) * np.clip((.80 - g) / .15, 0, 1)
        dark = np.clip((.30 - r) / .08, 0, 1) * np.clip((r - g + .01) / .03, 0, 1)
        mask = np.maximum(red, dark)[..., None]
        light = rgb @ np.array([.45, .35, .20])
        cloth = mask[..., 0] > .8
        base = light[cloth].mean() if cloth.any() else .25
        spread = 1.6 if mid > .5 else 1
        level = np.clip(mid + (light - base) * contrast * spread, .04, .97)[..., None]
        colour = np.array(tint) / 255
        tinted = np.clip(colour / (colour @ np.array([.3, .5, .2])) * level, 0, 1)
        final = rgb * (1 - mask) + tinted * mask
        Image.fromarray((final * 255).astype(np.uint8)).save(out / path.name, quality=82, method=6)

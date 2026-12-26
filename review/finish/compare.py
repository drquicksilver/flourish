"""Run after run.mjs. Requires Pillow and NumPy."""
from pathlib import Path
from PIL import Image
import numpy as np

root = Path(__file__).parent
def pixels(name):
    return np.asarray(Image.open(root / (name + '.png')).convert('RGB'), dtype=float)

def compare(a,b):
    x,y = pixels(a),pixels(b)
    assert x.shape == y.shape == (600,900,3)
    mask = np.minimum(x.min(axis=2), y.min(axis=2)) < 175
    delta = np.abs(x-y)
    print(a, b, 'RMSE', round(np.sqrt(np.mean(delta**2)),3),
          'ink MAE', round(delta[mask].mean(),3),
          'pixels >8', int((delta.max(axis=2)>8).sum()))
    return np.max(delta)

for card in ('hi','wet-hi','jo','wet-jo'):
    dry = card+'-dry'
    diff = compare(card+'-play', dry)
    if not card.startswith("wet"): assert diff == 0
    if card.startswith('wet'):
        assert diff > 0
        compare(card+'-aged',dry)
    assert pixels(card+'-print').shape == (1200,1800,3)
assert compare('repeat-hi-dry','hi-dry') == 0
assert compare('proof-hi','wet-hi-aged') == 0
for name in ['jo-print','fine-jo-print']:
    rgb = pixels(name)
    # Isolated rising hairline between the o and the hummingbird.
    roi = rgb[440:570,900:1060]
    line = roi.min(axis=(0,2))
    print(name, 'darkest channel by column, percentiles 0 / 50 / 90 / 95 / 100',
          np.percentile(line,[0,50,90,95,100]))

import json
rows = [json.loads(line) for line in (root/'measurements.jsonl').read_text().splitlines()]
for card in ('hi','wet-hi','jo','wet-jo'):
    data = {row['label']: row for row in rows if row['name']==card and 'water' in row}
    assert data['projection']['pigment'] == data['hold']['pigment']
    assert data['projection']['water'] == 0
    assert (data['hold']['water'] > 0) == card.startswith('wet')
    end = data.get('aged',data['hold'])
    assert end['peak'] == 0
    assert abs(end['pigment']/data['written']['pigment']-1) < 0.01

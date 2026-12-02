"""Sample the first trunk of Taller's illustrated habits for the browser study."""
import json
from pathlib import Path
from random import Random

from plant_polylepis import LEANING, ZIGZAG, grow

samples = {}
for name, habit in [('leaning', LEANING), ('zigzag', ZIGZAG)]:
    samples[name] = {}
    for seed in [40, 28, 55, 3]:
        axis = grow(habit, Random(seed))[0].points
        # Preserve all bends, flip SVG y to world up, and use one study scale.
        samples[name][seed] = [[round(x / 120, 4), round(-y / 120, 4), 0]
                               for x, y, _, _ in axis]
path = Path(__file__).resolve().parents[1] / 'lab' / 'polylepis-trunks.json'
path.write_text(json.dumps(samples, separators=(',', ':')) + '\n')

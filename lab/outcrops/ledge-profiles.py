"""Record shadow continuity, not measured height, along second-pass traces."""
import argparse
import json
from pathlib import Path

import numpy as np
import rasterio
from scipy.ndimage import gaussian_filter1d, map_coordinates

from calibrate import context_tile, PAD
from detect import OUT, HERE, ARCHIVE, SIZE, STEP, WEST, NORTH, dump


def support(line, rgb, i, j):
    p = np.asarray(line)
    arc = np.r_[0, np.linalg.norm(np.diff(p, axis=0), axis=1).cumsum()]
    # Approximately one sample every three metres, in the original direction.
    t = np.linspace(0, arc[-1], int(np.ceil(arc[-1] / 3)) + 1)
    at = np.column_stack([np.interp(t, arc, col) for col in p.T])
    dx, dz = np.gradient(at, axis=0).T
    normal = np.column_stack((-dz, dx)) / np.maximum(np.hypot(dx, dz), .01)[:, None]
    offsets = np.array([-12, -9, -6, -4, -2, 0, 2, 4, 6, 9, 12])
    xy = at[:, None, :] + normal[:, None, :] * offsets[:, None]
    uv = (xy - [WEST+i*SIZE, NORTH+j*SIZE]) / STEP + PAD - .5
    if uv.min() < 0 or uv.max() >= rgb.shape[1]-1:
        raise ValueError('Outside image overlap')
    light = sum(weight * map_coordinates(channel, uv.T[::-1], order=1).T
                for weight, channel in zip((.32, .5, .18), rgb))
    core = light[:, 4:7].min(axis=1)
    shoulders = np.minimum(light[:, :4].max(axis=1), light[:, -4:].max(axis=1))
    contrast = gaussian_filter1d(shoulders-core, .8)
    # A coarse 0–9 weight suppresses unsupported ends and interruptions.
    return np.rint(np.clip((contrast - 9) / 28, 0, 1) * 9).astype(int).tolist()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--archive', type=Path, default=ARCHIVE)
    args = parser.parse_args()
    data = json.loads((OUT/'review.json').read_text())
    second = json.loads((HERE/'second-review.json').read_text())
    if data['version'] != second['version']:
        raise ValueError('Scan revision changed')
    codes = {**second['recheck'], **second['fresh']}
    groups = {}
    for row in data['rows']:
        if codes.get(row['id']) not in ('A', 'B', 'C'):
            continue
        p = np.asarray(row['line'])
        x, z = (p.max(axis=0) + p.min(axis=0)) / 2
        groups.setdefault((int((x-WEST)//SIZE), int((z-NORTH)//SIZE)), []).append(row)
    profiles = {}
    with rasterio.open(args.archive/'mosaic.tif') as src:
        for (i, j), rows in groups.items():
            rgb = context_tile(src, i, j)
            for row in rows:
                profiles[row['id']] = support(row['line'], rgb, i, j)
    dump(OUT/'ledge-support.json', dict(version=data['version'], profiles=profiles))
    print(len(profiles), 'profiles', np.percentile([np.mean(v) for v in profiles.values()], [0, 10, 50, 90, 100]))

"""Draw two cross-sections from verify-terrain-contact.mjs's JSON report."""
import argparse
import json
from pathlib import Path

import matplotlib.pyplot as plt
from matplotlib.lines import Line2D
from matplotlib.patches import Patch
import numpy as np


def render(report, output):
    paper, ink, muted = "#f8f6ee", "#24362c", "#506052"
    ground_color, rock_color = "#d9dec7", "#7e7965"
    rock_edge, open_gap = "#534e40", "#ebcf98"
    control_color, stopped_color = "#296f78", "#a43743"
    plt.rcParams.update({
        "font.family": "DejaVu Sans",
        "font.size": 10,
        "axes.labelcolor": ink,
        "xtick.color": ink,
        "ytick.color": ink,
        "text.color": ink,
    })
    figure, axes = plt.subplots(1, 2, figsize=(12, 6.7), dpi=145, sharex=True, sharey=True, facecolor=paper)
    figure.subplots_adjust(left=.086, right=.973, top=.76, bottom=.23, wspace=.19)
    figure.text(.075, .934, "The same boulder sits differently on steep ground",
                fontsize=23, fontfamily="DejaVu Serif", fontweight="bold")
    figure.text(.076, .873, "Ruta 1 · Two guided cross-slope walks through one shared boulder shape",
                color=muted, fontsize=12)
    for axis, site in zip(axes, report["sites"]):
        samples = site["profile"]
        x = np.asarray([sample["along"] for sample in samples])
        ground = np.asarray([sample["ground"] for sample in samples])
        shell = np.asarray([sample["shell"] if sample["shell"] else [np.nan, np.nan] for sample in samples])
        low, high = shell[:, 0], shell[:, 1]
        axis.set_facecolor(paper)
        tread = -report["geometryGate"]["offsetFromTrail"]
        axis.axvline(tread, color="#869283", linestyle=(0, (2, 4)), linewidth=1.1, zorder=1)
        axis.text(tread, 1.86, "Tread", color=muted, ha="right", fontsize=9)
        axis.fill_between(x, -1.5, ground, color=ground_color, linewidth=0, zorder=2)
        axis.fill_between(x, low, np.minimum(high, ground), where=low < ground,
                          color="#b4a88a", alpha=.72, linewidth=0, zorder=3)
        axis.fill_between(x, ground, low, where=low > ground + .02,
                          color=open_gap, linewidth=0, zorder=3)
        axis.fill_between(x, np.maximum(low, ground), high, where=high > ground,
                          color=rock_color, edgecolor=rock_edge, linewidth=1.15, zorder=4)
        axis.plot(x, ground, color="#526941", linewidth=1.9, zorder=5)

        base = site["placement"]["center"][1]
        walks = site["walks"]
        forward = walks["upper-to-lower edge"]
        reverse = walks["lower-to-upper edge"]
        forward_track = np.asarray(forward["terrain"]["track"])
        lower_limit = float(-x.min())
        axis.plot(forward_track[:, 0] - lower_limit, forward_track[:, 1] - base + .042,
                  color=control_color, linewidth=1.75, linestyle=(0, (4, 2)), zorder=6)
        for walk, sign in [(forward, 1), (reverse, -1)]:
            position, ground_at_stop = walk["collider"]["track"][-1]
            axis.plot(sign * (position - lower_limit), ground_at_stop - base + .045, marker="x",
                      color=stopped_color, markeredgewidth=2.6, markersize=10, linestyle="None", zorder=7)

        grade = f'{abs(site["crossGrade"]) * 100:.0f}%'
        axis.set_title(site["label"], loc="left", fontfamily="DejaVu Serif", fontsize=16, pad=27)
        axis.text(0, 1.044, f'Route metre {site["totalRouteMeters"]:,} · {grade} cross-slope',
                  transform=axis.transAxes, fontsize=10, color=muted)
        axis.set(xlim=(-2.5, 2.5), ylim=(-1.5, 2.12), xticks=[-2, -1, 0, 1, 2], yticks=[-1, 0, 1, 2])
        axis.grid(axis="y", color="#c7ccbb", alpha=.76, linewidth=.7)
        axis.set_axisbelow(True)
        axis.spines[["top", "right"]].set_visible(False)
        axis.spines[["left", "bottom"]].set_color("#9ba795")
        axis.set_xlabel("Distance from boulder centre (m)  ·  downslope →", labelpad=10)
        core = round(site["footprint"]["maxCoreGap"] * 100)
        axis.text(.5, -.20, f"{core} cm largest gap in the central 0.5 m radius",
                  transform=axis.transAxes, ha="center", fontsize=10,
                  color=muted if site["passesSeatScreen"] else stopped_color)
    axes[0].set_ylabel("Height above ground at boulder centre (m)", labelpad=11)
    key = [
        Patch(facecolor=rock_color, edgecolor=rock_edge, label="Exposed rock"),
        Patch(facecolor=open_gap, label="Gap below rock"),
        Line2D([], [], color="#526941", linewidth=1.9, label="Terrain"),
        Line2D([], [], color=control_color, linestyle=(0, (4, 2)), label="Terrain-only walk"),
        Line2D([], [], color=stopped_color, marker="x", markeredgewidth=2.3, linestyle="None", label="Boulder walk stops"),
    ]
    figure.legend(handles=key, frameon=False, loc="lower center", bbox_to_anchor=(.52, .058), ncol=5, columnspacing=1.8)
    figure.text(.077, .028, "Game terrain section · Both visual tiers reproduced the collider stops",
                color=muted, fontsize=9)
    figure.savefig(output, facecolor=paper, pil_kwargs={"quality": 88, "method": 6})
    plt.close(figure)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("report", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    assert args.output.suffix.lower() == ".webp", "Choose a WebP output file."
    render(json.loads(args.report.read_text()), args.output)


if __name__ == "__main__":
    main()

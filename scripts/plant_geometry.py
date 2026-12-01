"""Shared geometry for the anchored plant SVG assets."""
from math import hypot

VIEW_BOX = "0 0 320 320"
ANCHOR = (160, 280)


def xy(point):
    return f"{point[0]:.1f} {point[1]:.1f}"


def curve(start, control, end, t):
    return tuple(a*(1-t)**2 + 2*b*t*(1-t) + c*t*t for a, b, c in zip(start, control, end))


def blade(start, stop, bend, width, color):
    """Fit two sides of a pointed leaf around a bent centerline."""
    x0, y0 = start
    dx, dy = stop[0]-x0, stop[1]-y0
    length = hypot(dx, dy)
    nx, ny = -dy/length, dx/length
    a = (x0+dx*.43+nx*(bend+width), y0+dy*.43+ny*(bend+width))
    b = (x0+dx*.55+nx*(bend-width), y0+dy*.55+ny*(bend-width))
    return f'<path d="M{xy(start)}Q{xy(a)} {xy(stop)}Q{xy(b)} {xy(start)}Z" fill="{color}"/>'


def stem(start, control, end, color, width):
    return f'<path d="M{xy(start)}Q{xy(control)} {xy(end)}" fill="none" stroke="{color}" stroke-width="{width}" stroke-linecap="round"/>'

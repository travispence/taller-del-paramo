"""Build articulated wing meshes from paired Bézier outlines."""
from pathlib import Path
from random import Random

OUTPUT = Path(__file__).with_name("master.svg")


def bezier(curve, t):
    coefficients = ((1-t)**3, 3*t*(1-t)**2, 3*t*t*(1-t), t**3)
    return tuple(sum(k * point[i] for k, point in zip(coefficients, curve)) for i in range(2))


def wing_point(upper, lower, distance, fraction):
    a, b = bezier(upper, distance), bezier(lower, distance)
    return tuple(x + (y - x) * fraction for x, y in zip(a, b))


def mesh(top, bottom, name, hinge, index):
    upper, lower = ((0, 0), *top), ((0, 0), *bottom)
    random = Random(40 + index)

    def coordinates(points):
        return " ".join(f"{x:.1f} {y:.1f}" for x, y in points)

    outline = f"M0 0C{coordinates(upper[1:])}C{coordinates(reversed(lower[:-1]))}Z"
    veins = []
    # Longitudinal veins intersect short, staggered cross veins to form cells.
    bands = [0, .14, .29, .49, .68, .85, 1]
    for fraction in bands[1:-1]:
        points = [wing_point(upper, lower, distance/24, fraction) for distance in range(25)]
        veins.append("M" + "L".join(coordinates([point]) for point in points))
    for band, (start, stop) in enumerate(zip(bands, bands[1:])):
        for segment in range(3, 39):
            t = (segment + (band % 2)*.42 + random.uniform(-.13, .13)) / 41
            a = wing_point(upper, lower, t, start)
            b = wing_point(upper, lower, t + random.uniform(-.010, .014), stop)
            veins.append(f"M{coordinates([a])}L{coordinates([b])}")
    return f"""  <g id="{name}" aria-label="{name.replace("-", " ").capitalize()}" transform="translate({hinge[0]} {hinge[1]})">
    <g class="wing {'back' if index % 2 == 0 else 'front'}">
      <path d="{outline}" fill="url(#wing-film)" stroke="#526457" stroke-width="1.15"/>
      <path d="{"".join(veins)}" fill="none" stroke="#556a5d" stroke-opacity=".59" stroke-width=".54"/>
      <path d="M0 0C{coordinates(upper[1:])}" fill="none" stroke="#986e47" stroke-width="1.65"/>
    </g>
  </g>"""


parts = ['''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" role="img" aria-labelledby="title description">
  <title id="title">Red dragonfly wing articulation</title>
  <desc id="description">A rust-red dragonfly on a forked twig, with separately drawn translucent wings and a brief wing-flex animation.</desc>
  <style>
    .wing { transform-origin: 0 0; }
    @keyframes flex-front {
      0%, 15%, 46%, 100% { transform: rotate(0); }
      25% { transform: rotate(12deg) scaleY(.84); }
      34% { transform: rotate(-5deg); }
      58% { transform: rotate(5deg) scaleY(.92); }
      67% { transform: rotate(0); }
    }
    @keyframes flex-back {
      0%, 17%, 48%, 100% { transform: rotate(0); }
      27% { transform: rotate(-10deg) scaleY(.85); }
      38% { transform: rotate(4deg); }
      60% { transform: rotate(-5deg) scaleY(.94); }
      70% { transform: rotate(0); }
    }
    @media (prefers-reduced-motion: no-preference) {
      .front { animation: flex-front 3.8s ease-in-out both; }
      .back { animation: flex-back 3.8s ease-in-out both; }
    }
  </style>
  <defs>
    <radialGradient id="mist" cx=".3" cy=".25" r=".84">
      <stop stop-color="#f0edd4"/><stop offset=".63" stop-color="#dfe5ce"/><stop offset="1" stop-color="#a6bca3"/>
    </radialGradient>
    <linearGradient id="wing-film" x1="1" y1="1" x2=".2" y2="0">
      <stop stop-color="#a7baaa" stop-opacity=".45"/>
      <stop offset=".45" stop-color="#dfdbc2" stop-opacity=".67"/>
      <stop offset="1" stop-color="#fff6dc" stop-opacity=".92"/>
    </linearGradient>
    <linearGradient id="abdomen-ink" x1=".05" y1="0" x2=".65" y2="1">
      <stop stop-color="#f58a55"/><stop offset=".48" stop-color="#b94429"/><stop offset="1" stop-color="#682e25"/>
    </linearGradient>
    <linearGradient id="bark" x2="1" y2=".27">
      <stop stop-color="#514336"/><stop offset=".36" stop-color="#7e6b56"/><stop offset=".74" stop-color="#a29274"/><stop offset="1" stop-color="#605243"/>
    </linearGradient>
  </defs>
  <g id="field" aria-label="Mist background">
    <rect width="600" height="600" fill="url(#mist)"/>
  </g>
  <g id="twig" aria-label="Twig">
    <path fill="url(#bark)" d="M273 600q7-32-4-82l-11-43 1-32-14-66-7-51 1-32-10-25 6-26 12-8 10-27 13-4 11 19-3 35 12 22-2 39 6 36-7 24 9 50 4 37 22 110Z"/>
    <path fill="#b3a289" d="M319 600q-26-112-29-151l-10-49 1-32-5-75-7-23 3-41-8 3-4 26 4 31 1 31-5 19 10 46 2 42 9 25 9 94 5 15Z"/>
    <path fill="none" stroke="#403d32" stroke-linecap="round" stroke-width="2.4" opacity=".7" d="m240 251 8 22 3 40m-1-36 17-18 8-17m-29 75 18 20 8 43m-24-48 3 37 8 24m7-41 11 19 3 29m-19 6 11 39 4 34m8-28 4 61 21 86m-32-65 10 30 3 35"/>
    <path fill="none" stroke="#dfc5a0" stroke-linecap="round" stroke-width="1.9" opacity=".68" d="m264 228-6 29 3 21m-18-22 6 28-4 24m15 23 10 18m-12 38 2 37 6 19m17-47 6 54m-9 33 4 42 11 43m3-57 11 57"/>
  </g>''']

parts += [
    mesh(((30, 4), (66, 45), (75, 114)), ((-4, 16), (95, 110), (75, 114)), "far-hindwing", (367, 178), 0),
    mesh(((-67, 6), (-244, -52), (-253, 28)), ((-46, 105), (-210, 117), (-253, 28)), "near-hindwing", (364, 175), 1),
    mesh(((-83, -26), (-239, -95), (-282, -43)), ((-42, 34), (-242, 1), (-282, -43)), "far-forewing", (364, 169), 2),
]

parts.append('''  <g id="body" aria-label="Body and legs">
    <path fill="none" stroke="#6f452e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="m350 178-16 23-5 28-34 39m48-87-30 15-21 30-40 21m100-64-12 36-4 45-31 29m54-111-2 42-14 49-34 24"/>
    <path fill="none" stroke="#a17a49" stroke-width="1.6" stroke-linecap="round" d="m334 201-5 28-19 26m42-57-5 47-15 27m-19-77-18 28-31 10"/>
    <path fill="url(#abdomen-ink)" d="M354 171q10-9 22 3 23 30 61 49l43 22 43 17 26 20 8 17q-8 8-23 2-12-1-16-7l-33-11-33-19-37-12-49-26-16-16q-11-23 4-39Z"/>
    <path fill="none" stroke="#f18457" stroke-width="2" stroke-linecap="round" d="M369 176q21 29 54 44l44 22 50 21 28 21"/>
    <path fill="none" stroke="#7c342a" stroke-width="1.8" d="m394 203-7 16m27-2-6 17m25-5-5 17m25-8-7 15m28-6-8 15m26-8-8 17m24-10-6 14m20-8-4 13m17-6-3 12m14-3-3 9"/>
    <path fill="#8d4b34" d="M312 179q6-15 17-19 18-12 30-3 13 9 8 23-11 13-20 14-26 0-35-15Z"/>
    <path fill="#b56c43" d="M319 170q12-11 26-13 17 0 19 16l-11 11-21-2Z"/>
    <path fill="#6b4c39" d="M312 169q-14-2-21 7-2 9 8 15 8 5 17-1l8-9Z"/>
    <path fill="#9c7356" d="M310 170q-16 .5-17 10 4 7 17 7l8-6Z"/>
    <path fill="#453a31" d="M299 177q8-6 14 1l-2 6-11-1Z"/>
    <path fill="#e8a569" d="m331 165 15-5 10 4 4 7-9-4-12 1-20 7Z"/>
  </g>''')

parts.append(mesh(((-100, -36), (-242, -108), (-295, -67)), ((-44, 1), (-249, -7), (-295, -67)), "near-forewing", (366, 171), 3))
parts.append("</svg>")
OUTPUT.write_text("\n".join(parts) + "\n", encoding="utf-8")

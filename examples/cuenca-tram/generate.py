"""Assemble a stylized Citadis side elevation from reusable carriage components."""
from pathlib import Path

OUTPUT = Path(__file__).with_name("master.svg")


def instance(name, x, y=0, mirrored=False):
    transform = f"translate({x} {y})" + (" scale(-1 1)" if mirrored else "")
    return f'<use href="#{name}" transform="{transform}"/>'


def sliding_door(x):
    return f'''      <g transform="translate({x} 0)">
        <use href="#door-opening"/>
        <g clip-path="url(#door-channel)">
          <g class="door-left"><use href="#door-leaf"/></g>
          <g class="door-right" transform="translate(18 0)"><g class="right-travel"><use href="#door-leaf"/></g></g>
        </g>
        <path d="M-2 163h40v100H-2Z" fill="none" stroke="#641e2a" stroke-width="2"/>
        <circle class="door-indicator" cx="18" cy="158" r="2.5" fill="#b8dd94"/>
      </g>'''


def window_row(start, gaps):
    return "\n".join(instance("saloon-window", start + offset) for offset in gaps)


def wall(x, width, roof_line, color, stride, windows):
    details = []
    for i in range(windows):
        left = x + 17 + i*stride
        details.append(instance("upper-window", left, roof_line+21))
        details.append(instance("street-arch", left, 158))
    content = "\n    ".join(details)
    return f'''    <g>
      <path d="M{x} {roof_line}h{width}v191H{x}Z" fill="{color}"/>
      <path d="M{x-3} {roof_line}h{width+6}m-{width} 12h{width}m-{width} {126-roof_line}h{width}" fill="none" stroke="#8d7664" stroke-width="3"/>
    {content}
    </g>'''


header = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1140 460" role="img" aria-labelledby="title description">
  <title id="title">Tranvía de Cuenca at a stop</title>
  <desc id="description">A red articulated Cuenca tram glides to a stop, slides its doors open and shut, then moves on.</desc>
  <style>
    @keyframes pull-in {
      0% { transform: translateX(-107px); animation-timing-function: cubic-bezier(.18,.48,.35,1); }
      27%, 72% { transform: translateX(0); animation-timing-function: cubic-bezier(.61,0,.78,.67); }
      100% { transform: translateX(108px); }
    }
    @keyframes slide-left {
      0%, 30%, 69%, 100% { transform: translateX(0); }
      40%, 59% { transform: translateX(-18px); }
    }
    @keyframes slide-right {
      0%, 30%, 69%, 100% { transform: translateX(0); }
      40%, 59% { transform: translateX(18px); }
    }
    @keyframes roll {
      0% { transform: rotate(0); animation-timing-function: cubic-bezier(.18,.48,.35,1); }
      27%, 72% { transform: rotate(495deg); animation-timing-function: cubic-bezier(.61,0,.78,.67); }
      100% { transform: rotate(995deg); }
    }
    @keyframes board-light {
      0%, 29%, 69%, 100% { opacity: .15; }
      39%, 60% { opacity: 1; }
    }
    .door-indicator { opacity: .15; }
    @media (prefers-reduced-motion: no-preference) {
      .rolling-stock { animation: pull-in 4.8s both; }
      .door-left { animation: slide-left 4.8s ease-in-out both; }
      .right-travel { animation: slide-right 4.8s ease-in-out both; }
      .axle { transform-origin: 0 0; animation: roll 4.8s both; }
      .door-indicator { animation: board-light 4.8s ease-in-out both; }
    }
  </style>
  <defs>
    <linearGradient id="sky" x2=".1" y2="1"><stop stop-color="#7eaaa9"/><stop offset="1" stop-color="#d0d7c4"/></linearGradient>
    <linearGradient id="sill" x2="0" y2="1"><stop stop-color="#e06454"/><stop offset=".15" stop-color="#cf4c3d"/><stop offset=".65" stop-color="#ae3433"/><stop offset="1" stop-color="#852b32"/></linearGradient>
    <linearGradient id="window" x2=".63" y2="1"><stop stop-color="#283c42"/><stop offset=".52" stop-color="#46646c"/><stop offset="1" stop-color="#6d898d"/></linearGradient>
    <linearGradient id="street" x2="0" y2="1"><stop stop-color="#b8a690"/><stop offset="1" stop-color="#d8c5a8"/></linearGradient>
    <pattern id="pavers" width="40" height="17" patternUnits="userSpaceOnUse">
      <path d="M0 0h40M0 8.5h40m-25-8.5v8.5m17 0V17" fill="none" stroke="#806e5c" stroke-opacity=".32" stroke-width="1"/>
    </pattern>
    <clipPath id="door-channel"><rect x="0" y="165" width="36" height="96" rx="2"/></clipPath>
    <g id="upper-window">
      <path d="M0 36V11Q9-2 23 11v25Z" fill="#506365" stroke="#f1ddba" stroke-width="3"/>
      <path d="M3 23h17M11 7v26" fill="none" stroke="#af9b80" stroke-width="1.6"/>
      <path d="M-3 38h29" stroke="#857360" stroke-width="2"/>
    </g>
    <g id="street-arch">
      <path d="M0 128V34C0 7 24 0 31 21q4 7 4 15v92Z" fill="#675850" stroke="#e2c9a0" stroke-width="4"/>
      <path d="M1 37q18-10 33 0M5 40v45m24-45v45" fill="none" stroke="#8d7b62" stroke-width="1.6"/>
    </g>
    <g id="saloon-window">
      <rect y="165" width="52" height="56" rx="4" fill="#262f34" stroke="#74262e" stroke-width="2.3"/>
      <rect x="2.5" y="168" width="47" height="49" rx="2" fill="url(#window)"/>
      <path d="M4 208 29 168h11L13 217H5Zm25 9 18-33 2 7-14 26Z" fill="#b3cacc" opacity=".22"/>
    </g>
    <g id="door-opening">
      <rect y="164" width="36" height="98" rx="2" fill="#292f32"/>
      <path d="M5 171h25v38H5Z" fill="#897e6b"/>
      <path d="M4 204h28v37H4Z" fill="#5f5e58"/>
      <path d="M5 215h26m-25 29h24m-26 13h28" stroke="#cdb696" stroke-width="1.7"/>
      <path d="M24 168v87M8 168v87" stroke="#d8b667" stroke-width="1.2"/>
    </g>
    <g id="door-leaf">
      <rect y="166" width="18" height="95" fill="#34474c"/>
      <rect x="1.8" y="168" width="14.3" height="58" rx=".9" fill="url(#window)" stroke="#24323a" stroke-width=".8"/>
      <path d="m3 214 13-26v6L3 222Z" fill="#aec6c8" opacity=".24"/>
      <path d="M0 230h18v30H0Z" fill="#85313a"/>
      <path d="M3 233h11v22H3Z" fill="#b33d3e"/>
      <path d="M16.2 169v90" stroke="#263033" stroke-width="1.2"/>
      <path d="M0 228h18" stroke="#cfaa89" stroke-opacity=".55"/>
    </g>
    <g id="joint-frame">
      <path d="M0 153q9-7 18 0v110H0Z" fill="#373838" stroke="#1f2729"/>
      <path d="M3 154v106m4-107v108m4-108v108m4-107v107" stroke="#707271" stroke-width="1.35"/>
    </g>
    <g id="cab">
      <path d="M171 147H69q-35 0-50 33L6 207 0 235q-6 34 18 38h153Z" fill="url(#sill)" stroke="#6c2630" stroke-width="2"/>
      <path d="M75 151q-37 0-51 30L10 210 4 235l48-2 30-56 35-1v-22Z" fill="#30383b"/>
      <path d="M65 157q-26 7-38 30L13 224l35-1 27-48 33-3v-9Z" fill="url(#window)" stroke="#27353a" stroke-width="2"/>
      <path d="m22 208 24-33 11-9-19 31-17 29-8-2Z" fill="#9abdbf" opacity=".32"/>
      <path d="M122 156h29v64h-50l12-31Z" fill="url(#window)" stroke="#632631" stroke-width="2"/>
      <path d="M129 160h18v58m-42-1 18-44" fill="none" stroke="#75969b" stroke-opacity=".69" stroke-width="1.5"/>
      <path d="M18 245q9-1 15-5m-15 13 10-2" stroke="#eed4a0" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M5 260q29 4 63 0h103" fill="none" stroke="#e08771" stroke-opacity=".59" stroke-width="1.5"/>
      <path d="M84 232h36" stroke="#f0c3ac" stroke-width="1.1"/>
    </g>
    <g id="disc">
      <circle r="12.4" fill="#292e32" stroke="#24292b" stroke-width="2.1"/>
      <circle r="7.4" fill="#748382" stroke="#b2b5a0" stroke-width="1"/>
      <path d="M-6 0H6m-6-6V6" stroke="#414f53" stroke-width="1.1"/>
      <circle r="2.2" fill="#c3b8a1"/>
    </g>
  </defs>
  <g id="city" aria-label="Street backdrop">
    <path d="M0 0h1140v310H0Z" fill="url(#sky)"/>
    <path d="M0 107 103 79l74 8 146-48 80 19 116-33 104 32 63-10 87 32 91-27 81 14 195-50v260H0Z" fill="#73918b"/>
    <path d="M0 113 118 99l96 18 102-34 71 16 114-34 117 36 54-17 99 32 82-24 117 11 170-26v212H0Z" fill="#8fa394"/>
    <path d="M0 153h1140v178H0Z" fill="#aa9a80"/>'''

parts = [
    header,
    wall(-9, 190, 70, "#baa086", 38, 4),
    wall(181, 181, 88, "#d8c099", 39, 4),
    wall(361, 219, 62, "#bea285", 48, 4),
    wall(578, 207, 77, "#cdad89", 46, 4),
    wall(782, 156, 98, "#a8b0a0", 40, 3),
    wall(937, 208, 58, "#ccb497", 44, 4),
    '''    <path d="M0 169h1140v147H0Z" fill="#b4a88e" opacity=".15"/>
    <path d="M0 117Q524 138 1140 109M0 109q493 18 1140-8" fill="none" stroke="#5e6966" stroke-opacity=".53" stroke-width="1"/>
    <path d="M222 115v177m628-181v188" stroke="#756f5e" stroke-width="3.5"/>
  </g>
  <g id="platform" aria-label="Platform and track">
    <path d="M0 300h1140v160H0Z" fill="url(#street)"/>
    <path d="M0 301h1140v153H0Z" fill="url(#pavers)"/>
    <path d="M0 303h1140v23H0Z" fill="#9e8d77"/>
    <path d="M0 325h1140m-1140 21h1140m-1140 11h1140" stroke="#8e7f6c" stroke-width="2"/>
    <path d="M0 330h1140m-1140 28h1140" stroke="#544f48" stroke-width="2.8"/>
    <path d="M0 332h1140m-1140 28h1140" stroke="#dad2b7" stroke-width="1.1"/>
    <path d="M0 378h1140" stroke="#f1ddb1" stroke-width="7" stroke-dasharray="20 10"/>
    <path d="M0 387h1140" stroke="#998975" stroke-width="1.5"/>
  </g>
  <g id="vehicle" aria-label="Five-section Cuenca tram" transform="translate(0 38)">
    <g class="rolling-stock">
      <path d="M112 283h891l-53 10H154Z" fill="#423936" opacity=".32"/>
      <g id="wheelsets" aria-label="Wheelsets">''',
]
for midpoint in (160, 340, 567, 714, 907, 972):
    parts.append(f'        <g transform="translate({midpoint} 281)"><g class="axle"><use href="#disc"/></g></g>')
parts.extend([
    '''      </g>
      <g id="roof-equipment" aria-label="Roof equipment">
        <path d="M460 151h148l-12-9-11-2H479Z" fill="#505553"/>
        <path d="M519 145h42l-10-7-13-2-17 4Z" fill="#696c65"/>
        <path d="m531 138 28-22-21-33m12 55 9-22 12-33m-34-2 45 1" fill="none" stroke="#484f50" stroke-width="3.1" stroke-linejoin="round"/>
      </g>
      <g id="carriage-bodies" aria-label="Carriage bodies">
        <path d="M250 150h608v116H250Z" fill="#35383a"/>
        <path d="M250 149h122q5 0 5 4v112H250Zm146 0h142v116H396Zm162 0h52v116h-52Zm72 0h153v116H630Zm173 0h66v116h-66Z" fill="url(#sill)" stroke="#842a33" stroke-width="1.6"/>
        <path d="M254 152h120m23 0h139m24 0h48m24 0h151m21 0h66" fill="none" stroke="#f29b83" stroke-width="2.4"/>
        <path d="M151 269h837l-5 15H159Z" fill="#633d3a"/>
        <path d="M250 253h603" stroke="#a7534a" stroke-width="1.5"/>
        <use href="#cab" transform="translate(105 0)"/>
        <use href="#cab" transform="translate(1016 0) scale(-1 1)"/>
      </g>
      <g id="articulation" aria-label="Articulated joints">''',
    "\n".join(instance("joint-frame", x) for x in (376, 538, 610, 783)),
    '''      </g>
      <g id="glazing" aria-label="Windows">''',
    window_row(265, (0, 53)),
    window_row(410, (0, 59)),
    instance("saloon-window", 559),
    window_row(637, (0, 94)),
    instance("saloon-window", 806),
    '''      </g>
      <g id="doors" aria-label="Sliding doors">''',
    "\n".join(sliding_door(x) for x in (221, 488, 690, 871)),
    '''      </g>
      <g id="livery" aria-label="Livery and route display">
        <path d="M269 231h22m-22 4h13m-13 4h17" stroke="#f1caba" stroke-width="1.1" stroke-linecap="round"/>
        <text x="409" y="247" fill="#f1e0ca" font-family="sans-serif" font-size="13" font-weight="700" letter-spacing="1.4">CUENCA</text>
        <rect x="933" y="186" width="32" height="8.5" rx="1" fill="#29323a"/>
        <path d="M936 190h4m2 0h3m2 0h5m2 0h7" stroke="#e1aa63" stroke-width="1.3" stroke-linecap="round"/>
      </g>
    </g>
  </g>
</svg>''',
])
OUTPUT.write_text("\n".join(parts) + "\n", encoding="utf-8")

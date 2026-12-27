"""Saga Minutes channel art generator.

Builds the YouTube profile logo (800x800) and banner (2560x1440) as SVG in the
same cartoon style as the Creation Short (bean bodies, stick legs, round heads,
thick dark-brown outlines), then renders them to PNG with headless Chrome.

Usage: python3 brand.py <out_dir>
"""
from __future__ import annotations

import math
import pathlib
import subprocess
import sys

INK = "#2f2622"      # outline colour used by the Short's figures
SKIN = "#f2c9a0"
CREAM = "#f3efe4"
GOLD = "#e9be4a"
GOLD_DK = "#b8892a"
RED = "#c9373a"
NIGHT = "#1d2f4a"
NIGHT_DK = "#121c30"
TEAL = "#20414a"
BRONZE = "#d99a3a"
BRONZE_DK = "#9c6420"

FONT_DIR = pathlib.Path(__file__).resolve().parent


def font_css() -> str:
    lil = (FONT_DIR / "LilitaOne.ttf").as_uri()
    cin = (FONT_DIR / "CinzelDeco.ttf").as_uri()
    return (
        f"@font-face{{font-family:'Lilita';src:url('{lil}')}}"
        f"@font-face{{font-family:'Cinzel';src:url('{cin}')}}"
    )


# ---------------------------------------------------------------- primitives
def rays(cx: float, cy: float, r: float, n: int, colour: str, opacity: float,
         phase: float = 0.0) -> str:
    """Alternating sunburst wedges centred on (cx, cy)."""
    out = []
    step = 2 * math.pi / n
    for i in range(0, n, 2):
        a0 = phase + i * step
        a1 = a0 + step
        x0, y0 = cx + r * math.cos(a0), cy + r * math.sin(a0)
        x1, y1 = cx + r * math.cos(a1), cy + r * math.sin(a1)
        out.append(f"M{cx:.1f},{cy:.1f}L{x0:.1f},{y0:.1f}L{x1:.1f},{y1:.1f}Z")
    return f'<path d="{"".join(out)}" fill="{colour}" opacity="{opacity}"/>'


def face(cx: float, cy: float, r: float, mood: str = "smirk") -> str:
    """Eyes, brows and mouth in the Short's minimal style."""
    ex, ey, er = r * 0.34, r * 0.02, r * 0.095
    sw = r * 0.09
    parts = [
        f'<ellipse cx="{cx-ex}" cy="{cy+ey}" rx="{er}" ry="{er*1.25}" fill="{INK}"/>',
        f'<ellipse cx="{cx+ex}" cy="{cy+ey}" rx="{er}" ry="{er*1.25}" fill="{INK}"/>',
    ]
    by = cy - r * 0.24
    if mood == "angry":
        parts.append(f'<path d="M{cx-ex-r*.2},{by-r*.08}L{cx-ex+r*.18},{by+r*.06}" stroke="{INK}" stroke-width="{sw}" stroke-linecap="round"/>')
        parts.append(f'<path d="M{cx+ex+r*.2},{by-r*.08}L{cx+ex-r*.18},{by+r*.06}" stroke="{INK}" stroke-width="{sw}" stroke-linecap="round"/>')
    else:  # smirk: one brow raised
        parts.append(f'<path d="M{cx-ex-r*.19},{by+r*.02}Q{cx-ex},{by-r*.06} {cx-ex+r*.19},{by+r*.02}" fill="none" stroke="{INK}" stroke-width="{sw}" stroke-linecap="round"/>')
        parts.append(f'<path d="M{cx+ex-r*.19},{by-r*.04}Q{cx+ex},{by-r*.2} {cx+ex+r*.19},{by-r*.08}" fill="none" stroke="{INK}" stroke-width="{sw}" stroke-linecap="round"/>')
    my = cy + r * 0.42
    if mood == "smirk":
        parts.append(f'<path d="M{cx-r*.2},{my}Q{cx+r*.05},{my+r*.14} {cx+r*.26},{my-r*.08}" fill="none" stroke="{INK}" stroke-width="{sw}" stroke-linecap="round"/>')
    elif mood == "angry":
        parts.append(f'<path d="M{cx-r*.18},{my+r*.04}Q{cx},{my-r*.06} {cx+r*.18},{my+r*.04}" fill="none" stroke="{INK}" stroke-width="{sw}" stroke-linecap="round"/>')
    return "".join(parts)


# ------------------------------------------------------------------ figures
# Each figure is drawn in local units with feet at (0, 0), facing the viewer.
# Body bean: x -55..55, y -250..-65. Head centre (0, -268), radius 50.
W = 7  # local outline width


def _legs() -> str:
    return (
        f'<path d="M-22,-75V-6M22,-75V-6" stroke="{INK}" stroke-width="{W}" stroke-linecap="round"/>'
        f'<path d="M-34,-4H-18M18,-4H34" stroke="{INK}" stroke-width="{W+2}" stroke-linecap="round"/>'
    )


def _body(fill: str, extra: str = "") -> str:
    return (f'<rect x="-56" y="-250" width="112" height="186" rx="52" fill="{fill}" '
            f'stroke="{INK}" stroke-width="{W}"/>{extra}')


def _head(skin: str = SKIN) -> str:
    return f'<circle cx="0" cy="-270" r="50" fill="{skin}" stroke="{INK}" stroke-width="{W}"/>'


def _arm(x0: float, y0: float, x1: float, y1: float) -> str:
    return (f'<path d="M{x0},{y0}L{x1},{y1}" stroke="{INK}" stroke-width="{W}" stroke-linecap="round"/>'
            f'<circle cx="{x1}" cy="{y1}" r="9" fill="{SKIN}" stroke="{INK}" stroke-width="5"/>')


def _beard(colour: str, long: bool = True) -> str:
    bottom = -175 if long else -215
    return (f'<path d="M-46,-262Q-50,-226 -30,{bottom+20}Q0,{bottom-10} 30,{bottom+20}'
            f'Q50,-226 46,-262Q40,-236 0,-232Q-40,-236 -46,-262Z" '
            f'fill="{colour}" stroke="{INK}" stroke-width="{W}" stroke-linejoin="round"/>')


def _face_local(mood: str = "smirk", up_shift: float = 0) -> str:
    return face(0, -276 - up_shift, 50, mood)


def zeus() -> str:
    bolt = (f'<path d="M78,-372L48,-306H72L44,-236L104,-322H78L100,-372Z" fill="#ffe25a" '
            f'stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>')
    laurel = "".join(
        f'<ellipse cx="{x}" cy="{y}" rx="11" ry="6" transform="rotate({a} {x} {y})" fill="#7fae4a" stroke="{INK}" stroke-width="3.5"/>'
        for x, y, a in [(-40, -300, -50), (-26, -314, -30), (-9, -320, -8), (9, -320, 8), (26, -314, 30), (40, -300, 50)])
    hair = f'<path d="M-50,-272Q-50,-322 0,-322Q50,-322 50,-272Q30,-296 0,-296Q-30,-296 -50,-272Z" fill="#8e8a86" stroke="{INK}" stroke-width="{W}"/>'
    sash = f'<path d="M-50,-226L40,-80" stroke="{GOLD}" stroke-width="16"/><path d="M-50,-226L40,-80" stroke="{INK}" stroke-width="2" opacity=".35"/>'
    return (_legs() + _body(CREAM, sash) + _arm(42, -200, 74, -246) + bolt + _head() + hair
            + laurel + _beard("#d9dde0") + _face_local("smirk", 6))


def viking() -> str:
    hammer = (f'<path d="M-74,-246L-74,-150" stroke="#7a4b2a" stroke-width="14" stroke-linecap="round"/>'
              f'<path d="M-74,-246L-74,-150" stroke="{INK}" stroke-width="3" opacity=".4"/>'
              f'<rect x="-112" y="-292" width="76" height="50" rx="8" fill="#8d949c" stroke="{INK}" stroke-width="{W}"/>'
              f'<path d="M-104,-280H-44" stroke="#c9ccd2" stroke-width="6" stroke-linecap="round"/>')
    helmet = (f'<path d="M-52,-272Q-52,-326 0,-326Q52,-326 52,-272Z" fill="#8d949c" stroke="{INK}" stroke-width="{W}"/>'
              f'<path d="M-52,-276H52" stroke="{INK}" stroke-width="{W}"/>'
              f'<path d="M-50,-300Q-92,-318 -86,-356Q-70,-322 -46,-312Z" fill="{CREAM}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'
              f'<path d="M50,-300Q92,-318 86,-356Q70,-322 46,-312Z" fill="{CREAM}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>')
    belt = f'<path d="M-56,-130H56" stroke="#5a3b2a" stroke-width="14"/><rect x="-10" y="-138" width="20" height="16" fill="{GOLD}" stroke="{INK}" stroke-width="3"/>'
    cape = f'<path d="M-56,-236Q-86,-150 -70,-70L-40,-90Z" fill="{RED}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'
    return (cape + _legs() + _body("#357650", belt) + hammer + _arm(-44, -196, -74, -200)
            + _head() + _beard("#e8c45a") + helmet + _face_local("angry", 4))


def pharaoh() -> str:
    nemes = (f'<path d="M-50,-270Q-56,-330 0,-332Q56,-330 50,-270L66,-196H34L36,-262H-36L-34,-196H-66Z" '
             f'fill="{GOLD}" stroke="{INK}" stroke-width="{W}" stroke-linejoin="round"/>'
             + "".join(f'<path d="M{x},-262L{x + (8 if x > 0 else -8)},-200" stroke="#2c4a8a" stroke-width="7"/>' for x in (-56, -44, 44, 56))
             + f'<path d="M-46,-300Q0,-318 46,-300" fill="none" stroke="#2c4a8a" stroke-width="7"/>'
             + f'<circle cx="0" cy="-322" r="8" fill="{RED}" stroke="{INK}" stroke-width="4"/>')
    collar = (f'<path d="M-50,-236Q0,-180 50,-236" fill="none" stroke="#2c4a8a" stroke-width="22"/>'
              f'<path d="M-50,-236Q0,-180 50,-236" fill="none" stroke="{GOLD}" stroke-width="8"/>')
    beard = f'<rect x="-7" y="-232" width="14" height="30" rx="5" fill="#2c4a8a" stroke="{INK}" stroke-width="4"/>'
    crook = (f'<path d="M70,-120V-270Q70,-296 92,-292Q108,-288 104,-268" fill="none" stroke="{INK}" stroke-width="16" stroke-linecap="round"/>'
             f'<path d="M70,-120V-270Q70,-296 92,-292Q108,-288 104,-268" fill="none" stroke="{GOLD}" stroke-width="8" stroke-linecap="round" stroke-dasharray="12 8"/>')
    return (_legs() + _body(CREAM, collar) + crook + _arm(44, -196, 70, -200) + _head("#c98d5e")
            + nemes + beard + _face_local("smirk", 6))


def spartan() -> str:
    shield = (f'<circle cx="-62" cy="-168" r="62" fill="{GOLD}" stroke="{INK}" stroke-width="{W}"/>'
              f'<circle cx="-62" cy="-168" r="46" fill="none" stroke="{GOLD_DK}" stroke-width="6"/>'
              f'<path d="M-62,-198L-84,-148H-40Z" fill="{RED}" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>')
    spear = (f'<path d="M78,-60V-372" stroke="#7a4b2a" stroke-width="10" stroke-linecap="round"/>'
             f'<path d="M78,-410L66,-366H90Z" fill="#c9ccd2" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>')
    return (spear + _legs() + _body(RED) + _arm(44, -196, 78, -210) + shield + _head()
            + corinthian(0, -270, 50, W) + _face_local("angry", 4))


def corinthian(cx: float, cy: float, r: float, sw: float, crest: bool = True) -> str:
    """Bronze Corinthian helmet with horsehair crest, fitted to a round head."""
    def p(x: float, y: float):  # local helmet coords are in head radii
        return f"{cx + x * r:.1f},{cy + y * r:.1f}"
    out = []
    if crest:
        out.append(
            f'<path d="M{p(-1.05,-0.55)}Q{p(-1.0,-1.95)} {p(0,-2.0)}Q{p(1.0,-1.95)} {p(1.05,-0.55)}'
            f'Q{p(0.9,-1.15)} {p(0,-1.15)}Q{p(-0.9,-1.15)} {p(-1.05,-0.55)}Z" fill="{RED}" '
            f'stroke="{INK}" stroke-width="{sw}" stroke-linejoin="round"/>')
        for i in range(-3, 4):
            out.append(f'<path d="M{p(i*0.26,-1.36+abs(i)*0.05)}L{p(i*0.3,-1.8+abs(i)*0.12)}" '
                       f'stroke="#8f2427" stroke-width="{sw*0.55}" stroke-linecap="round"/>')
    # open-faced bronze helmet: dome, cheek guards and a nose guard
    out.append(
        f'<path d="M{p(-1.14,0.7)}L{p(-1.14,-0.1)}Q{p(-1.14,-1.2)} {p(0,-1.2)}Q{p(1.14,-1.2)} {p(1.14,-0.1)}'
        f'L{p(1.14,0.7)}Q{p(1.0,0.98)} {p(0.6,0.98)}L{p(0.6,0.2)}Q{p(0.6,-0.12)} {p(0.3,-0.14)}'
        f'L{p(-0.3,-0.14)}Q{p(-0.6,-0.12)} {p(-0.6,0.2)}L{p(-0.6,0.98)}Q{p(-1.0,0.98)} {p(-1.14,0.7)}Z" '
        f'fill="{BRONZE}" stroke="{INK}" stroke-width="{sw}" stroke-linejoin="round"/>')
    nose = (f"M{cx-0.1*r:.1f},{cy-0.16*r:.1f}H{cx+0.1*r:.1f}V{cy+0.3*r:.1f}"
            f"Q{cx:.1f},{cy+0.42*r:.1f} {cx-0.1*r:.1f},{cy+0.3*r:.1f}Z")
    out.append(f'<path d="{nose}" fill="{BRONZE}" stroke="{INK}" stroke-width="{sw*0.8}" stroke-linejoin="round"/>')
    # brow band, highlight, cheek-guard shading and rivets
    out.append(f'<path d="M{p(-1.1,-0.3)}Q{p(0,-0.5)} {p(1.1,-0.3)}" fill="none" stroke="{BRONZE_DK}" '
               f'stroke-width="{sw*0.9}" stroke-linecap="round"/>')
    out.append(f'<path d="M{p(-0.82,-0.62)}Q{p(-0.55,-1.0)} {p(-0.1,-1.04)}" fill="none" stroke="#fff0c0" '
               f'stroke-width="{sw*0.9}" stroke-linecap="round" opacity=".8"/>')
    for sx_ in (-1, 1):
        out.append(f'<path d="M{p(sx_*0.86,0.15)}Q{p(sx_*0.96,0.55)} {p(sx_*0.8,0.82)}" fill="none" '
                   f'stroke="{BRONZE_DK}" stroke-width="{sw*0.8}" stroke-linecap="round"/>')
        for ry in (-0.02, 0.4):
            out.append(f'<circle cx="{cx+sx_*0.78*r:.1f}" cy="{cy+ry*r:.1f}" r="{sw*0.55:.1f}" fill="{BRONZE_DK}"/>')
    return "".join(out)


def place(fig: str, x: float, y: float, s: float, flip: bool = False) -> str:
    sx = -s if flip else s
    return f'<g transform="translate({x},{y}) scale({sx},{s})">{fig}</g>'


def hourglass(cx: float, cy: float, h: float) -> str:
    """Hourglass icon (the 'minutes' in the name)."""
    w = h * 0.62
    sw = h * 0.055
    t, b = cy - h / 2, cy + h / 2
    glass = (f"M{cx-w*.38},{t+h*.1}Q{cx-w*.38},{cy-h*.06} {cx-w*.06},{cy}Q{cx-w*.38},{cy+h*.06} {cx-w*.38},{b-h*.1}"
             f"H{cx+w*.38}Q{cx+w*.38},{cy+h*.06} {cx+w*.06},{cy}Q{cx+w*.38},{cy-h*.06} {cx+w*.38},{t+h*.1}Z")
    sand_top = f"M{cx-w*.26},{cy-h*.16}Q{cx},{cy-h*.12} {cx+w*.26},{cy-h*.16}Q{cx+w*.1},{cy-h*.04} {cx},{cy}Q{cx-w*.1},{cy-h*.04} {cx-w*.26},{cy-h*.16}Z"
    sand_bot = f"M{cx-w*.33},{b-h*.11}Q{cx},{b-h*.32} {cx+w*.33},{b-h*.11}Z"
    return (f'<path d="{glass}" fill="#dff1ff" fill-opacity=".9" stroke="{INK}" stroke-width="{sw}" stroke-linejoin="round"/>'
            f'<path d="{sand_top}" fill="{GOLD}"/><path d="{sand_bot}" fill="{GOLD}"/>'
            f'<path d="M{cx},{cy}V{b-h*.2}" stroke="{GOLD}" stroke-width="{sw*.5}"/>'
            f'<rect x="{cx-w/2}" y="{t}" width="{w}" height="{h*.11}" rx="{h*.03}" fill="#7a4b2a" stroke="{INK}" stroke-width="{sw}"/>'
            f'<rect x="{cx-w/2}" y="{b-h*.11}" width="{w}" height="{h*.11}" rx="{h*.03}" fill="#7a4b2a" stroke="{INK}" stroke-width="{sw}"/>')


def meander(x0: float, x1: float, y: float, u: float, colour: str, sw: float) -> str:
    """Greek key border strip, unit size u, from x0 to x1 along baseline y."""
    d = []
    x = x0
    while x + 4 * u <= x1:
        d.append(f"M{x},{y}V{y-3*u}H{x+3*u}V{y-u}H{x+u}V{y-2*u}H{x+2*u}")
        d.append(f"M{x+3*u},{y}H{x+4*u}")
        x += 4 * u
    return (f'<path d="{"".join(d)}" fill="none" stroke="{colour}" stroke-width="{sw}" '
            f'stroke-linecap="square"/>')


# ------------------------------------------------------------------- logo
def logo_svg(size: int = 800) -> str:
    c = size / 2
    head_r = size * 0.245
    hx, hy = c, size * 0.565
    shoulders = (f'<rect x="{c - size*0.36}" y="{hy + head_r*0.75}" width="{size*0.72}" height="{size*0.5}" '
                 f'rx="{size*0.2}" fill="{RED}" stroke="{INK}" stroke-width="{size*0.016}"/>'
                 f'<path d="M{c - size*0.2},{hy + head_r*0.95}Q{c},{hy + head_r*1.6} {c + size*0.2},{hy + head_r*0.95}" '
                 f'fill="none" stroke="{GOLD}" stroke-width="{size*0.03}"/>')
    sw = size * 0.018
    inner = (
        f'<defs><radialGradient id="bg" cx="50%" cy="46%" r="60%">'
        f'<stop offset="0" stop-color="#2c4a72"/><stop offset="1" stop-color="{NIGHT_DK}"/></radialGradient>'
        f'<radialGradient id="glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd76a" stop-opacity=".95"/>'
        f'<stop offset=".55" stop-color="#ffb43a" stop-opacity=".45"/><stop offset="1" stop-color="#ffb43a" stop-opacity="0"/></radialGradient></defs>'
        f'<rect width="{size}" height="{size}" fill="url(#bg)"/>'
        + rays(c, size * 0.44, size * 0.75, 24, "#ffd76a", 0.16, phase=-math.pi / 2)
        + f'<circle cx="{c}" cy="{size*0.44}" r="{size*0.36}" fill="url(#glow)"/>'
        + shoulders
        + f'<circle cx="{hx}" cy="{hy}" r="{head_r}" fill="{SKIN}" stroke="{INK}" stroke-width="{sw}"/>'
        + face(hx, hy + head_r * 0.16, head_r * 0.95, "smirk")
        + corinthian(hx, hy, head_r, sw)
        # thin inner ring so the round crop reads as a finished badge
        + f'<circle cx="{c}" cy="{c}" r="{size*0.47}" fill="none" stroke="{GOLD}" stroke-width="{size*0.012}" opacity=".9"/>'
    )
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 {size} {size}">{inner}</svg>'


# ----------------------------------------------------------------- banner
BW, BH = 2560, 1440
SAFE = (507, 509, 1546, 423)   # x, y, w, h  (YouTube: visible on all devices)


def banner_svg(name: str = "SAGA MINUTES", tagline: str = "MYTHS & HISTORY, ONE MINUTE AT A TIME",
               guides: bool = False) -> str:
    sx, sy, sw_, sh = SAFE
    cy = sy + sh / 2
    ground = sy + sh - 18  # figures stand just inside the bottom of the safe band
    parts = [
        f'<defs><style>{font_css()}</style>'
        f'<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{NIGHT_DK}"/>'
        f'<stop offset=".5" stop-color="#2c4a72"/><stop offset="1" stop-color="{NIGHT_DK}"/></linearGradient>'
        f'<radialGradient id="glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd76a" stop-opacity=".75"/>'
        f'<stop offset=".6" stop-color="#ffb43a" stop-opacity=".18"/><stop offset="1" stop-color="#ffb43a" stop-opacity="0"/></radialGradient>'
        f'<filter id="sh" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="10" stdDeviation="0" flood-color="{INK}" flood-opacity="1"/></filter>'
        f'</defs>',
        f'<rect width="{BW}" height="{BH}" fill="url(#sky)"/>',
        rays(BW / 2, cy, 1600, 40, "#ffd76a", 0.05),
        f'<ellipse cx="{BW/2}" cy="{cy}" rx="900" ry="420" fill="url(#glow)"/>',
    ]
    # stars across the full canvas (TV view shows everything)
    import random
    rnd = random.Random(7)
    for _ in range(140):
        x, y = rnd.uniform(0, BW), rnd.uniform(0, BH)
        if sy - 30 < y < sy + sh + 30 and sx < x < sx + sw_:
            continue
        r = rnd.uniform(1.5, 4)
        parts.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r:.1f}" fill="{CREAM}" opacity="{rnd.uniform(.3,.8):.2f}"/>')
    # Greek-key strips framing the visible band
    parts.append(meander(0, BW, sy - 22, 14, GOLD, 5).replace("<path", '<path opacity=".55"'))
    parts.append(meander(0, BW, sy + sh + 64, 14, GOLD, 5).replace("<path", '<path opacity=".55"'))
    # ground line under the figures
    parts.append(f'<path d="M0,{ground+2}H{BW}" stroke="{INK}" stroke-width="10" opacity=".5"/>')

    # figures: two on each side of the title, all inside the 1546x423 safe area
    s = 0.85
    parts.append(place(pharaoh(), sx + 80, ground, s))
    parts.append(place(zeus(), sx + 215, ground, s))
    parts.append(place(viking(), sx + sw_ - 250, ground, s, flip=True))
    parts.append(place(spartan(), sx + sw_ - 110, ground, s, flip=True))

    # title block
    tx = BW / 2
    parts.append(hourglass(tx, sy + 68, 92))
    title_style = (f"font-family:Lilita;font-size:120px;letter-spacing:3px;text-anchor:middle;"
                   f"paint-order:stroke;stroke:{INK};stroke-width:22px;stroke-linejoin:round")
    parts.append(f'<text x="{tx}" y="{cy + 52}" style="{title_style}" fill="{CREAM}" filter="url(#sh)">{name}</text>')
    tag_style = (f"font-family:Lilita;font-size:34px;letter-spacing:4px;text-anchor:middle;"
                 f"paint-order:stroke;stroke:{INK};stroke-width:10px;stroke-linejoin:round")
    parts.append(f'<text x="{tx}" y="{cy + 122}" style="{tag_style}" fill="{GOLD}">{tagline}</text>')

    if guides:
        parts.append(f'<rect x="{sx}" y="{sy}" width="{sw_}" height="{sh}" fill="none" stroke="#ff00ff" stroke-width="4" stroke-dasharray="20 10"/>')
        parts.append(f'<rect x="{(BW-1855)/2}" y="{sy}" width="1855" height="{sh}" fill="none" stroke="#00ffff" stroke-width="3" stroke-dasharray="12 10"/>')
        parts.append(f'<rect x="0" y="{sy}" width="{BW}" height="{sh}" fill="none" stroke="#00ff00" stroke-width="3" stroke-dasharray="6 10"/>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{BW}" height="{BH}" '
            f'viewBox="0 0 {BW} {BH}">{"".join(parts)}</svg>')


# ----------------------------------------------------------------- render
def render(svg: str, w: int, h: int, out_png: pathlib.Path) -> None:
    html = out_png.with_suffix(".html")
    html.write_text(f'<!doctype html><html><head><style>html,body{{margin:0;background:#000}}'
                    f'{font_css()}</style></head><body>{svg}</body></html>', encoding="utf-8")
    subprocess.run(
        ["google-chrome", "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
         "--force-device-scale-factor=1", f"--window-size={w},{h}", "--virtual-time-budget=3000",
         f"--screenshot={out_png}", html.as_uri()],
        check=True, capture_output=True)


def main(out_dir: str) -> None:
    out = pathlib.Path(out_dir).resolve()
    out.mkdir(parents=True, exist_ok=True)
    logo = logo_svg()
    (out / "logo.svg").write_text(logo, encoding="utf-8")
    render(logo, 800, 800, out / "logo_800.png")
    render(banner_svg(), BW, BH, out / "banner_2560x1440.png")
    render(banner_svg(guides=True), BW, BH, out / "banner_guides.png")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "out")

// The banner's four characters, hourglass, rays and Greek key, ported 1:1 from channel-art/source/brand.py so the outro
// and the channel page show the same cast. Every function returns an SVG string. Feet at (0,0), head centre (0,-270).
export const INK = "#2f2622", SKIN = "#f2c9a0", CREAM = "#f3efe4", GOLD = "#e9be4a", GOLD_DK = "#b8892a", RED = "#c9373a";
export const NIGHT_DK = "#121c30", BRONZE = "#d99a3a", BRONZE_DK = "#9c6420";
const W = 7;

/** what a figure does this frame: arm/hand offset, cheer 0..1 (open mouth), blink, and whether the prop is in the hand */
export type Act = { hand: [number, number]; cheer: number; blink: boolean; prop: boolean };

const line = (d: string, w: number, c = INK, extra = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`;
const shape = (d: string, fill: string, w = W) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;

const face = (cy: number, a: Act) => {
  const r = 50, ex = r * 0.34, er = r * 0.095, ey = cy + 1, sw = r * 0.09, by = cy - r * 0.24 - a.cheer * 4, my = cy + r * 0.42;
  const eye = (x: number) => a.blink ? line(`M${x - 6},${ey}Q${x},${ey + 4} ${x + 6},${ey}`, sw) : `<ellipse cx="${x}" cy="${ey}" rx="${er}" ry="${er * 1.25}" fill="${INK}"/>`;
  const mouth = a.cheer > 0.3
    ? `<path d="M-14,${my - 4}Q0,${my - 1} 14,${my - 4}Q12,${my + 4 + 10 * a.cheer} 0,${my + 4 + 10 * a.cheer}Q-12,${my + 4 + 10 * a.cheer} -14,${my - 4}Z" fill="#7a1f22" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`
    : line(`M-10,${my}Q2.5,${my + 7} 13,${my - 4}`, sw);
  return eye(-ex) + eye(ex) + line(`M${-ex - 9.5},${by + 1}Q${-ex},${by - 3} ${-ex + 9.5},${by + 1}`, sw) + line(`M${ex - 9.5},${by - 2}Q${ex},${by - 10} ${ex + 9.5},${by - 4}`, sw) + mouth;
};
const legs = line("M-22,-75V-6M22,-75V-6", W) + line("M-34,-4H-18M18,-4H34", W + 2);
const body = (fill: string, extra = "") => `<rect x="-56" y="-250" width="112" height="186" rx="52" fill="${fill}" stroke="${INK}" stroke-width="${W}"/>${extra}`;
const head = (skin = SKIN) => `<circle cx="0" cy="-270" r="50" fill="${skin}" stroke="${INK}" stroke-width="${W}"/>`;
const arm = (x0: number, y0: number, [x1, y1]: [number, number]) => line(`M${x0},${y0}L${x1},${y1}`, W) + `<circle cx="${x1}" cy="${y1}" r="9" fill="${SKIN}" stroke="${INK}" stroke-width="5"/>`;
const beard = (c: string) => shape("M-46,-262Q-50,-226 -30,-155Q0,-185 30,-155Q50,-226 46,-262Q40,-236 0,-232Q-40,-236 -46,-262Z", c);
const at = (x: number, y: number, s: string, rot = 0) => `<g transform="translate(${x},${y}) rotate(${rot})">${s}</g>`;

/** lightning bolt and hammer, centred on the point where a hand holds them */
export const bolt = shape("M10,-68L-20,-2H4L-24,68L36,-18H10L32,-68Z", "#ffe25a", 6);
export const hammer = line("M0,10V-76", 14, "#7a4b2a") + line("M0,10V-76", 3, INK, 'opacity=".4"') + `<rect x="-38" y="-122" width="76" height="50" rx="8" fill="#8d949c" stroke="${INK}" stroke-width="${W}"/>` + line("M-30,-110H30", 6, "#c9ccd2");

export const zeus = (a: Act) => {
  const laurel = ([[-40, -300, -50], [-26, -314, -30], [-9, -320, -8], [9, -320, 8], [26, -314, 30], [40, -300, 50]] as const)
    .map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="11" ry="6" transform="rotate(${r} ${x} ${y})" fill="#7fae4a" stroke="${INK}" stroke-width="3.5"/>`).join("");
  return legs + body(CREAM, line("M-50,-226L40,-80", 16, GOLD, 'stroke-linecap="butt"') ) + arm(-44, -196, [-72, -150 - 60 * a.cheer])
    + (a.prop ? at(a.hand[0], a.hand[1], bolt) : "") + arm(42, -200, a.hand) + head()
    + shape("M-50,-272Q-50,-322 0,-322Q50,-322 50,-272Q30,-296 0,-296Q-30,-296 -50,-272Z", "#8e8a86") + laurel + beard("#d9dde0") + face(-276, a);
};
export const viking = (a: Act) => legsAfter(shape("M-56,-236Q-86,-150 -70,-70L-40,-90Z", RED, 5))
  + body("#357650", line("M-53,-130H53", 14, "#5a3b2a", 'stroke-linecap="butt"') + `<rect x="-10" y="-138" width="20" height="16" fill="${GOLD}" stroke="${INK}" stroke-width="3"/>`)
  + arm(44, -196, [72, -150 - 60 * a.cheer]) + (a.prop ? at(a.hand[0], a.hand[1], hammer, -10) : "") + arm(-44, -196, a.hand) + head() + beard("#e8c45a") + face(-262, a)
  + shape("M-50,-300Q-92,-318 -86,-356Q-70,-322 -46,-312Z", CREAM, 5) + shape("M50,-300Q92,-318 86,-356Q70,-322 46,-312Z", CREAM, 5)
  + shape("M-52,-280Q-52,-332 0,-332Q52,-332 52,-280Z", "#8d949c");
const legsAfter = (cape: string) => cape + legs;
export const pharaoh = (a: Act) => {
  const crook = "M0,90V-60Q0,-86 22,-82Q38,-78 34,-58";
  return legs + body(CREAM, line("M-50,-236Q0,-180 50,-236", 22, "#2c4a8a") + line("M-50,-236Q0,-180 50,-236", 8, GOLD)) + arm(-44, -196, [-72, -150 - 60 * a.cheer])
    + at(a.hand[0], a.hand[1], line(crook, 16) + line(crook, 8, GOLD, 'stroke-dasharray="12 8"')) + arm(44, -196, a.hand) + head("#c98d5e")
    + shape("M-50,-270Q-56,-330 0,-332Q56,-330 50,-270L66,-196H34L44,-286Q0,-306 -44,-286L-34,-196H-66Z", GOLD)
    + [-58, -46, 46, 58].map((x) => line(`M${x * 0.94},-258L${x},-202`, 6, "#2c4a8a")).join("") + line("M-46,-302Q0,-322 46,-302", 7, "#2c4a8a")
    + `<circle cx="0" cy="-324" r="8" fill="${RED}" stroke="${INK}" stroke-width="4"/><rect x="-7" y="-226" width="14" height="28" rx="5" fill="#2c4a8a" stroke="${INK}" stroke-width="4"/>` + face(-268, a);
};
export const spartan = (a: Act) => legs + body(RED)
  + at(a.hand[0], a.hand[1], line("M0,150V-162", 10, "#7a4b2a") + shape("M0,-200L-12,-156H12Z", "#c9ccd2", 5)) + arm(44, -196, a.hand)
  + `<circle cx="-62" cy="-158" r="58" fill="${GOLD}" stroke="${INK}" stroke-width="${W}"/><circle cx="-62" cy="-158" r="43" fill="none" stroke="${GOLD_DK}" stroke-width="6"/>` + shape("M-62,-187L-83,-139H-41Z", RED, 4)
  + head() + face(-262, a) + corinthian(0, -270, 50, W);

/** the logo's bronze helmet */
const corinthian = (cx: number, cy: number, r: number, sw: number) => {
  const p = (x: number, y: number) => `${(cx + x * r).toFixed(1)},${(cy + y * r).toFixed(1)}`;
  let o = shape(`M${p(-1.05, -0.55)}Q${p(-1, -1.95)} ${p(0, -2)}Q${p(1, -1.95)} ${p(1.05, -0.55)}Q${p(0.9, -1.15)} ${p(0, -1.15)}Q${p(-0.9, -1.15)} ${p(-1.05, -0.55)}Z`, RED, sw);
  for (let i = -3; i < 4; i++) o += line(`M${p(i * 0.26, -1.36 + Math.abs(i) * 0.05)}L${p(i * 0.3, -1.8 + Math.abs(i) * 0.12)}`, sw * 0.55, "#8f2427");
  o += shape(`M${p(-1.14, 0.7)}L${p(-1.14, -0.1)}Q${p(-1.14, -1.2)} ${p(0, -1.2)}Q${p(1.14, -1.2)} ${p(1.14, -0.1)}L${p(1.14, 0.7)}Q${p(1, 0.98)} ${p(0.6, 0.98)}L${p(0.64, 0.2)}Q${p(0.62, -0.16)} ${p(0.3, -0.18)}L${p(-0.3, -0.18)}Q${p(-0.62, -0.16)} ${p(-0.64, 0.2)}L${p(-0.6, 0.98)}Q${p(-1, 0.98)} ${p(-1.14, 0.7)}Z`, BRONZE, sw);
  o += shape(`M${p(-0.09, -0.18)}L${p(0.09, -0.18)}L${p(0.08, 0.26)}Q${p(0, 0.38)} ${p(-0.08, 0.26)}Z`, BRONZE, sw * 0.7);
  o += line(`M${p(-1.1, -0.34)}Q${p(0, -0.54)} ${p(1.1, -0.34)}`, sw * 0.9, BRONZE_DK) + line(`M${p(-0.82, -0.62)}Q${p(-0.55, -1)} ${p(-0.1, -1.04)}`, sw * 0.9, "#fff0c0", 'opacity=".8"');
  return o;
};

export const rays = (r: number, n: number, opacity: number) => {
  let d = ""; const step = (2 * Math.PI) / n;
  for (let i = 0; i < n; i += 2) d += `M0,0L${r * Math.cos(i * step)},${r * Math.sin(i * step)}L${r * Math.cos((i + 1) * step)},${r * Math.sin((i + 1) * step)}Z`;
  return `<path d="${d}" fill="#ffd76a" opacity="${opacity}"/>`;
};
export const meander = (x0: number, x1: number, y: number, u: number, sw: number) => {
  let d = "";
  for (let x = x0; x <= x1; x += 4 * u) d += `M${x},${y}V${y - 3 * u}H${x + 3 * u}V${y - u}H${x + u}V${y - 2 * u}H${x + 2 * u}M${x + 3 * u},${y}H${x + 4 * u}`;
  return `<path d="${d}" fill="none" stroke="${GOLD}" stroke-width="${sw}" stroke-linecap="square" opacity=".7"/>`;
};
/** hourglass centred on (0,0), height 92 */
export const hourglass = (() => {
  const h = 92, w = h * 0.62, sw = 5, t = -h / 2, b = h / 2;
  return `<path d="M${-w * 0.38},${t + h * 0.1}Q${-w * 0.38},${-h * 0.06} ${-w * 0.06},0Q${-w * 0.38},${h * 0.06} ${-w * 0.38},${b - h * 0.1}H${w * 0.38}Q${w * 0.38},${h * 0.06} ${w * 0.06},0Q${w * 0.38},${-h * 0.06} ${w * 0.38},${t + h * 0.1}Z" fill="#dff1ff" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>`
    + `<path d="M${-w * 0.26},${-h * 0.16}Q0,${-h * 0.12} ${w * 0.26},${-h * 0.16}Q${w * 0.1},${-h * 0.04} 0,0Q${-w * 0.1},${-h * 0.04} ${-w * 0.26},${-h * 0.16}Z" fill="${GOLD}"/><path d="M${-w * 0.33},${b - h * 0.11}Q0,${b - h * 0.32} ${w * 0.33},${b - h * 0.11}Z" fill="${GOLD}"/>`
    + `<path d="M0,0V${b - h * 0.2}" stroke="${GOLD}" stroke-width="2.5"/>`
    + [t, b - h * 0.11].map((y) => `<rect x="${-w / 2}" y="${y}" width="${w}" height="${h * 0.11}" rx="3" fill="#7a4b2a" stroke="${INK}" stroke-width="${sw}"/>`).join("");
})();
/** thumbs-up and bell, about 120 units tall, centred on (0,0) */
export const thumb = shape("M-18,-6L6,-58Q26,-62 26,-38L20,-14H48Q62,-12 60,4L52,42Q48,54 34,54H-18Z", CREAM, 8) + `<rect x="-58" y="-10" width="34" height="68" rx="9" fill="${CREAM}" stroke="${INK}" stroke-width="8"/>`;
export const bell = line("M0,-56V-44", 12) + `<circle cx="0" cy="38" r="13" fill="${GOLD_DK}" stroke="${INK}" stroke-width="7"/>` + shape("M-46,30Q-34,16 -34,-10Q-34,-46 0,-46Q34,-46 34,-10Q34,16 46,30Z", GOLD, 8) + line("M-18,-12Q-16,-30 -4,-33", 6, "#fff0c0");
export const star = (r: number) => "M" + Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? r * 0.45 : r, t = (i * Math.PI) / 5 - Math.PI / 2; return `${(q * Math.cos(t)).toFixed(1)},${(q * Math.sin(t)).toFixed(1)}`; }).join("L") + "Z";

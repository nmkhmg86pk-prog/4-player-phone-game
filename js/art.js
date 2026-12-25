// Drawings for Who Took the Pie? Each function returns SVG markup.
const INK = '#43304f';
const HAT = '#4b86c6', BOOT = '#e4605c', SCARF = '#4fa57b';

const FUR = {
  rabbit: ['#fff4ea', '#f6bfc4'],
  duck: ['#ffd766', '#f59a4a'],
  badger: ['#a3a6bd', '#ffffff'],
  hedgehog: ['#f7dcc0', '#a97c62'],
};

// kind, then what they wear {hat, boots, scarf}, then {pie, happy}
function animal(kind, wear = {}, opt = {}) {
  const [fur, alt] = FUR[kind];
  const s = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
  let o = '';
  // behind the body
  if (kind === 'rabbit') for (const x of [72, 128]) {
    const t = x < 100 ? -9 : 9;
    o += `<g transform="rotate(${t} ${x} 60)"><ellipse cx="${x}" cy="22" rx="16" ry="46" fill="${fur}" ${s}/><ellipse cx="${x}" cy="24" rx="7" ry="32" fill="${alt}"/></g>`;
  }
  if (kind === 'hedgehog') {
    let d = '';
    for (let i = 0; i <= 36; i++) {
      const a = Math.PI * (0.78 + (i / 36) * 1.44), r = i % 2 ? 66 : 82;
      d += `${i ? 'L' : 'M'}${(100 + Math.cos(a) * r).toFixed(1)} ${(112 + Math.sin(a) * r).toFixed(1)}`;
    }
    o += `<path d="${d}Z" fill="${alt}" ${s}/><ellipse cx="100" cy="186" rx="62" ry="58" fill="${alt}" ${s}/>`;
  }
  if (kind === 'badger') for (const x of [60, 140]) o += `<circle cx="${x}" cy="64" r="15" fill="${fur}" ${s}/>`;
  if (kind === 'duck') o += `<path d="M98 54q-14-20 2-28q-2 12 12 10q-8 6-6 18" fill="${fur}" ${s}/>`;
  // feet or boots
  for (const x of [80, 120]) {
    const f = x < 100 ? -1 : 1;
    if (wear.boots) o += `<path d="M${x - 13} 218h26v22q${f > 0 ? 14 : 2} 2 ${f > 0 ? 14 : 2} 14h${f > 0 ? -40 : -42}q0-12 ${f > 0 ? 0 : 14}-14z" fill="${BOOT}" ${s}/><path d="M${x - 13} 227h26" ${s} fill="none"/>`;
    else o += `<ellipse cx="${x + f * 4}" cy="244" rx="19" ry="10" fill="${kind === 'duck' ? alt : fur}" ${s}/>`;
  }
  // body and arms
  const belly = { rabbit: '#ffffff', duck: '#ffe9a6', badger: '#e6e7f0', hedgehog: '#fdeedd' }[kind];
  o += `<ellipse cx="100" cy="188" rx="48" ry="48" fill="${fur}" ${s}/><ellipse cx="100" cy="196" rx="28" ry="32" fill="${belly}"/>`;
  if (opt.pie) o += `<g transform="translate(52 168) scale(.96)">${pieArt()}</g><ellipse cx="54" cy="200" rx="13" ry="11" fill="${fur}" ${s}/><ellipse cx="146" cy="200" rx="13" ry="11" fill="${fur}" ${s}/>`;
  else o += `<path d="M58 168q-22 14-17 36q14 4 22-14" fill="${fur}" ${s}/><path d="M142 168q22 14 17 36q-14 4-22-14" fill="${fur}" ${s}/>`;
  // head
  o += `<circle cx="100" cy="100" r="50" fill="${kind === 'badger' ? alt : fur}" ${s}/>`;
  if (kind === 'badger') o += `<path d="M66 64q14-12 22-12q4 30-4 72q-16-4-20-14q-6-26 2-46z" fill="#5b5670"/><path d="M134 64q-14-12-22-12q-4 30 4 72q16-4 20-14q6-26-2-46z" fill="#5b5670"/>`;
  if (kind === 'hedgehog') o += `<path d="M56 82l12-24 10 16 12-26 12 24 13-23 9 25 13-15 8 24q-44-22-89-1z" fill="${alt}" ${s}/>`;
  // face
  const eye = kind === 'badger' ? '#ffffff' : INK;
  if (opt.happy) for (const x of [80, 120]) o += `<path d="M${x - 8} 100q8-11 16 0" fill="none" stroke="${eye}" stroke-width="5" stroke-linecap="round"/>`;
  else for (const x of [80, 120]) o += `<circle cx="${x}" cy="98" r="6.5" fill="${eye}"/>${eye === INK ? `<circle cx="${x + 2}" cy="96" r="2.2" fill="#fff"/>` : ''}`;
  if (kind !== 'badger') for (const x of [66, 134]) o += `<ellipse cx="${x}" cy="114" rx="8" ry="5.5" fill="#f59a9a" opacity=".6"/>`;
  if (kind === 'duck') o += `<path d="M76 114q24-14 48 0q-4 16-24 16t-24-16z" fill="${alt}" ${s}/><path d="M80 116q20 6 40 0" fill="none" ${s}/>`;
  else o += `<ellipse cx="100" cy="112" rx="7.5" ry="5.5" fill="${kind === 'rabbit' ? '#ee8d98' : INK}"/><path d="M100 118v4m-10 2q5 6 10-2q5 8 10 2" fill="none" ${s}/>`;
  // scarf and hat sit on top
  if (wear.scarf) o += `<path d="M118 152l12 42 18-6-10-40z" fill="${SCARF}" ${s}/><path d="M56 138q44 24 88 0l3 17q-47 24-94 0z" fill="${SCARF}" ${s}/>`;
  if (wear.hat) o += hatShape(100, 62, s);
  return `<svg viewBox="8 -30 184 292" aria-hidden="true">${o}</svg>`;
}

function hatShape(x, y, s) {
  return `<g transform="translate(${x} ${y})"><path d="M-34 0q-2-46 16-46q18 8 36 0q18 0 16 46z" fill="${HAT}" ${s}/><path d="M-35-13q35 10 70 0v13h-70z" fill="#ffe08a" ${s}/><ellipse cx="0" cy="2" rx="56" ry="10" fill="${HAT}" ${s}/></g>`;
}

function pieArt() {
  const s = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
  return `<path d="M4 30h92l-12 26q-34 8-68 0z" fill="#c9d4e6" ${s}/><path d="M2 30q4-30 48-30t48 30q-6 10-14 0-8 10-17 0-8 10-17 0-8 10-17 0-8 10-17 0-8 10-14 0z" fill="#f0b566" ${s}/><path d="M34 14l6 8M50 10v10M66 14l-6 8" ${s} fill="none"/>`;
}
const pie = () => `<svg viewBox="-3 -5 106 68" aria-hidden="true">${pieArt()}</svg>`;

// a paint roller with a stripe of paint
const roller = () => `<svg viewBox="0 0 120 100" aria-hidden="true"><path d="M6 60h66v26q-6 8-12 0-7 12-14 0-7 9-14 0-7 7-13 0-7 5-13 0z" fill="#f58ea2"/><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M76 34h20v24H62v10" fill="none"/><rect x="4" y="16" width="72" height="36" rx="10" fill="#f58ea2"/><rect x="54" y="66" width="16" height="30" rx="6" fill="#7ea9ef"/></g><path d="M16 28h40" stroke="#fbb3c0" stroke-width="6" stroke-linecap="round"/></svg>`;

// a checkered finishing flag
const flag = () => `<svg viewBox="0 0 120 100" aria-hidden="true"><path d="M26 12q24-12 44 0t40 0v50q-20 12-40 0t-44 0z" fill="#ffffff"/>${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${26 + (i % 3) * 28 + (i > 2 ? 14 : 0)} ${i > 2 ? 37 : 10}h14v25h-14z" fill="${INK}"/>`).join('')}<g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M26 12q24-12 44 0t40 0v50q-20 12-40 0t-44 0z" fill="none"/><path d="M26 8v86"/></g></svg>`;

// a folded map with a pin
const mapPin = () => `<svg viewBox="0 0 120 100" aria-hidden="true"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M10 36l32-10 36 10 32-10v58l-32 10-36-10-32 10z" fill="#cfe8c4"/><path d="M42 26v58M78 36v58" fill="none"/><path d="M60 72q-22-24-22-42a22 22 0 0 1 44 0q0 18-22 42z" fill="#e4605c"/><circle cx="60" cy="30" r="8" fill="#ffffff"/></g></svg>`;

// one item for a clue; has=false draws it struck out
function item(kind, has = true) {
  const s = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
  const art = {
    hat: `<g transform="translate(0 14)">${hatShape(60, 60, s)}</g>`,
    boots: [18, 64].map(x => `<path d="M${x} 24h26v42q16 2 16 22h-42z" fill="${BOOT}" ${s}/><path d="M${x} 36h26" ${s}/>`).join(''),
    scarf: `<path d="M70 48l14 50 22-6-14-46z" fill="${SCARF}" ${s}/><path d="M12 26q48 28 96 0l3 22q-51 28-102 0z" fill="${SCARF}" ${s}/>`,
  }[kind];
  return `<svg viewBox="0 0 120 108" aria-hidden="true"><g${has ? '' : ' opacity=".42"'}>${art}</g>${has ? '' : `<path d="M16 96L104 14" stroke="#fff" stroke-width="17" stroke-linecap="round"/><path d="M16 96L104 14" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>`}</svg>`;
}

function place(kind) {
  const s = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
  const flower = (x, y, c) => `<path d="M${x} ${y}V92" ${s}/>${[0, 72, 144, 216, 288].map(a => `<circle cx="${x + Math.sin(a * Math.PI / 180) * 11}" cy="${y - Math.cos(a * Math.PI / 180) * 11}" r="9" fill="${c}" stroke="${INK}" stroke-width="3"/>`).join('')}<circle cx="${x}" cy="${y}" r="7" fill="#ffd766"/>`;
  return `<svg viewBox="0 0 120 104" aria-hidden="true">${{
    garden: flower(28, 46, '#f6a5b0') + flower(62, 30, '#c9b3ee') + flower(94, 50, '#f6a5b0') + `<path d="M8 94h104" ${s}/>`,
    pond: `<ellipse cx="60" cy="66" rx="54" ry="30" fill="#8fd0ea" ${s}/><path d="M28 62q8-7 16 0t16 0M58 80q8-7 16 0t16 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M94 60V14M104 62V26" ${s}/><rect x="88" y="8" width="12" height="24" rx="6" fill="#a97c62" ${s}/>`,
    library: `<g ${s}><rect x="10" y="22" width="22" height="72" rx="3" fill="#e4605c"/><rect x="32" y="12" width="20" height="82" rx="3" fill="#ffd766"/><rect x="52" y="28" width="24" height="66" rx="3" fill="#4fa57b"/><rect x="82" y="22" width="20" height="72" rx="3" fill="#4b86c6" transform="rotate(-10 92 94)"/></g>`,
  }[kind]}</svg>`;
}

function snack(kind) {
  const s = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${{
    apple: `<path d="M50 34q-34-16-36 18 4 38 28 38 8-4 16 0 24 0 28-38-2-34-36-18z" fill="#e4605c" ${s}/><path d="M50 34q0-14 10-20" fill="none" ${s}/>`,
    cookie: `<circle cx="50" cy="52" r="38" fill="#e6b071" ${s}/>${[[36, 40], [62, 36], [54, 60], [32, 66], [72, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.5" fill="#6d4a3a"/>`).join('')}`,
    cheese: `<path d="M10 62L82 22q10 14 8 40v24H10z" fill="#ffd766" ${s}/><path d="M10 62h80" ${s}/><circle cx="36" cy="74" r="6" fill="#efb53d"/><circle cx="66" cy="50" r="5" fill="#efb53d"/>`,
  }[kind]}</svg>`;
}

// round timer drawn as a pie; left is the share of time remaining
function pieTimer(left, label) {
  const a = 2 * Math.PI * left, x = 60 - Math.sin(a) * 44, y = 60 - Math.cos(a) * 44;
  return `<svg viewBox="0 0 120 120" role="img" aria-label="${label} left"><circle cx="60" cy="60" r="56" fill="#c9d4e6" stroke="${INK}" stroke-width="4"/><circle cx="60" cy="60" r="46" fill="#fff8ea"/><path d="M60 60V16A44 44 0 ${left > .5 ? 1 : 0} 0 ${x.toFixed(1)} ${y.toFixed(1)}Z" fill="#f0b566" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="60" cy="60" r="27" fill="#fff8ea" stroke="${INK}" stroke-width="3"/><text x="60" y="69" text-anchor="middle" font-size="26" font-weight="800" fill="${INK}">${label}</text></svg>`;
}

// village backdrop. c = {sky, far, mid, near, night}
function village(c) {
  const house = (x, y, k, wall, roof) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="0" y="0" width="120" height="100" fill="${wall}"/><path d="M-16 6L60-62 136 6z" fill="${roof}"/><rect x="88" y="-62" width="18" height="42" fill="${roof}"/><path d="M44 100V60a16 16 0 0 1 32 0v40z" fill="#8d6a72"/><g fill="${c.night ? '#ffe08a' : '#fff8ea'}"><rect x="12" y="28" width="24" height="24" rx="4"/><rect x="84" y="28" width="24" height="24" rx="4"/></g></g>`;
  const tree = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-8" y="0" width="16" height="50" fill="#8d6a72"/><circle cx="0" cy="-20" r="44" fill="${c.tree}"/><circle cx="-26" cy="4" r="28" fill="${c.tree}"/><circle cx="26" cy="4" r="28" fill="${c.tree}"/></g>`;
  const stars = c.night ? Array.from({ length: 26 }, (_, i) => `<circle cx="${(i * i * 211 + i * 67) % 1600}" cy="${20 + (i * i * i * 37 + i * 91) % 340}" r="${2 + i % 3}" fill="#fff8ea"/>`).join('') : '';
  const cloud = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="#fff" opacity="${c.night ? .22 : .85}"><circle r="38"/><circle cx="46" cy="-14" r="48"/><circle cx="98" cy="2" r="36"/><rect x="-6" y="2" width="110" height="36" rx="18"/></g>`;
  return `<svg class="bg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="1600" height="900" fill="${c.sky}"/>${stars}<circle cx="800" cy="372" r="74" fill="#fff1bf"/>${cloud(560, 330, .7)}${cloud(930, 345, .6)}<ellipse cx="380" cy="840" rx="800" ry="400" fill="${c.far}"/><ellipse cx="1300" cy="860" rx="720" ry="380" fill="${c.mid}"/>${tree(90, 440, 1)}${house(230, 400, 1, '#fdf0dc', '#e79a92')}${tree(440, 460, .8)}${house(1080, 430, .95, '#fbe3e4', '#8fb3d9')}${house(1290, 420, 1.1, '#fff3cf', '#b79ddb')}${tree(1520, 470, 1.1)}${tree(1010, 490, .7)}<ellipse cx="800" cy="1010" rx="1240" ry="420" fill="${c.near}"/></svg>`;
}

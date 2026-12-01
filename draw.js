// 感應垃圾桶：伺服馬達安裝示意圖（所有位置由尺寸計算，不是手繪）
// 單位：公釐（mm）。SG90 尺寸：長 22.8、寬 12.2、高 22.5；軸距一端約 5.9。
const G = {
  D: 100,        // 盒子前後深度
  H: 80,         // 盒子高度
  W: 120,        // 盒子左右寬度
  shaftDown: 14, // 馬達軸在盒口下方幾 mm
  wall: 2,
  body: { len: 22.8, wid: 12.2, hgt: 22.5, shaftFromEnd: 5.9, tab: 4.7 },
  horn: 16,      // 舵臂長
  stick: 38,     // 推桿（冰棒棍）從軸心算起的長度
  stickW: 9,
  lidT: 2.5,
};
const C = {
  box: '#e6c79c', boxDark: '#c9a271', boxLine: '#8a6a43', lid: '#d9b382',
  servo: '#3f7fd6', servoDark: '#2b5ea8', horn: '#ffffff', stick: '#f2d48f', stickLine: '#b08a3e',
  red: '#e03b3b', green: '#1f9d55', ink: '#2c3e50', hinge: '#e03b3b', shaft: '#f5f5f5',
};
const rad = d => d * Math.PI / 180;

// ---------- 側視圖（從盒子側面看，馬達軸朝向你）----------
// 座標：原點＝蓋子摺線（後牆頂），x 往前（右）、y 往上。
function stickPoly(phi, sx, sy, len = G.stick, w = G.stickW, start = -4) {
  const ux = Math.cos(rad(phi)), uy = Math.sin(rad(phi)), nx = -uy, ny = ux;
  const a = start, b = len, h = w / 2;
  return [[a, -h], [b, -h], [b, h], [a, h]].map(([t, s]) => [sx + ux * t + nx * s, sy + uy * t + ny * s]);
}
function lidAngle(phi, opt = {}) {
  if (opt.noStick) return 0;
  const sx = G.wall + G.body.wid / 2, sy = -G.shaftDown;
  const P = stickPoly(phi, sx, sy, opt.len || G.stick);
  let best = 0;
  // 沿推桿四邊取樣，找出把蓋子頂最高的點
  for (let i = 0; i < 4; i++) {
    const p = P[i], q = P[(i + 1) % 4];
    for (let k = 0; k <= 20; k++) {
      const x = p[0] + (q[0] - p[0]) * k / 20, y = p[1] + (q[1] - p[1]) * k / 20;
      if (x > 0.5) best = Math.max(best, Math.atan2(y, x) * 180 / Math.PI);
    }
  }
  return Math.max(0, best);
}

function sideView(o = {}) {
  // o: phi（推桿角度，0＝平躺朝前，90＝立起）、shaftMark、noStick、noHorn、lid、labels、wrong、scale、ox、oy
  const k = o.scale || 4.2, ox = o.ox ?? 380, oy = o.oy ?? 250;
  const X = x => ox + x * k, Y = y => oy - y * k;
  const pts = a => a.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(' ');
  const phi = o.phi ?? 0;
  let s = '';
  // 盒子（剖面）
  s += `<rect x="${X(-G.wall)}" y="${Y(0)}" width="${(G.D + G.wall) * k}" height="${G.H * k}" fill="#fbf3e6"/>`;
  s += `<rect x="${X(-G.wall)}" y="${Y(0)}" width="${G.wall * k}" height="${G.H * k}" fill="${C.boxDark}"/>`;
  s += `<rect x="${X(G.D - G.wall)}" y="${Y(0)}" width="${G.wall * k}" height="${G.H * k}" fill="${C.boxDark}"/>`;
  s += `<rect x="${X(-G.wall)}" y="${Y(-G.H)}" width="${(G.D + G.wall) * k}" height="${G.wall * k}" fill="${C.boxDark}"/>`;
  // 超音波（前面）
  if (o.sensor !== false) {
    s += `<rect x="${X(G.D)}" y="${Y(-14)}" width="${5 * k}" height="${22 * k}" rx="4" fill="#2f8f9d"/>`;
    s += `<text x="${X(G.D + 8)}" y="${Y(-25)}" font-size="22" fill="${C.ink}">超音波</text>`;
  }
  // 馬達
  const b = G.body, sx = G.wall + b.wid / 2, sy = -G.shaftDown;
  if (o.servo !== false) {
    const top = sy + b.shaftFromEnd, bot = top - b.len;
    const sv = o.servoStyle || '';
    s += `<g ${sv}>`;
    s += `<polygon points="${pts([[G.wall, top + b.tab], [G.wall + b.wid, top + b.tab], [G.wall + b.wid, bot - b.tab], [G.wall, bot - b.tab]])}" fill="${C.servoDark}" opacity=".85"/>`;
    s += `<polygon points="${pts([[G.wall, top], [G.wall + b.wid, top], [G.wall + b.wid, bot], [G.wall, bot]])}" fill="${C.servo}" stroke="${C.servoDark}" stroke-width="2"/>`;
    s += `<path d="M${X(sx)},${Y(bot)} C${X(sx)},${Y(bot - 12)} ${X(sx + 20)},${Y(bot - 10)} ${X(sx + 24)},${Y(-G.H + 6)}" stroke="#a0522d" stroke-width="5" fill="none"/>`;
    s += `<circle cx="${X(sx)}" cy="${Y(sy)}" r="${5.8 * k}" fill="${C.servoDark}"/>`;
    s += `</g>`;
  }
  // 舵臂＋推桿
  if (!o.noStick && o.servo !== false) {
    const st = o.stickStyle || '';
    s += `<g ${st}><polygon points="${pts(stickPoly(phi, sx, sy, o.len || G.stick))}" fill="${C.stick}" stroke="${C.stickLine}" stroke-width="2"/>`;
    s += `<polygon points="${pts(stickPoly(phi, sx, sy, G.horn, 5.5, -3.5))}" fill="${C.horn}" stroke="#999" stroke-width="2"/></g>`;
  }
  if (o.servo !== false) {
    s += `<circle cx="${X(sx)}" cy="${Y(sy)}" r="${2.4 * k}" fill="${C.shaft}" stroke="#777" stroke-width="2"/>`;
    if (o.shaftMark !== undefined) {
      const m = o.shaftMark, mx = X(sx + Math.cos(rad(m)) * 2.4), my = Y(sy + Math.sin(rad(m)) * 2.4);
      s += `<line x1="${X(sx)}" y1="${Y(sy)}" x2="${mx}" y2="${my}" stroke="${C.red}" stroke-width="5" stroke-linecap="round"/>`;
    }
  }
  // 蓋子
  const th = o.lidAngle ?? lidAngle(phi, o);
  if (o.lid !== false) {
    const L = G.D + 3, t = G.lidT;
    const c = Math.cos(rad(th)), si = Math.sin(rad(th));
    const lid = [[0, 0], [L * c, L * si], [L * c - t * si, L * si + t * c], [-t * si, t * c]];
    s += `<polygon points="${pts(lid)}" fill="${C.lid}" stroke="${C.boxLine}" stroke-width="2"/>`;
    s += `<circle cx="${X(0)}" cy="${Y(0)}" r="7" fill="${C.hinge}"/>`;
  }
  // 標註
  for (const l of o.labels || []) s += l(X, Y, { sx, sy, phi, th });
  return { svg: s, X, Y, sx, sy, th };
}

// ---------- 剖面立體圖（把前面那片剪掉，看裡面）----------
function isoView(o = {}) {
  const k = o.scale || 3.4, ox = o.ox ?? 300, oy = o.oy ?? 520;
  const al = rad(o.yaw ?? 48), be = rad(o.pitch ?? 24);
  // 從右前上方看；x：左右、y：上下、z：前(0)→後(D)
  const P = (x, y, z) => { const d = z * Math.cos(al) - x * Math.sin(al);
    return [ox + (x * Math.cos(al) + z * Math.sin(al)) * k, oy - (y * Math.cos(be) + d * Math.sin(be)) * k]; };
  const poly = (arr, fill, stroke = C.boxLine, extra = '') =>
    `<polygon points="${arr.map(p => P(...p).map(v => v.toFixed(1)).join(',')).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="2" ${extra}/>`;
  const { W, H, D } = G, b = G.body;
  const phi = o.phi ?? 0, th = lidAngle(phi);
  let s = '';
  s += poly([[0, 0, 0], [W, 0, 0], [W, 0, D], [0, 0, D]], '#f1dfc3');           // 底
  s += poly([[0, 0, D], [W, 0, D], [W, H, D], [0, H, D]], C.box);              // 後牆內側
  s += poly([[0, 0, 0], [0, 0, D], [0, H, D], [0, H, 0]], '#ecd3ad');          // 左牆內側
  // 馬達：貼後牆、靠左，軸朝右（往盒子中間）
  const x0 = 14, x1 = x0 + b.hgt, ys = H - G.shaftDown, zs = D - b.wid / 2;
  const yt = ys + b.shaftFromEnd, yb = yt - b.len, z0 = D - b.wid, z1 = D;
  s += poly([[x0, yb, z0], [x1, yb, z0], [x1, yt, z0], [x0, yt, z0]], C.servo, C.servoDark);       // 正面
  s += poly([[x0, yt, z0], [x1, yt, z0], [x1, yt, z1], [x0, yt, z1]], '#6fa3ea', C.servoDark);     // 上面
  s += poly([[x1, yb, z0], [x1, yb, z1], [x1, yt, z1], [x1, yt, z0]], C.servoDark, C.servoDark);   // 右面（軸在這面）
  s += poly([[x1, yt + G.body.tab, z0], [x1, yt + G.body.tab, z1], [x1, yt, z1], [x1, yt, z0]], C.servoDark, C.servoDark);
  // 推桿（在 x = x1+5 的平面上轉動）
  const xp = x1 + 5, ux = Math.cos(rad(phi)), uy = Math.sin(rad(phi));
  const st = (a, bb, w) => [[a, -w / 2], [bb, -w / 2], [bb, w / 2], [a, w / 2]].map(([t, n]) => [xp, ys + uy * t + ux * n, zs - ux * t + uy * n]);
  // 軸
  const [ax, ay] = P(x1, ys, zs), [bx, by] = P(xp, ys, zs);
  s += `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="#ddd" stroke-width="7"/>`;
  s += poly(st(-4, G.stick, G.stickW), C.stick, C.stickLine);
  s += poly(st(-3.5, G.horn, 5.5).map(([x, y, z]) => [x + 1, y, z]), C.horn, '#999');
  // 摺線與馬達軸的延長線（兩條要平行）
  if (o.axisLines) {
    const [h1x, h1y] = P(-8, H, D), [h2x, h2y] = P(W + 12, H, D);
    s += `<line x1="${h1x}" y1="${h1y}" x2="${h2x}" y2="${h2y}" stroke="${C.hinge}" stroke-width="5" stroke-dasharray="12 8"/>`;
    const [a1x, a1y] = P(-8, ys, zs), [a2x, a2y] = P(W + 12, ys, zs);
    s += `<line x1="${a1x}" y1="${a1y}" x2="${a2x}" y2="${a2y}" stroke="${C.servoDark}" stroke-width="4" stroke-dasharray="4 7"/>`;
  }
  // 右牆只畫外框（假裝透明）
  s += `<polyline points="${[[W, 0, 0], [W, H, 0], [W, H, D], [W, 0, D]].map(p => P(...p).join(',')).join(' ')}" fill="none" stroke="${C.boxLine}" stroke-width="2" stroke-dasharray="6 5"/>`;
  // 被剪掉的前牆
  s += `<polyline points="${[[0, H, 0], [W, H, 0]].map(p => P(...p).join(',')).join(' ')}" fill="none" stroke="${C.boxLine}" stroke-width="2" stroke-dasharray="6 5"/>`;
  // 蓋子（半透明）
  const hingeLine = () => { const [a1, b1] = P(0, H, D), [a2, b2] = P(W, H, D); return `<line x1="${a1}" y1="${b1}" x2="${a2}" y2="${b2}" stroke="${C.hinge}" stroke-width="6"/>`; };
  if (o.lid === false) { s += hingeLine(); for (const l of o.labels || []) s += l(P, { x0, x1, ys, zs, xp }); return s; }
  const L = D + 3, cth = Math.cos(rad(th)), sth = Math.sin(rad(th));
  const lp = sv => [H + sv * sth, D - sv * cth];
  const [ya, za] = lp(0), [yb2, zb] = lp(L);
  s += poly([[0, ya, za], [W, ya, za], [W, yb2, zb], [0, yb2, zb]], C.lid, C.boxLine, `fill-opacity="${o.lidOpacity ?? 0.55}"`);
  const [hx1, hy1] = P(0, H, D), [hx2, hy2] = P(W, H, D);
  s += `<line x1="${hx1}" y1="${hy1}" x2="${hx2}" y2="${hy2}" stroke="${C.hinge}" stroke-width="6"/>`;
  for (const l of o.labels || []) s += l(P, { x0, x1, ys, zs, xp });
  return s;
}

// ---------- Qblock 積木（照老師講義的寫法）----------
function textW(t, fs) { let w = 0; for (const ch of t) w += /[\x00-\x7f]/.test(ch) ? fs * 0.58 : fs; return w; }
function block(x, y, parts, color, fs = 24) {
  // parts: 字串或 {v:'0'}（白色圓框數值）或 {d:'D5 (PWM)'}（下拉）
  let cx = x + 14, inner = '';
  for (const p of parts) {
    if (typeof p === 'string') { inner += `<text x="${cx}" y="${y + fs * 1.25}" font-size="${fs}" fill="#fff">${p}</text>`; cx += textW(p, fs) + 8; }
    else if (p.v !== undefined) { const w = textW(p.v, fs) + 22; inner += `<rect x="${cx}" y="${y + 7}" width="${w}" height="${fs * 1.35}" rx="${fs * 0.67}" fill="${p.hl ? '#fff3a0' : '#fff'}" stroke="${p.hl ? C.red : 'none'}" stroke-width="3"/><text x="${cx + 11}" y="${y + fs * 1.25}" font-size="${fs}" fill="#333" font-weight="700">${p.v}</text>`; cx += w + 8; }
    else if (p.d !== undefined) { const w = textW(p.d + ' ▾', fs) + 18; inner += `<rect x="${cx}" y="${y + 6}" width="${w}" height="${fs * 1.4}" rx="6" fill="rgba(0,0,0,.18)"/><text x="${cx + 9}" y="${y + fs * 1.25}" font-size="${fs}" fill="#fff">${p.d} ▾</text>`; cx += w + 8; }
  }
  return { svg: `<rect x="${x}" y="${y}" width="${cx - x + 6}" height="${fs * 1.75}" rx="6" fill="${color}"/>` + inner, w: cx - x + 6, h: fs * 1.75 };
}
const BC = { hat: '#2bb5a7', servo: '#1fa9a0', ctrl: '#f6a623', vari: '#f08a24' };
function servoBlock(x, y, deg, hl, fs) { return block(x, y, ['設定腳位', { d: 'D5 (PWM)' }, '的伺服馬達角度為', { v: String(deg), hl }], BC.servo, fs); }

if (typeof module !== 'undefined') module.exports = { G, C, sideView, isoView, lidAngle, block, servoBlock, BC };

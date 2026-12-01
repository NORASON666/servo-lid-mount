// 影片與網頁共用的場景（每段：標題、旁白、畫面）
const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const T = (x, y, txt, o = {}) => `<text x="${x}" y="${y}" font-size="${o.fs || 28}" font-weight="${o.fw || 800}" fill="${o.fill || C.ink}" text-anchor="${o.anchor || 'start'}">${txt}</text>`;
const tag = (x, y, txt, color, fs = 26) => { const w = textW(txt, fs) + 28; return `<rect x="${x}" y="${y - fs - 6}" width="${w}" height="${fs + 18}" rx="12" fill="${color}"/>${T(x + 14, y + 2, txt, { fs, fill: '#fff' })}`; };
const arrow = (x1, y1, x2, y2, color = C.ink) => { const a = Math.atan2(y2 - y1, x2 - x1), h = 14;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="4"/><polygon points="${x2},${y2} ${x2 - h * Math.cos(a - .45)},${y2 - h * Math.sin(a - .45)} ${x2 - h * Math.cos(a + .45)},${y2 - h * Math.sin(a + .45)}" fill="${color}"/>`; };
function withG(patch, fn) { const old = {}; for (const k in patch) { old[k] = G[k]; G[k] = patch[k]; } try { return fn(); } finally { Object.assign(G, old); } }
// 老師程式的分段開合：重複 9 次，每次 +10 度，等待 0.1 秒
function stagedPhi(t) {
  if (t < 0.6) return 0;
  if (t < 0.6 + 0.9) return Math.min(90, Math.floor((t - 0.6) / 0.1 + 1) * 10);
  if (t < 1.5 + 2.2) return 90;                       // 「等待 5 秒」（影片中縮短）
  if (t < 3.7 + 0.9) return Math.max(0, 90 - Math.floor((t - 3.7) / 0.1 + 1) * 10);
  return 0;
}
const cycle = (t, per) => { const u = (t % per) / per; return u < .15 ? 0 : u < .45 ? ease((u - .15) / .3) * 90 : u < .7 ? 90 : u < .95 ? 90 * (1 - ease((u - .7) / .25)) : 0; };

const SCENES = [
  { title: '感應垃圾桶：馬達裝哪裡？怎麼推開蓋子？',
    say: '感應垃圾桶的馬達，要裝在哪裡？又要怎麼把蓋子推開？我們一步一步來。',
    draw: t => isoView({ phi: cycle(t, 4), ox: 380, oy: 560, scale: 2.9 }) },

  { title: '先看程式：0 度＝關，90 度＝開',
    say: '先看老師的程式。一開始，設定腳位 D5 的伺服馬達角度為 0，這是蓋子關好的位置。有人靠近時，角度轉到 90，蓋子打開。所以要記住：0 度是關，90 度是開。',
    draw: t => {
      const open = t > 7.5 && (t < 13 || (t % 4) > 2), phi = open ? 90 : 0;
      let s = block(40, 120, ['開始Arduino程式碼'], BC.hat, 24).svg;
      s += servoBlock(40, 168, 0, !open, 24).svg;
      s += T(40, 270, '⋯⋯（有人靠近時）', { fs: 24, fw: 500, fill: '#777' });
      s += servoBlock(40, 300, 90, open, 24).svg;
      s += tag(60, 420, '0 度 ＝ 蓋子關', open ? '#aaa' : C.green, 30);
      s += tag(60, 490, '90 度 ＝ 蓋子開', open ? C.green : '#aaa', 30);
      s += sideView({ phi, ox: 760, oy: 300, scale: 3.6 }).svg;
      return s;
    } },

  { title: '步驟 1　插上電，馬達自己回到 0 度',
    say: '程式燒錄到 Quno 之後，只要一插上電，第一塊積木就會先執行，馬達軸自己轉到 0 度。所以要先插電，等馬達轉好，再裝舵臂。千萬不要用手去轉馬達軸。',
    draw: t => {
      const m = lerp(150, 0, ease((t - 1.2) / 1.2));
      let s = block(40, 110, ['開始Arduino程式碼'], BC.hat, 22).svg + servoBlock(40, 154, 0, t > 1.2, 22).svg;
      s += tag(40, 290, t > 1.2 ? '⚡ 插上電了' : '還沒插電', t > 1.2 ? C.green : '#999', 30);
      s += T(40, 360, '紅線 ＝ 馬達軸的方向', { fs: 26, fw: 600 });
      s += T(40, 400, '（真的馬達上看不到，這裡畫出來）', { fs: 22, fw: 500, fill: '#777' });
      s += sideView({ noStick: true, lid: false, sensor: false, shaftMark: m, ox: 640, oy: 140, scale: 10 }).svg;
      if (t > 2.6) s += tag(760, 470, '到 0 度了：朝前、平平的', C.green, 28);
      s += tag(40, 560, '✋ 不要用手轉馬達軸', C.red, 30);
      return s;
    } },

  { title: '步驟 2　做推桿：舵臂＋冰棒棍',
    say: '接著做推桿。冰棒棍剪一段，大約 4 公分，用熱熔膠黏在單邊舵臂上。只有舵臂太短，推不開蓋子，加長才推得動。',
    draw: t => {
      const k = 12, ox = 360, oy = 300, X = x => ox + x * k, Y = y => oy - y * k;
      const slide = lerp(60, 0, ease((t - 1) / 1.5));
      const pts = a => a.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ');
      let s = `<polygon points="${pts(stickPoly(0, slide, 0, G.stick, G.stickW))}" fill="${C.stick}" stroke="${C.stickLine}" stroke-width="3"/>`;
      s += `<polygon points="${pts(stickPoly(0, 0, 0, G.horn, 5.5, -3.5))}" fill="#fff" stroke="#999" stroke-width="3"/>`;
      s += `<circle cx="${X(0)}" cy="${Y(0)}" r="${2.4 * k}" fill="#eee" stroke="#777" stroke-width="3"/>`;
      s += T(X(0) - 40, Y(0) + 110, '舵臂（白色）', { fs: 28 });
      s += T(X(G.stick) - 40, Y(0) - 70, '冰棒棍 約 4 公分', { fs: 28, anchor: 'end' });
      if (t > 2.6) s += T(X(8), Y(0) + 160, '🔥 熱熔膠黏這一段（重疊的地方）', { fs: 26, fill: C.red });
      return s;
    } },

  { title: '步驟 3　馬達裝在哪裡？',
    say: '馬達要裝在哪裡？答案是：後面那面牆的內側，靠近蓋子的摺線。馬達側躺，讓馬達軸朝左或朝右，和蓋子的摺線平行。',
    draw: t => {
      const lab = (P, q) => {
        const [hx, hy] = P(60, G.H, G.D), [sx, sy] = P(q.x0 + 10, q.ys - 10, G.D - 6), [ax, ay] = P(q.xp + 10, q.ys, q.zs);
        return arrow(hx + 120, hy - 110, hx + 10, hy - 6, C.hinge) + T(hx + 125, hy - 115, '蓋子的摺線', { fs: 28, fill: C.hinge })
          + arrow(sx - 150, sy + 120, sx - 8, sy + 10, C.servoDark) + T(sx - 330, sy + 150, '馬達：貼後牆內側', { fs: 28, fill: C.servoDark })
          + (t > 3 ? T(ax + 280, ay + 70, '藍虛線＝馬達軸', { fs: 26, fill: C.servoDark }) + T(ax + 280, ay + 108, '紅線＝摺線　→ 兩條平行', { fs: 26, fill: C.hinge }) : '');
      };
      return isoView({ phi: 0, lid: false, axisLines: t > 3, ox: 300, oy: 610, scale: 3.9, labels: [lab] })
        + T(40, 130, '（前面和右邊的牆剪開來看）', { fs: 22, fw: 500, fill: '#777' });
    } },

  { title: '步驟 3　從側面看',
    say: '從側面看：紅點是蓋子的摺線，馬達軸在它下面大約一點五公分。0 度的時候，推桿平躺，指向前面的超音波，而且和蓋子之間要留一點空隙，不能頂到蓋子。',
    draw: t => {
      const lab = (X, Y, q) => {
        let s = '';
        s += `<line x1="${X(-14)}" y1="${Y(0)}" x2="${X(-14)}" y2="${Y(q.sy)}" stroke="${C.ink}" stroke-width="3"/>`;
        s += `<line x1="${X(-17)}" y1="${Y(0)}" x2="${X(-11)}" y2="${Y(0)}" stroke="${C.ink}" stroke-width="3"/><line x1="${X(-17)}" y1="${Y(q.sy)}" x2="${X(-11)}" y2="${Y(q.sy)}" stroke="${C.ink}" stroke-width="3"/>`;
        s += T(X(-18), Y(q.sy / 2) + 10, '約 1.5 公分', { fs: 26, anchor: 'end' });
        s += T(X(-4), Y(0) - 22, '摺線', { fs: 26, fill: C.hinge, anchor: 'end' });
        if (t > 3.5) s += arrow(X(62), Y(-20), X(38), Y(-5), C.green) + T(X(45), Y(-24), '留空隙，不頂蓋子', { fs: 26, fill: C.green });
        if (t > 2) s += arrow(X(30), Y(-35), X(G.stick + 8), Y(-35), C.servoDark) + T(X(20), Y(-45), '0 度：推桿平躺朝前', { fs: 26, fill: C.servoDark });
        return s;
      };
      return sideView({ phi: 0, ox: 420, oy: 200, scale: 4.6, labels: [lab] }).svg;
    } },

  { title: '步驟 4　套舵臂（馬達要在 0 度）',
    say: '確認馬達在 0 度，把推桿套到馬達軸上，讓它平平的躺著，指向前面。對不準的話，拔起來，換一個齒再套，寧可稍微低一點，不要翹起來。最後鎖上小螺絲。',
    draw: t => {
      const z = 1 - ease((t - 0.8) / 1.4);
      const v = sideView({ phi: 0, ox: 420, oy: 190, scale: 4.6, stickStyle: `opacity="${1 - z * 0.85}"` });
      let s = v.svg;
      if (t > 2.4) s += tag(1010, 300, '✓ 平躺朝前', C.green, 30);
      if (t > 4) s += tag(1010, 370, '鎖上小螺絲', C.ink, 30);
      return s;
    } },

  { title: '步驟 5　黏之前，先測方向',
    say: '先不要黏！用手拿著馬達，靠在剛剛的位置，手放到超音波前面。推桿往上立起來，方向就對了。如果往下轉，等它轉回 0 度，把馬達換到另一邊，讓軸朝另一個方向，再重新套推桿。',
    draw: t => {
      const p = ease((t - 1) / 1.2) * 90;
      let s = `<g>` + sideView({ phi: p, ox: 130, oy: 220, scale: 3.0, sensor: false }).svg + `</g>`;
      s += `<g>` + sideView({ phi: -p, ox: 730, oy: 220, scale: 3.0, sensor: false }).svg + `</g>`;
      s += tag(130, 515, '✓ 往上立：方向對了', C.green, 30);
      s += tag(730, 515, '✗ 往下轉：馬達換邊', C.red, 30);
      s += T(730, 560, '軸朝另一邊，推桿重新套成平躺朝前', { fs: 22, fw: 600, fill: C.red });
      return s;
    } },

  { title: '步驟 6　黏好、接線',
    say: '方向對了，就用熱熔膠把馬達的身體黏在後牆內側。不要黏到馬達軸和推桿。電線接到 Quno 的 D5，和程式寫的腳位一樣。',
    draw: t => {
      const lab = (P, q) => {
        const [gx, gy] = P(q.x0 + 8, G.H - 30, G.D - 1);
        let s = '';
        if (t > 1) for (const [dx, dy] of [[0, 0], [22, 8], [44, 2]]) s += `<ellipse cx="${gx + dx}" cy="${gy + dy}" rx="11" ry="8" fill="#fffbe6" stroke="#d9c98a" stroke-width="2"/>`;
        if (t > 1) s += T(gx + 100, gy + 90, '🔥 熱熔膠：黏馬達身體', { fs: 28, fill: C.red });
        if (t > 3.5) s += T(gx + 100, gy + 135, '✗ 不要黏到軸和推桿', { fs: 26, fill: C.red });
        if (t > 5) s += tag(gx + 100, gy + 200, '電線 → Quno 的 D5', C.ink, 28);
        return s;
      };
      return isoView({ phi: 0, lid: false, ox: 300, oy: 610, scale: 3.9, labels: [lab] });
    } },

  { title: '步驟 7　試試看',
    say: '插電試試看。手靠近超音波，推桿一格一格往上立，把蓋子頂開。等五秒，再一格一格放下，蓋子靠自己的重量關上。推桿不用黏在蓋子上。',
    draw: t => {
      const phi = stagedPhi(t % 6);
      let s = sideView({ phi, ox: 560, oy: 280, scale: 4.2 }).svg;
      s += block(30, 110, ['重複', { v: '9' }, '次'], BC.ctrl, 22).svg;
      s += block(60, 152, ['變數', { d: '角度' }, '改變', { v: '10' }], BC.vari, 22).svg;
      s += block(60, 194, ['等待', { v: '0.1' }, '秒'], BC.ctrl, 22).svg;
      s += T(40, 330, `角度：${phi}`, { fs: 44, fill: C.servoDark });
      const u = t % 6;
      if (u > 1.5 && u < 3.7) s += tag(40, 410, '⏳ 等待 5 秒', C.ink, 28);
      return s;
    } },

  { title: '卡住了？馬達嗡嗡叫、發燙',
    say: '如果馬達一直嗡嗡叫，摸起來發燙，就是 0 度的時候推桿頂到蓋子，卡住了。把馬達往下移一點，或把推桿拔起來換一個齒，讓它稍微低一點。卡太久，馬達會壞掉。',
    draw: t => {
      let s = withG({ shaftDown: 3 }, () => sideView({ phi: 0, ox: 160, oy: 230, scale: 3.6, sensor: false })).svg;
      const sh = Math.sin(t * 40) * 3;
      s += T(250 + sh, 190, '嗡嗡嗡～', { fs: 30, fill: C.red });
      s += tag(150, 560, '✗ 馬達太高，0 度就頂到蓋子', C.red, 26);
      s += sideView({ phi: 0, ox: 760, oy: 230, scale: 3.6, sensor: false }).svg;
      s += tag(760, 560, '✓ 往下移，留空隙', C.green, 26);
      return s;
    } },

  { title: '蓋子只開一點點？',
    say: '如果蓋子只開一點點，就是推桿太短。把推桿加長一點，或把馬達往摺線靠近。',
    draw: t => {
      const p = ease((t % 4) / 1.5) * 90;
      let s = sideView({ phi: p, ox: 160, oy: 230, scale: 3.4, sensor: false, len: G.horn }).svg;
      s += tag(150, 560, '只有舵臂：開一點點', C.red, 26);
      s += sideView({ phi: p, ox: 760, oy: 230, scale: 3.4, sensor: false }).svg;
      s += tag(760, 560, '加上冰棒棍：開很大', C.green, 26);
      return s;
    } },

  { title: '記住三件事',
    say: '記住三件事：第一，先插電，讓馬達回到 0 度。第二，0 度時推桿平躺朝前，不碰蓋子。第三，馬達貼在後牆內側、靠近摺線，軸朝左右。',
    draw: t => {
      let s = '';
      const L = ['① 先插電，馬達自己回到 0 度', '② 0 度：推桿平躺朝前，不碰蓋子', '③ 貼後牆內側、靠近摺線，軸朝左右'];
      L.forEach((l, i) => { if (t > 0.5 + i * 2.5) s += T(50, 200 + i * 90, l, { fs: 38 }); });
      s += sideView({ phi: cycle(t, 4), ox: 940, oy: 330, scale: 2.5, sensor: false }).svg;
      return s;
    } },
];

// 教學步驟（影片與網頁共用）：旁白、條列、鏡頭、模型狀態、積木
export const CAM = {
  ov:    { pos: [22, 22, 34], tgt: [0, 7, 0] },
  in:    { pos: [5, 19.5, 13], tgt: [-3.6, 12, -3.6] },
  left:  { pos: [-15, 15, 1.5], tgt: [-4, 12.2, -2.6] },
  right: { pos: [15, 15, 1.5], tgt: [4, 12.2, -2.6] },
  ov2:   { pos: [15, 22, 37], tgt: [-6, 7.5, 0] },
  wire:  { pos: [-21, 15, 27], tgt: [-3, 7, 1] },
};
const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
// 老師程式的分段開合：重複 9 次、角度改變 10、等待 0.1 秒；打開後等待 5 秒（影片中縮短）
export function staged(t) {
  if (t < .6) return 0;
  if (t < 1.5) return Math.min(90, Math.floor((t - .6) / .1 + 1) * 10);
  if (t < 3.7) return 90;
  if (t < 4.6) return Math.max(0, 90 - Math.floor((t - 3.7) / .1 + 1) * 10);
  return 0;
}
// Qblock 積木樣式（照講義用字）
const B = {
  hat: '#2bb5a7', servo: '#1fa9a0', ctrl: '#f6a623', vari: '#f08a24',
};
const val = (v, hl) => `<span class="bv${hl ? ' hl' : ''}">${v}</span>`;
const dd = v => `<span class="bd">${v} ▾</span>`;
const blk = (color, html, indent = 0) => `<div class="blk" style="background:${color};margin-left:${indent}em">${html}</div>`;
export const BLOCKS = {
  start: hl => blk(B.hat, '開始Arduino程式碼') + blk(B.servo, `設定腳位 ${dd('D5 (PWM)')} 的伺服馬達角度為 ${val(0, hl)}`),
  open: hl => blk(B.servo, `設定腳位 ${dd('D5 (PWM)')} 的伺服馬達角度為 ${val(90, hl)}`),
  staged: () => blk(B.ctrl, `重複 ${val(9)} 次`) + blk(B.vari, `變數 ${dd('角度')} 改變 ${val(10)}`, 1) + blk(B.servo, `設定腳位 ${dd('D5 (PWM)')} 的伺服馬達角度為 <span class="bv o">角度</span>`, 1) + blk(B.ctrl, `等待 ${val(0.1)} 秒`, 1),
};
const tag = (txt, color) => `<div class="tag" style="background:${color}">${txt}</div>`;
const RED = '#e03b3b', GREEN = '#1f9d55', BLUE = '#1d4fb0', INK = '#2c3e50';

export const STEPS = [
  { title: '感應垃圾桶：馬達黏哪裡？舵臂怎麼接蓋子？', nav: '開始', loop: 6,
    say: '這是我們的感應垃圾桶。馬達要黏在哪裡？舵臂要怎麼接到蓋子上？我們照著樣品，一步一步來。',
    bullets: '',
    cam: () => 'ov', state: t => ({ servoDeg: staged(t % 6) }) },

  { title: '先看程式：0 度＝關，90 度＝開', nav: '程式', loop: 16,
    say: '先看老師的程式。一開始，設定腳位 D5 的伺服馬達角度為 0，這時蓋子要剛好關好。有人靠近時，角度轉到 90，蓋子立起來打開。所以：0 度是關，90 度是開。',
    bullets: '<ul><li>開始：<b>設定腳位 D5 的伺服馬達角度為 0</b> → 蓋子<b>關好</b></li><li>有人靠近：角度到 <b>90</b> → 蓋子<b>立起來</b></li></ul>',
    cam: () => 'ov2',
    state: t => { const open = t > 8 && (t < 13.5 || (t % 4) > 2); return { servoDeg: open ? 90 : 0 }; },
    overlay: t => { const open = t > 8 && (t < 13.5 || (t % 4) > 2); return BLOCKS.start(!open) + '<div class="gap">⋯⋯（有人靠近時）</div>' + BLOCKS.open(open) + tag('0 度 ＝ 蓋子關', open ? '#9aa5ae' : GREEN) + tag('90 度 ＝ 蓋子開', open ? GREEN : '#9aa5ae'); } },

  { title: '步驟 1　馬達黏在哪裡？', nav: '1 位置', loop: 10,
    say: '馬達黏在哪裡？看樣品：黏在後面那面牆的內側、左上角，緊貼著摺線。馬達的圓形凸起，也就是馬達軸，朝向左邊的牆。這樣馬達軸和摺線在同一條線上，馬達一轉，蓋子就跟著轉。',
    bullets: '<ul><li>位置：<b>後牆內側、左上角</b>，緊貼蓋子的<b>摺線</b>。</li><li>馬達的<b>圓形凸起（馬達軸）朝向左邊的牆</b>。</li><li>紅線＝摺線、藍虛線＝馬達軸：<b>兩條要對齊在同一條線上</b>。</li></ul>',
    cam: () => 'in',
    state: t => ({ servoDeg: 90, fold: t > 4, axis: t > 7, labels: [
      { at: 'servo', text: '馬達：後牆內側左上角', color: BLUE, off: [150, 90] },
      ...(t > 4 ? [{ at: 'fold', text: '紅線＝蓋子的摺線', color: RED, off: [120, -40] }] : []),
      ...(t > 7 ? [{ at: 'shaft', text: '圓凸起（馬達軸）朝左牆', color: BLUE, off: [-60, -110] }] : []),
    ] }) },

  { title: '步驟 2　插上電，馬達自己回到 0 度', nav: '2 歸零', loop: 7,
    say: '還沒裝舵臂之前，先把程式燒錄到 Quno，再插上電。程式的第一塊積木會先執行，馬達軸自己轉到 0 度。不要用手去轉馬達軸，會壞掉。',
    bullets: '<ul><li><b>舵臂先不要裝。</b>程式燒錄到 Quno 後，插上電。</li><li>第一塊積木「角度為 0」會先執行 → 馬達軸自己轉到 <b>0 度</b>。</li><li class="warn">不要用手轉馬達軸（會壞）。</li></ul>',
    cam: () => 'left',
    state: t => ({ hornOn: false, mark: true, glued: false, lidDeg: 0, transparent: ['left'], servoDeg: 130 * (1 - ease((t - 1.2) / 1.5)),
      labels: [{ at: 'shaft', text: t > 2.8 ? '0 度：朝前（紅線是示意）' : '紅線＝馬達軸停的方向（示意）', color: t > 2.8 ? GREEN : RED, off: [-40, 110] }] }),
    overlay: t => BLOCKS.start(t > 1.2) + tag(t > 1.2 ? '⚡ 插上電了' : '還沒插電', t > 1.2 ? GREEN : '#9aa5ae') },

  { title: '步驟 3　蓋好蓋子，套上舵臂', nav: '3 套舵臂', loop: 8,
    say: '把蓋子蓋好、蓋平。馬達在 0 度的時候，把舵臂套上去，讓它平平的貼著蓋子下面，指向前面。對不準，就拔起來換一個齒再套。最後鎖上小螺絲。',
    bullets: '<ul><li>蓋子<b>蓋好、蓋平</b>。</li><li>馬達在 0 度時套上舵臂：<b>平貼蓋子下面、指向前面</b>。</li><li>對不準：拔起來換一個齒再套。鎖上小螺絲。</li></ul>',
    cam: () => 'left',
    state: t => ({ hornOn: t > 1.5, glued: false, lidDeg: 0, servoDeg: 0, transparent: ['left'],
      labels: t > 1.5 ? [{ at: 'hornTip', text: '舵臂：平貼蓋子、指向前面', color: GREEN, off: [-30, 110] }] : [] }) },

  { title: '步驟 4　黏之前，先測方向', nav: '4 測方向', loop: 15,
    say: '黏之前，先測方向。把蓋子掀開，手靠近超音波。舵臂往上轉，方向就對了。如果舵臂往下轉，就要換邊：把馬達改黏在右上角，圓形凸起朝向右邊的牆。',
    bullets: '<ul><li>先<b>不要黏</b>。把蓋子掀開，手靠近超音波。</li><li class="ok">舵臂往上轉 → 方向對了。</li><li class="warn">舵臂往下轉 → 換邊：馬達改到<b>右上角</b>、圓凸起朝<b>右牆</b>，舵臂重新平貼朝前。</li></ul>',
    cam: t => t < 10 ? 'left' : 'right',
    state: t => {
      const ph = t < 5 ? 0 : t < 10 ? 1 : 2, u = t - ph * 5, deg = staged(Math.min(u, 3.0));
      const common = { glued: false, lidDeg: 90, servoDeg: deg };
      if (ph === 0) return { ...common, side: 'left', spin: 1, transparent: ['left'], labels: [{ at: 'hornTip', text: '✓ 往上轉：方向對了', color: GREEN, off: [-60, -90] }] };
      if (ph === 1) return { ...common, side: 'left', spin: -1, transparent: ['left'], labels: [{ at: 'hornTip', text: '✗ 往下轉：要換邊', color: RED, off: [90, -40] }] };
      return { ...common, side: 'right', spin: -1, transparent: ['right'], labels: [{ at: 'hornTip', text: '換到右上角：往上轉了 ✓', color: GREEN, off: [60, -90] }] };
    } },

  { title: '步驟 5　用熱熔膠把舵臂黏在蓋子下面', nav: '5 黏', loop: 8,
    say: '方向對了，把蓋子蓋平，馬達在 0 度，用熱熔膠把舵臂黏在蓋子下面。馬達的身體也要黏牢在牆上，但是不要黏到馬達軸。',
    bullets: '<ul><li>蓋子蓋平、馬達在 0 度，用<b>熱熔膠把舵臂黏在蓋子下面</b>。</li><li>馬達身體也黏牢在牆上（樣品用綠色的膠）。</li><li class="warn">不要黏到馬達軸。</li></ul>',
    cam: () => 'in',
    state: t => ({ glued: true, showGlue: t > 1.5, servoDeg: 0, transparent: ['lid'],
      labels: [...(t > 1.5 ? [{ at: 'hornGlue', text: '熱熔膠：舵臂黏在蓋子下面', color: RED, off: [140, -70] }] : []),
               ...(t > 4 ? [{ at: 'glue', text: '馬達身體黏牢', color: BLUE, off: [150, 80] }] : [])] }) },

  { title: '步驟 6　接線', nav: '6 接線', loop: 6,
    say: '馬達的電線接到 Quno 的 D5，和程式一樣。超音波的 Trig 接 A0，Echo 接 A1。',
    bullets: '<ul><li>馬達 → Quno 的 <b>D5</b>（和程式一樣）。</li><li>超音波：<b>Trig 接 A0、Echo 接 A1</b>、Vcc 接＋、Gnd 接－。</li></ul>',
    cam: () => 'wire',
    state: () => ({ servoDeg: 0, labels: [{ at: 'quno', text: 'Quno：馬達接 D5', color: INK, off: [-40, 110] }, { at: 'sonar', text: '超音波：Trig→A0、Echo→A1', color: '#2f8f9d', off: [90, -90] }] }) },

  { title: '步驟 7　試試看', nav: '7 試試看', loop: 6,
    say: '插電試試看。手靠近超音波，蓋子一格一格打開，立起來。等五秒，再一格一格關上。',
    bullets: '<ul><li>手靠近 → 蓋子<b>一格一格</b>打開到 90 度。</li><li>等 5 秒 → 一格一格關上，回到 0 度剛好蓋好。</li></ul>',
    cam: () => 'ov2',
    state: t => ({ servoDeg: staged(t % 6) }),
    overlay: t => BLOCKS.staged() + `<div class="deg">角度：${staged(t % 6)}</div>` + ((t % 6) > 1.5 && (t % 6) < 3.7 ? tag('⏳ 等待 5 秒', INK) : '') },

  { title: '卡住了？蓋子關不好？', nav: '問題', loop: 12,
    say: '如果蓋子關上後，馬達一直嗡嗡叫、發燙；或是蓋子關不起來、翹著一個角度，都是黏舵臂的時候，馬達不在 0 度。把舵臂拔下來，插電回到 0 度，蓋子蓋平，再重新黏。',
    bullets: '<table><tr><th>現象</th><th>原因</th><th>怎麼改</th></tr><tr><td>蓋好後馬達嗡嗡叫、發燙</td><td rowspan="2">黏舵臂時，馬達不在 0 度</td><td rowspan="2">拔下舵臂 → 插電回 0 度 → 蓋子蓋平 → 重新黏</td></tr><tr><td>蓋子關不起來、翹著</td></tr><tr><td>舵臂往下轉</td><td>方向反了</td><td>換邊（步驟 4）</td></tr><tr><td>蓋子關上時頂到馬達</td><td>馬達黏太高</td><td>往下移一點；或在蓋子對應處剪小缺口</td></tr></table><p class="warn">☆ 不要讓馬達在旋轉時卡住：卡太久會壞。</p>',
    cam: () => 'left',
    state: t => t % 12 < 6
      ? { servoDeg: 0, hornOffset: -18, glued: true, buzz: true, transparent: ['left'], labels: [{ at: 'hornTip', text: '✗ 嗡嗡叫：蓋子到底了，馬達還想轉', color: RED, off: [-20, 110] }] }
      : { servoDeg: 0, hornOffset: 18, glued: true, transparent: ['left'], labels: [{ at: 'hornTip', text: '✗ 蓋子關不起來', color: RED, off: [-20, 110] }] } },

  { title: '記住三件事', nav: '重點', loop: 6,
    say: '記住三件事：第一，馬達黏在後牆內側左上角，軸對準摺線。第二，先插電回到 0 度，蓋子蓋平，再套舵臂。第三，先測方向，再把舵臂黏在蓋子下面。',
    bullets: '',
    cam: () => 'ov2', state: t => ({ servoDeg: staged(t % 6) }),
    overlay: t => ['① 馬達黏後牆內側左上角，軸對準摺線', '② 插電回 0 度、蓋子蓋平，再套舵臂', '③ 先測方向，再把舵臂黏在蓋子下面']
      .map((l, i) => t > .5 + i * 3 ? `<div class="big">${l}</div>` : '').join('') },
];

// 每一格要套用的完整狀態（未指定的回到預設）
export const DEFAULT = { servoDeg: 0, spin: 1, side: 'left', hornOn: true, hornOffset: 0, glued: true, lidDeg: 0, fold: false, axis: false, mark: false, buzz: false, showGlue: true, transparent: [], labels: [] };

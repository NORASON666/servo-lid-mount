// 感應垃圾桶 3D 模型（依西湖國小樣品）——單位：公分
// 座標：x 往右、y 往上、z 往前（超音波那面）。蓋子＝後面那片紙板，沿後牆頂的摺線往上掀。
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';

export const DIM = { W: 11, D: 10, H: 13, t: 0.3 };
// SG90 實際尺寸（公分）：長 2.28、寬 1.22、高 2.25；軸距一端 0.59；固定耳每邊多 0.47
const SG = { len: 2.28, wid: 1.22, hgt: 2.25, shaftFromEnd: 0.59, tab: 0.47, tabY: 1.55, tabT: 0.25 };

function cardTex(base, seed = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  let r = seed * 9301;
  const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '90,60,30' : '255,240,210'},${rnd() * .08})`; g.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 3, 1 + rnd() * 2); }
  for (let x = 0; x < 512; x += 9) { g.fillStyle = 'rgba(80,55,25,.035)'; g.fillRect(x, 0, 3, 512); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function textTex(text, w = 512, h = 128, fs = 64, fg = '#333', bg = '#fff') {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = `600 ${fs}px "PingFang TC","Noto Sans TC",sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, metalness: 0, ...o });

function blob(r, color, sx = 1, sy = .55, sz = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), std(color, { roughness: .45 })); m.scale.set(sx, sy, sz); m.castShadow = true; return m;
}

// ---------- SG90 伺服馬達（本地座標：軸朝 +Y、長邊沿 X、寬邊沿 Z；軸在 +X 那端）----------
function makeServo() {
  const g = new THREE.Group();
  const blue = new THREE.MeshPhysicalMaterial({ color: 0x2f6fe0, roughness: .25, transmission: .25, thickness: 1, transparent: true, opacity: .96 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(SG.len, SG.hgt, SG.wid), blue); body.position.y = SG.hgt / 2; g.add(body);
  const tabs = new THREE.Mesh(new THREE.BoxGeometry(SG.len + SG.tab * 2, SG.tabT, SG.wid), blue); tabs.position.y = SG.tabY; g.add(tabs);
  for (const sx of [-1, 1]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .3, 12), std(0x1b3f86)); h.position.set(sx * (SG.len / 2 + .24), SG.tabY, 0); g.add(h); }
  // 深色貼紙（樣品正面看到的黑色窗）
  const st = new THREE.Mesh(new THREE.PlaneGeometry(SG.len * .8, SG.hgt * .55), std(0x111a2e, { roughness: .4 })); st.position.set(0, SG.hgt * .45, SG.wid / 2 + .005); g.add(st);
  const st2 = st.clone(); st2.rotation.y = Math.PI; st2.position.z = -SG.wid / 2 - .005; g.add(st2);
  const sx0 = SG.len / 2 - SG.shaftFromEnd;
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, .42, 32), blue); tower.position.set(sx0, SG.hgt + .21, 0); g.add(tower);
  const bump = new THREE.Mesh(new THREE.CylinderGeometry(.28, .28, .3, 20), blue); bump.position.set(sx0 - .65, SG.hgt + .15, 0); g.add(bump);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .32, 20), std(0xf2f2f2, { roughness: .5 })); shaft.position.set(sx0, SG.hgt + .58, 0); g.add(shaft);
  // 軸上的紅色記號（沒裝舵臂時，看得出軸停在哪個角度）
  const markPivot = new THREE.Group(); markPivot.position.set(sx0, SG.hgt + .75, 0);
  const mark = new THREE.Mesh(new THREE.BoxGeometry(.08, .03, .3), std(0xe03b3b)); mark.position.z = .15; markPivot.add(mark); g.add(markPivot);
  // 單邊舵臂（指向本地 +Z）＋小螺絲
  const hornPivot = new THREE.Group(); hornPivot.position.set(sx0, SG.hgt + .78, 0);
  const sh = new THREE.Shape(); const L = 1.75, r0 = .36, r1 = .2;
  sh.absarc(0, 0, r0, Math.PI * .5, Math.PI * 1.5, false); sh.lineTo(L, -r1); sh.absarc(L, 0, r1, -Math.PI / 2, Math.PI / 2, false); sh.lineTo(0, r0);
  const hg = new THREE.ExtrudeGeometry(sh, { depth: .16, bevelEnabled: false }); hg.rotateX(-Math.PI / 2); hg.rotateY(-Math.PI / 2);
  const horn = new THREE.Mesh(hg, std(0xfafafa, { roughness: .5 })); horn.castShadow = true; hornPivot.add(horn);
  for (let i = 1; i <= 5; i++) { const ho = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .18, 8), std(0x999999)); ho.position.set(0, .08, .3 * i + .1); hornPivot.add(ho); }
  const screw = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .1, 12), std(0x888888, { metalness: .6, roughness: .3 })); screw.position.y = .2; hornPivot.add(screw);
  g.add(hornPivot);
  // 電線（棕紅橘）從軸的另一端出來
  const wires = new THREE.Group();
  [0x6b3a1e, 0xd23a2a, 0xf29a2e].forEach((c, i) => {
    const pts = [new THREE.Vector3(-SG.len / 2, .5, (i - 1) * .12), new THREE.Vector3(-SG.len / 2 - .9, .6, (i - 1) * .12), new THREE.Vector3(-SG.len / 2 - 2.8, 2.2 + (i - 1) * .1, .2), new THREE.Vector3(-SG.len / 2 - 4.6, 3.4, .25)];
    wires.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, .055, 6), std(c, { roughness: .5 })));
  });
  g.add(wires);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { g, hornPivot, horn, markPivot, shaftLocal: new THREE.Vector3(sx0, SG.hgt + .78, 0) };
}

function makeSonar() {
  const g = new THREE.Group();
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.0, .15), std(0x2a55b8, { roughness: .5 })); g.add(pcb);
  for (const sx of [-1.3, 1.3]) {
    const cy = new THREE.Mesh(new THREE.CylinderGeometry(.8, .8, 1.2, 32, 1, true), std(0xd8d8d8, { metalness: .7, roughness: .3, side: THREE.DoubleSide }));
    cy.rotation.x = Math.PI / 2; cy.position.set(sx, 0, .65); g.add(cy);
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(.72, 32), std(0x222222)); mesh.position.set(sx, 0, 1.2); g.add(mesh);
  }
  const xt = new THREE.Mesh(new THREE.BoxGeometry(.9, .35, .3), std(0xcccccc, { metalness: .6 })); xt.position.set(0, .65, .2); g.add(xt);
  [0xf2c12e, 0xd23a2a, 0x222222, 0x2e9e4f].forEach((c, i) => {
    const x = -.38 + i * .25;
    const pts = [new THREE.Vector3(x, -1.0, .25), new THREE.Vector3(x, -2.2, .45), new THREE.Vector3(x - 1.5, -6.5, .6), new THREE.Vector3(-5.2, -8.6 + i * .1, .6), new THREE.Vector3(-6.0, -8.0 + i * .1, -1.6)];
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 50, .05, 6), std(c, { roughness: .5 })));
  });
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

function makeQuno() {
  const g = new THREE.Group();
  const acr = new THREE.Mesh(new THREE.BoxGeometry(.5, 6.2, 7.2), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: .9, roughness: .1, thickness: .5, transparent: true, opacity: .45 }));
  g.add(acr);
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(.18, 5.4, 6.6), std(0x1d1d1f, { roughness: .4 })); pcb.position.x = -.05; g.add(pcb);
  [[0x2f6fe0, 1.3], [0xe03b3b, -1.3]].forEach(([c, z]) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .5, 24), std(c, { roughness: .4 })); b.rotation.z = Math.PI / 2; b.position.set(-.45, 1.2, z); g.add(b); });
  for (let i = 0; i < 10; i++) { const h = new THREE.Mesh(new THREE.BoxGeometry(.3, .25, .45), std(i % 2 ? 0xf2c12e : 0xd23a2a)); h.position.set(-.3, -1.2, -2.6 + i * .58); g.add(h); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export function createWorld(container, opt = {}) {
  const { W, D, H, t } = DIM;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: !!opt.capture, alpha: false });
  renderer.setPixelRatio(opt.pixelRatio || Math.min(2, window.devicePixelRatio));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xf3efe7);
  const camera = new THREE.PerspectiveCamera(35, 16 / 9, .5, 500);
  camera.position.set(26, 24, 34);
  const controls = opt.controls ? new OrbitControls(camera, renderer.domElement) : null;
  if (controls) { controls.target.set(0, 8, 0); controls.enableDamping = true; controls.minDistance = 8; controls.maxDistance = 90; }

  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9a88f, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(18, 40, 22); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25 }); sun.shadow.bias = -.0005; scene.add(sun);
  const fill = new THREE.DirectionalLight(0xfff4e0, .6); fill.position.set(-20, 15, 10); scene.add(fill);

  const table = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), std(0xd9dcdf, { roughness: .9 })); table.rotation.x = -Math.PI / 2; table.receiveShadow = true; scene.add(table);

  // 紙盒
  const texO = cardTex('#c9a26f', 3), texI = cardTex('#b98f5c', 7);
  const matO = std(0xffffff, { map: texO }), matI = std(0xffffff, { map: texI });
  const box = new THREE.Group(); scene.add(box);
  const walls = {};
  function slab(name, sx, sy, sz, x, y, z) {
    const mats = [matO, matO, matO, matO, matO, matO].map(m => m.clone());
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mats); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; box.add(m); walls[name] = m; return m;
  }
  slab('back', W, H, t, 0, H / 2, -D / 2 + t / 2);
  slab('front', W, H, t, 0, H / 2, D / 2 - t / 2);
  slab('left', t, H, D - 2 * t, -W / 2 + t / 2, H / 2, 0);
  slab('right', t, H, D - 2 * t, W / 2 - t / 2, H / 2, 0);
  slab('bottom', W - 2 * t, t, D - 2 * t, 0, t / 2, 0);
  // 內面用較深的紙色
  walls.back.material[4] = matI.clone(); walls.front.material[5] = matI.clone(); walls.left.material[0] = matI.clone(); walls.right.material[1] = matI.clone(); walls.bottom.material[2] = matI.clone();
  // 白色紙膠帶包邊
  const tape = std(0xf7f3ea, { roughness: .7 });
  const tapeBand = (sx, sy, sz, x, y, z, parent = box) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), tape); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
  tapeBand(W + .04, .9, t + .06, 0, H - .45, D / 2 - t / 2);
  const tapeL = tapeBand(t + .06, .9, D + .04, -W / 2 + t / 2, H - .45, 0); tapeL.material = tape.clone();
  const tapeR = tapeBand(t + .06, .9, D + .04, W / 2 - t / 2, H - .45, 0); tapeR.material = tape.clone();
  // 正面標籤
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 1.8), std(0xffffff, { map: textTex('感應垃圾桶', 640, 150, 72) }));
  lab.position.set(0, 6.2, D / 2 + .01); box.add(lab);

  // 蓋子（後面那片）：繞摺線轉
  const lidPivot = new THREE.Group(); lidPivot.position.set(0, H, -D / 2 + t / 2); scene.add(lidPivot);
  const lidMats = [matO, matO, matO, matI, matO, matO].map(m => m.clone());
  const lid = new THREE.Mesh(new THREE.BoxGeometry(W, t, D), lidMats); lid.position.set(0, t / 2, D / 2); lid.castShadow = lid.receiveShadow = true; lidPivot.add(lid);
  tapeBand(W + .04, t + .06, .9, 0, t / 2, D - .45, lidPivot);
  tapeBand(.9, t + .06, D, -W / 2 + .45, t / 2, D / 2, lidPivot);
  tapeBand(.9, t + .06, D, W / 2 - .45, t / 2, D / 2, lidPivot);

  // 超音波、Quno、行動電源
  const sonar = makeSonar(); sonar.position.set(0, H - 2.1, D / 2 + .1); scene.add(sonar);
  const quno = makeQuno(); quno.position.set(-W / 2 - .3, 3.6, .3); scene.add(quno);
  const bank = new THREE.Mesh(new THREE.BoxGeometry(2.2, 8.5, 6.5), std(0xf4f4f4, { roughness: .35 })); bank.position.set(W / 2 + 1.15, 4.25, 1); bank.castShadow = true; scene.add(bank);

  // 伺服馬達（兩個位置：左上角＝樣品；右上角＝換邊）
  const servo = makeServo(); scene.add(servo.g);
  const glue = new THREE.Group(); scene.add(glue);
  const hornGlue = blob(.38, 0xfffbe8, 1.1, .5, 1.6); hornGlue.material.transparent = true; hornGlue.material.opacity = .85; lidPivot.add(hornGlue); hornGlue.visible = false;
  let side = null;
  function placeServo(s) {
    if (s === side) return; side = s;
    const m = new THREE.Matrix4();
    const shaftY = H - .82; // 軸心在摺線下約 0.8 公分（固定耳剛好不頂到蓋子）
    if (s === 'left') m.makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1));
    else m.makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1));
    servo.g.setRotationFromMatrix(m);
    const sgn = s === 'left' ? -1 : 1;
    // 舵臂頂面離側牆 0.15 公分
    const xTop = sgn * (W / 2 - t - .15) - sgn * (SG.hgt + .78 + .16);
    servo.g.position.set(xTop, shaftY - (SG.len / 2 - SG.shaftFromEnd), -D / 2 + t + SG.wid / 2);
    servo.base = s === 'left' ? 0 : Math.PI; // 舵臂「朝前」的基準
    glue.clear();
    const gx = servo.g.position.x + sgn * 1.1, gz = -D / 2 + t + .1;
    [[0, -1.2], [.9, -.5], [-.9, -.5], [.9, .6], [-.9, .6], [0, -.9]].forEach(([dx, dy]) => {
      const b = blob(.45, 0x5fbfa8, 1, 1, .45); b.position.set(gx + dx * .8, servo.g.position.y + dy, gz); glue.add(b);
    });
    hornGlue.position.set(sgn * (W / 2 - t - .3), -.3, 1.9);
  }
  placeServo('left');

  // 輔助線：摺線（紅）、馬達軸（藍虛線）、轉動方向箭頭
  const fold = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, W + 3, 12), new THREE.MeshBasicMaterial({ color: 0xe03b3b }));
  fold.rotation.z = Math.PI / 2; fold.position.set(0, H + .02, -D / 2 + t / 2); scene.add(fold);
  const axisGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-W / 2 - 2, 0, 0), new THREE.Vector3(W / 2 + 2, 0, 0)]);
  const axis = new THREE.Line(axisGeo, new THREE.LineDashedMaterial({ color: 0x1d4fb0, dashSize: .35, gapSize: .25, depthTest: false })); axis.computeLineDistances(); axis.renderOrder = 9; scene.add(axis);

  // HTML 標籤層
  const layer = document.createElement('div'); layer.className = 'labels';
  layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden';
  const svgNS = 'http://www.w3.org/2000/svg', lines = document.createElementNS(svgNS, 'svg');
  lines.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; layer.appendChild(lines);
  if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
  renderer.domElement.style.display = 'block'; container.appendChild(layer);
  let labels = [];

  const S = { servoDeg: 0, spin: 1, side: 'left', hornOn: true, hornOffset: 0, glued: true, lidDeg: 0, fold: false, axis: false, mark: false, buzz: false, transparent: [], labels: [] };
  const v = new THREE.Vector3();
  function shaftWorld() { return servo.g.localToWorld(servo.shaftLocal.clone()); }
  function anchor(name) {
    switch (name) {
      case 'shaft': return shaftWorld();
      case 'servo': return servo.g.localToWorld(new THREE.Vector3(-.2, SG.hgt / 2, SG.wid / 2));
      case 'fold': return new THREE.Vector3(side === 'left' ? 2 : -2, H, -D / 2 + t / 2);
      case 'hornTip': return servo.hornPivot.localToWorld(new THREE.Vector3(0, .1, 1.7));
      case 'lid': return lidPivot.localToWorld(new THREE.Vector3(1.5, t, D * .55));
      case 'sonar': return new THREE.Vector3(1.3, H - 2.1, D / 2 + 1.3);
      case 'quno': return new THREE.Vector3(-W / 2 - .7, 4.8, 1.6);
      case 'glue': return glue.children[0] ? glue.children[0].getWorldPosition(new THREE.Vector3()) : new THREE.Vector3();
      case 'hornGlue': return hornGlue.getWorldPosition(new THREE.Vector3());
      default: return new THREE.Vector3(...name);
    }
  }

  function apply() {
    placeServo(S.side);
    const sgn = S.side === 'left' ? 1 : -1;
    // 舵臂相對於「朝前」轉了幾度（往上為正）
    let up = sgn * S.spin * S.servoDeg + S.hornOffset;
    let lidDeg = S.lidDeg, stalled = false;
    if (S.hornOn && S.glued) { if (up < 0) { stalled = up < -.5; up = 0; } lidDeg = Math.min(up, 105); }
    servo.hornPivot.visible = S.hornOn;
    servo.hornPivot.rotation.y = servo.base + sgn * up * Math.PI / 180;
    servo.markPivot.visible = S.mark && !S.hornOn;
    servo.markPivot.rotation.y = servo.base + sgn * (sgn * S.spin * S.servoDeg + (S.markOffset || 0)) * Math.PI / 180;
    lidPivot.rotation.x = -lidDeg * Math.PI / 180;
    hornGlue.visible = S.hornOn && S.glued && S.showGlue !== false;
    const jitter = (S.buzz || stalled) ? (Math.random() - .5) * .06 : 0;
    servo.g.position.x += jitter; servo._j = jitter;
    fold.visible = S.fold; axis.visible = S.axis;
    const sw = shaftWorld(); axis.position.set(0, sw.y, sw.z);
    for (const [k, w] of Object.entries(walls)) {
      const tr = S.transparent.includes(k);
      w.material.forEach(m => { if (m.transparent !== tr) m.needsUpdate = true; m.transparent = tr; m.opacity = tr ? .18 : 1; m.depthWrite = !tr; });
    }
    for (const [k, tp] of [['left', tapeL], ['right', tapeR]]) { const tr = S.transparent.includes(k); if (tp.material.transparent !== tr) tp.material.needsUpdate = true; tp.material.transparent = tr; tp.material.opacity = tr ? .15 : 1; tp.material.depthWrite = !tr; }
    lid.material.forEach(m => { const tr = S.transparent.includes('lid'); if (m.transparent !== tr) m.needsUpdate = true; m.transparent = tr; m.opacity = tr ? .35 : 1; m.depthWrite = !tr; });
    labels = S.labels;
    return { lidDeg, stalled };
  }

  function drawLabels() {
    const r = container.getBoundingClientRect(), wpx = r.width, hpx = r.height, k = wpx / 1280;
    let html = '', svg = '';
    for (const L of labels) {
      v.copy(anchor(L.at)).project(camera);
      const x = (v.x + 1) / 2 * wpx, y = (1 - v.y) / 2 * hpx;
      const [dx, dy] = L.off || [60, -60], bx = x + dx * k, by = y + dy * k;
      const col = L.color || '#2c3e50';
      svg += `<line x1="${x}" y1="${y}" x2="${bx}" y2="${by}" stroke="${col}" stroke-width="${Math.max(1.5, 3 * k)}"/><circle cx="${x}" cy="${y}" r="${Math.max(3, 6 * k)}" fill="${col}"/>`;
      const flip = dx < 0 || bx > wpx - 330 * k, al = flip ? 'translate(-100%,-50%)' : 'translate(0,-50%)';
      html += `<div style="position:absolute;left:${bx}px;top:${by}px;transform:${al};background:${col};color:#fff;font-weight:800;font-size:${Math.max(12, 26 * k)}px;padding:${4 * k + 2}px ${12 * k + 4}px;border-radius:${10 * k + 4}px;white-space:nowrap;font-family:'PingFang TC','Noto Sans TC',sans-serif;box-shadow:0 2px 6px rgba(0,0,0,.15)">${L.text}</div>`;
    }
    lines.innerHTML = svg;
    [...layer.querySelectorAll('div')].forEach(d => d.remove());
    layer.insertAdjacentHTML('beforeend', html);
  }

  function resize() {
    const r = container.getBoundingClientRect();
    renderer.setSize(r.width, r.height, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
  }
  resize(); if (!opt.capture) new ResizeObserver(resize).observe(container);

  function render() {
    const res = apply();
    if (controls) controls.update();
    renderer.render(scene, camera);
    servo.g.position.x -= servo._j || 0;
    drawLabels();
    return res;
  }
  function setCam(pos, target) { camera.position.set(...pos); const tg = new THREE.Vector3(...target); camera.lookAt(tg); if (controls) controls.target.copy(tg); }
  return { S, render, setCam, camera, controls, renderer, THREE };
}

/* Marc Marquez on his Ducati. Every point of his leathers knows where it sits in seven riding
   positions (measured from race photos), and the graphics card blends from one to the next. */
/* his neck: the leathers and the balaclava follow the helmet, more the closer they are to it */
const BEND = `float kt = dot(q - uNeck, uSkull.xyz - uNeck) / max(dot(uSkull.xyz - uNeck, uSkull.xyz - uNeck), 1e-5), kr = length(q - mix(uNeck, uSkull.xyz, kt)), kn = smoothstep(.05, .80, kt) * (1. - smoothstep(.115, .20, kr)); q += n * uSkull.w * (1. - smoothstep(.10, .40, distance(q, uNeck + vec3(0., .13, -.10)))); q = mix(q, (uLid * vec4(q, 1.)).xyz, kn); n = normalize(mix(n, mat3(uLid) * n, kn) + 1e-6);`;
const VS = `precision highp int; precision highp sampler2D; attribute float _hand; centroid varying vec3 vP, vN; centroid varying vec2 vU; centroid varying float vA; uniform float uFlip; uniform sampler2D uPose; uniform int uCount; uniform vec4 uRow, uMir, uW, uBar; uniform vec3 uHub, uNeck; uniform vec4 uSkull; uniform mat4 uLid;
vec3 oct(vec2 e){ vec3 v = vec3(e, 1. - abs(e.x) - abs(e.y)); if (v.z < 0.) v.xy = (1. - abs(v.yx)) * vec2(v.x >= 0. ? 1. : -1., v.y >= 0. ? 1. : -1.); return v; }
vec3 turnBy(vec3 v, vec3 k, float a){ float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1. - c); }
void main(){ int id = int(position.z + .5); vec3 q = vec3(0.), n = vec3(0.); float ao = 0.;
  for (int i = 0; i < 4; i++) { float w = uW[i]; if (w <= 0.) continue; bool m = uMir[i] > .5; int j = (m ? (id + uCount / 2) % uCount : id) + int(uRow[i] + .5) * uCount; vec4 t = texelFetch(uPose, ivec2(j % 1024, j / 1024), 0); vec3 a = t.xyz, b = oct(vec2(floor(t.w / 65536.), mod(floor(t.w / 256.), 256.)) / 127.5 - 1.); if (m) { a.x = -a.x; b.x = -b.x; } q += a * w; n += normalize(b) * w; ao += mod(t.w, 256.) / 255. * w; }
  ${BEND}
  float tn = uBar.w * _hand; if (tn != 0.) { q = uHub + turnBy(q - uHub, uBar.xyz, tn); n = turnBy(n, uBar.xyz, tn); }
  vec4 p = modelMatrix * vec4(q, 1.); vP = p.xyz; vN = normalize(mat3(modelMatrix) * n); vU = position.xy; vA = ao; p.z *= uFlip; gl_Position = projectionMatrix * viewMatrix * p; }`;
export const FULL = 1.065; /* 61 degrees, which is what they really do */
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const KIND = { uint8: Uint8Array, uint16: Uint16Array, uint32: Uint32Array };

/* checked against side-on race photos, measured by the distance between the wheels */
const HELMET = 1.12;
/* where his neck starts in each position */
const C7 = { grid: [.014, -.040, 1.300], pit: [0, -.050, 1.302], tuck: [0, -.040, 1.165], brake: [.020, -.085, 1.300], lean1: [.150, -.040, 1.165], lean2: [.300, -.070, 1.155], view: [0, .115, 1.110] };
const cl = (x, a, b) => Math.min(b, Math.max(a, x));
/* His head. It is on a spring, the way a neck is, and it always wants to be somewhere: the corner that is coming, the lights,
   the dash, whoever is watching him. Turn is to his left, nod is up, tip is towards his right shoulder. */
const neck = () => {
  const now = [0, 0, 0, 0, 0, 0], vel = [0, 0, 0, 0, 0, 0], to = [0, 0, 0, 0, 0, 0]; /* turn, nod, tip, and how far it is thrown sideways, back and up */
  let t = Math.random() * 50, seen = null, until = 1.2 + Math.random(), idea = [0, 0, 0], last = '';
  const r = (a, b) => a + Math.random() * (b - a), ahead = () => [r(-.05, .05), r(-.02, .05), 0];
  /* what a rider does while he waits: looks up the road, checks the dash, loosens his neck, looks at who is there */
  const next = (you) => { const p = Math.random(), s = Math.random() < .5 ? -1 : 1; if (last !== 'ahead') { last = 'ahead'; idea = ahead(); return r(.9, 2.1); } if (you && p < .42) { last = 'you'; idea = you; return r(1.2, 2.4); } if (p < .60) { last = 'dash'; idea = [r(-.06, .06), -.20, 0]; return r(.6, 1.1); } if (p < .74) { last = 'side'; idea = [s * r(.5, .85), r(-.08, .04), s * -.05]; return r(.6, 1.2); } if (p < .88) { last = 'loosen'; idea = [s * .10, -.05, s * .36]; return r(.45, .7); } last = 'nod'; idea = [0, -.20, 0]; return .24; };
  const move = (o, dt) => {
    const { v, L, lean, rate, acc, look = 0, bow = 0, mood, you, side = 0 } = o; t += dt; const w = v * v, still = v < .012 && !mood;
    if (still) { until -= dt; if (until <= 0) until = next(you); } else { idea = [0, 0, 0]; until = r(.5, 1.2); last = 'side'; }
    if (still && last === 'you' && you) idea = you; if (mood === 'watch' && you) idea = you; if (mood === 'lights') idea = [Math.sin(t * .9) * .012, .10, 0];
    if (import.meta.env.DEV && window.__idea) { idea = window.__idea; last = ''; }
    /* eyes to the exit, before the bike gets there; the head stays level while the bike falls under it */
    const a = cl(look, -.8, .8), go = Math.min(1, v * 7); to[0] = idea[0] + go * (a * (1.05 - .25 * L) + cl(rate * .10, -.20, .20)) + side; /* chin down over the tank, and up again to look at somebody or at the lights */
    const at = (still && last === 'you') || mood === 'watch', chin = at ? .15 : mood === 'lights' ? .55 : still && last === 'side' ? .7 : 1; to[1] = Math.max(-.66, idea[1] - bow * chin) + go * (.05 * L + cl(-acc * .10, -.16, .10) - cl(acc, 0, 1) * -.10); to[2] = idea[2] + go * (cl(rate * .085, -.20, .20) + a * .10 - lean * .04);
    /* thrown back when it launches, forward when it brakes, out against the turn */
    to[3] = cl(-rate * .010, -.02, .02); to[4] = cl(acc * .060, -.030, .034); to[5] = -Math.abs(cl(acc, -1, 1)) * .006;
    if (dt > .2) { for (let i = 0; i < 6; i++) { now[i] = to[i]; vel[i] = 0; } } else for (let i = 0; i < 6; i++) { const k = i > 2 ? 15 : still ? 10.5 : 12.5, z = i > 2 ? .55 : still ? .86 : .72; vel[i] += (k * k * (to[i] - now[i]) - 2 * z * k * vel[i]) * dt; now[i] += vel[i] * dt; }
    /* the wind and the road, on top */
    const b = w * .011 + go * .0025, n = (f, p) => Math.sin(t * f + p) * .6 + Math.sin(t * f * 1.73 + p * 2.1) * .4, idle = still ? .010 : 0, rev = o.buzz || 0;
    return [now[0] + n(37, 0) * b * .8 + n(1.1, 2) * idle, now[1] + n(51, 1) * b + n(1.6, 0) * idle * .8 + n(88, 1) * rev * .004, now[2] + n(43, 3) * b * .9 + n(.8, 1) * idle, now[3] + n(41, 4) * b * .10, now[4], now[5] + n(57, 5) * b * .16 + n(94, 0) * rev * .0008 + (still ? Math.sin(t * 1.7) * .0016 : 0), (still || mood ? Math.sin(t * 1.7) * .0022 : 0)];
  };
  return { move, now };
};

/* one rider's body: eases between the positions, and carries the helmet along */
const posed = (THREE, H, q, g, hat) => {
  /* what he is doing, from what the bike is doing */
  const W = {}, row = (k) => H.rows.indexOf(k.replace(/[+-]$/, '')), o = new THREE.Vector3(), f = new THREE.Vector3(), u = new THREE.Vector3(), l = new THREE.Vector3(); const nape = new THREE.Vector3(), nap = new THREE.Vector3(), big = new THREE.Vector3().setScalar(HELMET), O2 = new THREE.Vector3(), was0 = new THREE.Matrix4(), turn = new THREE.Matrix4(), R3 = [0, 1, 2].map(() => new THREE.Matrix4()), Q3 = new THREE.Vector3(), N = neck(); let brk = 0, side = 1, was = 0, vWas = 0, seen = null, slow = 0;
  const ride = ({ v, lean, tn, inside, sit, look, mood, you, glance, buzz }, dt) => {
    const L = Math.min(1, Math.abs(lean) / FULL), s = lean < 0 ? -1 : 1, rate = dt ? (lean - was) / dt : 0, acc = dt ? (v - vWas) / dt : 0; was = lean; vWas = v; slow += (acc - slow) * Math.min(1, dt * 6);
    if (Math.abs(rate) > .12) side = rate > 0 ? 1 : -1; const into = Math.abs(rate) > .16 && rate * lean >= 0 && L < .5 && v > .2; brk += (((slow < -.09 && v > .1) || into ? 1 : 0) - brk) * (1 - Math.exp(-dt * 3.4));
    const w2 = smooth(.50, .98, L), w1 = smooth(.10, .50, L) * (1 - w2), rest = 1 - w1 - w2, b = rest * brk, up = rest - b, park = 1 - smooth(.004, .035, v), low = smooth(.34, .74, v), still = sit ? 0 : park, down = .85, T = { grid: up * still * (1 - down * .8), pit: up * (1 - still) * (1 - low) * (1 - down), tuck: up * (1 - still) * low + up * (1 - low * (1 - still)) * down * (still ? .8 * still + (1 - still) : 1), 'brake+': side > 0 ? b : 0, 'brake-': side < 0 ? b : 0, 'lean1+': s > 0 ? w1 : 0, 'lean1-': s < 0 ? w1 : 0, 'lean2+': s > 0 ? w2 : 0, 'lean2-': s < 0 ? w2 : 0 };
    const k = seen === null ? 1 : 1 - Math.exp(-dt * 6.5); for (const n in T) W[n] = (W[n] ?? T[n]) + (T[n] - (W[n] ?? T[n])) * k; let top = inside ? [['view', 1]] : Object.entries(W).filter((e) => e[1] > .004).sort((a, c) => c[1] - a[1]).slice(0, 4), sum = top.reduce((a, e) => a + e[1], 0); if (!top.length) { top = [['pit', 1]]; sum = 1; }
    o.set(0, 0, 0); f.set(0, 0, 0); u.set(0, 0, 0); nape.set(0, 0, 0); for (let i = 0; i < 4; i++) { const e = top[i], m = e && e[0].endsWith('-') ? -1 : 1, r = e ? row(e[0]) : 0, w = e ? e[1] / sum : 0; q.uRow.value.setComponent(i, r); q.uMir.value.setComponent(i, m < 0 ? 1 : 0); q.uW.value.setComponent(i, w); if (e) { const d = H.heads[r]; o.x += d.o[0] * m * w; o.y += d.o[1] * w; o.z += d.o[2] * w; f.x += d.f[0] * m * w; f.y += d.f[1] * w; f.z += d.f[2] * w; u.x += d.u[0] * m * w; u.y += d.u[1] * w; u.z += d.u[2] * w; const c = C7[H.rows[r]]; nape.x += c[0] * m * w; nape.y += c[1] * w; nape.z += c[2] * w; } }
    f.normalize(); u.addScaledVector(f, -u.dot(f)).normalize(); l.crossVectors(f, u);
    const [ya, pi, ro, dx, dy, dz, air] = N.move({ bow: up * .45 * (1 - low * .5) + (b + w1) * .12 + w2 * .05, v, L, lean, rate: cl(rate, -4, 4), acc: slow * 2.2, look, mood, you, side: glance, buzz }, dt); was0.makeBasis(Q3.copy(l).negate(), nap.copy(f).negate(), u).setPosition(o);
    /* the skull turns on top of the neck, and the neck itself bends a little under it */
    R3[0].makeRotationAxis(u, ya); R3[1].makeRotationAxis(l, pi); R3[2].makeRotationAxis(f, ro); turn.multiplyMatrices(R3[2], R3[0]).multiply(R3[1]); O2.copy(o).sub(nape); Q3.copy(O2).applyMatrix4(turn); O2.lerp(Q3, .55).add(nape); O2.x += dx; O2.y += dy + up * .012; O2.z += dz + .055 * (up * (1 - low * .55) + .5 * (1 - up));
    hat.matrix.copy(was0).setPosition(0, 0, 0).premultiply(turn).scale(big).setPosition(O2); hat.matrixWorldNeedsUpdate = true; was0.invert(); q.uLid.value.multiplyMatrices(hat.matrix, was0); q.uNeck.value.copy(nape); q.uSkull.value.set(o.x, o.y, o.z, air); q.uBar.value.w = tn;
    if (seen !== inside) { seen = inside; hat.visible = !inside; g.setDrawRange(inside ? H.body * 3 : 0, Infinity); } };
  return { ride, W };
};

export const bringRider = async (THREE, { lite, U, vs, fs, white, texs, hub, fork }) => {
  const z = lite ? '-lite' : '', tex = async (n, colour) => { const t = await texs.loadAsync(`/garage/rider-${n}${z}.webp`); t.flipY = false; t.anisotropy = 8; t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; };
  const [buf, col, nor, lid, lidm] = await Promise.all([fetch(`/garage/rider${z}.bin`).then((r) => { if (!r.ok) throw new Error('rider'); return r.arrayBuffer(); }), tex('col', 1), tex('nor'), tex('lid', 1), tex('lidm')]);
  const hl = new DataView(buf).getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl))), arr = (n) => { const [, t, at, len] = H.arrays.find((a) => a[0] === n); return new KIND[t](buf, 8 + hl + at, len); };
  const total = H.n * H.rows.length, rowsHigh = Math.ceil(total / 1024), F = new Float32Array(1024 * rowsHigh * 4), P = arr('pos'), N = arr('nor'), O = arr('ao'); for (let i = 0; i < total; i++) { for (let k = 0; k < 3; k++) F[i * 4 + k] = H.lo[k] + P[i * 3 + k] / 65535 * (H.hi[k] - H.lo[k]); F[i * 4 + 3] = N[i * 2] * 65536 + N[i * 2 + 1] * 256 + O[i]; }
  const pose = new THREE.DataTexture(F, 1024, rowsHigh, THREE.RGBAFormat, THREE.FloatType); pose.needsUpdate = true;
  const base = (o) => ({ ...U, uCol: { value: new THREE.Color(1, 1, 1) }, uEm: { value: new THREE.Color(0, 0, 0) }, uRough: { value: 1 }, uMetal: { value: 1 }, uCoat: { value: 0 }, uAlpha: { value: 1 }, uCut: { value: 0 }, uHasMap: { value: 1 }, uMap: { value: white }, uHasMR: { value: 0 }, uMR: { value: white }, uHasN: { value: 0 }, uNor: { value: white }, uHasE: { value: 0 }, uEmap: { value: white }, uCarbon: { value: 0 }, ...o });
  const suit = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, side: THREE.DoubleSide, defines: { RIDER: 1 }, uniforms: base({ uMetal: { value: 0 }, uMap: { value: col }, uHasN: { value: 1 }, uNor: { value: nor }, uPose: { value: pose }, uCount: { value: H.n }, uRow: { value: new THREE.Vector4() }, uMir: { value: new THREE.Vector4() }, uW: { value: new THREE.Vector4(1, 0, 0, 0) }, uBar: { value: new THREE.Vector4(...fork, 0) }, uHub: { value: new THREE.Vector3(...hub) }, uNeck: { value: new THREE.Vector3() }, uSkull: { value: new THREE.Vector4() }, uLid: { value: new THREE.Matrix4() } }) });
  const shell = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, side: THREE.DoubleSide, defines: { LID: 1 }, uniforms: base({ uMap: { value: lid }, uHasMR: { value: 1 }, uMR: { value: lidm }, uCoat: { value: 1 } }) }); suit.userData = { name: 'leathers' }; shell.userData = { name: 'helmet' };
  const g = new THREE.BufferGeometry(), uv = arr('uv'), src = arr('src'), v3 = new Float32Array(H.draw * 3); for (let i = 0; i < H.draw; i++) { v3[i * 3] = uv[i * 2] / 65535; v3[i * 3 + 1] = uv[i * 2 + 1] / 65535; v3[i * 3 + 2] = src[i]; } g.setAttribute('position', new THREE.BufferAttribute(v3, 3)); g.setAttribute('_hand', new THREE.BufferAttribute(arr('hand'), 1, true)); g.setIndex(new THREE.BufferAttribute(arr('ix'), 1)); const man = new THREE.Mesh(g, suit); man.frustumCulled = false;
  const h = new THREE.BufferGeometry(), hp = arr('hpos'), hn = arr('hnor'), p3 = new Float32Array(H.hn * 3), n3 = new Float32Array(H.hn * 3), t = new THREE.Vector3(); for (let i = 0; i < H.hn; i++) { for (let k = 0; k < 3; k++) p3[i * 3 + k] = H.hlo[k] + hp[i * 3 + k] / 65535 * (H.hhi[k] - H.hlo[k]); let x = hn[i * 2] / 127.5 - 1, y = hn[i * 2 + 1] / 127.5 - 1; const w = 1 - Math.abs(x) - Math.abs(y); if (w < 0) { const a = x; x = (1 - Math.abs(y)) * (a >= 0 ? 1 : -1); y = (1 - Math.abs(a)) * (y >= 0 ? 1 : -1); } t.set(x, y, w).normalize().toArray(n3, i * 3); }
  h.setAttribute('position', new THREE.BufferAttribute(p3, 3)); h.setAttribute('normal', new THREE.BufferAttribute(n3, 3)); h.setAttribute('uv', new THREE.BufferAttribute(arr('huv'), 2, true)); h.setAttribute('_ao', new THREE.BufferAttribute(arr('hao'), 1, true)); h.setIndex(new THREE.BufferAttribute(arr('hix'), 1)); const hat = new THREE.Mesh(h, shell); hat.frustumCulled = false; hat.matrixAutoUpdate = false; const group = new THREE.Group(); group.add(man, hat);

  const kit = { H, pose, col, nor, lid, lidm, g, h, hub, fork }, { ride, W } = posed(THREE, H, suit.uniforms, g, hat);
  return { group, mats: [suit, shell], ride, W, kit, free: () => { pose.dispose(); g.dispose(); h.dispose(); } };
};

/* the same man under daylight, for the race: ordinary materials, the same positions */
const POSE = `int id = int(position.z + .5); vec3 q = vec3(0.), n = vec3(0.); float ao = 0.;   for (int i = 0; i < 4; i++) { float w = uW[i]; if (w <= 0.) continue; bool m = uMir[i] > .5; int j = (m ? (id + uCount / 2) % uCount : id) + int(uRow[i] + .5) * uCount; vec4 t = texelFetch(uPose, ivec2(j % 1024, j / 1024), 0); vec3 a = t.xyz, b = oct(vec2(floor(t.w / 65536.), mod(floor(t.w / 256.), 256.)) / 127.5 - 1.); if (m) { a.x = -a.x; b.x = -b.x; } q += a * w; n += normalize(b) * w; ao += mod(t.w, 256.) / 255. * w; }  ${BEND}  float tn_ = uBar.w * _hand; if (tn_ != 0.) { q = uHub + turnBy(q - uHub, uBar.xyz, tn_); n = turnBy(n, uBar.xyz, tn_); }`;
export const dayRider = (THREE, kit, hook, paint) => {
  const U = { uPose: { value: kit.pose }, uCount: { value: kit.H.n }, uRow: { value: new THREE.Vector4() }, uMir: { value: new THREE.Vector4() }, uW: { value: new THREE.Vector4(1, 0, 0, 0) }, uBar: { value: new THREE.Vector4(...kit.fork, 0) }, uHub: { value: new THREE.Vector3(...kit.hub) }, uNeck: { value: new THREE.Vector3() }, uSkull: { value: new THREE.Vector4() }, uLid: { value: new THREE.Matrix4() } }, DECL = VS.slice(VS.indexOf('attribute float _hand'), VS.indexOf('void main(){')).replace(/centroid varying[^;]*;/g, '').replace('uniform float uFlip;', '').replace('uniform sampler2D', 'uniform highp sampler2D');
  const vert = (s, depth) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${DECL}${depth ? '' : 'varying float vAo;'}`); if (depth) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `${POSE}\nvec3 transformed = q;`); else s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = position.xy; vNormalMapUv = position.xy;').replace('#include <beginnormal_vertex>', `${POSE}\nvec3 objectNormal = normalize(n);`).replace('#include <begin_vertex>', 'vec3 transformed = q; vAo = ao;'); };
  const suit = new THREE.MeshStandardMaterial({ map: kit.col, normalMap: kit.nor, roughness: 1, metalness: 0, side: THREE.DoubleSide }), tint = hook(suit, paint, 'leathers', (s) => { vert(s); s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(texture2D(normalMap, vNormalMapUv).b, .05, 1.);').replace('#include <normal_fragment_maps>', 'vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz * 2. - 1.; mapN.z = sqrt(max(1. - dot(mapN.xy, mapN.xy), .04)); normal = normalize(tbn * mapN);'); });
  const shell = new THREE.MeshPhysicalMaterial({ map: kit.lid, roughnessMap: kit.lidm, metalnessMap: kit.lidm, roughness: 1, metalness: 1, clearcoat: .9, clearcoatRoughness: .05, side: THREE.DoubleSide }); hook(shell, paint, 'helmet');
  const share = (a) => { const g = new THREE.BufferGeometry(); for (const k in a.attributes) g.setAttribute(k, a.attributes[k]); g.setIndex(a.index); return g; }, g = share(kit.g), man = new THREE.Mesh(g, suit), hat = new THREE.Mesh(share(kit.h), shell); man.frustumCulled = hat.frustumCulled = false; hat.matrixAutoUpdate = false; man.castShadow = hat.castShadow = man.receiveShadow = true;
  man.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); man.customDepthMaterial.onBeforeCompile = (s) => vert(s, true); man.customDepthMaterial.customProgramCacheKey = () => 'marc-depth';
  const group = new THREE.Group(); group.add(man, hat); return { group, ride: posed(THREE, kit.H, U, g, hat).ride, mats: [suit, shell] };
};

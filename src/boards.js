/* The trackside boards. Every sponsor is another project of mine. */
const ROWS = [['Race to Reaction', '#e3170a', '#ffffff'], ['Tabs IDE', '#f2efe9', '#0d0d0c'], ['ThrottleClan', '#ffb800', '#0d0d0c'], ['Cutroom', '#101014', '#ffffff'], ['Lumora', '#f2efe9', '#e3170a'], ['Prompt Enhancer', '#e3170a', '#ffd21a']];
/* who you race against */
export const RIVALS = [['ThrottleClan', null], ['Tabs IDE', '#1464ff'], ['Prompt Enhancer', '#f3f1ec'], ['Cutroom', '#ffb100'], ['Vignan Task Planner', '#17181c'], ['Lumora', '#00b98e'], ['Mapd', '#ff5a00']];
export const boards = (THREE) => {
  const c = document.createElement('canvas'), W = 1024, H = 128; c.width = W; c.height = 1024; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c);
  const draw = () => { ROWS.forEach(([s, bg, ink], i) => { x.fillStyle = bg; x.fillRect(0, i * H, W, H); x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; const f = getComputedStyle(document.body).fontFamily; x.font = `800 92px ${f}`; x.letterSpacing = '-4px'; x.fillText(s, W / 2, i * H + H * .53, W - 90); }); x.fillStyle = '#000'; x.fillRect(0, 768, W, 256); x.fillStyle = '#fff'; x.font = `800 330px ${getComputedStyle(document.body).fontFamily}`; x.letterSpacing = '-16px'; x.fillText('44', 248, 912, 480); t.needsUpdate = true; };
  t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; draw(); document.fonts?.load('800 92px "Host Grotesk Variable"').then(draw).catch(() => {}); return t;
};

/**
 * The stage curtain: velvet drapes pulled to the sides with gold tie-backs,
 * a painted night sky with a spotlight behind them.
 *
 * Ported from the approved comp (brief/comp.html, drawCurtain + drawTiebacks).
 * All math runs in the 1120x630 design space; the canvas backing store can be
 * any size (the caller sizes it to displayed size x devicePixelRatio), and every
 * device pixel is mapped back to design units so the cloth stays sharp on a TV.
 *
 * It builds a height map (how far the cloth bulges out) and a coverage map, then
 * lights the cloth like 3D fabric: two stage lights from the sides, dark creases,
 * a velvet sheen where the cloth turns away, warm footlights from below, and a
 * fine grain.
 */

export interface CurtainPalette {
  /** velvet base color, hex (#rrggbb) */
  base: string;
  /** velvet crease color, hex */
  deep: string;
  /** velvet sheen color, hex */
  sheen: string;
  /** sheen strength, 0..1 */
  sheenK: number;
  /** night sky behind the drapes, any CSS color */
  sky: string;
  /** painted stars, any CSS color */
  star: string;
}

export const CURTAIN_W = 1120;
export const CURTAIN_H = 630;
/** x positions of the footlights, in design units (the stage markup uses the same) */
export const FOOTLIGHTS = [120, 280, 440, 680, 840, 1000];

const TOP = 40;
const BOTTOM = 560;
const TIE_Y = 330;
const E_TOP = 282;
const E_TIE = 138;
const E_BOT = 205;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const hash = (i: number, j: number) => {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const vnoise = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const hexOf = (v: string): [number, number, number] => {
  const s = v.trim().replace('#', '');
  const full = s.length === 3 ? s.split('').map((c) => c + c).join('') : s;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
};

/** How far each drape reaches in from its side at design row yy. */
function edgeAt(yy: number): number {
  return yy <= TIE_Y
    ? E_TIE + (E_TOP - E_TIE) * Math.pow(Math.cos(clamp01((yy - TOP) / (TIE_Y - TOP)) * Math.PI / 2), 1.15)
    : E_TIE + (E_BOT - E_TIE) * Math.pow(Math.sin(clamp01((yy - TIE_Y) / (BOTTOM - TIE_Y)) * Math.PI / 2), 0.8);
}

/**
 * Paint the curtain into `canvas`. The canvas width/height (backing store) set the
 * resolution; the drawing always covers the full 1120x630 design area.
 */
export function drawCurtain(canvas: HTMLCanvasElement, palette: CurtainPalette): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const PW = canvas.width, PH = canvas.height;
  if (!PW || !PH) return;
  const k = PW / CURTAIN_W; // device pixels per design unit
  const W = CURTAIN_W, H = CURTAIN_H, CX = W / 2;
  const base = hexOf(palette.base), deep = hexOf(palette.deep), sheenC = hexOf(palette.sheen);
  const sheenK = palette.sheenK;
  const warm = [255, 214, 160];
  const lamps = FOOTLIGHTS;

  // 1. height map (hm) and coverage (am) on the device grid, one pixel of margin
  //    for the normals. Values are sampled at design coordinates.
  const pBottom = Math.min(PH, Math.ceil(BOTTOM * k));
  const cols = PW + 2, rows = pBottom + 2;
  const hm = new Float32Array(rows * cols), am = new Float32Array(rows * cols).fill(1);
  const edge = new Float32Array(rows);
  for (let y = 0; y < rows; y++) {
    const yy = (y - 1 + 0.5) / k;
    const e = edgeAt(yy);
    edge[y] = e;
    const bunch = 1 + 0.18 * Math.exp(-(((yy - TIE_Y) / 34) ** 2));
    for (let x = 0; x < cols; x++) {
      const xx = (x - 1 + 0.5) / k;
      const xs = xx < CX ? xx : W - xx;
      const q = Math.min(xs / e, 1.04);
      const u = q * 6 + (vnoise(q * 3, yy / 200) - 0.5) * 0.3;
      const amp = 0.75 + 0.25 * Math.sin(Math.floor(u) * 2.1 + 0.4);
      hm[y * cols + x] = amp * (0.5 + 0.5 * Math.cos(2 * Math.PI * u)) * bunch;
      // antialias the drape edge over one device pixel
      am[y * cols + x] = clamp01((e - xs) * k + 0.5);
    }
  }

  // 2. what shows behind the drapes: a painted night sky with a spotlight
  const b = document.createElement('canvas');
  b.width = PW; b.height = PH;
  const g = b.getContext('2d');
  if (!g) return;
  g.setTransform(k, 0, 0, k, 0, 0);
  g.fillStyle = palette.sky;
  g.fillRect(0, 0, W, H);
  const beam = g.createLinearGradient(0, TOP, 0, BOTTOM);
  beam.addColorStop(0, 'rgba(255,240,210,.13)');
  beam.addColorStop(1, 'rgba(255,240,210,.03)');
  g.fillStyle = beam;
  g.beginPath(); g.moveTo(CX - 70, TOP); g.lineTo(CX + 70, TOP); g.lineTo(CX + 300, BOTTOM); g.lineTo(CX - 300, BOTTOM); g.closePath(); g.fill();
  const spotG = g.createRadialGradient(CX, 380, 0, CX, 380, 320);
  spotG.addColorStop(0, 'rgba(255,236,200,.22)');
  spotG.addColorStop(1, 'rgba(255,236,200,0)');
  g.fillStyle = spotG;
  g.fillRect(0, 0, W, H);
  lamps.forEach((lx) => {
    const f = g.createRadialGradient(lx, BOTTOM, 0, lx, BOTTOM, 150);
    f.addColorStop(0, 'rgba(255,214,160,.18)');
    f.addColorStop(1, 'rgba(255,214,160,0)');
    g.fillStyle = f;
    g.fillRect(lx - 150, BOTTOM - 150, 300, 150);
  });
  g.fillStyle = palette.star;
  const star = (sx: number, sy: number, r: number) => {
    g.beginPath();
    for (let n = 0; n < 10; n++) {
      const rr = n % 2 ? r * 0.42 : r, an = -Math.PI / 2 + (n * Math.PI) / 5;
      g.lineTo(sx + rr * Math.cos(an), sy + rr * Math.sin(an));
    }
    g.closePath(); g.fill();
  };
  ([[300, 160, 4.5], [335, 218, 6], [250, 300, 7.5], [395, 205, 3], [240, 388, 3.5], [300, 432, 5], [218, 492, 4]] as const)
    .forEach(([sx, sy, r]) => { star(sx, sy, r); star(W - sx, sy, r); });
  const bg = g.getImageData(0, 0, PW, PH).data;

  // 3. light the cloth and lay it over the sky
  const img = ctx.createImageData(PW, PH);
  const px = img.data;
  const D = 24 * k; // gradients are per device pixel; scale back to per design unit
  const lampX = new Float32Array(PW);
  for (let x = 0; x < PW; x++) {
    const xx = (x + 0.5) / k;
    let up = 0;
    for (let n = 0; n < lamps.length; n++) { const dx = xx - lamps[n]; up += Math.exp(-(dx * dx) / 7200); }
    lampX[x] = up;
  }
  for (let y = 0; y < PH; y++) {
    const yy = (y + 0.5) / k;
    const topShade = 1 - 0.5 * Math.exp(-Math.max(0, yy - TOP) / 60);
    const hem = 1 - 0.35 * smooth(BOTTOM - 30, BOTTOM, yy);
    const upY = Math.exp(-(BOTTOM - yy) / 120);
    const spotY = ((yy - 300) / 250) ** 2;
    for (let x = 0; x < PW; x++) {
      const o = (y * PW + x) * 4;
      px[o + 3] = 255;
      if (yy >= BOTTOM || y >= pBottom) { px[o] = deep[0]; px[o + 1] = deep[1]; px[o + 2] = deep[2]; continue; }
      const xx = (x + 0.5) / k;
      const i = (y + 1) * cols + (x + 1);
      const a = am[i];
      let cr = 0, cg = 0, cb = 0;
      if (a > 0) {
        const h = hm[i];
        let nx = -(hm[i + 1] - hm[i - 1]) * 0.5 * D, ny = -(hm[i + cols] - hm[i - cols]) * 0.5 * D, nz = 1;
        const inv = 1 / Math.sqrt(nx * nx + ny * ny + 1);
        nx *= inv; ny *= inv; nz *= inv;
        const d1 = Math.max(0, -0.5 * nx - 0.32 * ny + 0.8 * nz);
        const d2 = Math.max(0, 0.5 * nx - 0.32 * ny + 0.8 * nz);
        const ao = 0.22 + 0.78 * smooth(0, 0.75, h);
        const spot = Math.exp(-(((xx - CX) / 340) ** 2 + spotY));
        const up = lampX[x] * upY * (0.4 + 0.6 * h);
        let s = Math.min(1, (0.16 + 0.84 * 0.5 * (d1 + d2)) * ao * topShade * hem * (0.8 + 0.3 * spot) * 1.18);
        s *= 0.7 + 0.3 * smooth(0, 150, xx < CX ? xx : W - xx);
        const sheen = Math.pow(1 - nz, 1.3) * sheenK * (0.3 + 0.7 * h) * topShade;
        const grain = 1 + (hash(Math.floor(xx), Math.floor(yy)) - 0.5) * 0.05;
        cr = (deep[0] + (base[0] - deep[0]) * s + sheenC[0] * sheen + warm[0] * up * 0.22) * grain;
        cg = (deep[1] + (base[1] - deep[1]) * s + sheenC[1] * sheen + warm[1] * up * 0.22) * grain;
        cb = (deep[2] + (base[2] - deep[2]) * s + sheenC[2] * sheen + warm[2] * up * 0.22) * grain;
      }
      if (a < 1) {
        // the drapes cast a soft shadow on the backdrop
        const d = Math.min(xx, W - xx) - edge[y + 1];
        const sh = 1 - (d > 0 ? 0.6 * Math.exp(-d / 36) : 0.6);
        cr = cr * a + bg[o] * sh * (1 - a);
        cg = cg * a + bg[o + 1] * sh * (1 - a);
        cb = cb * a + bg[o + 2] * sh * (1 - a);
      }
      px[o] = cr; px[o + 1] = cg; px[o + 2] = cb;
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.putImageData(img, 0, 0);
  ctx.setTransform(k, 0, 0, k, 0, 0);
  drawTiebacks(ctx, edgeAt(TIE_Y), TIE_Y, k);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/** Gold rope tie-backs with tassels, drawn on the left and mirrored to the right (design units). */
function drawTiebacks(ctx: CanvasRenderingContext2D, e: number, y: number, k: number): void {
  const W = CURTAIN_W;
  // shadows ignore the transform, so scale them to device pixels by hand
  const blur = 6 * k, drop = 3 * k;
  const one = () => {
    ctx.save();
    const rope = new Path2D();
    rope.moveTo(-8, y - 6);
    rope.quadraticCurveTo(e * 0.55, y + 12, e + 4, y + 2);
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(0,0,0,.38)'; ctx.shadowBlur = blur; ctx.shadowOffsetY = drop;
    ctx.strokeStyle = '#B8892A'; ctx.lineWidth = 11; ctx.stroke(rope);
    ctx.shadowColor = 'transparent';
    ctx.lineCap = 'butt';
    ctx.setLineDash([3, 4]); ctx.strokeStyle = 'rgba(110,78,14,.7)'; ctx.stroke(rope);
    ctx.setLineDash([]);
    ctx.save(); ctx.translate(0, -2.5); ctx.strokeStyle = 'rgba(255,236,170,.55)'; ctx.lineWidth = 2.5; ctx.stroke(rope); ctx.restore();
    const tx = e + 2, ty = y + 4;
    ctx.strokeStyle = '#9C7417'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty + 14); ctx.stroke();
    const gold = ctx.createLinearGradient(tx - 13, 0, tx + 13, 0);
    gold.addColorStop(0, '#8F6B14'); gold.addColorStop(0.45, '#F0D27A'); gold.addColorStop(1, '#9C7417');
    ctx.fillStyle = gold;
    ctx.shadowColor = 'rgba(0,0,0,.38)'; ctx.shadowBlur = blur; ctx.shadowOffsetY = drop;
    ctx.beginPath(); ctx.arc(tx, ty + 20, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(tx - 5, ty + 25); ctx.quadraticCurveTo(tx - 7, ty + 40, tx - 13, ty + 62);
    ctx.lineTo(tx + 13, ty + 62); ctx.quadraticCurveTo(tx + 7, ty + 40, tx + 5, ty + 25);
    ctx.closePath(); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#7A5A10'; ctx.fillRect(tx - 7, ty + 29, 14, 3);
    ctx.strokeStyle = 'rgba(110,78,14,.6)'; ctx.lineWidth = 1;
    for (let n = -10; n <= 10; n += 2.5) { ctx.beginPath(); ctx.moveTo(tx + n * 0.55, ty + 36); ctx.lineTo(tx + n, ty + 62); ctx.stroke(); }
    ctx.restore();
  };
  one();
  ctx.save(); ctx.translate(W, 0); ctx.scale(-1, 1); one(); ctx.restore();
}

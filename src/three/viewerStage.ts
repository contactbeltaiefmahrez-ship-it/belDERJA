import { BufferAttribute, BufferGeometry, BackSide, FrontSide, Group, Mesh, MeshStandardMaterial, type Texture, Euler } from 'three';
import type { Book } from '@shared/types';
import { asset } from '@/lib/env';
import { Engine, PX, clamp, mix, smooth } from './engine';
import { BookModel, H, W, bookParts, loadTexture } from './book';
import { Nuqtas, swarm, type Swarm } from './nuqtas';

export type View = 'front' | 'spine' | 'back' | 'open';
const RAD = Math.PI / 180, SEG = 26;
const VIEW: Record<Exclude<View, 'open'>, [number, number]> = { front: [18, -4], spine: [-72, -4], back: [-162, -4] };

/** Cross-section of an open paperback page: steep at the gutter, soft arch, flat edge. */
function rest(th: number) {
  const P = [[0, .01], [.05, th + .2], [.55, th + .085], [W, th]]; const raw: [number, number][] = [];
  for (let i = 0; i <= 80; i++) { const t = i / 80, a = (1 - t) ** 3, b = 3 * t * (1 - t) ** 2, c = 3 * t * t * (1 - t), d = t ** 3; raw.push([a * P[0][0] + b * P[1][0] + c * P[2][0] + d * P[3][0], a * P[0][1] + b * P[1][1] + c * P[2][1] + d * P[3][1]]); }
  const L = [0]; for (let i = 1; i < raw.length; i++) L.push(L[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1])); const total = L[L.length - 1]; const out: [number, number][] = [];
  for (let s = 0; s <= SEG; s++) { const want = total * s / SEG; let k = 1; while (k < 80 && L[k] < want) k++; const f = (want - L[k - 1]) / (L[k] - L[k - 1] || 1); out.push([mix(raw[k - 1][0], raw[k][0], f), mix(raw[k - 1][1], raw[k][1], f)]); }
  return out;
}
class Sheet {
  readonly geo = new BufferGeometry(); private pos = new Float32Array((SEG + 1) * 6);
  constructor(flipU: boolean) {
    const uv = new Float32Array((SEG + 1) * 4), idx: number[] = []; for (let i = 0; i <= SEG; i++) { const u = flipU ? 1 - i / SEG : i / SEG; uv.set([u, 0, u, 1], i * 4); if (i < SEG) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    this.geo.setAttribute('position', new BufferAttribute(this.pos, 3)); this.geo.setAttribute('uv', new BufferAttribute(uv, 2)); this.geo.setIndex(idx);
  }
  shape(f: (i: number) => [number, number]) { for (let i = 0; i <= SEG; i++) { const [x, z] = f(i); this.pos.set([x, -H / 2, z, x, H / 2, z], i * 6); } this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals(); this.geo.computeBoundingSphere(); }
}
/** An open right-to-left book: pages turn from the left to the right. */
class OpenBook {
  readonly group = new Group(); private L = rest(.05); private R = rest(.045); private right = new Sheet(false); private left = new Sheet(true); private a = new Sheet(true); private b = new Sheet(false);
  private mat = (side: typeof FrontSide | typeof BackSide = FrontSide) => new MeshStandardMaterial({ color: '#fff', roughness: .9, side }); mr = this.mat(); ml = this.mat(BackSide); ma = this.mat(BackSide); mb = this.mat(FrontSide); private sides: Mesh[] = []; private under: Mesh;
  constructor(colour: string) {
    this.right.shape((i) => this.R[i]); this.left.shape((i) => [-this.L[i][0], this.L[i][1]]); const paper = bookParts().paper;
    for (const [geo, m] of [[this.right, this.mr], [this.left, this.ml], [this.a, this.ma], [this.b, this.mb]] as const) { const k = new Mesh(geo.geo, m); k.castShadow = k.receiveShadow = true; k.frustumCulled = false; this.group.add(k); this.sides.push(k); }
    const slab = (sgn: number, c: [number, number][]) => { const p: number[] = [], uv: number[] = [], id: number[] = []; c.forEach(([x, z], i) => { for (const y of [-H / 2, H / 2]) { p.push(sgn * x, y, z - .002, sgn * x, y, -.012); uv.push(1, x, .2, x); } if (i) { const a = (i - 1) * 4, b = i * 4; id.push(a, a + 1, b, b, a + 1, b + 1, a + 2, b + 2, a + 3, b + 2, b + 3, a + 3); } }); const e = (c.length - 1) * 4; id.push(e, e + 1, e + 2, e + 2, e + 1, e + 3); const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(id); g.computeVertexNormals(); const m = new Mesh(g, paper.clone()); (m.material as MeshStandardMaterial).side = 2; m.castShadow = true; this.group.add(m); return m; };
    this.sr = slab(1, this.R); slab(-1, this.L); const cw = W + .03; const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-cw, -H / 2 - .012, -.014, cw, -H / 2 - .012, -.014, cw, H / 2 + .012, -.014, -cw, H / 2 + .012, -.014]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); this.under = new Mesh(g, new MeshStandardMaterial({ color: colour, roughness: .55, side: 2 })); this.under.castShadow = true; this.group.add(this.under); this.turn(-1);
  }
  private sr: Mesh;
  /** t < 0 hides the moving sheet; 0 = lying on the left, 1 = lying on the right. */
  turn(t: number) {
    const on = t >= 0 && t <= 1; this.sides[2].visible = this.sides[3].visible = on; if (!on) return; const w = smooth(Math.min(t, 1 - t) * 4.5), th = Math.PI * (1 - t), bend = 1.15 * Math.sin(Math.PI * t); const fx = [0], fz = [.02]; const len = W * 1.012 / SEG;
    for (let i = 1; i <= SEG; i++) { const a = clamp(th + bend * ((i - .5) / SEG - .25), -.05, Math.PI + .05); fx.push(fx[i - 1] + Math.cos(a) * len); fz.push(fz[i - 1] + Math.sin(a) * len); }
    const f = (i: number): [number, number] => { const r = t < .5 ? [-this.L[i][0], this.L[i][1]] : this.R[i]; return [mix(r[0], fx[i], w), mix(r[1], fz[i], w) + .006]; }; this.a.shape(f); this.b.shape(f);
  }
  set(m: MeshStandardMaterial, t: Texture | null) { if (m.map !== t) { const had = !!m.map; m.map = t; if (had !== !!t) m.needsUpdate = true; } }
  rightSide(v: boolean) { this.sides[0].visible = this.sr.visible = v; this.under.scale.x = v ? 1 : .5; this.under.position.x = v ? 0 : -(W + .03) / 2; }
}

/** Product page: turn the book with a finger or the mouse, see its spine and back, open it and leaf through real pages. */
export class ViewerStage extends Engine {
  private model: BookModel; private open: OpenBook; private nuqtas = new Nuqtas(); private sw: Swarm; private yaw = 18; private pitch = -4; private ty = 18; private tp = -4; private view: View = 'front'; private spin = 0; private drag: { x: number; y: number; id: number } | null = null; private ac = new AbortController(); private e = new Euler();
  private o = 0; private phase: 'closed' | 'opening' | 'open' | 'closing' = 'closed'; private flip = -1; private dir = 1; private index = 0; private tex: Texture[] = []; private cover: Texture | null = null; private zoomIn = 0; private pendingFlip: number | null = null;
  onPage: (i: number) => void = () => {}; onReady: () => void = () => {};
  constructor(canvas: HTMLCanvasElement, host: HTMLElement, private slot: HTMLElement, private book: Book, surface: HTMLElement) {
    super(canvas, host); this.model = new BookModel(book, this.renderer, this.invalidate); this.open = new OpenBook(book.colour); this.open.group.visible = false; this.scene.add(this.model.group, this.open.group, this.nuqtas.mesh); this.sw = swarm(book.id, 1.7);
    this.model.load(1024).then(() => { this.model.opacity(1); this.onReady(); this.invalidate(); void this.model.load(2048); });
    const s = { signal: this.ac.signal };
    surface.addEventListener('pointerdown', (e) => { if (e.button || (e.target as Element).closest('button,a')) return; this.drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; this.spin = 0; }, s);
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { this.pointer.tx = e.clientX / innerWidth * 2 - 1; this.pointer.ty = e.clientY / innerHeight * 2 - 1; } const d = this.drag; if (!d || d.id !== e.pointerId) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (this.phase === 'open') { if (Math.abs(dx) > 46) { this.go(this.index + (dx > 0 ? 1 : -1)); this.drag = null; } return; } this.ty += dx * .55; this.tp = clamp(this.tp + dy * .22, -38, 38); this.spin = dx * .55; d.x = e.clientX; d.y = e.clientY; }, s);
    const end = (e: PointerEvent) => { if (this.drag?.id === e.pointerId) { this.drag = null; this.ty += this.spin * 5; } }; addEventListener('pointerup', end, s); addEventListener('pointercancel', end, s);
  }
  get spreads() { return this.book.spreads.length; }
  private pageUrl = (n: number) => asset(`books/${this.book.id}/pages/${String(n).padStart(3, '0')}.webp`);
  private async pages(i: number) { const p = this.book.spreads[i]; if (p === undefined || this.tex[i * 2]) return; const [r, l] = await Promise.all([loadTexture(this.pageUrl(p), this.renderer), loadTexture(this.pageUrl(p + 1), this.renderer)]); this.tex[i * 2] = r; this.tex[i * 2 + 1] = l; }
  async setView(v: View) {
    if (v === 'open') { if (this.phase === 'open' || this.phase === 'opening') return; [this.cover] = await Promise.all([loadTexture(asset(`books/${this.book.id}/front-1000.webp`), this.renderer), this.pages(0)]); this.view = v; this.index = 0; this.phase = 'opening'; this.o = 0; this.onPage(0); void this.pages(1); }
    else { const was = this.phase; this.view = v; const [y, p] = VIEW[v]; const base = Math.round((this.ty - y) / 360) * 360; this.ty = base + y; this.tp = p; if (was === 'open' || was === 'opening') { this.phase = 'closing'; this.flip = -1; } }
    this.invalidate();
  }
  async go(i: number) { if (this.phase !== 'open' || this.flip >= 0 || i < 0 || i >= this.spreads || i === this.index) return; this.pendingFlip = i; await this.pages(i); if (this.pendingFlip !== i || this.flip >= 0) return; this.dir = i > this.index ? 1 : -1; this.pendingFlip = null; const a = this.index, b = i, k = this.open; this.flip = 0; this.index = i;
    // the sheet carries the page that leaves on one side and the page that arrives on the other
    if (this.dir > 0) { k.set(k.ma, this.tex[a * 2 + 1]); k.set(k.mb, this.tex[b * 2]); k.set(k.ml, this.tex[b * 2 + 1]); k.set(k.mr, this.tex[a * 2]); } else { k.set(k.ma, this.tex[b * 2 + 1]); k.set(k.mb, this.tex[a * 2]); k.set(k.mr, this.tex[b * 2]); k.set(k.ml, this.tex[a * 2 + 1]); }
    this.onPage(i); void this.pages(i + 1); }
  protected update(dt: number): boolean {
    const r = this.slot.getBoundingClientRect(), c = this.host.getBoundingClientRect(); const cx = (r.left - c.left + r.width / 2 - this.w / 2) / PX, cy = (this.h / 2 - (r.top - c.top + r.height / 2)) / PX; const t = this.time; this.zoomIn = Math.min(1, this.zoomIn + dt / .9); const z0 = smooth(this.zoomIn);
    const S = Math.min(r.height * .86 / PX / H, r.width * .7 / PX / W), SO = Math.min(r.height * .74 / PX / H, r.width * .92 / PX / (2 * W)); const k = 1 - Math.exp(-dt / .14); this.yaw += (this.ty - this.yaw) * k; this.pitch += (this.tp - this.pitch) * k; const px = this.pointer.x, py = this.pointer.y;
    if (this.phase === 'opening') { this.o = Math.min(1, this.o + dt / 1.7); if (this.o >= 1) this.phase = 'open'; } if (this.phase === 'closing') { this.o = Math.max(0, this.o - dt / 1.3); if (this.o <= 0) this.phase = 'closed'; }
    const turnIn = smooth(this.o / .42), leaf = clamp((this.o - .42) / .58); const showOpen = this.o > .42; const g = this.model.group;
    this.model.opacity(showOpen ? 0 : 1); this.open.group.visible = showOpen;
    if (!showOpen) { const s = mix(S, SO, turnIn) * mix(.86, 1, z0); this.e.set(mix(this.pitch + py * 3 + Math.sin(t * .6) * .8, -24, turnIn) * RAD, mix(this.yaw + (this.drag ? 0 : px * 6 + Math.sin(t * .45) * 2) + (1 - z0) * -70, Math.round(this.yaw / 360) * 360, turnIn) * RAD, 0, 'YXZ'); g.quaternion.setFromEuler(this.e); g.scale.setScalar(s); g.position.set(cx - W / 2 * s * turnIn, cy + Math.sin(t * .8) * .04 * (1 - turnIn), .3); }
    else {
      const k2 = this.open, e = smooth(leaf); k2.group.scale.setScalar(SO); k2.group.position.set(cx, cy, .3); k2.group.rotation.set((-24 + e * 3 + py * 2) * RAD, px * 3 * RAD * e, 0);
      if (this.phase !== 'open') { k2.set(k2.ma, this.cover); k2.set(k2.mb, this.tex[this.index * 2]); k2.set(k2.ml, this.tex[this.index * 2 + 1]); k2.set(k2.mr, this.tex[this.index * 2]); k2.turn(leaf >= 1 ? -1 : e); k2.rightSide(e > .97); }
      else if (this.flip >= 0) { this.flip = Math.min(1, this.flip + dt / .85); const f = smooth(this.flip); k2.turn(this.dir > 0 ? f : 1 - f); if (this.flip >= 1) { this.flip = -1; k2.turn(-1); k2.set(k2.mr, this.tex[this.index * 2]); k2.set(k2.ml, this.tex[this.index * 2 + 1]); } }
      else { k2.turn(-1); k2.rightSide(true); k2.set(k2.mr, this.tex[this.index * 2]); k2.set(k2.ml, this.tex[this.index * 2 + 1]); }
    }
    const A: [number, number, number] = [cx, cy, S * H]; this.nuqtas.set(this.sw, A, this.sw, A, 1, t, z0 * (1 - .75 * smooth(this.o))); return true;
  }
  settle(o = this.view === 'open' ? 1 : 0) { this.zoomIn = 1; this.yaw = this.ty; this.pitch = this.tp; this.o = o; this.phase = o ? 'open' : 'closed'; }
  dispose() { this.ac.abort(); super.dispose(); }
}

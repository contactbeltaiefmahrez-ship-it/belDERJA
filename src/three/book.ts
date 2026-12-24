import { BufferAttribute, BufferGeometry, CanvasTexture, Group, ImageBitmapLoader, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, Texture, type WebGLRenderer } from 'three';
import type { Book } from '@shared/types';
import { asset } from '@/lib/env';

/** Real trim size: 148 × 210 mm with a 10 mm spine. 1 unit = 100 mm. The spine is on the right: these are right-to-left books. */
export const W = 1.48, H = 2.1, T = .1;
const WRAP = 306;                    // the cover file, left to right: front 148 | spine 10 | back 148

/** Outer cover as one bent sheet (front, rounded spine, back) so the artwork wraps exactly as printed. */
function coverGeometry() {
  const r = .011, lift = .02, n = 10, arc = 5; const path: [number, number, number, number, number][] = [];   // x, z, u, nx, nz
  for (let i = 0; i <= n; i++) { const x = -W / 2 + (W - r) * i / n, d = Math.max(0, (W / 2 - x) / W - .1); path.push([x, T / 2 + lift * d ** 2.2, (x + W / 2) / W * 148 / WRAP, -lift * 2.2 * d ** 1.2 / W * -1, 1]); }
  for (let i = 1; i <= arc; i++) { const a = Math.PI / 2 * i / arc; path.push([W / 2 - r + r * Math.sin(a), T / 2 - r + r * Math.cos(a), (148 + .7 * i / arc) / WRAP, Math.sin(a), Math.cos(a)]); }
  for (let i = 0; i <= arc; i++) { const a = Math.PI / 2 * i / arc; path.push([W / 2 - r + r * Math.cos(a), -T / 2 + r - r * Math.sin(a), (157.3 + .7 * i / arc) / WRAP, Math.cos(a), -Math.sin(a)]); }
  for (let i = 1; i <= n; i++) { const x = W / 2 - r - (W - r) * i / n; path.push([x, -T / 2, (158 + (W / 2 - x) / W * 148) / WRAP, 0, -1]); }
  const pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = [];
  for (const [x, z, u, nx, nz] of path) { const l = Math.hypot(nx, nz); pos.push(x, -H / 2, z, x, H / 2, z); uv.push(u, 0, u, 1); nor.push(nx / l, 0, nz / l, nx / l, 0, nz / l); }
  for (let i = 0; i < path.length - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  // paper-white inside of the cover, visible along the edges
  const base = pos.length / 3, th = .006;
  for (const [x, z, , nx, nz] of path) { const l = Math.hypot(nx, nz); pos.push(x - nx / l * th, -H / 2, z - nz / l * th, x - nx / l * th, H / 2, z - nz / l * th); uv.push(.999, .5, .999, .5); nor.push(-nx, 0, -nz, -nx, 0, -nz); }
  const inner: number[] = []; const m = path.length;
  for (let i = 0; i < m - 1; i++) { const a = base + i * 2, o = i * 2; inner.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, o + 1, o + 3, a + 1, o + 3, a + 3, a + 1, o, a, o + 2, o + 2, a, a + 2); }
  inner.push(0, 1, base, 1, base + 1, base); const e = (m - 1) * 2; inner.push(e, base + e, e + 1, e + 1, base + e, base + e + 1);
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setIndex([...idx, ...inner]); g.addGroup(0, idx.length, 0); g.addGroup(idx.length, inner.length, 1); g.computeBoundingSphere(); return g;
}
function pagesGeometry() {
  const x0 = -W / 2 + .006, x1 = W / 2 - .012, y = H / 2 - .005, z0 = -T / 2 + .007, n = 8, lift = .02; const pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = [];
  const quad = (p: number[][], u: number[][], nn: number[]) => { const b = pos.length / 3; p.forEach((q, i) => { pos.push(...q); uv.push(...u[i]); nor.push(...nn); }); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const top = (x: number) => T / 2 - .007 + lift * .8 * Math.max(0, (W / 2 - x) / W - .1) ** 2.2;
  quad([[x0, -y, z0], [x0, -y, top(x0)], [x0, y, top(x0)], [x0, y, z0]], [[0, 0], [1, 0], [1, 2.1], [0, 2.1]], [-1, 0, 0]);
  for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n; quad([[a, y, top(a)], [b, y, top(b)], [b, y, z0], [a, y, z0]], [[1, a], [1, b], [0, b], [0, a]], [0, 1, 0]); quad([[a, -y, z0], [b, -y, z0], [b, -y, top(b)], [a, -y, top(a)]], [[0, a], [0, b], [1, b], [1, a]], [0, -1, 0]); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx); return g;
}
/** Thin sheet lines for the paper block. */
function pageLines() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 4; const x = c.getContext('2d')!; let s = 7;
  for (let i = 0; i < 128; i++) { s = (s * 16807) % 2147483647; const v = 214 + (s % 40); x.fillStyle = `rgb(${v},${v - 4},${v - 14})`; x.fillRect(i, 0, 1, 4); }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.generateMipmaps = true; return t;
}

let shared: { cover: BufferGeometry; pages: BufferGeometry; paper: MeshStandardMaterial; board: MeshStandardMaterial } | null = null;
export const bookParts = () => (shared ??= { cover: coverGeometry(), pages: pagesGeometry(), paper: new MeshStandardMaterial({ map: pageLines(), roughness: .95 }), board: new MeshStandardMaterial({ color: '#f4f1ea', roughness: .9 }) });

const loader = new ImageBitmapLoader(); loader.setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
const cache = new Map<string, Promise<Texture>>();
export function loadTexture(url: string, renderer: WebGLRenderer): Promise<Texture> {
  let p = cache.get(url);
  if (!p) {
    p = loader.loadAsync(url).then((bmp) => { const t = new Texture(bmp as unknown as HTMLImageElement); t.colorSpace = SRGBColorSpace; t.flipY = false; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.needsUpdate = true; renderer.initTexture(t); return t; });
    p.catch(() => cache.delete(url)); cache.set(url, p);
  }
  return p;
}

export class BookModel {
  readonly group = new Group(); readonly cover: Mesh; readonly pages: Mesh; readonly material: MeshStandardMaterial; private sharp = false;
  constructor(readonly book: Book, private renderer: WebGLRenderer, private onReady: () => void) {
    const s = bookParts();
    this.material = new MeshStandardMaterial({ color: book.colour, roughness: .62, metalness: 0 });
    this.cover = new Mesh(s.cover, [this.material, s.board]); this.pages = new Mesh(s.pages, s.paper);
    this.cover.castShadow = this.pages.castShadow = true; this.cover.receiveShadow = this.pages.receiveShadow = true;
    this.cover.userData.id = book.id; this.group.add(this.cover, this.pages); this.group.visible = false; this.group.rotation.order = 'YXZ';
  }
  /** Flat colour first, then the 1024 px artwork, then 2048 px for the book being looked at. */
  async load(size: 1024 | 2048 = 1024) {
    if (this.sharp || (size === 1024 && this.material.map)) return; if (size === 2048) this.sharp = true;
    try { const t = await loadTexture(asset(`books/${this.book.id}/wrap-${size}.webp`), this.renderer); this.material.map = t; this.material.color.set('#fff'); this.material.needsUpdate = true; this.onReady(); } catch { if (size === 2048) this.sharp = false; }
  }
  /** Variance shadow maps also draw receivers, so both flags go together. */
  shadow(on: boolean) { this.cover.castShadow = this.pages.castShadow = this.cover.receiveShadow = this.pages.receiveShadow = on; }
  opacity(v: number) { const on = v < .999; for (const m of [this.material]) { m.transparent = on; m.opacity = v; } this.group.visible = v > .004; }
}

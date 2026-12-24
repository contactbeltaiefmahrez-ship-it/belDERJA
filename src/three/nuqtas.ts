import { BufferAttribute, BufferGeometry, Color, InstancedMesh, MeshStandardMaterial, Matrix4, Quaternion, Vector3, Euler } from 'three';
import ART from './art.json';

const INK = new Color('#16191F'), PAPER = new Color('#FBF7EE'); const MAX = 250;
/** Each cover's own artwork as a set of rhombuses: [x, y, half-diagonal, tone] in millimetres on the front cover. */
const art = ART as unknown as Record<string, [number, number, number, number][]>;
export interface Swarm { x: Float32Array; y: Float32Array; z: Float32Array; s: Float32Array; tone: Uint8Array }

function tile() {
  const d = .16, v = [[0, 1], [1, 0], [0, -1], [-1, 0]]; const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  for (const z of [d, -d]) { const b = pos.length / 3; v.forEach(([x, y]) => { pos.push(x, y, z); nor.push(0, 0, Math.sign(z)); }); if (z > 0) idx.push(b, b + 2, b + 1, b, b + 3, b + 2); else idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  for (let i = 0; i < 4; i++) { const a = v[i], c = v[(i + 1) % 4]; const b = pos.length / 3; const nx = a[1] + c[1] ? (a[0] + c[0]) : (a[0] + c[0]), ny = a[1] + c[1]; pos.push(a[0], a[1], d, c[0], c[1], d, c[0], c[1], -d, a[0], a[1], -d); for (let k = 0; k < 4; k++) nor.push(nx * .707, ny * .707, 0); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx); return g;
}
/** The artwork lifted off the cover: same drawing, spread `k` times wider, in units of one book height. */
export function swarm(id: string, k = 1.5): Swarm {
  const src = [...(art[id] ?? [])].sort((a, b) => b[2] - a[2]).slice(0, MAX); const out: Swarm = { x: new Float32Array(MAX), y: new Float32Array(MAX), z: new Float32Array(MAX), s: new Float32Array(MAX), tone: new Uint8Array(MAX) };
  if (!src.length) return out; const cx = src.reduce((s, p) => s + p[0], 0) / src.length, cy = src.reduce((s, p) => s + p[1], 0) / src.length;
  for (let i = 0; i < MAX; i++) { const p = src[i]; if (!p) { const q = src[i % src.length]; out.x[i] = (q[0] - cx) / 210 * k; out.y[i] = -(q[1] - cy) / 210 * k; out.z[i] = -.5; continue; } out.x[i] = (p[0] - cx) / 210 * k; out.y[i] = -(p[1] - cy) / 210 * k; out.z[i] = -.42 + Math.sin(p[0] * .11 + p[1] * .07) * .13; out.s[i] = p[2] / 210 * k * .82; out.tone[i] = p[3]; }
  return out;
}
export class Nuqtas {
  readonly mesh: InstancedMesh; private m = new Matrix4(); private q = new Quaternion(); private e = new Euler(); private p = new Vector3(); private v = new Vector3(); private c = new Color();
  constructor() { this.mesh = new InstancedMesh(tile(), new MeshStandardMaterial({ roughness: .6 }), MAX); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.mesh.visible = false; for (let i = 0; i < MAX; i++) this.mesh.setColorAt(i, INK); }
  /** Places every tile between two swarms. Each anchor is [centre x, centre y, book height] in world units. */
  set(a: Swarm, A: [number, number, number], b: Swarm, B: [number, number, number], t: number, time: number, grow = 1) {
    for (let i = 0; i < MAX; i++) {
      const late = (i * .618) % 1 * .45; const k = clampS((t - late) / .55); const fly = Math.sin(k * Math.PI);
      const s = (a.s[i] * A[2] * (1 - k) + b.s[i] * B[2] * k) * grow; const drift = Math.sin(time * .7 + i * 1.7) * .012 * (A[2] + B[2]) / 2;
      this.p.set((A[0] + a.x[i] * A[2]) * (1 - k) + (B[0] + b.x[i] * B[2]) * k + fly * Math.sin(i * 2.4) * .5, (A[1] + a.y[i] * A[2]) * (1 - k) + (B[1] + b.y[i] * B[2]) * k + drift, (a.z[i] * A[2]) * (1 - k) + (b.z[i] * B[2]) * k + fly * .5);
      this.e.set(Math.sin(time * .5 + i) * .12 + fly * 2.2, Math.cos(time * .43 + i * 1.3) * .2 + fly * 3.1, 0); this.q.setFromEuler(this.e); this.v.setScalar(Math.max(s, 1e-5)); this.m.compose(this.p, this.q, this.v); this.mesh.setMatrixAt(i, this.m);
      this.c.copy(a.tone[i] ? PAPER : INK).lerp(b.tone[i] ? PAPER : INK, k); this.mesh.setColorAt(i, this.c);
    }
    this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true; this.mesh.visible = true;
  }
}
const clampS = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };

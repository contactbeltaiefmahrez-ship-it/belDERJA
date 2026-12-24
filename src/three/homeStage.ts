import { Matrix4, Quaternion, Euler, Raycaster, Vector2, Vector3 } from 'three';
import type { Book } from '@shared/types';
import { CAM_Z, Engine, PX, clamp, mix, smooth } from './engine';
import { BookModel, H, W } from './book';
import { Nuqtas, swarm, type Swarm } from './nuqtas';
import POSE from './pose.json';

type Pose = [number, number, number, number, number, number];
const RAD = Math.PI / 180;
/** Resting angle of each book in its own world: [yaw, pitch, roll, turn], in degrees. */
const REST: Record<string, [number, number, number, number]> = {
  projet: [24, -5, -3, 90], marketing: [-30, -4, 4, -110], ecommerce: [22, 5, 3, 100], flous: [-26, -8, -5, -90], ai: [30, 3, 5, 120],
  cuisine: [-24, -10, 6, -100], gym: [26, -4, -6, 100], contenu: [-32, 4, -3, -120], freelance: [22, -8, 4, 110], tawasol: [-26, 2, 5, -100],
};
/** A book lying in a pile, front up, spine towards the visitor. */
const LYING = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(new Vector3(0, 0, 1), new Vector3(1, 0, 0), new Vector3(0, 1, 0)));

export interface HomeStageOptions { onHover: (id: string | null, x: number, y: number) => void; onPick: (id: string) => void; onLive: () => void }

/**
 * The living library. DOM first: every book is told where to be by an ordinary element on the page (hero area, pile row, spread),
 * and its position is a pure function of the scroll, so the scene can be scrubbed, reversed or skipped.
 */
export class HomeStage extends Engine {
  private models: BookModel[]; private nuqtas = new Nuqtas(); private swarms: Swarm[]; private hero: HTMLElement; private rows: (HTMLElement | null)[]; private spreads: (HTMLElement | null)[]; private slots: (HTMLElement | null)[]; private pile: HTMLElement | null;
  private awake = 0; private live = false; private hover = -1; private lift: number[]; private ray = new Raycaster(); private v2 = new Vector2(); private e = new Euler(0, 0, 0, 'YXZ'); private q = new Quaternion(); private ac = new AbortController(); private wasLanded: boolean[] = []; private wasOn = false;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement, root: HTMLElement, private books: Book[], private opt: HomeStageOptions) {
    super(canvas, host);
    this.hero = root.querySelector<HTMLElement>('[data-hero-slot]')!; this.pile = root.querySelector<HTMLElement>('.pile'); const pick = (n: string) => books.map((b) => root.querySelector<HTMLElement>(`[data-${n}="${b.id}"]`));
    this.rows = pick('pile'); this.spreads = pick('spread'); this.slots = pick('slot'); this.lift = books.map(() => 0);
    this.models = books.map((b) => { const m = new BookModel(b, this.renderer, this.invalidate); this.scene.add(m.group); return m; });
    this.swarms = books.map((b) => swarm(b.id, 2.15)); this.scene.add(this.nuqtas.mesh);
    const o = { signal: this.ac.signal, passive: true } as const;
    addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; this.pointer.tx = e.clientX / innerWidth * 2 - 1; this.pointer.ty = e.clientY / innerHeight * 2 - 1; this.pointAt(e); }, o);
    addEventListener('click', (e) => { if (this.hover >= 0 && !(e.target as Element).closest('a,button,input,select,textarea,[role=dialog]')) this.opt.onPick(this.books[this.hover].id); }, o);
    const first = Promise.race([Promise.allSettled(this.models.map((m) => m.load(1024))), new Promise((r) => setTimeout(r, 4500))]);
    first.then(() => { this.live = true; this.opt.onLive(); this.invalidate(); });
  }
  private pointAt(e: PointerEvent) {
    let hit = -1;
    if (this.live && scrollY < innerHeight * .5 && !(e.target as Element).closest('a,button,[data-hero-text]')) {
      this.v2.set(e.clientX / this.w * 2 - 1, -(e.clientY / this.h) * 2 + 1); this.ray.setFromCamera(this.v2, this.camera);
      const h = this.ray.intersectObjects(this.models.filter((m) => m.group.visible).map((m) => m.cover), false)[0]; if (h) hit = this.books.findIndex((b) => b.id === h.object.userData.id);
    }
    if (hit !== this.hover) { this.hover = hit; document.documentElement.style.cursor = hit >= 0 ? 'pointer' : ''; }
    this.opt.onHover(hit >= 0 ? this.books[hit].id : null, e.clientX, e.clientY);
  }
  private X = (px: number) => (px - this.w / 2) / PX; private Y = (py: number) => (this.h / 2 - py) / PX;

  protected update(dt: number): boolean {
    if (!this.live) return false;
    this.awake += dt; const vh = this.h, hr = this.hero.getBoundingClientRect(), port = this.w < 900; const set = port ? POSE.portrait : POSE.landscape, pose = set.books as unknown as Record<string, Pose>, [cx, cy] = set.centre;
    const S = Math.min(hr.width / PX / set.fit[0], hr.height / PX / set.fit[1]), px = this.pointer.x, py = this.pointer.y, t = this.time; const heroOn = hr.bottom > -vh * .5;
    // The pile is built from the bottom up, like a real one, and is complete by the time its last row comes into view
    const pr = port ? undefined : this.pile?.getBoundingClientRect(), last = this.models.length - 1, gap = .055; const built = pr ? clamp((vh * .98 - pr.top) / Math.min(vh * .75, pr.height * .9), 0, 1) * (1 + last * gap) : 0;
    // The wall is part of the red opening: it stands behind the books and ends where the red ends
    const edge = this.hero.closest('.hero')!.getBoundingClientRect().bottom; if (heroOn) this.wall.position.set(0, this.Y(edge) * (1 + 1.44 * S / CAM_Z), -1.44 * S); else this.wall.position.set(0, -40, -1.7);
    let any = heroOn, falling = 0;
    for (let i = 0; i < this.models.length; i++) {
      const m = this.models[i], g = m.group, id = this.books[i].id; const row = this.rows[i], slot = this.slots[i], sec = this.spreads[i]; let shown = false; let landed = true;
      this.lift[i] += ((this.hover === i ? 1 : 0) - this.lift[i]) * (1 - Math.exp(-dt / .12));
      const rr = row?.getBoundingClientRect(); const fly = rr && built ? smooth(built - (last - i) * gap) : 0; if (heroOn) falling = Math.max(falling, fly); m.shadow(fly < .02);
      if (heroOn && pose[id] && fly < .999) {
        // It starts exactly where the still picture is, then a small wave runs down the triangle: the books are alive
        const p = pose[id], calm = smooth(this.awake / 2.4), wave = Math.sin(Math.PI * clamp((this.awake - .5 - (1.75 - p[1]) * .2 - (p[0] - cx) * .06) / .95)) ** 2 * .62; const L = Math.max(this.lift[i], wave), gone = port ? smooth((-hr.top + hr.height * .1) / (vh * .75)) : 0;
        const bx = p[0] - cx, by = p[1] - cy, bz = p[2] + L * .55, yaw = px * 5, pit = py * 3.4;
        const x = this.X(hr.left + hr.width / 2) + (bx + bz * Math.sin(yaw * RAD) * .9) * S, y = this.Y(hr.top + hr.height / 2) + (by + bz * Math.sin(pit * RAD) * .9 + Math.sin(t * .75 + i * 1.3) * .035 * calm - gone * (2.2 + i * .14)) * S, z = bz * S;
        this.e.set((p[3] * (1 - L * .7) + pit * .8 + Math.sin(t * .5 + i) * .9 * calm + gone * 50) * RAD, (p[4] * (1 - L * .75) + yaw + Math.sin(t * .42 + i * 2.1) * 1.8 * calm + gone * (i % 2 ? 70 : -70)) * RAD, (p[5] * (1 - L) + Math.sin(t * .36 + i) * .7 * calm + gone * (i % 2 ? -20 : 20)) * RAD, 'YXZ'); this.q.setFromEuler(this.e);
        let s = S * (1 + L * .05);
        if (fly > 0 && rr) {
          const rs = rr.width / PX / H; const arc = Math.sin(fly * Math.PI); g.position.set(mix(x, this.X(rr.left + rr.width / 2), fly), mix(y, this.Y(rr.top + rr.height / 2), fly) + arc * .3, mix(z, -W / 2 * rs, fly) + arc * 1.1); this.q.slerp(LYING, smooth(fly * 1.15)); s = mix(s, rs, fly);
        } else g.position.set(x, y, z);
        g.quaternion.copy(this.q); g.scale.setScalar(s); m.opacity(port ? 1 - smooth((gone - .55) / .4) : 1); shown = m.group.visible; landed = fly > .985;
        if (landed) g.visible = shown = false;
      }
      if (row && !port && this.wasLanded[i] !== landed) { this.wasLanded[i] = landed; row.dataset.landed = landed ? '1' : '0'; }
      if (!shown && slot && sec) {
        const r = slot.getBoundingClientRect(), sr = sec.getBoundingClientRect();
        if (r.bottom > -vh * .25 && r.top < vh * 1.25) {
          const v = ((vh - sr.top) / (vh + sr.height) - .5) * 2, f = Math.sign(v) * Math.abs(v) ** 1.7; const [ry, rx, rz, turn] = REST[id] ?? [22, -4, 0, 90]; const s = Math.min(r.height * .84 / PX / H, r.width * .74 / PX / W);
          g.position.set(this.X(r.left + r.width / 2), this.Y(r.top + r.height / 2) + Math.sin(t * .8 + i) * .05, .25); this.e.set((rx + py * 5 + f * 14 + Math.sin(t * .5) * 1) * RAD, (ry + px * 9 + f * turn + Math.sin(t * .4 + i) * 2.2) * RAD, (rz + f * -8) * RAD, 'YXZ'); g.quaternion.setFromEuler(this.e); g.scale.setScalar(s); m.opacity(1); m.shadow(Math.abs(v) < .62);
          shown = true; any = true; if (this.w >= 900 || devicePixelRatio > 2.2) { if (Math.abs(v) < .8) void m.load(2048); }
        }
      }
      if (!shown) g.visible = false;
    }
    this.placeNuqtas(vh); if (this.wall.visible) (this.wall.material as { opacity: number }).opacity = .26 * (1 - smooth(falling * 5));
    const on = any || this.nuqtas.mesh.visible, draw = on || this.wasOn; this.wasOn = on; return draw;   // one last frame clears the canvas
  }

  private placeNuqtas(vh: number) {
    const n = this.spreads.length; let cur = -1;
    for (let i = 0; i < n; i++) { const s = this.spreads[i]; if (s && s.getBoundingClientRect().top < vh * .92) cur = i; }
    const first = this.spreads[0]?.getBoundingClientRect(), last = this.spreads[n - 1]?.getBoundingClientRect();
    if (!first || !last || first.top > vh || last.bottom < 0) { this.nuqtas.mesh.visible = false; return; }
    const anchor = (i: number): [number, number, number] => { const r = this.slots[i]!.getBoundingClientRect(); const x = this.X(r.left + r.width / 2); return [this.w < 900 ? x : x + Math.sign(x) * .55, this.Y(r.top + r.height / 2), Math.min(r.height * .84 / PX, r.width * .74 / PX / W * H)]; };
    const i = Math.max(0, cur), prev = Math.max(0, i - 1); const top = this.spreads[i]!.getBoundingClientRect().top; const t = i === 0 ? 1 : smooth((vh * .92 - top) / (vh * .8)); const grow = i === 0 ? smooth((vh * .95 - top) / (vh * .55)) : 1;
    this.nuqtas.set(this.swarms[prev], anchor(prev), this.swarms[i], anchor(i), t, this.time, grow);
  }
  /** For tests and screenshots: jump to a settled state. */
  settle() { this.live = true; this.awake = Math.max(this.awake, 9); }
  dispose() { this.ac.abort(); document.documentElement.style.cursor = ''; this.rows.forEach((r) => { if (r) delete r.dataset.landed; }); super.dispose(); }
}
export const unit = clamp;

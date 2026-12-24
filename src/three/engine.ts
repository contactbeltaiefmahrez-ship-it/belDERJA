import { AmbientLight, Color, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, ShadowMaterial, SRGBColorSpace, NoToneMapping, VSMShadowMap, WebGLRenderer } from 'three';

/** 1 world unit = 100 CSS pixels at z = 0, so DOM boxes and 3D objects share one coordinate system. */
export const PX = 100; export const CAM_Z = 16;
export type Quality = 'high' | 'medium' | 'low';

export function webglAvailable(): boolean {
  try { const c = document.createElement('canvas'); const gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: false }); if (!gl) return false; gl.getExtension('WEBGL_lose_context')?.loseContext(); return true; } catch { return false; }
}
/** Reduced motion, data saver and very small phones get still pictures instead of the live scene. */
export function wants3D(): boolean {
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || n.connection?.saveData || /(^|-)2g$/.test(n.connection?.effectiveType ?? '')) return false;
  if ((n.deviceMemory ?? 4) < 2 || (n.hardwareConcurrency ?? 4) < 3) return false;
  return webglAvailable();
}

export abstract class Engine {
  readonly renderer: WebGLRenderer; readonly scene = new Scene(); readonly camera = new PerspectiveCamera(30, 1, 1, 60); readonly key: DirectionalLight; readonly wall: Mesh;
  protected w = 1; protected h = 1; protected pointer = { x: 0, y: 0, tx: 0, ty: 0 }; protected quality: Quality; private raf = 0; private last = 0; private slow = 0; private frames = 0; private dirty = true; private running = false; protected time = 0; private maxDpr: number;
  /** Tests stop the loop and draw single frames. */
  static manual = typeof window !== 'undefined' && (window as unknown as { __bdManual?: boolean }).__bdManual === true;
  constructor(readonly canvas: HTMLCanvasElement, protected host: HTMLElement) {
    const small = Math.min(innerWidth, innerHeight) < 700; this.quality = small ? 'medium' : 'high'; this.maxDpr = small ? 1.75 : 2;
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance', stencil: false }); const r = this.renderer;
    r.outputColorSpace = SRGBColorSpace; r.toneMapping = NoToneMapping; r.setClearColor(0, 0); r.shadowMap.enabled = true; r.shadowMap.type = this.quality === 'high' ? VSMShadowMap : PCFShadowMap;
    this.scene.add(new AmbientLight('#fff', .5), new HemisphereLight('#ffffff', '#d8cfc0', .95)); this.scene.environment = softbox(r); this.scene.environmentIntensity = .15;
    const k = this.key = new DirectionalLight('#fff8ee', 2.05); k.position.set(-6, 8, 12); k.castShadow = true; const s = k.shadow; s.mapSize.setScalar(this.quality === 'high' ? 2048 : 1024); s.radius = this.quality === 'high' ? 13 : 6; s.blurSamples = 16; s.bias = -.0006; s.normalBias = .02; s.camera.near = 2; s.camera.far = 34; this.scene.add(k, k.target);
    this.wall = new Mesh(new PlaneGeometry(80, 80).translate(0, 40, 0), new ShadowMaterial({ color: '#1a0d08', opacity: .26 })); this.wall.position.set(0, -40, -1.7); this.wall.receiveShadow = true; this.scene.add(this.wall);
    this.camera.position.z = CAM_Z; this.resize(); if (Engine.manual) (window as unknown as { __stage?: Engine }).__stage = this;
  }
  resize() {
    const b = this.host.getBoundingClientRect(); this.w = Math.max(1, b.width); this.h = Math.max(1, b.height); const dpr = Math.min(devicePixelRatio || 1, this.maxDpr);
    this.renderer.setPixelRatio(dpr); this.renderer.setSize(this.w, this.h, false); const vh = this.h / PX; this.camera.aspect = this.w / this.h; this.camera.fov = 2 * Math.atan(vh / 2 / CAM_Z) * 180 / Math.PI; this.camera.updateProjectionMatrix();
    const c = this.key.shadow.camera; const hw = this.w / PX / 2 + 1.5, hh = vh / 2 + 1.5; c.left = -hw; c.right = hw; c.top = hh; c.bottom = -hh; c.updateProjectionMatrix(); this.dirty = true;
  }
  invalidate = () => { this.dirty = true; };
  start() { if (this.running) return; this.running = true; this.last = performance.now(); if (!Engine.manual) this.raf = requestAnimationFrame(this.loop); }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }
  private loop = (t: number) => { if (!this.running) return; this.raf = requestAnimationFrame(this.loop); this.step(Math.min(64, t - this.last)); this.adapt(t - this.last); this.last = t; };
  step(ms: number) {
    this.time += ms / 1000; const p = this.pointer, k = 1 - Math.exp(-ms / 160); p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k;
    if (this.update(ms / 1000) || this.dirty) { this.dirty = false; this.renderer.render(this.scene, this.camera); }
  }
  /** Drops resolution, then shadows, when a phone cannot keep up. */
  private adapt(ms: number) {
    if (document.hidden || ms > 400) return; this.frames++; this.slow += ms > 30 ? 1 : 0;
    if (this.frames < 70) return; const bad = this.slow / this.frames; this.frames = this.slow = 0; if (bad < .45) return;
    if (this.maxDpr > 1.3) { this.maxDpr = 1.25; this.resize(); } else if (this.maxDpr > 1) { this.maxDpr = 1; this.resize(); } else if (this.renderer.shadowMap.enabled) { this.renderer.shadowMap.enabled = false; this.key.castShadow = false; this.quality = 'low'; this.wall.visible = false; this.scene.traverse((o) => { const m = (o as Mesh).material; (Array.isArray(m) ? m : m ? [m] : []).forEach((x) => { x.needsUpdate = true; }); }); }
  }
  /** Returns true when something moved. */
  protected abstract update(dt: number): boolean;
  dispose() { this.stop(); this.renderer.dispose(); this.renderer.forceContextLoss(); }
}

/** Studio softboxes drawn once into a tiny environment map: matte covers catch a soft edge of light. */
function softbox(r: WebGLRenderer) {
  const s = new Scene(); s.background = new Color('#8f8b85'); const g = new PlaneGeometry(1, 1);
  const panel = (x: number, y: number, z: number, w: number, h: number, v: number) => { const m = new Mesh(g, new MeshBasicMaterial({ color: new Color(v, v * .98, v * .95), side: 2 })); m.position.set(x, y, z); m.scale.set(w, h, 1); m.lookAt(0, 0, 0); s.add(m); };
  panel(-6, 5, 5, 7, 5, 7); panel(7, 2, 4, 3, 7, 2.6); panel(0, -7, 1, 9, 5, .5); panel(0, 8, -3, 9, 3, 3);
  const p = new PMREMGenerator(r); const t = p.fromScene(s, .05).texture; p.dispose(); return t;
}
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

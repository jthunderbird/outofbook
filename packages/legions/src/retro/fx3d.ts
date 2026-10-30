// The 32, 64 and 128-bit effects, built from primitives the way each console did
// them. PS1: flat-colored low-polygon shapes that flicker in steps. N64: soft
// additive sprites and rings. PS2: many glowing particles and point lights (and,
// with the scene's bloom, glare). Shared by the mockup's stage and the game.
import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PointLight,
  Quaternion,
  RingGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
  type Object3D,
} from "three";
import type { Fx } from "./action";
import type { Era3d } from "./kit3d";
import { PAL } from "./palettes";
import type { Space } from "./puppet";
import { ThornFx3d } from "./thorn/fx3d";

const hash = (x: number, y = 0, k = 0) => {
  let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => v * v * (3 - 2 * v);
const Y = new Vector3(0, 1, 0);

const soft = (inner = "rgba(255,255,255,1)", mid = "rgba(255,255,255,0.4)") => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, inner);
  gr.addColorStop(0.35, mid);
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
};
const flameTex = () => {
  const c = document.createElement("canvas");
  c.width = 48;
  c.height = 96;
  const g = c.getContext("2d")!;
  const gr = g.createLinearGradient(0, 96, 0, 0);
  gr.addColorStop(0, "rgba(200,40,10,0.9)");
  gr.addColorStop(0.4, "rgba(255,150,30,0.9)");
  gr.addColorStop(0.8, "rgba(255,230,120,0.6)");
  gr.addColorStop(1, "rgba(255,255,200,0)");
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(8, 96);
  g.quadraticCurveTo(0, 50, 24, 0);
  g.quadraticCurveTo(48, 50, 40, 96);
  g.fill();
  return new CanvasTexture(c);
};
// ----------------------------------------------------------------- effects
export class FxLayer {
  private root = new Group();
  private soft = soft();
  private hot = soft("rgba(255,255,255,1)", "rgba(255,240,200,0.6)");
  private flame = flameTex();
  private pool = new Map<string, Object3D[]>();
  private lights: PointLight[] = [];
  private thornKit: ThornFx3d | null = null;
  constructor(
    private era: Era3d,
    scene: Object3D,
    private space: Space,
  ) {
    scene.add(this.root);
    if (era === "ps2")
      for (let i = 0; i < 3; i++) {
        const l = new PointLight(0xffffff, 0, 5);
        this.root.add(l);
        this.lights.push(l);
      }
  }
  /** a flat-colored (PS1) or soft additive (N64, PS2) billboard */
  private spriteMat(color: number | string, additive = true): SpriteMaterial {
    if (this.era === "ps1") return new SpriteMaterial({ color });
    return new SpriteMaterial({ map: this.soft, color, blending: additive ? AdditiveBlending : undefined, transparent: true, depthWrite: false });
  }
  private get(kind: string, n: number, make: () => Object3D): Object3D[] {
    let list = this.pool.get(kind);
    if (!list) {
      list = [];
      this.pool.set(kind, list);
    }
    while (list.length < n) {
      const o = make();
      o.visible = false;
      this.root.add(o);
      list.push(o);
    }
    return list;
  }
  private seg(a: Vector3, b: Vector3, r: number, mesh: Mesh) {
    const d = b.clone().sub(a);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.scale.set(r, d.length(), r);
    mesh.quaternion.copy(new Quaternion().setFromUnitVectors(Y, d.normalize()));
  }
  update(list: Fx[], tm: number) {
    for (const objs of this.pool.values()) objs.forEach((o) => (o.visible = false));
    this.lights.forEach((l) => (l.intensity = 0));
    const step = Math.floor(tm * (this.era === "ps1" ? 12 : this.era === "n64" ? 20 : 30));
    let li = 0;
    const counters: Record<string, number> = {};
    for (const f of list) {
      const idx = (counters[f.kind] = (counters[f.kind] ?? -1) + 1);
      const light = this.era === "ps2" ? this.lights[li++ % 3] : null;
      switch (f.kind) {
        case "portal":
          this.portal(f, tm, step, light);
          break;
        case "pit":
          this.pit(f, tm, step, light);
          break;
        case "bolt":
          this.bolt(f, step, light);
          break;
        case "slash":
          this.slash(f);
          break;
        case "dust":
          this.dust(f, idx);
          break;
        case "flash":
          this.flash(f, idx, light);
          break;
        case "debris":
          this.debris(f);
          break;
        case "wither":
          this.wither(f, tm);
          break;
        case "charge":
          this.charge(f, tm);
          break;
        case "thorns":
        case "vines":
        case "trap":
        case "tree":
        case "mound":
        case "leaves":
        case "flowers":
        case "shock":
          this.thornFx(f, tm, step, idx);
          break;
      }
    }
  }
  private portal(f: Fx, tm: number, step: number, light: PointLight | null) {
    const e = this.era;
    const k = ease(f.p);
    if (k < 0.02) return;
    const c = this.space.world(f.x, f.y, f.lift ?? 1.7);
    const ground = this.space.world(f.x, f.y, 0);
    const colors = e === "ps1" ? [0xffffff, 0x7ae0ff, 0x3a5ae8] : [0xff5ad0, 0xffd23a, 0x5affb0, 0x5ac8ff, 0xa070ff];
    const n = colors.length;
    const rings = this.get("portal-ring", n, () => {
      if (e === "ps1") return new Mesh(new CylinderGeometry(1, 1, 0.04, 8), new MeshBasicMaterial({ color: 0xffffff }));
      return new Mesh(new RingGeometry(0.86, 1, 40), new MeshBasicMaterial({ color: 0xffffff, side: DoubleSide, blending: AdditiveBlending, transparent: true, depthWrite: false }));
    });
    rings.forEach((o, i) => {
      if (i >= n) return;
      const m = o as Mesh;
      m.visible = true;
      m.position.copy(c);
      const r = (0.75 - i * (e === "ps1" ? 0.17 : 0.12)) * k;
      m.scale.set(r, e === "ps1" ? 1 : r, r);
      if (e === "ps1") m.position.y += 0.05 + i * 0.03;
      else {
        // a portal on the ground lies flat on it; one in the air tilts toward the camera
        const ground = (f.lift ?? 1.7) < 0.2;
        m.rotation.set(-Math.PI / 2 + (ground ? 0 : 0.25), 0, tm * (2 + i) * (i % 2 ? -1 : 1));
        if (ground) m.position.y += 0.06 + i * 0.012;
      }
      (m.material as MeshBasicMaterial).color.setHex(e === "ps1" ? colors[(i + step) % n] : colors[i]);
    });
    const beam = this.get(
      "portal-beam",
      1,
      () =>
        new Mesh(
          new CylinderGeometry(1, 1, 1, e === "ps1" ? 6 : 16, 1, true),
          new MeshBasicMaterial({ color: 0xbfefff, side: DoubleSide, transparent: e !== "ps1", opacity: 0.35, blending: e === "ps1" ? undefined : AdditiveBlending, depthWrite: false }),
        ),
    )[0] as Mesh;
    beam.visible = true;
    const hgt = Math.max(0.1, c.y - ground.y);
    beam.position.set(c.x, ground.y + hgt / 2, c.z);
    beam.scale.set(0.5 * k, hgt, 0.5 * k);
    (beam.material as MeshBasicMaterial).color.setHex(e === "ps1" && step % 2 ? 0x7ae0ff : 0xbfefff);
    if (e !== "ps1") {
      const glow = this.get("portal-glow", 1, () => new Sprite(this.spriteMat(0xffffff)))[0] as Sprite;
      glow.visible = true;
      glow.position.copy(c);
      glow.position.y = Math.max(glow.position.y, 0.15);
      glow.scale.setScalar(2.2 * k);
      (glow.material as SpriteMaterial).color.setHex(0x9ae8ff);
    }
    if (e === "ps2") {
      const sp = this.get("portal-spark", 70, () => new Sprite(this.spriteMat(0xffffff)));
      sp.forEach((o, i) => {
        const a = tm * (1 + (i % 5) * 0.5) + (i / 70) * 6.28 * 3;
        const rad = (0.2 + (i % 7) * 0.1) * k;
        o.visible = true;
        o.position.set(c.x + Math.cos(a) * rad, c.y + Math.sin(i + tm * 2) * 0.05, c.z + Math.sin(a) * rad * 0.8);
        (o as Sprite).scale.setScalar(0.07);
        (o as Sprite).material.color.setHex(colors[i % 5]);
      });
      if (light) {
        light.position.copy(c).add(new Vector3(0, -0.4, 0));
        light.color.setHex(0x9ae8ff);
        light.intensity = 8 * k;
      }
    }
  }
  private pit(f: Fx, tm: number, step: number, light: PointLight | null) {
    const e = this.era;
    const k = ease(f.p);
    if (k < 0.02) return;
    const c = this.space.world(f.x, f.y, 0);
    const hole = this.get("pit-hole", 1, () => new Mesh(new CircleGeometry(1, 16), new MeshBasicMaterial({ color: 0x1a0408 })))[0] as Mesh;
    hole.visible = true;
    hole.rotation.x = -Math.PI / 2;
    hole.position.set(c.x, 0.02, c.z);
    hole.scale.setScalar(0.5 * k);
    const n = e === "ps1" ? 6 : e === "n64" ? 9 : 36;
    const fl = this.get("pit-flame", n, () => {
      if (e === "ps1") return new Mesh(new ConeGeometry(1, 1, 5), new MeshBasicMaterial({ color: 0xff7a1a }));
      const s = new Sprite(new SpriteMaterial({ map: this.flame, blending: AdditiveBlending, transparent: true, depthWrite: false }));
      return s;
    });
    fl.forEach((o, i) => {
      if (i >= n) return;
      o.visible = true;
      const ang = (i / n) * 6.28 + i;
      const rad = 0.42 * k * (e === "ps2" ? 0.3 + hash(i, 1) * 0.7 : 0.8);
      const hh = (0.5 + 0.55 * hash(i, step, 3)) * k * (e === "ps2" ? 0.7 + hash(i, 2) * 0.7 : 1);
      if (e === "ps1") {
        const m = o as Mesh;
        m.position.set(c.x + Math.cos(ang) * rad, hh / 2, c.z + Math.sin(ang) * rad * 0.8);
        m.scale.set(0.12, hh, 0.12);
        (m.material as MeshBasicMaterial).color.setHex(i % 2 ? 0xffd23a : 0xff7a1a);
      } else {
        const s = o as Sprite;
        s.position.set(c.x + Math.cos(ang) * rad, hh * 0.55, c.z + Math.sin(ang) * rad * 0.8);
        s.scale.set(e === "ps2" ? 0.2 : 0.3, hh * 1.1, 1);
      }
    });
    if (e === "ps2") {
      const em = this.get("pit-ember", 24, () => new Sprite(this.spriteMat(0xffb040)));
      em.forEach((o, i) => {
        o.visible = true;
        const u = (tm * 0.9 + hash(i, 1)) % 1;
        o.position.set(c.x + (hash(i, 2) - 0.5) * 0.7 * k, 0.1 + u * 1.5 * k, c.z + (hash(i, 3) - 0.5) * 0.5 * k);
        (o as Sprite).scale.setScalar(0.05 * (1 - u));
      });
      if (light) {
        light.position.set(c.x, 0.6, c.z);
        light.color.setHex(0xff7a30);
        light.intensity = 9 * k * (0.8 + 0.2 * Math.sin(tm * 30));
      }
    }
  }
  private bolt(f: Fx, step: number, light: PointLight | null) {
    const e = this.era;
    const a = (f.lift ?? 0) > 2 ? this.space.world(f.x, f.y, f.lift) : this.space.world(f.x2 ?? f.x, f.y2 ?? f.y, 0.5);
    const b = (f.lift ?? 0) > 2 ? this.space.world(f.x, f.y, 0.55) : this.space.world(f.x, f.y, 0.5);
    const n = e === "ps1" ? 4 : e === "n64" ? 7 : 10;
    const segs = this.get("bolt", n + 4, () => new Mesh(new CylinderGeometry(1, 1, 1, e === "ps1" ? 4 : 6), new MeshBasicMaterial({ color: 0xffffff })));
    const pts: Vector3[] = [a];
    for (let i = 1; i < n; i++) {
      const t = i / n;
      pts.push(
        a
          .clone()
          .lerp(b, t)
          .add(new Vector3((hash(i, step, 1) - 0.5) * 0.6, (hash(i, step, 2) - 0.5) * (f.lift ? 0.15 : 0.5), (hash(i, step, 3) - 0.5) * 0.4)),
      );
    }
    pts.push(b);
    segs.forEach((o, i) => {
      if (i >= n) return;
      o.visible = true;
      this.seg(pts[i], pts[i + 1], e === "ps1" ? 0.05 : 0.04, o as Mesh);
      ((o as Mesh).material as MeshBasicMaterial).color.setHex(e === "ps1" ? (i % 2 ? 0xffffff : 0xfff08a) : 0xffffff);
    });
    if (e === "ps2")
      for (let br = 0; br < 4; br++) {
        const o = segs[n + br] as Mesh;
        o.visible = true;
        const p0 = pts[2 + br];
        this.seg(p0, p0.clone().add(new Vector3((br % 2 ? 1 : -1) * 0.35, -0.25 - hash(br, step) * 0.2, (hash(br, step, 5) - 0.5) * 0.3)), 0.02, o);
        (o.material as MeshBasicMaterial).color.setHex(0xbfefff);
      }
    if (e !== "ps1") {
      const h = this.get("bolt-halo", 2, () => new Sprite(this.spriteMat(0x8fe8ff)));
      h.forEach((o, i) => {
        o.visible = true;
        o.position.copy(i ? a : b);
        (o as Sprite).scale.setScalar(i ? 0.8 : 1.6);
      });
    }
    if (light) {
      light.position.copy(b).add(new Vector3(0, 0.5, 0));
      light.color.setHex(0x9ae8ff);
      light.intensity = 14;
    }
  }
  private slash(f: Fx) {
    const e = this.era;
    const c = this.space.world(f.x, f.y, f.lift ?? 0.5);
    const arc = this.get("slash", 1, () => {
      const m = new Mesh(
        new RingGeometry(0.7, 0.85, e === "ps1" ? 6 : 24, 1, 0, e === "ps1" ? 2.2 : 2.0),
        new MeshBasicMaterial({ color: 0xffffff, side: DoubleSide, transparent: e !== "ps1", blending: e === "ps1" ? undefined : AdditiveBlending, depthWrite: false }),
      );
      return m;
    })[0] as Mesh;
    arc.visible = true;
    arc.position.copy(c);
    arc.rotation.set(-0.5, 0, -0.4 + ease(f.p) * -2.2);
    arc.scale.setScalar(0.9);
    (arc.material as MeshBasicMaterial).opacity = e === "ps1" ? 1 : 1 - clamp((f.p - 0.6) / 0.4);
    (arc.material as MeshBasicMaterial).color.setHex(e === "ps2" ? 0xbfefff : 0xffffff);
    if (e === "ps2") {
      const sp = this.get("slash-spark", 14, () => new Sprite(this.spriteMat(0xffffff)));
      sp.forEach((o, i) => {
        o.visible = true;
        const a = -0.4 + ease(f.p) * -2.2 + i * 0.12;
        o.position.set(c.x + Math.cos(a) * 0.85, c.y + Math.sin(a) * 0.85 * 0.8, c.z + 0.1);
        (o as Sprite).scale.setScalar(0.06 * (1 - i / 14));
      });
    }
  }
  private dust(f: Fx, idx: number) {
    const e = this.era;
    const c = this.space.world(f.x, f.y, 0);
    const n = e === "ps1" ? 4 : 7;
    const sp = this.get(`dust${idx}`, n, () => new Sprite(this.spriteMat(0xd8d8e0, false)));
    sp.forEach((o, i) => {
      if (i >= n) return;
      o.visible = true;
      const dir = i % 2 ? 1 : -1;
      o.position.set(c.x + dir * f.p * (0.2 + hash(i, 1) * 0.5), 0.1 + f.p * 0.3, c.z + (hash(i, 2) - 0.5) * 0.4);
      (o as Sprite).scale.setScalar((0.12 + f.p * 0.2) * (e === "ps1" ? 1 : 1.3));
      ((o as Sprite).material as SpriteMaterial).opacity = e === "ps1" ? 1 : 1 - f.p;
      if (e === "ps1" && f.p > 0.8) o.visible = false;
    });
  }
  private flash(f: Fx, idx: number, light: PointLight | null) {
    const e = this.era;
    const c = this.space.world(f.x, f.y, 0.5);
    const s = this.get(`flash${idx}`, 1, () => new Sprite(this.spriteMat(0xbfefff)))[0] as Sprite;
    s.visible = e !== "ps1" || f.p < 0.6;
    s.position.copy(c);
    s.scale.setScalar((0.6 + ease(f.p) * 1.4) * (e === "ps1" ? 0.8 : 1.2));
    (s.material as SpriteMaterial).opacity = e === "ps1" ? 1 : 1 - f.p;
    (s.material as SpriteMaterial).color.setHex(f.p < 0.25 ? 0xffffff : 0x9ae8ff);
    if (light) {
      light.position.copy(c);
      light.color.setHex(0x9ae8ff);
      light.intensity = 10 * (1 - f.p);
    }
  }
  private debris(f: Fx) {
    const e = this.era;
    const a = this.space.world(f.x, f.y, 0.3);
    const b = this.space.world(f.x2 ?? f.x, f.y2 ?? f.y, f.lift ?? 0.3);
    const n = e === "ps1" ? 8 : e === "n64" ? 14 : 30;
    const bits = this.get("debris", n, () => {
      const stone = new Color(PAL.storm.w.stone);
      const m = e === "ps2" ? new MeshStandardMaterial({ color: stone, roughness: 0.8 }) : new MeshLambertMaterial({ color: stone });
      return new Mesh(new BoxGeometry(1, 1, 1), m);
    });
    bits.forEach((o, i) => {
      if (i >= n) return;
      const d = hash(i, 1, 1) * 0.25;
      const u = clamp((f.p - d) / (1 - d * 1.2));
      const pos = a.clone().lerp(b, u);
      pos.y += Math.sin(Math.PI * u) * (1.0 + hash(i, 3, 3));
      pos.x += (hash(i, 2, 2) - 0.5) * 0.4;
      o.visible = true;
      o.position.copy(pos);
      const s = (e === "ps1" ? 0.1 : e === "n64" ? 0.08 : 0.06) * (0.6 + hash(i, 5, 5));
      o.scale.setScalar(s);
      o.rotation.set(u * 6 + i, u * 4, 0);
      ((o as Mesh).material as MeshBasicMaterial).color.set(hash(i, 4, 4) > 0.5 ? PAL.storm.w.stone : PAL.storm.w.stone2);
    });
  }
  private wither(f: Fx, tm: number) {
    const e = this.era;
    const c = this.space.world(f.x, f.y, 0);
    const n = e === "ps1" ? 5 : e === "n64" ? 10 : 20;
    const sp = this.get("wither", n, () => new Sprite(this.spriteMat(0x9a8ab8)));
    sp.forEach((o, i) => {
      if (i >= n) return;
      o.visible = true;
      const a = tm * 3 + (i / n) * 6.28;
      const rise = ((tm * 0.7 + i / n) % 1) * 1.1;
      o.position.set(c.x + Math.cos(a) * (0.45 - rise * 0.2), 0.1 + rise, c.z + Math.sin(a) * (0.35 - rise * 0.1));
      (o as Sprite).scale.setScalar(e === "ps1" ? 0.1 : 0.14);
      (o as Sprite).material.color.setHex(i % 2 ? 0x8a7aa8 : 0xd0c8e0);
    });
  }
  private charge(f: Fx, tm: number) {
    const e = this.era;
    const c = this.space.world(f.x, f.y, 0);
    const n = e === "ps1" ? 5 : 9;
    const sp = this.get("charge", n, () => new Sprite(this.spriteMat(0x7ae0ff)));
    sp.forEach((o, i) => {
      if (i >= n) return;
      o.visible = true;
      const a = tm * 8 + (i / n) * 6.28;
      o.position.set(c.x + Math.cos(a) * 0.45, 0.3 + Math.sin(tm * 6 + i) * 0.2 + f.p * 0.4, c.z + Math.sin(a) * 0.4);
      (o as Sprite).scale.setScalar(0.1);
    });
  }
  /** The Thornwood's effects (thorn/fx3d.ts), on the same pool. */
  private thornFx(f: Fx, tm: number, step: number, idx: number) {
    this.thornKit ??= new ThornFx3d(
      this.era,
      this.space,
      (kind, n, make) => this.get(kind, n, make),
      (c, additive) => this.spriteMat(c, additive),
      () => this.root,
    );
    this.thornKit.draw(f, tm, step, idx);
  }
}

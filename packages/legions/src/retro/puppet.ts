// One 3D figure on a stage: places it for each frame of an action and applies
// the frame's mode (sinking through a portal, dropping out of one, being cut,
// shattered, burned, withered or squashed). Shared by the mockup's stage and the
// game's figures.
import { Color, Plane, Vector3, type Material, type Mesh, type Object3D } from "three";
import { PORTAL, type Actor } from "./action";
import type { Figure3d } from "./storm3d";

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => v * v * (3 - 2 * v);

/** Where board squares are in the world. */
export interface Space {
  /** The point over square (x, y) in board terms (a square is 1 across), lift squares up. */
  world(x: number, y: number, lift?: number): Vector3;
  /** The world length of one square. */
  unit: number;
}

interface Tracked {
  mat: Material & { color: Color; opacity: number; transparent: boolean };
  color: Color;
  emissive?: Color;
}

/** One figure on the stage: places it and applies the frame's mode. */
export class Puppet {
  /** What is placed, turned and squashed: the figure itself, or (in the game) the figure's own root on its square. */
  readonly root: Object3D;
  private mats: Tracked[] = [];
  constructor(
    private fig: Figure3d,
    private space: Space,
    target: Object3D = fig.root,
    /** How big the figure stands against a square. */
    private fit = 1,
  ) {
    this.root = target;
    const seen = new Set<Material>();
    fig.root.traverse((o) => {
      const m = (o as Mesh).material as (Material & { color?: Color; emissive?: Color }) | undefined;
      if (m && m.color && !seen.has(m)) {
        seen.add(m);
        this.mats.push({ mat: m as Tracked["mat"], color: m.color.clone(), emissive: m.emissive?.clone() });
      }
    });
  }
  private tint(to: Color, k: number, alpha = 1) {
    for (const t of this.mats) {
      t.mat.color.copy(t.color).lerp(to, k);
      const e = (t.mat as unknown as { emissive?: Color }).emissive;
      if (e && t.emissive) e.copy(t.emissive).lerp(to, k * 0.6);
      t.mat.transparent = alpha < 1;
      t.mat.opacity = alpha;
    }
  }
  /** Hides everything below the floor (a piece sinking through a portal). */
  private clipped: string | null = null;
  /** Hides what is below the floor (sinking through a portal), or above a portal's plane (dropping out of one). */
  clip(on: "floor" | "portal" | null) {
    if (on === this.clipped) return;
    this.clipped = on;
    for (const t of this.mats) {
      t.mat.clippingPlanes = on === "floor" ? [new Plane(new Vector3(0, 1, 0), 0)] : on === "portal" ? [new Plane(new Vector3(0, -1, 0), PORTAL * this.space.unit)] : null;
      t.mat.needsUpdate = true;
    }
  }
  /** Poses the figure and places it for an actor; yaw is the way it faces (about the vertical). */
  apply(a: Actor, tm: number, yaw: number) {
    this.fig.pose(a.anim, tm, a.ap);
    const r = this.root;
    r.visible = a.mode !== "hidden";
    r.scale.setScalar(a.sc * this.fit);
    r.rotation.set(0, yaw, a.tilt);
    const w = this.space.world(a.x, a.y, a.lift);
    w.x += a.shake * this.space.unit;
    r.position.copy(w);
    this.tint(new Color(), 0, 1);
    this.clip(null);
    const p = a.p;
    switch (a.mode) {
      case "sink":
        r.position.y -= ease(p) * 1.2;
        this.clip("floor");
        break;
      case "emerge":
        this.clip("portal");
        break;
      case "squash":
        r.scale.set(1 + 0.5 * p, 1 - 0.85 * p, 1 + 0.5 * p).multiplyScalar(this.fit);
        this.tint(new Color(), 0, 1 - 0.3 * p);
        break;
      case "cut":
        r.rotation.z = -a.face * 1.4 * ease(p);
        r.position.y -= 0.2 * ease(p);
        r.position.x += a.face * 0.2 * ease(p);
        this.tint(new Color(0xffffff), 0.3 * (1 - p), 1 - ease(clamp((p - 0.6) / 0.4)));
        break;
      case "shatter":
      case "rebuild": {
        const q = a.mode === "shatter" ? p : 1 - p;
        r.scale.setScalar(Math.max(0.001, 1 - q) * this.fit);
        r.rotation.y += q * 3;
        if (q > 0.98) r.visible = false;
        break;
      }
      case "burn": {
        const late = clamp((p - 0.6) / 0.4);
        r.scale.set(1, 1 - 0.5 * late, 1).multiplyScalar(this.fit);
        r.position.y -= 0.25 * late;
        this.tint(new Color(0xff5a10), Math.min(1, p * 1.4) * 0.9, 1 - ease(clamp((p - 0.8) / 0.2)));
        break;
      }
      case "wither": {
        r.scale.set(1 - 0.2 * p, 1 - 0.45 * p, 1 - 0.2 * p).multiplyScalar(this.fit);
        this.tint(new Color(0x6a6478), Math.min(1, p * 1.3), 1 - ease(clamp((p - 0.7) / 0.3)));
        break;
      }
      case "wood": {
        // turns to wood, then cracks and crumbles away
        const q = clamp((p - 0.62) / 0.38);
        this.tint(new Color(0x6a4a2a), Math.min(1, p * 2.2));
        r.scale.setScalar(Math.max(0.001, 1 - ease(q)) * this.fit);
        r.rotation.y += q * 2;
        r.position.y -= 0.1 * q;
        if (q > 0.98) r.visible = false;
        break;
      }
      case "swallow": {
        // shrinks into the flower
        const q = ease(p);
        r.scale.set(1 - 0.6 * q, 1 - 0.97 * q, 1 - 0.6 * q).multiplyScalar(this.fit);
        this.tint(new Color(0x4a9a3a), q * 0.7);
        if (p > 0.98) r.visible = false;
        break;
      }
      default:
        break;
    }
  }
}

// The Thornwood's 32, 64 and 128-bit effects, built from primitives the way each console
// did: PS1 flat-colored low-poly shapes that flicker in steps, N64 soft round shapes, PS2
// many small parts and point lights. Thorns drag a piece under, vines carpet the board, a
// flytrap swallows, a tree grows, earth heaves, leaves fly, flowers spring and a slam rings.
import { BoxGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, RingGeometry, SphereGeometry, type Object3D, type SpriteMaterial } from "three";
import type { Fx } from "../action";
import type { Era3d } from "../kit3d";
import { PAL } from "../palettes";
import type { Space } from "../puppet";

const hash = (x: number, y = 0, k = 0) => {
  let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => v * v * (3 - 2 * v);
const cone = new ConeGeometry(1, 1, 5).translate(0, 0.5, 0);
const ball = new SphereGeometry(1, 8, 6);
const leafPlane = new PlaneGeometry(1, 1);
const colors = (f: Fx) => (f.pal ?? PAL.thorn.w) as Record<string, string>;
type Pool = (kind: string, n: number, make: () => Object3D) => Object3D[];

export class ThornFx3d {
  constructor(
    private era: Era3d,
    private space: Space,
    private get: Pool,
    private spriteMat: (color: number | string, additive?: boolean) => SpriteMaterial,
    private root: () => Group,
  ) {}

  draw(f: Fx, tm: number, step: number, idx: number) {
    switch (f.kind) {
      case "thorns":
        return this.thorns(f, tm, step);
      case "vines":
        return this.vines(f, tm);
      case "trap":
        return this.trap(f, tm);
      case "tree":
        return this.tree(f);
      case "mound":
        return this.mound(f, tm, step);
      case "leaves":
        return this.leaves(f, idx);
      case "flowers":
        return this.flowers(f, idx);
      case "shock":
        return this.shock(f);
    }
  }

  private basic(color: string, opts: { double?: boolean } = {}) {
    return new MeshBasicMaterial({ color, side: opts.double ? DoubleSide : undefined });
  }

  /** Thorny spikes burst round the victim and shrink back, dragging it under. */
  private thorns(f: Fx, tm: number, step: number) {
    const c = colors(f);
    const g = this.space.world(f.x, f.y, 0);
    const up = ease(clamp(f.p / 0.35)) * (1 - ease(clamp((f.p - 0.62) / 0.38)) * 0.92);
    if (up < 0.03) return;
    const n = this.era === "ps1" ? 6 : this.era === "n64" ? 9 : 16;
    const spikes = this.get("thorns", n, () => new Mesh(cone, this.basic("#ffffff")));
    spikes.forEach((o, i) => {
      if (i >= n) return;
      const m = o as Mesh;
      m.visible = true;
      const a = (i / n) * Math.PI * 2 + i;
      const rad = 0.18 + 0.2 * hash(i, 1);
      const h = (0.55 + 0.7 * hash(i, 2)) * up * (this.era === "ps1" ? 1 : 1 + Math.sin(tm * 6 + i) * 0.04);
      m.position.set(g.x + Math.cos(a) * rad, 0, g.z + Math.sin(a) * rad * 0.8);
      m.scale.set(this.era === "ps2" ? 0.05 : 0.08, h, this.era === "ps2" ? 0.05 : 0.08);
      // leaning in over the victim
      m.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35 + (this.era === "ps1" ? 0 : Math.sin(tm * 4 + i) * 0.05));
      (m.material as MeshBasicMaterial).color.set(i % 3 === 0 ? c.thorn : i % 2 ? c.bark2 : c.leaf2);
    });
    void step;
    // the churned earth
    const earth = this.get("thorns-earth", 1, () => new Mesh(new CylinderGeometry(1, 1, 0.03, 12), this.basic("#2a1c12")))[0] as Mesh;
    earth.visible = true;
    earth.position.set(g.x, 0.02, g.z);
    earth.scale.set(0.45 * Math.min(1, up * 1.5), 1, 0.4 * Math.min(1, up * 1.5));
  }

  /** Two vines weaving along the board from (x, y) to (x2, y2), blooms along them. */
  private vines(f: Fx, tm: number) {
    const c = colors(f);
    const x2 = f.x2 ?? f.x;
    const y2 = f.y2 ?? f.y;
    const len = Math.hypot(x2 - f.x, y2 - f.y) || 1;
    const nx = -(y2 - f.y) / len;
    const ny = (x2 - f.x) / len;
    const per = Math.round(len * (this.era === "ps1" ? 4 : this.era === "n64" ? 6 : 10));
    const total = per * 2;
    const bits = this.get("vine", total + 40, () => new Mesh(ball, this.basic("#ffffff")));
    let k = 0;
    const shown = Math.floor(per * clamp(f.p));
    for (const side of [-1, 1])
      for (let i = 0; i < shown; i++) {
        const s = i / per;
        const w = Math.sin(s * 14 + side * 1.6 + tm * 2) * 0.28 + side * 0.12;
        const p = this.space.world(f.x + (x2 - f.x) * s + nx * w, f.y + (y2 - f.y) * s + ny * w, 0);
        const m = bits[k++] as Mesh;
        m.visible = true;
        m.position.set(p.x, 0.05 + (i % 2) * 0.02, p.z);
        const bloom = i % 6 === 3;
        m.scale.setScalar(bloom ? 0.07 : 0.045);
        (m.material as MeshBasicMaterial).color.set(bloom ? (i % 12 === 3 ? c.petal : c.accent) : i % 2 ? c.leaf2 : c.leaf);
        if (i % 4 === 2 && k < bits.length) {
          const th = bits[k++] as Mesh;
          th.visible = true;
          th.position.set(p.x, 0.12, p.z);
          th.scale.setScalar(0.02);
          (th.material as MeshBasicMaterial).color.set(c.thorn);
        }
      }
  }

  /** A flytrap rising, opening, snapping shut and shuddering, then sinking back. */
  private trap(f: Fx, tm: number) {
    const c = colors(f);
    const g = this.space.world(f.x, f.y, 0);
    const rise = ease(clamp(f.p / 0.3)) * (1 - ease(clamp((f.p - 0.85) / 0.15)));
    if (rise < 0.03) return;
    const open = 1 - ease(clamp((f.p - 0.38) / 0.12));
    const shake = f.p > 0.5 && f.p < 0.85 ? Math.sin(tm * 40) * 0.02 : 0;
    const stemH = 0.4 * rise;
    const parts = this.get("trap", 5, () => new Mesh(cone, this.basic("#ffffff", { double: true })));
    const stem = parts[0] as Mesh;
    stem.visible = true;
    stem.position.set(g.x + shake, 0, g.z);
    stem.scale.set(0.05, stemH, 0.05);
    (stem.material as MeshBasicMaterial).color.set(c.leaf2);
    for (const [i, side] of [-1, 1].entries()) {
      const jaw = parts[1 + i] as Mesh;
      jaw.visible = true;
      // hinged at the top of the stalk: a leaf blade tipped by `open`
      const a = side * (0.12 + open * 1.0);
      const L = 0.8 * rise;
      jaw.position.set(g.x + shake, stemH, g.z);
      jaw.rotation.set(0, 0, -a);
      jaw.scale.set(0.34, L, 0.1);
      (jaw.material as MeshBasicMaterial).color.set(side < 0 ? c.leaf2 : c.leaf);
      // the red mouth inside
      const mouth = parts[3 + i] as Mesh;
      mouth.visible = true;
      mouth.position.copy(jaw.position);
      mouth.rotation.copy(jaw.rotation);
      mouth.scale.set(0.28, L * 0.95, 0.04);
      mouth.position.z += 0.05;
      (mouth.material as MeshBasicMaterial).color.set(this.era === "ps1" ? "#c82010" : c.accent);
    }
  }

  /** A tree growing up through the square, its crown filling out, thinning as it fades. */
  private tree(f: Fx) {
    const c = colors(f);
    const g = this.space.world(f.x, f.y, 0);
    const grow = ease(clamp(f.p / 0.45));
    const gone = ease(clamp((f.p - 0.85) / 0.15));
    if (grow < 0.03) return;
    const H = 2.0 * grow * (1 - gone * 0.6);
    const trunk = this.get("tree-trunk", 1, () => new Mesh(new CylinderGeometry(0.6, 1, 1, 9).translate(0, 0.5, 0), this.basic("#ffffff")))[0] as Mesh;
    trunk.visible = true;
    trunk.position.set(g.x, 0, g.z);
    trunk.scale.set(0.2 * (0.6 + 0.4 * grow), H, 0.2 * (0.6 + 0.4 * grow));
    (trunk.material as MeshBasicMaterial).color.set(c.bark2);
    const crown = ease(clamp((f.p - 0.3) / 0.35)) * (1 - gone);
    const blobs = this.get("tree-crown", 5, () => new Mesh(ball, this.basic("#ffffff")));
    blobs.forEach((o, i) => {
      const m = o as Mesh;
      if (crown < 0.03) return;
      m.visible = true;
      const [dx, dy, dz, r] = [
        [0, 0.12, 0, 0.6],
        [0.4, -0.15, 0.1, 0.42],
        [-0.38, -0.12, -0.15, 0.44],
        [0.05, -0.2, -0.4, 0.38],
        [-0.05, 0.3, 0.2, 0.34],
      ][i];
      m.position.set(g.x + dx * crown, H + dy, g.z + dz * crown);
      m.scale.setScalar(r * crown);
      (m.material as MeshBasicMaterial).color.set(i % 2 ? c.leaf2 : c.leaf);
    });
  }

  /** The heave of earth a priest runs under the board, with sprouts left along the way. */
  private mound(f: Fx, tm: number, step: number) {
    const c = colors(f);
    const x2 = f.x2 ?? f.x;
    const y2 = f.y2 ?? f.y;
    const s = clamp(f.p);
    const p = this.space.world(f.x + (x2 - f.x) * s, f.y + (y2 - f.y) * s, 0);
    const heap = this.get("mound", 2, () => new Mesh(new SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), this.basic("#ffffff")));
    for (const [i, o] of heap.entries()) {
      const m = o as Mesh;
      m.visible = true;
      m.position.set(p.x, 0, p.z);
      m.scale.set(i ? 0.22 : 0.4, i ? 0.2 : 0.22, i ? 0.3 : 0.5);
      m.rotation.y = Math.atan2(x2 - f.x, y2 - f.y);
      (m.material as MeshBasicMaterial).color.set(i ? "#5a4630" : "#3a281a");
    }
    const n = Math.floor(s * 14);
    const sprouts = this.get("mound-sprout", 14, () => new Mesh(cone, this.basic("#ffffff")));
    for (let i = 0; i < n; i++) {
      const u = (i / 14) * 0.98;
      const q = this.space.world(f.x + (x2 - f.x) * u + (hash(i, 1) - 0.5) * 0.3, f.y + (y2 - f.y) * u + (hash(i, 2) - 0.5) * 0.2, 0);
      const m = sprouts[i] as Mesh;
      m.visible = true;
      m.position.set(q.x, 0, q.z);
      m.scale.set(0.03, 0.12 + (i % 3) * 0.03, 0.03);
      (m.material as MeshBasicMaterial).color.set(i % 4 === 0 ? c.petal : i % 2 ? c.leaf : c.leaf2);
    }
    const dirt = this.get("mound-dirt", this.era === "ps1" ? 4 : this.era === "n64" ? 7 : 14, () => new Mesh(new BoxGeometry(1, 1, 1), this.basic("#4a3524")));
    dirt.forEach((o, i) => {
      const m = o as Mesh;
      m.visible = true;
      const a = hash(i, Math.floor(tm * (this.era === "ps1" ? 12 : 20))) * 6.28;
      m.position.set(p.x + Math.cos(a) * 0.35, 0.15 + Math.abs(Math.sin(a * 3)) * 0.35, p.z + Math.sin(a) * 0.35);
      m.scale.setScalar(this.era === "ps1" ? 0.07 : 0.045);
      m.rotation.set(a, a * 2, 0);
    });
    void step;
  }

  /** Leaves thrown up and fluttering down. */
  private leaves(f: Fx, idx: number) {
    const c = colors(f);
    const g = this.space.world(f.x, f.y, f.lift ?? 0.4);
    const n = this.era === "ps1" ? 10 : this.era === "n64" ? 18 : 36;
    const bits = this.get(`leaves${idx}`, n, () => new Mesh(leafPlane, this.basic("#ffffff", { double: true })));
    bits.forEach((o, i) => {
      const m = o as Mesh;
      const u = f.p;
      const fade = 1 - clamp((u - 0.7) / 0.3);
      if (fade <= 0) return;
      m.visible = true;
      const a = hash(i, 1) * 6.28;
      const sp = (0.4 + hash(i, 2)) * 1.3;
      m.position.set(g.x + Math.cos(a) * sp * u, g.y + Math.abs(Math.sin(a * 1.7)) * sp * 0.9 * u - u * u * (0.9 + hash(i, 3)), g.z + Math.sin(a) * sp * u * 0.8);
      m.position.y = Math.max(0.03, m.position.y);
      m.scale.setScalar((this.era === "ps1" ? 0.1 : 0.12) * fade);
      m.rotation.set(u * 9 + i, u * 6, u * 4);
      (m.material as MeshBasicMaterial).color.set([c.leaf, c.leaf2, c.antler, c.bark][i % 4]);
    });
  }

  /** Blossoms popping up round a point. */
  private flowers(f: Fx, idx: number) {
    const c = colors(f);
    const g = this.space.world(f.x, f.y, 0);
    const n = this.era === "ps1" ? 5 : this.era === "n64" ? 8 : 14;
    const grow = ease(clamp(f.p / 0.5));
    const fade = 1 - ease(clamp((f.p - 0.8) / 0.2));
    const bits = this.get(`flowers${idx}`, n * 2, () => new Mesh(ball, this.basic("#ffffff")));
    for (let i = 0; i < n; i++) {
      const x = g.x + (hash(i, 1) - 0.5) * 1.1;
      const z = g.z + (hash(i, 2) - 0.5) * 0.9;
      const h = (0.07 + hash(i, 3) * 0.08) * grow;
      const stem = bits[i * 2] as Mesh;
      stem.visible = fade > 0.05;
      stem.position.set(x, h / 2, z);
      stem.scale.set(0.012, h / 2, 0.012);
      (stem.material as MeshBasicMaterial).color.set(c.leaf2);
      const bloom = bits[i * 2 + 1] as Mesh;
      bloom.visible = fade > 0.05;
      bloom.position.set(x, h + 0.02, z);
      bloom.scale.setScalar(0.04 * fade);
      (bloom.material as MeshBasicMaterial).color.set([c.petal, c.accent, c.glow][i % 3]);
    }
  }

  /** A ring thrown out along the ground by a slam, with dust. */
  private shock(f: Fx) {
    const g = this.space.world(f.x, f.y, 0);
    const k = ease(f.p);
    const ring = this.get("shock", 1, () => new Mesh(new RingGeometry(0.8, 1, 32), new MeshBasicMaterial({ color: 0xe8e4d0, side: DoubleSide, transparent: true, depthWrite: false })))[0] as Mesh;
    ring.visible = true;
    ring.position.set(g.x, 0.04, g.z);
    ring.rotation.x = -Math.PI / 2;
    ring.scale.setScalar(0.3 + 1.5 * k);
    (ring.material as MeshBasicMaterial).opacity = this.era === "ps1" ? 1 : 1 - f.p;
    if (this.era === "ps1" && f.p > 0.75) ring.visible = false;
    const dust = this.get("shock-dust", 8, () => {
      const s = new Mesh(ball, this.basic("#d8d0c0"));
      return s;
    });
    dust.forEach((o, i) => {
      const m = o as Mesh;
      m.visible = true;
      const a = (i / 8) * 6.28;
      const r = (0.3 + 1.5 * k) * 0.95;
      m.position.set(g.x + Math.cos(a) * r, 0.06 + f.p * 0.3 * hash(i, 1), g.z + Math.sin(a) * r);
      m.scale.setScalar(0.05 * (1 - f.p * 0.6));
    });
  }
}

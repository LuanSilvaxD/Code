/**
 * Vale de Elá como diorama-ilha (skill lowpoly-3d-art-director).
 * Israel no morro SUL (z > 0), filisteus no morro NORTE (z < 0), riacho escavado no meio (z ≈ 0).
 * Raio 14 u3d. Toda altura vem de elahHeight(x, z) → aterramento exato de tudo.
 */
import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { ConeGeometry, CylinderGeometry, DodecahedronGeometry, IcosahedronGeometry, PlaneGeometry } from "three";
import { Character, crowdVariant, Look, shade } from "./characters";
import { Campfire, facet, fbm2, Glossy, gradientColors, IslandBase, Matte, Mountain, rng, Rock, Stop, Tree } from "./lowpoly";

export const R = 14;
const SEED = 17;
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Linha central do riacho (meandro). */
export const streamZ = (x: number) => Math.sin(x * 0.28 + 0.6) * 0.9 + Math.sin(x * 0.11) * 0.4;
const STREAM_W = 1.0;
const STREAM_DEPTH = 0.42;
/** Nível da água do riacho (plano). */
export const WATER_Y = -STREAM_DEPTH * 0.24;

/** Altura do relevo sem o riacho. Vale = 0, morros positivos, cai a 0 na borda da ilha. */
const terrainBase = (x: number, z: number) => {
  const r = Math.hypot(x, z) / R;
  if (r >= 1) return 0;
  const edge = 1 - Math.pow(r, 4);
  const hillIsrael = 3.0 * Math.exp(-Math.pow((z - 7.6) / 3.0, 2)) * (0.85 + 0.15 * Math.sin(x * 0.35 + 1));
  const hillPhil = 3.4 * Math.exp(-Math.pow((z + 7.8) / 3.0, 2)) * (0.85 + 0.15 * Math.sin(x * 0.3 - 2));
  const bumps = (fbm2(x * 0.55, z * 0.55, SEED) * 0.5 + 0.5) * 0.35 * smooth(1.2, 3.5, Math.abs(z - streamZ(x)));
  return (hillIsrael + hillPhil + bumps) * edge;
};

/** Altura EXATA do chão em (x, z), com o riacho escavado (bacia cos², nivelada). */
export const elahHeight = (x: number, z: number) => {
  const h = terrainBase(x, z);
  const d = Math.abs(z - streamZ(x)) / STREAM_W;
  if (d >= 1) return h;
  const fade = 1 - smooth(R * 0.8, R * 0.93, Math.abs(x)); // o riacho nasce e morre dentro da ilha
  const w = Math.pow(Math.cos((d * Math.PI) / 2), 2) * fade;
  return h * (1 - w) + (-STREAM_DEPTH * w) * 1;
};

const marginAt = (x: number, z: number): "wet" | "sand" | null => {
  if (Math.abs(x) > R * 0.86) return null;
  const d = Math.abs(z - streamZ(x)) / STREAM_W;
  return d < 0.55 ? "wet" : d < 1.35 ? "sand" : null;
};

export const G = (x: number, z: number, sink = 0.03): [number, number, number] => [x, elahHeight(x, z) - sink, z];

const TOP: Stop[] = [[0, "#8a8a52"], [0.25, "#a49a5e"], [0.55, "#b8a46a"], [0.8, "#c7ad78"], [1, "#d4bc8c"]];

/** Água do riacho: faixa que segue o meandro, ondulando por frame. */
const StreamWater: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const base = useMemo(() => {
    const g = new PlaneGeometry(R * 1.7, STREAM_W * 2.2, 70, 6).toNonIndexed();
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getZ(i) + streamZ(pos.getX(i)));
    return g;
  }, []);
  const geo = useMemo(() => {
    const g = base.clone();
    const pos = g.attributes.position;
    const t = frame / fps;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      pos.setY(i, WATER_Y + Math.sin(x * 2.1 - t * 2.4) * 0.012 + Math.cos(z * 3.3 + x - t * 1.7) * 0.008);
    }
    g.computeVertexNormals();
    return g;
  }, [base, frame, fps]);
  return <mesh geometry={geo} receiveShadow><Glossy color="#6fb0bf" opacity={0.85} /></mesh>;
};

/* ------------------------------------------------------------------ tendas */

/** Tenda de campanha: prisma facetado + porta escura + estacas + cordas (≥ 3 microdetalhes). */
export const Tent: React.FC<{ x: number; z: number; rot?: number; color: string; dark?: string; size?: number; seed?: number }> = ({ x, z, rot = 0, color, dark, size = 1, seed = 1 }) => {
  const body = useMemo(() => {
    const g = new CylinderGeometry(1, 1, 2.2, 3, 2).toNonIndexed();
    g.rotateZ(Math.PI / 2);
    g.rotateX(Math.PI / 6);
    return gradientColors(facet(g, seed, 0.04, "radial", 2), [[0, shade(color, seed, 0.1)], [1, color]], { seed, jitter: 0.04 });
  }, [color, seed]);
  const d = dark ?? shade(color, seed + 3, 0.35);
  return (
    <group position={G(x, z, 0.05)} rotation={[0, rot, 0]} scale={size}>
      <mesh geometry={body} position={[0, 0.5, 0]} castShadow receiveShadow><Matte /></mesh>
      {/* porta */}
      <mesh position={[1.1, 0.42, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.55, 0.8]} /><meshStandardMaterial flatShading color={d} roughness={0.9} metalness={0} /></mesh>
      {/* aba da porta dobrada */}
      <mesh position={[1.14, 0.55, 0.32]} rotation={[0, Math.PI / 2 - 0.5, 0.1]} castShadow><boxGeometry args={[0.32, 0.6, 0.02]} /><meshStandardMaterial flatShading color={shade(color, seed + 1, 0.15)} roughness={0.9} metalness={0} /></mesh>
      {/* cumeeira + estacas + cordas */}
      {[-1.2, 1.2].map((px) => <mesh key={px} position={[px, 0.75, 0]} castShadow><cylinderGeometry args={[0.03, 0.035, 1.5, 5]} /><Matte color="#6b4a30" vc={false} /></mesh>)}
      {[[-1.2, 1], [1.2, 1], [-1.2, -1], [1.2, -1]].map(([px, pz], i) => (
        <group key={i}>
          <mesh position={[px * 1.15, 0.05, pz * 1.25]} castShadow><cylinderGeometry args={[0.02, 0.02, 0.18, 4]} /><Matte color="#5a3e2a" vc={false} /></mesh>
          <mesh position={[px * 1.08, 0.75, pz * 0.65]} rotation={[pz * 0.95, 0, 0]}><cylinderGeometry args={[0.006, 0.006, 1.6, 3]} /><Matte color="#cbb894" vc={false} /></mesh>
        </group>
      ))}
    </group>
  );
};

/** Braseiro em tripé (luz local quente). */
export const Brazier: React.FC<{ x: number; z: number; seed?: number }> = ({ x, z, seed = 1 }) => (
  <group position={G(x, z, 0)}>
    {[0, 1, 2].map((i) => {
      const a = (i / 3) * Math.PI * 2;
      return <mesh key={i} position={[Math.cos(a) * 0.14, 0.3, Math.sin(a) * 0.14]} rotation={[Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3]} castShadow><cylinderGeometry args={[0.018, 0.018, 0.62, 4]} /><Matte color="#3a2a1e" vc={false} /></mesh>;
    })}
    <mesh position={[0, 0.62, 0]} castShadow><cylinderGeometry args={[0.24, 0.13, 0.16, 7, 1]} /><meshStandardMaterial flatShading color="#6a4a2a" roughness={0.6} metalness={0.4} /></mesh>
    <Campfire position={[0, 0.6, 0]} scale={0.45} seed={seed} light={4} />
  </group>
);

/** Estandarte com tecido ondulando por frame. */
export const Banner: React.FC<{ x: number; z: number; color: string; trim: string; seed?: number; h?: number }> = ({ x, z, color, trim, seed = 1, h = 2.6 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps + seed;
  const geo = useMemo(() => new PlaneGeometry(0.75, 0.55, 8, 3).toNonIndexed(), []);
  const g = useMemo(() => {
    const c = geo.clone();
    const pos = c.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i) + 0.375;
      pos.setZ(i, Math.sin(px * 7 - t * 4) * 0.06 * px);
    }
    c.computeVertexNormals();
    return c;
  }, [geo, t]);
  return (
    <group position={G(x, z, 0)}>
      <mesh position={[0, h / 2, 0]} castShadow><cylinderGeometry args={[0.025, 0.03, h, 5]} /><Matte color="#5a3e2a" vc={false} /></mesh>
      <mesh position={[0, h + 0.05, 0]}><coneGeometry args={[0.05, 0.14, 4]} /><meshStandardMaterial flatShading color="#c9a24a" roughness={0.3} metalness={0.8} /></mesh>
      <mesh geometry={g} position={[0.4, h - 0.32, 0]} castShadow><meshStandardMaterial flatShading color={color} roughness={0.85} metalness={0} side={2} /></mesh>
      <mesh position={[0.4, h - 0.62, 0]}><boxGeometry args={[0.75, 0.05, 0.02]} /><meshStandardMaterial flatShading color={trim} roughness={0.85} metalness={0} /></mesh>
    </group>
  );
};

/** HERO: tenda real de Saul — maior, listrada (roxo/creme), dossel, estandarte, braseiros e tapete. */
export const RoyalTent: React.FC<{ x: number; z: number; rot?: number }> = ({ x, z, rot = 0 }) => {
  const g = G(x, z, 0.05);
  const c = Math.cos(rot), s = Math.sin(rot);
  const w = (lx: number, lz: number): [number, number] => [x + lx * c + lz * s, z - lx * s + lz * c];
  const b1 = w(1.9, 1.2), b2 = w(1.9, -1.2), bn = w(-0.6, 1.9);
  return (
    <>
      <group position={g} rotation={[0, rot, 0]}>
        <Tent x={0} z={0} color="#6e3a6c" size={1.55} seed={41} dark="#2a1626" />
        {/* dossel na entrada */}
        <mesh position={[2.0, 1.22, 0]} rotation={[0, 0, -0.35]} castShadow><boxGeometry args={[0.75, 0.03, 1.25]} /><Matte color="#e6d6b4" vc={false} /></mesh>
        {[0.75, -0.75].map((pz) => <mesh key={pz} position={[2.55, 0.6, pz]} castShadow><cylinderGeometry args={[0.03, 0.035, 1.25, 5]} /><Matte color="#6b4a30" vc={false} /></mesh>)}
        {/* tapete */}
        <mesh position={[2.3, 0.02, 0]} receiveShadow><boxGeometry args={[1.4, 0.02, 1.1]} /><Matte color="#8a2e3a" vc={false} /></mesh>
        <mesh position={[2.3, 0.03, 0]} receiveShadow><boxGeometry args={[1.2, 0.02, 0.9]} /><Matte color="#c9a24a" vc={false} /></mesh>
      </group>
      <Brazier x={b1[0]} z={b1[1]} seed={3} />
      <Brazier x={b2[0]} z={b2[1]} seed={4} />
      <Banner x={bn[0]} z={bn[1]} color="#5e2f5e" trim="#d8b04a" seed={9} h={3.3} />
    </>
  );
};

/** Ovelha low-poly: lã em tufos, cara e orelhas escuras, pernas finas. */
export const Sheep: React.FC<{ x: number; z: number; rot?: number; seed?: number }> = ({ x, z, rot = 0, seed = 1 }) => {
  const frame = useCurrentFrame();
  const tufts = useMemo(() => {
    const r = rng(seed * 7);
    return Array.from({ length: 9 }, (_, i) => ({
      geo: gradientColors(facet(new IcosahedronGeometry(1, 0), seed * 13 + i, 0.12), [[0, "#d6cebf"], [1, "#f6f1e8"]], { seed: seed + i, jitter: 0.04 }),
      p: [(i % 3 - 1) * 0.16 + (r() - 0.5) * 0.04, 0.5 + (i > 5 ? 0.1 : 0) + r() * 0.04, (Math.floor(i / 3) % 2 - 0.5) * 0.16 + (r() - 0.5) * 0.04] as [number, number, number],
      s: 0.13 + r() * 0.04,
    }));
  }, [seed]);
  const graze = (Math.sin(frame * 0.05 + seed * 2) * 0.5 + 0.5) * 0.5;
  return (
    <group position={G(x, z, 0.01)} rotation={[0, rot, 0]} scale={0.75}>
      {tufts.map((t, i) => <mesh key={i} geometry={t.geo} position={t.p} scale={t.s} castShadow receiveShadow><Matte /></mesh>)}
      <group position={[0.3, 0.55, 0]} rotation={[0, 0, -graze]}>
        <mesh position={[0.1, -0.03, 0]} rotation={[0, 0, -0.5]} castShadow><boxGeometry args={[0.18, 0.11, 0.1]} /><Matte color="#2e2622" vc={false} /></mesh>
        {[0.07, -0.07].map((pz) => <mesh key={pz} position={[0.03, 0.03, pz]} rotation={[pz * 8, 0, 0]} castShadow><boxGeometry args={[0.04, 0.02, 0.09]} /><Matte color="#2e2622" vc={false} /></mesh>)}
        <mesh position={[0.02, 0.05, 0]} castShadow><icosahedronGeometry args={[0.065, 0]} /><Matte color="#efe8dc" vc={false} /></mesh>
      </group>
      {[[0.17, 0.09], [0.17, -0.09], [-0.17, 0.09], [-0.17, -0.09]].map(([px, pz], i) => <mesh key={i} position={[px, 0.19, pz]} castShadow><cylinderGeometry args={[0.022, 0.018, 0.38, 4]} /><Matte color="#2e2622" vc={false} /></mesh>)}
    </group>
  );
};

/* ------------------------------------------------------------------ elenco */

export const DAVI: Look = { skin: "#c98f62", tunic: "#d9c7a2", tunicDark: "#b8a37c", belt: "#6b4a30", hair: "#3a2416", hairStyle: "cacheado", beard: "none", prop: "cajado", propColor: "#8a6440", build: 0.92, height: 0.95 };
export const DAVI_ARMOR: Look = { ...DAVI, prop: "none", armor: "#c4a06a", headwear: "elmo", headwearColor: "#c4a06a", armorFit: 1.35 };
export const GOLIAS: Look = {
  skin: "#b07a52", tunic: "#6a3e2a", tunicDark: "#552f20", belt: "#3a2a1e", hair: "#1e140e", hairStyle: "curto", beard: "cheia",
  headwear: "elmo", headwearColor: "#b8924a", armor: "#b08a42", scales: true, prop: "lanca", build: 1.3, height: 1.04,
};
export const ESCUDEIRO: Look = { skin: "#b98258", tunic: "#8a5a3a", tunicDark: "#6e4630", belt: "#4a3424", hair: "#241812", beard: "curta", headwear: "elmo", headwearColor: "#a8844a", shield: "#a8843e", prop: "none" };
export const SAUL: Look = {
  skin: "#c48a5e", tunic: "#5e2f5e", tunicDark: "#4a244a", belt: "#c9a24a", hair: "#4a3020", hairStyle: "longo", beard: "longa",
  headwear: "coroa", headwearColor: "#d8b04a", cloak: "#7a2e3a", cloakTrim: "#d8b04a", prop: "espada", build: 1.1, height: 1.06,
};
export const israelite = (i: number): Look => ({
  skin: shade("#c08a5e", i, 0.1), tunic: shade(["#d8c8a2", "#c9b48c", "#bfae8a"][i % 3], i), tunicDark: shade("#9c8a68", i), belt: "#5a3e28",
  hair: "#2a1a12", beard: (["curta", "cheia", "none", "longa"] as const)[i % 4], headwear: "lenco", headwearColor: shade(["#e6dcc4", "#cdbb98", "#9fb0c0"][i % 3], i),
  prop: i % 3 === 2 ? "espada" : "lanca",
});
export const philistine = (i: number): Look => ({
  skin: shade("#b07a52", i, 0.1), tunic: shade(["#9a4a32", "#8a5a3a", "#a06a3a"][i % 3], i), tunicDark: shade("#6a3424", i), belt: "#3a2a1e",
  hair: "#1e140e", beard: (["cheia", "curta", "none"] as const)[i % 3], headwear: "elmo", headwearColor: shade("#a8844a", i, 0.05),
  armor: i % 2 ? undefined : shade("#9a7a3e", i, 0.05), shield: i % 3 === 0 ? "#9a7a3a" : undefined, prop: "lanca",
});

/* ------------------------------------------------------------------ mundo */

const ISRAEL_Z = 7.6, PHIL_Z = -7.8;

const cl = (x: number) => Math.min(1, Math.max(0, x));
export const ElahWorld: React.FC<{ armies?: boolean; camps?: boolean; cheer?: number; flee?: number }> = ({ armies = true, camps = true, cheer = 0, flee = 0 }) => {
  const frame = useCurrentFrame();
  const trees = useMemo(() => [[-10.5, 3.5, 1], [9.5, 3.0, 2], [-6, -3.4, 3], [11.2, -3.8, 4], [5.5, 4.2, 5], [-12, -2, 6]] as const, []);
  const rocks = useMemo(() => {
    const r = rng(77);
    const clusters: [number, number][] = [[-3.5, 2.4], [4.2, -2.3], [-8.5, -1.5], [7.8, 2.0]];
    return clusters.flatMap(([cx, cz], ci) => Array.from({ length: 4 }, (_, k) => ({ x: cx + (r() - 0.5) * 1.4, z: cz + (r() - 0.5) * 1.0, s: 0.12 + r() * 0.22, seed: 300 + ci * 10 + k })));
  }, []);
  return (
    <group>
      <IslandBase radius={R} depth={5} seed={SEED} heightAt={elahHeight} marginAt={marginAt} top={TOP} sand="#d6c08e" wet="#6a5440" band={[[0, "#7a7a46"], [1, "#9a9258"]]} />
      <StreamWater />
      {/* montanhas assimétricas nas bordas (fundo dos dois lados) */}
      <Mountain seed={31} height={6.5} radius={3.4} position={G(-6.5, -12.2, 0.3)} peak={[1.0, 0.6]} snowline={2} rock={[[0, "#7a6656"], [0.5, "#9a806a"], [1, "#c2a588"]]} />
      <Mountain seed={32} height={5.0} radius={2.8} position={G(0.5, -12.8, 0.3)} peak={[-0.6, 0.4]} snowline={2} rock={[[0, "#7a6656"], [0.5, "#9a806a"], [1, "#c2a588"]]} />
      <Mountain seed={33} height={4.2} radius={2.5} position={G(7.5, -11.6, 0.3)} peak={[0.5, 0.5]} snowline={2} rock={[[0, "#6e5c50"], [0.5, "#8e7664"], [1, "#b49a80"]]} />
      <Mountain seed={34} height={3.4} radius={2.3} position={G(-9.5, 9.8, 0.3)} peak={[0.4, -0.4]} snowline={2} rock={[[0, "#7a6656"], [0.5, "#9a806a"], [1, "#c2a588"]]} />
      {trees.map(([x, z, s]) => <Tree key={s} seed={s} height={2.3 + (s % 3) * 0.4} position={G(x, z, 0.08)} leaf={[[0, "#4f6436"], [0.55, "#6e8048"], [1, "#9aa865"]]} />)}
      {rocks.map((r, i) => <Rock key={i} seed={r.seed} size={r.s} position={G(r.x, r.z, 0.03)} stops={[[0, "#8a7a68"], [0.6, "#a8967e"], [1, "#c8b498"]]} />)}
      {camps && (
        <>
          {/* Israel (sul) */}
          <RoyalTent x={-4.2} z={ISRAEL_Z + 1.4} rot={Math.PI / 2 - 0.2} />
          {[[0.5, 9.4, 0.1], [3.6, 8.8, -0.2], [6.8, 9.6, 0.3], [-8.2, 8.6, 0.2]].map(([x, z, r], i) => <Tent key={i} x={x} z={z} rot={Math.PI / 2 + r} color={["#ddd0b0", "#cfc09c", "#e0d4b8"][i % 3]} seed={i + 1} />)}
          <Campfire position={G(1.8, 7.4, 0)} seed={5} light={5} />
          <Banner x={-1.2} z={7.2} color="#3a5a8a" trim="#e8d8a8" seed={2} />
          <Banner x={5.0} z={7.3} color="#3a5a8a" trim="#e8d8a8" seed={3} />
          {/* filisteus (norte) */}
          {[[-6.5, -9.6, 0.2], [-2.8, -9.9, -0.1], [1.0, -9.4, 0.2], [4.6, -9.8, -0.2], [8.0, -9.2, 0.1]].map(([x, z, r], i) => <Tent key={`p${i}`} x={x} z={z} rot={-Math.PI / 2 + r} color={["#a8603e", "#9a5a3a", "#b47048"][i % 3]} seed={i + 11} />)}
          <Campfire position={G(-1.0, -7.6, 0)} seed={6} light={5} />
          <Banner x={-4.4} z={-7.4} color="#8a2a24" trim="#1e1612" seed={5} />
          <Banner x={2.8} z={-7.5} color="#8a2a24" trim="#1e1612" seed={6} />
          {/* ovelhas perto de Israel */}
          {[[-10.2, 5.6, 0.4], [-9.4, 6.4, 2.1], [-10.8, 6.8, 4], [-9.9, 5.0, 1.2]].map(([x, z, r], i) => <Sheep key={i} x={x} z={z} rot={r} seed={i + 1} />)}
        </>
      )}
      {armies && (
        <>
          {Array.from({ length: 24 }, (_, i) => {
            const v = crowdVariant(i);
            const row = Math.floor(i / 8), col = i % 8;
            const x = -3.6 + col * 0.95 + (row % 2) * 0.45 + ((i * 13) % 5) * 0.05, z = ISRAEL_Z - 3.0 + row * 0.85;
            const c = cl(cheer * 1.8 - (i % 5) * 0.15);
            const pose = c > 0 ? { ...v.pose, shoulderL: [v.pose.shoulderL![0] + (2.7 - v.pose.shoulderL![0]) * c, -0.4] as [number, number], shoulderR: [v.pose.shoulderR![0] + (2.7 - v.pose.shoulderR![0]) * c, 0.4] as [number, number], elbowL: 0.25, elbowR: 0.25 } : v.pose;
            const hop = c > 0 ? Math.max(0, Math.sin(frame * 0.45 + i * 1.3)) * 0.12 * c : 0;
            const gp = G(x, z, 0.02);
            return <Character key={`i${i}`} look={israelite(i)} pose={pose} seed={i + 100} scale={v.scale} rotation={Math.PI + v.rotation} position={[gp[0], gp[1] + hop, gp[2]]} emotion={c > 0.3 ? "surpresa" : i % 4 === 0 ? "medo" : "neutro"} />;
          })}
          {Array.from({ length: 24 }, (_, i) => {
            const v = crowdVariant(i + 40);
            const row = Math.floor(i / 8), col = i % 8;
            const x = -3.2 + col * 0.95 + (row % 2) * 0.45 + ((i * 7) % 5) * 0.05, z = PHIL_Z + 3.0 - row * 0.85;
            const fl = cl(flee * 1.5 - (i % 4) * 0.1);
            const zz = z - fl * fl * 3.2 * (1 + (i % 3) * 0.25);
            const run = fl > 0 ? Math.sin(frame * 0.6 + i) : 0;
            const pose = fl > 0 ? { ...v.pose, hipL: run * 0.6, hipR: -run * 0.6, kneeL: Math.max(0, -run) * 0.8, kneeR: Math.max(0, run) * 0.8, shoulderL: [-run * 0.6, 0.15] as [number, number], shoulderR: [run * 0.6, -0.15] as [number, number] } : v.pose;
            return <Character key={`p${i}`} look={philistine(i)} pose={pose} seed={i + 200} scale={v.scale} rotation={v.rotation + Math.PI * Math.min(1, fl * 3)} position={G(x, zz, 0.02)} emotion={fl > 0 ? "medo" : i % 3 === 0 ? "raiva" : "neutro"} />;
          })}
        </>
      )}
    </group>
  );
};

export { ConeGeometry, DodecahedronGeometry };

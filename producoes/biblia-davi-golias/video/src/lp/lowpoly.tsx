/**
 * lowpoly.tsx — kit procedural Low-Poly para Remotion + React Three Fiber.
 * Zero assets externos: só three, @react-three/fiber e @remotion/three (já no template).
 *
 * Regras embutidas (ver SKILL.md):
 *  - toda geometria orgânica passa por `facet()` (deformação determinística SEM rasgar a malha);
 *  - cor por vértice (`gradientByHeight`) em terreno, rochas, folhagem, nuvens;
 *  - materiais `flatShading`, roughness 0.75–0.92, metalness 0 (exceto água/gelo/cristal);
 *  - nada de Math.random nem relógio: semente fixa + useCurrentFrame() (render determinístico).
 */
import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import {
  BackSide, BufferGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry, Float32BufferAttribute,
  IcosahedronGeometry, PlaneGeometry, SphereGeometry, Vector3,
} from "three";

/* ------------------------------------------------------------------ ruído determinístico */

/** PRNG determinístico (mulberry32). Use no lugar de Math.random. */
export const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Ruído 3D suave e barato (soma de senos com fases da semente). Retorna ~[-1, 1]. */
export const noise3 = (x: number, y: number, z: number, seed = 1) => {
  const s = seed * 12.9898;
  return (
    Math.sin(x * 1.7 + s) * Math.cos(z * 1.3 - s * 0.7) * 0.5 +
    Math.sin(y * 2.3 + x * 0.9 + s * 1.3) * 0.3 +
    Math.cos(z * 3.1 - y * 1.1 + s * 0.4) * 0.2
  );
};

/**
 * Relevo multi-onda (pseudo-fBm): 3 camadas de seno/cosseno em 0.5x, 1.2x e 2.5x com amplitude
 * decrescente (1 / 0.45 / 0.2). Sem Math.random → sem picos artificiais. Retorna ~[-1, 1].
 */
export const fbm2 = (x: number, z: number, seed = 1) => {
  const s = seed * 1.618;
  const o1 = Math.sin(x * 0.5 + s) * Math.cos(z * 0.5 - s * 0.7);
  const o2 = Math.sin(x * 1.2 - z * 0.8 + s * 2.1) * Math.cos(z * 1.2 + x * 0.3 - s);
  const o3 = Math.sin(x * 2.5 + z * 1.7 - s * 0.5) * Math.cos(z * 2.5 - x * 1.1 + s * 1.7);
  return (o1 * 1 + o2 * 0.45 + o3 * 0.2) / 1.65;
};

/**
 * Altura EXATA do topo da ilha em (x, z). Use para aterrar tudo (árvore, pedra, casa):
 * `position={[x, islandHeight(x, z, cfg), z]}`. A borda cai a 0 para casar com a camada de grama.
 */
export type Basin = { x: number; z: number; r: number; depth: number };
export type IslandCfg = { seed?: number; radius?: number; relief?: number; basins?: Basin[] };
/** Altura do relevo SEM as bacias (uso interno e para medir a borda do lago). */
const baseHeight = (x: number, z: number, seed: number, radius: number, relief: number) => {
  const d = Math.hypot(x, z) / radius;
  if (d >= 1) return 0;
  const edge = 1 - Math.pow(d, 3);
  return (fbm2(x * 0.7, z * 0.7, seed) * 0.5 + 0.5) * relief * edge;
};
/** Altura média da margem de uma bacia (o lago "nivela" o relevo em volta dele). */
const rimMean = (b: Basin, seed: number, radius: number, relief: number) => {
  let sum = 0;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    sum += baseHeight(b.x + Math.cos(a) * b.r, b.z + Math.sin(a) * b.r, seed, radius, relief);
  }
  return sum / 16;
};
/**
 * Altura EXATA do topo em (x, z), JÁ com as bacias escavadas. Use para aterrar tudo:
 * `position={[x, islandHeight(x, z, cfg), z]}`.
 * Dentro de uma bacia o relevo é puxado para um fundo nivelado (margem média − depth) com perfil cos²,
 * então a água fica plana e contida, sem transbordar no lado mais baixo do terreno.
 */
export const islandHeight = (x: number, z: number, { seed = 3, radius = 6, relief = 0.6, basins = [] }: IslandCfg = {}) => {
  let h = baseHeight(x, z, seed, radius, relief);
  for (const b of basins) {
    const d = Math.hypot(x - b.x, z - b.z) / b.r;
    if (d < 1) {
      const w = Math.pow(Math.cos((d * Math.PI) / 2), 2);
      const floor = rimMean(b, seed, radius, relief) - b.depth * w;
      h = h * (1 - Math.min(1, w * 1.6)) + floor * Math.min(1, w * 1.6);
    }
  }
  return h;
};
/** Nível da água de uma bacia (plano, abaixo da margem; ~ ponto onde o fundo cruza d≈0,6). */
export const basinWaterLevel = (b: Basin, cfg: IslandCfg = {}) => {
  const { seed = 3, radius = 6, relief = 0.6 } = cfg;
  return rimMean(b, seed, radius, relief) - b.depth * 0.18;
};

/* ------------------------------------------------------------------ facetamento */

/**
 * Desloca os vértices de forma determinística MANTENDO A MALHA FECHADA.
 * As geometrias do three (r125+) não são indexadas: o mesmo ponto aparece em várias faces.
 * Deslocar por índice rasga a malha; aqui a chave é a POSIÇÃO arredondada, então todas as
 * cópias de um ponto recebem o mesmo deslocamento.
 *
 * @param amp   amplitude relativa ao raio (0.08–0.25 fica orgânico)
 * @param mode  "radial" (pedras, copas, nuvens) | "y" (terrenos, água)
 */
export const facet = (geo: BufferGeometry, seed: number, amp = 0.15, mode: "radial" | "y" = "radial", freq = 1.6) => {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.attributes.position;
  const cache = new Map<string, [number, number, number]>();
  const v = new Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const key = `${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`;
    let out = cache.get(key);
    if (!out) {
      const n = noise3(v.x * freq, v.y * freq, v.z * freq, seed);
      if (mode === "radial") {
        const k = 1 + n * amp;
        out = [v.x * k, v.y * k, v.z * k];
      } else {
        out = [v.x, v.y + n * amp, v.z];
      }
      cache.set(key, out);
    }
    pos.setXYZ(i, out[0], out[1], out[2]);
  }
  pos.needsUpdate = true;
  g.computeVertexNormals(); // regra: sempre recalcular depois de mexer nos vértices
  return g;
};

/* ------------------------------------------------------------------ cor por vértice */

export type Stop = [t: number, color: string];

const sample = (stops: Stop[], t: number, out: Color) => {
  if (t <= stops[0][0]) return out.set(stops[0][1]);
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const [t0, c0] = stops[i - 1];
      const [t1, c1] = stops[i];
      return out.set(c0).lerp(new Color(c1), (t - t0) / (t1 - t0 || 1));
    }
  }
  return out.set(stops[stops.length - 1][1]);
};

/**
 * Pinta cada FACE (não cada vértice) pela altura média dela, com uma variação sutil de luminosidade
 * por face (jitter) — é isso que dá o visual "facetado pintado à mão" sem textura.
 * @param by  "y" = altura (terreno, montanha, árvore) | "radial" = distância do centro (ilha, nuvem)
 */
export const gradientColors = (geo: BufferGeometry, stops: Stop[], opts: { by?: "y" | "radial"; jitter?: number; seed?: number } = {}) => {
  const { by = "y", jitter = 0.05, seed = 7 } = opts;
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const r = rng(seed);
  const c = new Color();
  const a = new Vector3(), b = new Vector3(), d = new Vector3();
  const maxR = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2 || 1;
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); d.fromBufferAttribute(pos, i + 2);
    const cx = (a.x + b.x + d.x) / 3, cy = (a.y + b.y + d.y) / 3, cz = (a.z + b.z + d.z) / 3;
    const t = by === "y" ? (cy - bb.min.y) / (bb.max.y - bb.min.y || 1) : Math.hypot(cx, cz) / maxR;
    sample(stops, Math.min(1, Math.max(0, t)), c);
    c.offsetHSL(0, 0, (r() - 0.5) * 2 * jitter);
    for (let k = 0; k < 3; k++) cols.set([c.r, c.g, c.b], (i + k) * 3);
  }
  geo.setAttribute("color", new Float32BufferAttribute(cols, 3));
  return geo;
};

/* ------------------------------------------------------------------ materiais */

/** Fosco estilizado (padrão). `color` multiplica a cor por vértice quando houver. */
export const Matte: React.FC<{ color?: string; vc?: boolean; emissive?: string; emissiveIntensity?: number }> = ({ color = "#ffffff", vc = true, emissive, emissiveIntensity = 0 }) => (
  <meshStandardMaterial flatShading vertexColors={vc} color={color} roughness={0.85} metalness={0} emissive={emissive ?? "#000000"} emissiveIntensity={emissiveIntensity} />
);

/** Água, gelo, vidro, cristal: a ÚNICA exceção de roughness baixo. */
export const Glossy: React.FC<{ color: string; opacity?: number; emissive?: string; emissiveIntensity?: number }> = ({ color, opacity = 0.85, emissive, emissiveIntensity = 0 }) => (
  <meshStandardMaterial flatShading color={color} roughness={0.1} metalness={0.1} transparent={opacity < 1} opacity={opacity} emissive={emissive ?? "#000000"} emissiveIntensity={emissiveIntensity} />
);

/* ------------------------------------------------------------------ objetos */

/** Rocha: dodecaedro achatado, rotacionado e deformado. */
export const Rock: React.FC<{ seed?: number; size?: number; flat?: number; position?: [number, number, number]; stops?: Stop[] }> = ({
  seed = 1, size = 1, flat = 0.62, position = [0, 0, 0],
  stops = [[0, "#6f6a66"], [0.6, "#948d84"], [1, "#b8afa2"]],
}) => {
  const geo = useMemo(() => gradientColors(facet(new DodecahedronGeometry(1, 1), seed, 0.2, "radial", 1.3), stops, { seed }), [seed, stops]);
  const r = rng(seed);
  return (
    <mesh geometry={geo} position={position} scale={[size * (0.9 + r() * 0.4), size * flat, size * (0.8 + r() * 0.4)]} rotation={[0, r() * Math.PI * 2, (r() - 0.5) * 0.3]} castShadow receiveShadow>
      <Matte />
    </mesh>
  );
};

/** Árvore: tronco facetado + copa de 3–6 icosaedros irregulares. `sway` = balanço (frames). */
export const Tree: React.FC<{ seed?: number; height?: number; position?: [number, number, number]; leaf?: Stop[]; sway?: number }> = ({
  seed = 1, height = 3, position = [0, 0, 0], sway = 0.03,
  leaf = [[0, "#3f6b3a"], [0.55, "#5d8f45"], [1, "#9cc066"]],
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const parts = useMemo(() => {
    const r = rng(seed);
    const n = 3 + Math.floor(r() * 4);
    return Array.from({ length: n }, (_, i) => ({
      geo: gradientColors(facet(new IcosahedronGeometry(1, 1), seed * 31 + i, 0.18), leaf, { seed: seed + i, jitter: 0.06 }),
      p: [(r() - 0.5) * 0.9, 0.2 + r() * 0.7, (r() - 0.5) * 0.9] as [number, number, number],
      s: 0.55 + r() * 0.45,
    }));
  }, [seed, leaf]);
  const trunk = useMemo(() => gradientColors(facet(new CylinderGeometry(0.1, 0.16, 1, 6, 2), seed, 0.08), [[0, "#4a3426"], [1, "#6b4b33"]], { seed }), [seed]);
  const t = frame / fps;
  const k = height / 3;
  return (
    <group position={position} scale={k}>
      <mesh geometry={trunk} position={[0, 0.6, 0]} scale={[1, 1.2, 1]} castShadow receiveShadow><Matte /></mesh>
      <group position={[0, 1.6, 0]} rotation={[Math.sin(t * 1.1 + seed) * sway, 0, Math.cos(t * 0.9 + seed) * sway]}>
        {parts.map((pt, i) => (
          <mesh key={i} geometry={pt.geo} position={pt.p} scale={pt.s} castShadow receiveShadow><Matte /></mesh>
        ))}
      </group>
    </group>
  );
};

/** Pinheiro: cones empilhados e deformados (bom para montanha/frio). */
export const Pine: React.FC<{ seed?: number; height?: number; position?: [number, number, number] }> = ({ seed = 1, height = 3, position = [0, 0, 0] }) => {
  const tiers = useMemo(() => [0, 1, 2].map((i) => gradientColors(facet(new ConeGeometry(0.75 - i * 0.18, 0.9, 7, 1), seed * 7 + i, 0.1), [[0, "#2f5a44"], [1, "#5f8f5e"]], { seed: seed + i })), [seed]);
  return (
    <group position={position} scale={height / 3}>
      <mesh position={[0, 0.3, 0]} castShadow><cylinderGeometry args={[0.08, 0.11, 0.6, 5]} /><meshStandardMaterial flatShading color="#5a3f2c" roughness={0.9} metalness={0} /></mesh>
      {tiers.map((g, i) => (
        <mesh key={i} geometry={g} position={[0, 0.9 + i * 0.55, 0]} castShadow receiveShadow><Matte /></mesh>
      ))}
    </group>
  );
};

/** Nuvem: 4–7 icosaedros achatados com flutuação lenta. */
export const Cloud: React.FC<{ seed?: number; size?: number; position?: [number, number, number]; drift?: number }> = ({ seed = 1, size = 1, position = [0, 0, 0], drift = 0.15 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const puffs = useMemo(() => {
    const r = rng(seed);
    const n = 4 + Math.floor(r() * 4);
    return Array.from({ length: n }, (_, i) => ({
      geo: gradientColors(facet(new IcosahedronGeometry(1, 1), seed * 13 + i, 0.12), [[0, "#d9d4e6"], [1, "#ffffff"]], { seed: seed + i, jitter: 0.03 }),
      p: [(i - n / 2) * 0.7 + (r() - 0.5) * 0.3, (r() - 0.3) * 0.4, (r() - 0.5) * 0.5] as [number, number, number],
      s: 0.5 + r() * 0.5,
    }));
  }, [seed]);
  const t = frame / fps;
  return (
    <group position={[position[0] + Math.sin(t * 0.3 + seed) * drift, position[1] + Math.sin(t * 0.6 + seed) * drift * 0.5, position[2]]} scale={[size, size * 0.6, size]}>
      {puffs.map((pf, i) => (
        <mesh key={i} geometry={pf.geo} position={pf.p} scale={pf.s} castShadow><Matte /></mesh>
      ))}
    </group>
  );
};

/**
 * Montanha ASSIMÉTRICA (proibido cone puro): pico deslocado do centro, ruído horizontal proporcional à
 * altura (cristas e encostas irregulares), raio modulado por ângulo (esporões) e linha de neve
 * ondulada (Y + ruído) — nunca um corte reto. Base em y = 0 (aterre com islandHeight).
 */
export const Mountain: React.FC<{ seed?: number; height?: number; radius?: number; position?: [number, number, number]; peak?: [number, number]; snowline?: number; rock?: Stop[]; snow?: string }> = ({
  seed = 1, height = 4, radius = 2, position = [0, 0, 0], peak, snowline = 0.74,
  rock = [[0, "#5f5468"], [0.5, "#86727f"], [1, "#b39aa2"]], snow = "#f6f1ee",
}) => {
  const geo = useMemo(() => {
    const r = rng(seed);
    const pk = peak ?? [(r() - 0.5) * radius * 0.7, (r() - 0.5) * radius * 0.5];
    const g = new ConeGeometry(radius, height, 11, 7).toNonIndexed();
    const pos = g.attributes.position;
    const cache = new Map<string, [number, number, number]>();
    const v = new Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const key = `${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`;
      let o = cache.get(key);
      if (!o) {
        const t = (v.y + height / 2) / height; // 0 base → 1 pico
        const ang = Math.atan2(v.z, v.x);
        const spur = 1 + 0.22 * Math.sin(ang * 3 + seed) + 0.12 * Math.sin(ang * 5 - seed * 2); // esporões
        const amp = height * 0.07 * Math.sin(Math.PI * Math.min(1, t * 1.1)); // ruído ∝ altura, some na base/pico
        const nx = noise3(v.x * 0.9, v.y * 0.7, v.z * 0.9, seed) * amp;
        const nz = noise3(v.z * 0.9, v.y * 0.7, v.x * 0.9, seed + 3) * amp;
        const lean = Math.pow(t, 1.4); // o pico "puxa" o topo para fora do centro
        o = [v.x * spur + nx + pk[0] * lean, v.y + height / 2 + noise3(v.x, v.y, v.z, seed + 9) * height * 0.03 * t, v.z * spur + nz + pk[1] * lean];
        if (t <= 0.001) o[1] = 0; // base plana no chão
        cache.set(key, o);
      }
      pos.setXYZ(i, o[0], o[1], o[2]);
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
    gradientColors(g, rock, { seed, jitter: 0.05, by: "y" });
    // neve com linha ondulada por face
    const col = g.attributes.color;
    const c = new Color();
    const rj = rng(seed + 1);
    for (let i = 0; i < pos.count; i += 3) {
      const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
      const cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
      const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
      const line = snowline + noise3(cx * 1.8, 0, cz * 1.8, seed + 21) * 0.09;
      if (cy / height > line) {
        c.set(snow).offsetHSL(0, 0, (rj() - 0.5) * 0.05);
        for (let k = 0; k < 3; k++) col.setXYZ(i + k, c.r, c.g, c.b);
      }
    }
    col.needsUpdate = true;
    return g;
  }, [seed, height, radius, peak, snowline, rock, snow]);
  return <mesh geometry={geo} position={position} castShadow receiveShadow><Matte /></mesh>;
};

/**
 * Casa com DETALHES NARRATIVOS (≥ 3): chaminé com fumaça animada, degrau na porta, cerca baixa
 * e caminho de pedras chatas até `pathTo` (ex.: a margem do lago). Tudo aterrado com `groundAt`.
 */
export const Cottage: React.FC<{ x: number; z: number; rot?: number; groundAt: (x: number, z: number) => number; pathTo?: [number, number]; wall?: string; roof?: string; seed?: number }> = ({
  x, z, rot = 0, groundAt, pathTo, wall = "#e8d6bf", roof = "#b0574a", seed = 5,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const y = groundAt(x, z) - 0.02;
  const cos = Math.cos(rot), sin = Math.sin(rot);
  const toWorld = (lx: number, lz: number): [number, number] => [x + lx * cos + lz * sin, z - lx * sin + lz * cos];
  const door = toWorld(0, 0.62);
  const stones = useMemo(() => {
    if (!pathTo) return [];
    const n = Math.max(3, Math.round(Math.hypot(pathTo[0] - door[0], pathTo[1] - door[1]) / 0.32));
    const r = rng(seed);
    return Array.from({ length: n }, (_, i) => {
      const t = (i + 0.5) / n;
      const px = door[0] + (pathTo[0] - door[0]) * t + (r() - 0.5) * 0.12;
      const pz = door[1] + (pathTo[1] - door[1]) * t + (r() - 0.5) * 0.12;
      return { p: [px, groundAt(px, pz) + 0.005, pz] as [number, number, number], s: 0.11 + r() * 0.05, rot: r() * Math.PI, geo: gradientColors(facet(new CylinderGeometry(1, 1, 0.25, 6, 1), seed * 9 + i, 0.12), [[0, "#8d867c"], [1, "#b4ab9d"]], { seed: i }) };
    });
  }, [pathTo, door[0], door[1], groundAt, seed]);
  const t = frame / fps;
  // fumaça: 4 bolas em ciclo (sobe, cresce, some), defasadas
  const smoke = [0, 1, 2, 3].map((i) => {
    const ph = ((t * 0.35 + i / 4) % 1);
    return { y: 1.55 + ph * 1.4, x: 0.32 + Math.sin(ph * 3 + i) * 0.12 + ph * 0.3, s: 0.1 + ph * 0.22, o: 0.75 * (1 - ph) };
  });
  const fence = [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9];
  return (
    <>
      <group position={[x, y, z]} rotation={[0, rot, 0]}>
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow><boxGeometry args={[1.1, 0.9, 0.9]} /><meshStandardMaterial flatShading color={wall} roughness={0.88} metalness={0} /></mesh>
        <mesh position={[0, 1.15, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[0.95, 0.6, 4]} /><meshStandardMaterial flatShading color={roof} roughness={0.8} metalness={0} /></mesh>
        {/* chaminé + fumaça */}
        <mesh position={[0.32, 1.3, -0.12]} castShadow><boxGeometry args={[0.16, 0.5, 0.16]} /><meshStandardMaterial flatShading color="#8a6a58" roughness={0.9} metalness={0} /></mesh>
        {smoke.map((sm, i) => (
          <mesh key={i} position={[sm.x, sm.y, -0.12]} scale={sm.s}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial flatShading color="#e9e4ec" roughness={0.9} metalness={0} transparent opacity={sm.o} depthWrite={false} /></mesh>
        ))}
        {/* porta + degrau */}
        <mesh position={[0, 0.3, 0.451]}><planeGeometry args={[0.26, 0.5]} /><meshStandardMaterial color="#5a3d2e" roughness={0.9} metalness={0} /></mesh>
        <mesh position={[0, 0.03, 0.55]} castShadow receiveShadow><boxGeometry args={[0.4, 0.07, 0.2]} /><meshStandardMaterial flatShading color="#a89c8c" roughness={0.9} metalness={0} /></mesh>
        {/* janela acesa + luz local */}
        <mesh position={[0.34, 0.58, 0.451]}><planeGeometry args={[0.2, 0.2]} /><meshStandardMaterial color="#ffd690" emissive="#ffb84d" emissiveIntensity={1.4} roughness={0.2} metalness={0} /></mesh>
        <pointLight position={[0.34, 0.58, 0.85]} color="#ffb860" intensity={1.6} distance={2.5} decay={2} />
        {/* cerca baixa na lateral */}
        <group position={[-0.95, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          {fence.map((fx) => <mesh key={fx} position={[fx, 0.14, 0]} castShadow><boxGeometry args={[0.05, 0.28, 0.05]} /><meshStandardMaterial flatShading color="#8a6446" roughness={0.9} metalness={0} /></mesh>)}
          {[0.1, 0.21].map((fy) => <mesh key={fy} position={[0, fy, 0]} castShadow><boxGeometry args={[1.85, 0.04, 0.03]} /><meshStandardMaterial flatShading color="#9a7452" roughness={0.9} metalness={0} /></mesh>)}
        </group>
      </group>
      {/* caminho de pedras chatas até a água (coordenadas de mundo, aterrado pedra a pedra) */}
      {stones.map((st, i) => (
        <mesh key={i} geometry={st.geo} position={st.p} rotation={[0, st.rot, 0]} scale={[st.s, 0.12, st.s * 0.8]} receiveShadow castShadow><Matte /></mesh>
      ))}
    </>
  );
};

/**
 * Ilha-diorama com CORTE TRANSVERSAL em camadas (aspecto de maquete física):
 *   topo com relevo pseudo-fBm (grama → campo seco) · faixa de grama na borda · camada de terra ·
 *   base rochosa cônica. Malhas não-indexadas → transição dura entre faces e entre camadas.
 * Aterre os objetos com `islandHeight(x, z, { seed, radius, relief })` (mesmos valores daqui).
 */
export const IslandBase: React.FC<IslandCfg & {
  depth?: number; top?: Stop[]; sand?: string; wet?: string; segments?: number;
  /** relevo próprio (ex.: vale com morros e riacho). Deve valer ~0 na borda (raio) para casar com a faixa de grama. */
  heightAt?: (x: number, z: number) => number;
  /** margens próprias (ex.: ao longo de um riacho): "wet" | "sand" | null por ponto */
  marginAt?: (x: number, z: number) => "wet" | "sand" | null;
  band?: Stop[];
}> = ({
  seed = 3, radius = 6, depth = 2.6, relief = 0.6, basins = [], sand = "#cdb688", wet = "#5f4b3c", segments,
  top = [[0, "#6e8f4e"], [0.5, "#8fae5c"], [0.85, "#b7b06a"], [1, "#c9b98a"]], heightAt, marginAt,
  band = [[0, "#4f6e38"], [1, "#6e8f4e"]],
}) => {
  const ground = useMemo(() => {
    const seg = segments ?? Math.round(30 * Math.max(1, radius / 6));
    const p = new PlaneGeometry(radius * 2, radius * 2, seg, seg).toNonIndexed();
    p.rotateX(-Math.PI / 2);
    const pos = p.attributes.position;
    const v = new Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const s = Math.min(1, radius / (Math.hypot(v.x, v.z) || 1)); // projeta o quadrado no disco
      v.x *= s; v.z *= s;
      pos.setXYZ(i, v.x, heightAt ? heightAt(v.x, v.z) : islandHeight(v.x, v.z, { seed, radius, relief, basins }), v.z);
    }
    pos.needsUpdate = true;
    p.computeVertexNormals();
    const g = gradientColors(p, top, { seed, jitter: 0.022, by: "y" });
    // margens das bacias: fundo em terra úmida, anel de areia na borda (cor por FACE)
    if (marginAt) {
      const col = g.attributes.color;
      const r = rng(seed + 51);
      const c = new Color();
      for (let i = 0; i < pos.count; i += 3) {
        const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
        const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
        const m = marginAt(cx, cz);
        if (m) {
          c.set(m === "wet" ? wet : sand).offsetHSL(0, 0, (r() - 0.5) * 0.06);
          for (let k = 0; k < 3; k++) col.setXYZ(i + k, c.r, c.g, c.b);
        }
      }
      col.needsUpdate = true;
    }
    if (basins.length) {
      const col = g.attributes.color;
      const r = rng(seed + 50);
      const c = new Color();
      for (let i = 0; i < pos.count; i += 3) {
        const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
        const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
        for (const b of basins) {
          const d = Math.hypot(cx - b.x, cz - b.z) / b.r;
          if (d < 1.28) {
            c.set(d < 0.5 ? wet : sand).offsetHSL(0, 0, (r() - 0.5) * 0.06);
            for (let k = 0; k < 3; k++) col.setXYZ(i + k, c.r, c.g, c.b);
            break;
          }
        }
      }
      col.needsUpdate = true;
    }
    return g;
  }, [seed, radius, relief, top, basins, sand, wet, heightAt, marginAt, segments]);
  // camadas do corte (alturas relativas à profundidade total)
  const grassH = depth * 0.1, dirtH = depth * 0.42, rockH = depth * 0.62;
  const grass = useMemo(() => gradientColors(facet(new CylinderGeometry(radius, radius * 0.97, grassH, 30, 1, true), seed + 1, 0.025, "radial", 1.4), band, { seed, jitter: 0.04 }), [seed, radius, grassH, band]);
  const dirt = useMemo(() => gradientColors(facet(new CylinderGeometry(radius * 0.97, radius * 0.76, dirtH, 26, 3, true), seed + 5, 0.06, "radial", 1.1), [[0, "#4e3628"], [0.6, "#6b4a35"], [1, "#7d5a40"]], { seed, jitter: 0.05 }), [seed, radius, dirtH]);
  const rock = useMemo(() => gradientColors(facet(new ConeGeometry(radius * 0.8, rockH, 16, 3, false), seed + 9, 0.08, "radial", 1.2), [[0, "#6a6672"], [0.55, "#9a94a0"], [1, "#bdb5bf"]], { seed, jitter: 0.06 }), [seed, radius, rockH]);
  return (
    <group>
      <mesh geometry={ground} receiveShadow castShadow><Matte /></mesh>
      <mesh geometry={grass} position={[0, -grassH / 2, 0]} receiveShadow castShadow><Matte /></mesh>
      <mesh geometry={dirt} position={[0, -grassH - dirtH / 2, 0]} receiveShadow castShadow><Matte /></mesh>
      <mesh geometry={rock} position={[0, -grassH - dirtH - rockH / 2, 0]} rotation={[Math.PI, 0, 0]} castShadow><Matte /></mesh>
    </group>
  );
};

/**
 * Fogueira: pedras em anel + toras + chamas facetadas emissivas com tremulação por frame
 * + PointLight quente (luz local para o contraste quente × frio).
 */
export const Campfire: React.FC<{ position?: [number, number, number]; scale?: number; seed?: number; light?: number }> = ({ position = [0, 0, 0], scale = 1, seed = 1, light = 6 }) => {
  const frame = useCurrentFrame();
  const flick = 0.85 + Math.sin(frame * 0.9 + seed) * 0.08 + Math.sin(frame * 2.3) * 0.07;
  const stones = useMemo(() => Array.from({ length: 8 }, (_, i) => gradientColors(facet(new DodecahedronGeometry(1, 0), seed * 17 + i, 0.2), [[0, "#5d5852"], [1, "#8a837a"]], { seed: i })), [seed]);
  const flame = useMemo(() => [0, 1, 2].map((i) => facet(new ConeGeometry(0.18 - i * 0.04, 0.55 - i * 0.12, 5, 2), seed + i, 0.15)), [seed]);
  return (
    <group position={position} scale={scale}>
      {stones.map((g, i) => {
        const a = (i / 8) * Math.PI * 2;
        return <mesh key={i} geometry={g} position={[Math.cos(a) * 0.38, 0.05, Math.sin(a) * 0.38]} scale={[0.12, 0.08, 0.1]} castShadow receiveShadow><Matte /></mesh>;
      })}
      {[0, 1.2, 2.3].map((r, i) => (
        <mesh key={i} position={[0, 0.07, 0]} rotation={[0, r, Math.PI / 2 - 0.25]} castShadow><cylinderGeometry args={[0.05, 0.06, 0.6, 5]} /><meshStandardMaterial flatShading color="#5a3a26" roughness={0.9} metalness={0} /></mesh>
      ))}
      {flame.map((g, i) => (
        <mesh key={i} geometry={g} position={[0, 0.3 + i * 0.05, 0]} scale={[1, flick * (1 - i * 0.1), 1]} rotation={[0, frame * 0.05 * (i + 1), 0]}>
          <meshStandardMaterial flatShading color={["#ff8a2a", "#ffb547", "#fff0b0"][i]} emissive={["#ff6a1a", "#ff9a30", "#ffe08a"][i]} emissiveIntensity={1.6} roughness={0.8} metalness={0} />
        </mesh>
      ))}
      <pointLight position={[0, 0.6, 0]} color="#ff9a4a" intensity={light * flick} distance={5} decay={2} />
    </group>
  );
};

/** Água facetada com ondulação nos vértices (determinística por frame). */
export const Water: React.FC<{ size?: number; seg?: number; color?: string; position?: [number, number, number]; amp?: number }> = ({ size = 6, seg = 18, color = "#5fb3c9", position = [0, 0, 0], amp = 0.05 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const base = useMemo(() => { const g = new CircleGeometry(size / 2, seg * 2, 0, Math.PI * 2).toNonIndexed(); g.rotateX(-Math.PI / 2); return g; }, [size, seg]);
  const geo = useMemo(() => {
    const g = base.clone();
    const pos = g.attributes.position;
    const t = frame / fps;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      pos.setY(i, Math.sin(x * 1.3 + t * 1.4) * amp + Math.cos(z * 1.7 - t * 1.1) * amp * 0.7);
    }
    g.computeVertexNormals();
    return g;
  }, [base, frame, fps, amp]);
  return (
    <mesh geometry={geo} position={position} receiveShadow>
      <Glossy color={color} opacity={0.85} />
    </mesh>
  );
};

/* ------------------------------------------------------------------ luz e atmosfera */

/**
 * Iluminação de diorama: Hemisphere (céu/chão FRIOS) + Directional principal QUENTE a 35–55° com sombra
 * suave e frustum ajustado à cena + Directional de RECORTE atrás do diorama (contra-luz 0,6–1,0)
 * que desenha a silhueta de árvores, montanhas e nuvens.
 * `extent` = meia-largura da área que recebe sombra (u3d): use raio da ilha + margem das montanhas.
 * `camDir` = direção aproximada de onde a câmera olha (padrão: de +Z); o recorte fica do lado oposto.
 */
export const DioramaLights: React.FC<{ sky?: string; ground?: string; sun?: string; elevationDeg?: number; azimuthDeg?: number; intensity?: number; extent?: number; rim?: string; rimIntensity?: number; camDir?: [number, number] }> = ({
  sky = "#aab6dc", ground = "#463c62", sun = "#ffd6a0", elevationDeg = 45, azimuthDeg = 35, intensity = 2.4, extent = 10, rim = "#b9ccff", rimIntensity = 0.8, camDir = [0, 1],
}) => {
  const el = (Math.min(55, Math.max(35, elevationDeg)) * Math.PI) / 180;
  const az = (azimuthDeg * Math.PI) / 180;
  const d = 30;
  const p: [number, number, number] = [Math.cos(el) * Math.sin(az) * d, Math.sin(el) * d, Math.cos(el) * Math.cos(az) * d];
  const ri = Math.min(1, Math.max(0.6, rimIntensity));
  const n = Math.hypot(camDir[0], camDir[1]) || 1;
  const back: [number, number, number] = [(-camDir[0] / n) * d + p[0] * -0.25, d * 0.35, (-camDir[1] / n) * d];
  return (
    <>
      <hemisphereLight args={[sky, ground, 0.9]} />
      <directionalLight
        position={p} intensity={intensity} color={sun} castShadow
        shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-radius={4}
        shadow-camera-left={-extent} shadow-camera-right={extent} shadow-camera-top={extent} shadow-camera-bottom={-extent}
        shadow-camera-near={1} shadow-camera-far={d * 2.5}
      />
      <directionalLight position={back} intensity={ri} color={rim} />
    </>
  );
};

/**
 * Céu em gradiente (sky dome): esfera BackSide com vertexColors do zênite (escuro/frio) ao horizonte
 * (quente/atmosférico). Abaixo do horizonte repete a cor do horizonte. Use a MESMA cor de horizonte na FogExp2.
 * `fog={false}` no material: a névoa não pode "apagar" o próprio céu.
 */
export const SkyDome: React.FC<{ horizon: string; zenith: string; mid?: string; radius?: number }> = ({ horizon, zenith, mid, radius = 90 }) => {
  const geo = useMemo(() => {
    const g = new SphereGeometry(radius, 32, 20);
    const pos = g.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const c = new Color(), h = new Color(horizon), m = new Color(mid ?? horizon).lerp(new Color(zenith), mid ? 0 : 0.45), z = new Color(zenith);
    for (let i = 0; i < pos.count; i++) {
      const t = Math.min(1, Math.max(0, pos.getY(i) / radius) / 0.3); // 0 horizonte → 1 a ~17° (o que a câmera de diorama vê)
      if (t < 0.35) c.copy(h).lerp(m, t / 0.35);
      else c.copy(m).lerp(z, Math.min(1, (t - 0.35) / 0.65));
      cols.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("color", new Float32BufferAttribute(cols, 3));
    return g;
  }, [horizon, zenith, mid, radius]);
  return (
    <mesh geometry={geo} renderOrder={-1}>
      <meshBasicMaterial vertexColors side={BackSide} fog={false} depthWrite={false} />
    </mesh>
  );
};

/** Céu em gradiente + FogExp2 com a cor EXATA do horizonte (regra: o horizonte some no céu). */
export const Atmosphere: React.FC<{ color: string; zenith: string; mid?: string; density?: number }> = ({ color, zenith, mid, density = 0.018 }) => (
  <>
    <color attach="background" args={[color]} />
    <SkyDome horizon={color} zenith={zenith} mid={mid} />
    <fogExp2 attach="fog" args={[color, density]} />
  </>
);

/** Paletas prontas (sem RGB puro). */
export const PALETTES = {
  // Contraste quente × frio: sol (key) quente → céu/chão da Hemisphere frios, e vice-versa à noite.
  // fim de tarde dourado (Bíblia em 3D): horizonte âmbar, alto azul-ardósia
  dourado: { bg: "#e7a874", zenith: "#3c4a82", mid: "#c98a7c", sky: "#9fb0d8", ground: "#463a58", sun: "#ffc98a", rim: "#a8bcff" },
  porDoSol: { bg: "#f0b49c", zenith: "#5e6aa8", mid: "#c99aa8", sky: "#a9b4dc", ground: "#4b3a5a", sun: "#ffcf9a", rim: "#9fb6ff" },
  pastel: { bg: "#e6eef0", zenith: "#7fa6cf", mid: "#b9d3e4", sky: "#b8c8e6", ground: "#5a6488", sun: "#fff0d6", rim: "#c6d8ff" },
  deserto: { bg: "#efd2a2", zenith: "#6f8fc2", mid: "#d8c0a6", sky: "#a8b8dc", ground: "#4a4060", sun: "#ffdcaa", rim: "#b0c4ff" },
  noite: { bg: "#3a3a62", zenith: "#0e1230", mid: "#232a4a", sky: "#4a3a3a", ground: "#141428", sun: "#b9c8ff", rim: "#ffb27a" },
} as const;

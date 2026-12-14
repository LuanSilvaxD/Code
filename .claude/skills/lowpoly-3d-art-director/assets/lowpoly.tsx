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
  BufferGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry, Float32BufferAttribute,
  IcosahedronGeometry, PlaneGeometry, Vector3,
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
  <meshStandardMaterial flatShading color={color} roughness={0.15} metalness={0} transparent={opacity < 1} opacity={opacity} emissive={emissive ?? "#000000"} emissiveIntensity={emissiveIntensity} />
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
 * Ilha-diorama: disco de terreno com relevo + "bolo" de terra em corte por baixo.
 * É a base recortada flutuante do enquadramento de maquete.
 */
export const IslandBase: React.FC<{ seed?: number; radius?: number; depth?: number; relief?: number; top?: Stop[]; side?: Stop[] }> = ({
  seed = 3, radius = 6, depth = 2.6, relief = 0.6,
  top = [[0, "#6e8f4e"], [0.5, "#8fae5c"], [0.85, "#b7b06a"], [1, "#c9b98a"]],
  side = [[0, "#3a2a22"], [0.5, "#6b4a35"], [0.85, "#8a6446"], [1, "#6e8f4e"]],
}) => {
  const ground = useMemo(() => {
    // topo: um plano circular subdividido deformado em Y (borda presa para fechar com a lateral)
    const p = new PlaneGeometry(radius * 2, radius * 2, 28, 28).toNonIndexed();
    p.rotateX(-Math.PI / 2);
    const pos = p.attributes.position;
    const cache = new Map<string, number>();
    const v = new Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const d = Math.hypot(v.x, v.z);
      const s = Math.min(1, radius / (d || 1));
      // projeta o quadrado no disco
      v.x *= s; v.z *= s;
      const key = `${v.x.toFixed(3)},${v.z.toFixed(3)}`;
      let h = cache.get(key);
      if (h === undefined) {
        const edge = Math.max(0, 1 - Math.pow(Math.hypot(v.x, v.z) / radius, 3));
        h = (noise3(v.x * 0.35, 0, v.z * 0.35, seed) * 0.5 + 0.5) * relief * edge;
        cache.set(key, h);
      }
      pos.setXYZ(i, v.x, h, v.z);
    }
    pos.needsUpdate = true;
    p.computeVertexNormals();
    return gradientColors(p, top, { seed, jitter: 0.022, by: "y" });
  }, [seed, radius, relief, top]);
  const cliff = useMemo(() => {
    const g = new CylinderGeometry(radius, radius * 0.55, depth, 22, 4, true);
    const f = facet(g, seed + 5, 0.06, "radial", 1.1);
    return gradientColors(f, side, { seed, jitter: 0.05, by: "y" });
  }, [seed, radius, depth, side]);
  const bottom = useMemo(() => gradientColors(facet(new ConeGeometry(radius * 0.55, depth * 0.8, 14, 2), seed + 9, 0.1), [[0, "#2a1e18"], [1, "#3a2a22"]], { seed }), [seed, radius, depth]);
  return (
    <group>
      <mesh geometry={ground} receiveShadow castShadow><Matte /></mesh>
      <mesh geometry={cliff} position={[0, -depth / 2, 0]} receiveShadow castShadow><Matte /></mesh>
      <mesh geometry={bottom} position={[0, -depth - depth * 0.4, 0]} rotation={[Math.PI, 0, 0]} castShadow><Matte /></mesh>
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
      <Glossy color={color} opacity={0.88} />
    </mesh>
  );
};

/* ------------------------------------------------------------------ luz e atmosfera */

/**
 * Iluminação de diorama: Hemisphere (céu quente / chão frio) + Directional principal a 35–55°
 * com sombra suave e frustum ajustado à cena + contraluz fria fraca.
 * `extent` = meia-largura da área que recebe sombra (u3d). Ajuste à cena para não serrilhar.
 */
export const DioramaLights: React.FC<{ sky?: string; ground?: string; sun?: string; elevationDeg?: number; azimuthDeg?: number; intensity?: number; extent?: number; rim?: string }> = ({
  sky = "#ffe6c4", ground = "#3a3550", sun = "#fff1d6", elevationDeg = 45, azimuthDeg = 35, intensity = 2.4, extent = 10, rim = "#a9c6ff",
}) => {
  const el = (Math.min(55, Math.max(35, elevationDeg)) * Math.PI) / 180;
  const az = (azimuthDeg * Math.PI) / 180;
  const d = 30;
  const p: [number, number, number] = [Math.cos(el) * Math.sin(az) * d, Math.sin(el) * d, Math.cos(el) * Math.cos(az) * d];
  return (
    <>
      <hemisphereLight args={[sky, ground, 0.9]} />
      <directionalLight
        position={p} intensity={intensity} color={sun} castShadow
        shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-radius={4}
        shadow-camera-left={-extent} shadow-camera-right={extent} shadow-camera-top={extent} shadow-camera-bottom={-extent}
        shadow-camera-near={1} shadow-camera-far={d * 2.5}
      />
      <directionalLight position={[-p[0], p[1] * 0.4, -p[2]]} intensity={0.45} color={rim} />
    </>
  );
};

/** Fundo + FogExp2 com a MESMA cor (regra: o horizonte some no fundo). */
export const Atmosphere: React.FC<{ color: string; density?: number }> = ({ color, density = 0.018 }) => (
  <>
    <color attach="background" args={[color]} />
    <fogExp2 attach="fog" args={[color, density]} />
  </>
);

/** Paletas prontas (sem RGB puro). */
export const PALETTES = {
  porDoSol: { bg: "#f2b49a", sky: "#ffd9b0", ground: "#4b3a5a", sun: "#ffe0b8", rim: "#9fb6ff" },
  pastel: { bg: "#cfe3e8", sky: "#fff4e0", ground: "#6a7a96", sun: "#fff6e6", rim: "#c6d8ff" },
  deserto: { bg: "#e9c99a", sky: "#fff0d2", ground: "#5a4436", sun: "#ffe6bf", rim: "#b0c4ff" },
  noite: { bg: "#232a4a", sky: "#7f8fd6", ground: "#141428", sun: "#c9d4ff", rim: "#ffb27a" },
} as const;

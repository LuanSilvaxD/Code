import { useMemo } from "react";
import { AdditiveBlending, BufferAttribute, Color, DoubleSide, ExtrudeGeometry, IcosahedronGeometry, Shape, Vector3 } from "three";
import { clamp, rand, type Vec3 } from "../utils/animation";
import { Ocean } from "./Ocean";
import { WiltingTree } from "./SunGone";

// Modelos do "E se a água sumisse?": globo com 3 estados, diorama do oceano em corte que esvazia, nuvens, algas.

const C = (h: string) => new Color(h);
const mix = (a: Color, b: Color, t: number) => a.clone().lerp(b, clamp(t, 0, 1));

/** Ruído 3D suave e determinístico (valor em reticulado com interpolação). */
const hash3 = (x: number, y: number, z: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
const vnoise = (x: number, y: number, z: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  let r = 0;
  for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) for (let dz = 0; dz < 2; dz++) {
    r += hash3(xi + dx, yi + dy, zi + dz) * (dx ? u : 1 - u) * (dy ? v : 1 - v) * (dz ? w : 1 - w);
  }
  return r;
};
const fbm = (p: Vector3) => vnoise(p.x * 1.6 + 3, p.y * 1.6, p.z * 1.6 - 1) * 0.6 + vnoise(p.x * 3.6, p.y * 3.6 + 5, p.z * 3.6) * 0.3 + vnoise(p.x * 8, p.y * 8, p.z * 8 + 2) * 0.1;

/**
 * Terra com 3 estados misturáveis: dry 0..1 (os oceanos somem: bacias marrons afundadas, sem gelo) e
 * mars 0..1 (tudo fica cor de ferrugem). clouds 0..1: casca de nuvens.
 */
export const DryGlobe: React.FC<{ f: number; dry?: number; mars?: number; clouds?: number; r?: number }> = ({ f, dry = 0, mars = 0, clouds = 1, r = 1 }) => {
  const base = useMemo(() => {
    const g = new IcosahedronGeometry(r, 6);
    const pos = g.attributes.position;
    const v = new Vector3();
    const n = new Float32Array(pos.count);
    const lat = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).normalize(); n[i] = fbm(v); lat[i] = Math.abs(v.y); }
    g.setAttribute("color", new BufferAttribute(new Float32Array(pos.count * 3), 3));
    return { g, n, lat, orig: Float32Array.from(pos.array as Float32Array) };
  }, [r]);
  const d = clamp(dry, 0, 1), m = clamp(mars, 0, 1);
  // atualiza cor e relevo conforme os estados
  const { g, n, lat, orig } = base;
  const pos = g.attributes.position as BufferAttribute, col = g.attributes.color as BufferAttribute;
  const SEA = 0.56;
  const deep = C("#123f7a"), shallow = C("#2f78c8"), green = C("#4f9a4a"), sand = C("#c9b07a"), ice = C("#f2f6fa");
  const basinDeep = C("#4a2e1e"), basin = C("#7a5a3a"), dryLand = C("#c4a066");
  const rust1 = C("#8a3a1e"), rust2 = C("#c2643a"), rust3 = C("#d98c5a");
  for (let i = 0; i < pos.count; i++) {
    const h = n[i];
    const ocean = h < SEA;
    const depth = ocean ? clamp((SEA - h) / 0.22, 0, 1) : 0;
    let wet = ocean ? mix(shallow, deep, depth) : h > 0.68 ? sand : green;
    if (lat[i] > 0.84) wet = ice;
    const dryC = ocean ? mix(basin, basinDeep, depth) : mix(dryLand, sand, (h - SEA) * 3);
    const marsC = ocean ? mix(rust2, rust1, depth) : mix(rust2, rust3, (h - SEA) * 3);
    const c = mix(mix(wet, dryC, d), marsC, m);
    col.setXYZ(i, c.r, c.g, c.b);
    const k = 1 - d * (0.012 + depth * 0.05) * (ocean ? 1 : 0) + (ocean ? 0 : 0.012 * (h - SEA));
    pos.setXYZ(i, orig[i * 3] * k, orig[i * 3 + 1] * k, orig[i * 3 + 2] * k);
  }
  pos.needsUpdate = true; col.needsUpdate = true; g.computeVertexNormals();
  const puffs = useMemo(() => Array.from({ length: 46 }, (_, i) => {
    const th = rand(`gc${i}`) * Math.PI * 2, ph = Math.acos(2 * rand(`gp${i}`) - 1);
    return { p: [Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)] as Vec3, s: 0.08 + rand(`gs${i}`) * 0.12 };
  }), []);
  const cl = clamp(clouds, 0, 1);
  return (
    <group rotation={[0.4, f * 0.004, 0]}>
      <mesh geometry={g}>
        <meshStandardMaterial vertexColors roughness={0.75} flatShading />
      </mesh>
      {cl > 0.01 ? puffs.map((p, i) => (
        <mesh key={i} position={[p.p[0] * r * 1.06, p.p[1] * r * 1.06, p.p[2] * r * 1.06]} scale={[p.s * r * cl, p.s * r * 0.35 * cl, p.s * r * cl]} quaternion={undefined}>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.9 * cl} roughness={0.9} flatShading />
        </mesh>
      )) : null}
      {/* atmosfera: azulada na Terra, quase nada seca, alaranjada em Marte */}
      <mesh scale={1.06}>
        <sphereGeometry args={[r, 32, 20]} />
        <meshBasicMaterial color={mix(mix(C("#8fd0ff"), C("#d8c8a8"), d), C("#e8a070"), m)} transparent opacity={0.13 * (1 - 0.6 * d)} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ DIORAMA DO OCEANO EM CORTE */

/** Perfil do fundo (x → y), esquemático e com relevo exagerado. Continente à esquerda, oceano à direita. */
export const PROFILE: [number, number][] = [
  [-6.5, 0.55], [-2.4, 0.55], [-2.0, 0.1], [-0.6, -0.25], [0.3, -1.4], [1.0, -2.35], [2.6, -2.45], [3.4, -1.9], [3.9, -1.25],
  [4.4, -1.85], [5.0, -2.5], [5.35, -4.3], [5.6, -4.35], [5.9, -2.6], [6.5, -2.55],
];
export const floorY = (x: number) => {
  for (let i = 0; i < PROFILE.length - 1; i++) {
    const [x0, y0] = PROFILE[i], [x1, y1] = PROFILE[i + 1];
    if (x >= x0 && x <= x1) return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
  }
  return PROFILE[PROFILE.length - 1][1];
};
const DEPTH_Z = 4;
const BOTTOM = -5.2;

const Strata: React.FC = () => {
  // 3 camadas: sedimento (fino, em cima), crosta e manto (embaixo), extrudadas em z
  const shapes = useMemo(() => {
    const mk = (offset: number, bottom: number) => {
      const s = new Shape();
      s.moveTo(PROFILE[0][0], bottom);
      PROFILE.forEach(([x, y]) => s.lineTo(x, y - offset));
      s.lineTo(PROFILE[PROFILE.length - 1][0], bottom);
      s.lineTo(PROFILE[0][0], bottom);
      return new ExtrudeGeometry(s, { depth: DEPTH_Z, bevelEnabled: false });
    };
    return [mk(0, BOTTOM), mk(0.18, BOTTOM), mk(0.9, BOTTOM)];
  }, []);
  const cols = ["#c9a36a", "#7a6250", "#3a2c2a"];
  return (
    <group position={[0, 0, -DEPTH_Z / 2]}>
      {shapes.map((g, i) => (
        <mesh key={i} geometry={g} position={[0, 0, i * 0.002]}>
          <meshStandardMaterial color={cols[i]} roughness={0.9} flatShading />
        </mesh>
      ))}
    </group>
  );
};

/** Vegetação, plantação e rio no continente. wet 0..1 (rio cheio), wilt 0..1 (plantas murchas). */
const Land: React.FC<{ f: number; river: number; wilt: number }> = ({ f, river, wilt }) => {
  const trees = useMemo(() => Array.from({ length: 9 }, (_, i) => [-6.1 + rand(`tx${i}`) * 3.4, 0.55, -1.7 + rand(`tz${i}`) * 1.4] as Vec3), []);
  const crops = useMemo(() => Array.from({ length: 30 }, (_, i) => [-5.9 + (i % 10) * 0.32, 0.6, 0.6 + Math.floor(i / 10) * 0.32] as Vec3), []);
  const green = C("#5aa04a"), brown = C("#a07a3a");
  return (
    <group>
      {/* grama por cima do continente */}
      <mesh position={[-4.45, 0.56, 0]}>
        <boxGeometry args={[4.1, 0.02, DEPTH_Z]} />
        <meshStandardMaterial color={mix(C("#6aa84f"), C("#b39a62"), wilt).getStyle()} roughness={0.9} />
      </mesh>
      {/* rio: vala atravessando o continente até o mar */}
      <mesh position={[-4.3, 0.575, -0.05]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4.6, 0.5]} />
        <meshStandardMaterial color={mix(C("#6a5238"), C("#3d7fc4"), river).getStyle()} roughness={mix(C("#ffffff"), C("#222222"), river).r} metalness={0.1 * river} />
      </mesh>
      {trees.map((p, i) => <group key={i} position={p} scale={0.32}><WiltingTree f={f + i * 7} wilt={wilt} /></group>)}
      {crops.map((p, i) => (
        <mesh key={`c${i}`} position={[p[0], p[1] + 0.06 * (1 - 0.6 * wilt), p[2]]} scale={[1, 1 - 0.6 * wilt, 1]}>
          <coneGeometry args={[0.07, 0.16, 5]} />
          <meshStandardMaterial color={mix(green, brown, wilt).getStyle()} flatShading />
        </mesh>
      ))}
    </group>
  );
};

/**
 * Diorama do oceano em corte. level 0..1 = nível do mar (1 = cheio até y 0; 0 = seco).
 * Água vista em corte (face frontal translúcida atrás do recorte do terreno) + superfície com o mar v3.
 */
export const OceanSection: React.FC<{ f: number; level?: number; river?: number; wilt?: number; mood?: "day" | "dusk" | "night" }> = ({ f, level = 1, river = 1, wilt = 0, mood = "day" }) => {
  const lv = clamp(level, 0, 1);
  const top = -4.35 + 4.35 * lv; // superfície da água
  const x0 = -2.1, x1 = 6.5;
  return (
    <group>
      <Strata />
      <Land f={f} river={river} wilt={wilt} />
      {lv > 0.003 ? (
        <group>
          {/* corpo d'água em corte: um pouco atrás da face do terreno, então o terreno "recorta" a água */}
          <mesh position={[(x0 + x1) / 2, (top + -4.4) / 2, -0.02]}>
            <boxGeometry args={[x1 - x0, top + 4.4, DEPTH_Z - 0.06]} />
            <meshStandardMaterial color="#2a74c0" transparent opacity={0.55} roughness={0.2} depthWrite={false} side={DoubleSide} />
          </mesh>
          <group position={[(x0 + x1) / 2, top, 0]} scale={[(x1 - x0) / 8, 1, DEPTH_Z / 8]}>
            <Ocean f={f} size={8} seg={90} mood={mood} calm={0.6} foam={0.4} fog={[200, 400]} />
          </group>
        </group>
      ) : null}
    </group>
  );
};

/* ------------------------------------------------------------------ NUVENS, ALGAS */

/** Nuvem low-poly (várias bolhas achatadas). k 0..1 = presença (encolhe e some). */
export const Cloud: React.FC<{ k?: number; seed?: number }> = ({ k = 1, seed = 1 }) => {
  const parts = useMemo(() => Array.from({ length: 6 }, (_, i) => ({ p: [(i - 2.5) * 0.42 + (rand(`cx${seed}${i}`) - 0.5) * 0.2, rand(`cy${seed}${i}`) * 0.25, (rand(`cz${seed}${i}`) - 0.5) * 0.4] as Vec3, s: 0.32 + rand(`cs${seed}${i}`) * 0.25 })), [seed]);
  const kk = clamp(k, 0, 1);
  if (kk < 0.01) return null;
  return (
    <group scale={kk}>
      {parts.map((q, i) => (
        <mesh key={i} position={q.p} scale={[q.s, q.s * 0.7, q.s]}>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color="#ffffff" roughness={0.95} flatShading transparent opacity={kk} />
        </mesh>
      ))}
    </group>
  );
};

/** Alga microscópica (diatomácea estilizada): disco com nervuras + núcleo verde que brilha. */
export const Diatom: React.FC<{ glow?: number; kind?: number }> = ({ glow = 1, kind = 0 }) => (
  <group scale={kind === 1 ? [1.6, 0.6, 0.6] : 1}>
    <mesh><cylinderGeometry args={[0.5, 0.5, 0.22, 16]} /><meshStandardMaterial color="#cfe8c0" transparent opacity={0.55} roughness={0.2} /></mesh>
    {Array.from({ length: 8 }, (_, i) => (
      <mesh key={i} rotation={[0, (i / 8) * Math.PI, 0]}><boxGeometry args={[0.98, 0.24, 0.02]} /><meshStandardMaterial color="#a8c890" transparent opacity={0.6} /></mesh>
    ))}
    <mesh><sphereGeometry args={[0.24, 12, 8]} /><meshBasicMaterial color={new Color("#4cff7a").multiplyScalar(0.35 + 1.0 * glow)} toneMapped={false} /></mesh>
  </group>
);

/** "Lupa" de água do mar com algas soltando bolhas de O2. algae 0..1 (some junto com a água). */
export const AlgaeDrop: React.FC<{ f: number; algae?: number }> = ({ f, algae = 1 }) => {
  const a = clamp(algae, 0, 1);
  const cells = useMemo(() => Array.from({ length: 14 }, (_, i) => ({ p: [(rand(`ax${i}`) - 0.5) * 2.4, (rand(`ay${i}`) - 0.5) * 2.4, (rand(`az${i}`) - 0.5) * 1.2] as Vec3, r: rand(`ar${i}`) * 6, k: i % 3 === 0 ? 1 : 0, s: 0.35 + rand(`as${i}`) * 0.3 })), []);
  const bubbles = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ x: (rand(`bx${i}`) - 0.5) * 2.4, z: (rand(`bz${i}`) - 0.5) * 1.0, o: rand(`bo${i}`), s: 0.05 + rand(`bs${i}`) * 0.07 })), []);
  return (
    <group>
      <mesh>
        <sphereGeometry args={[1.8, 40, 28]} />
        <meshStandardMaterial color={mix(C("#d8c8a8"), C("#3a8fd0"), a).getStyle()} transparent opacity={0.22 + 0.2 * a} roughness={0.1} side={DoubleSide} depthWrite={false} />
      </mesh>
      <mesh><torusGeometry args={[1.84, 0.09, 10, 64]} /><meshStandardMaterial color="#3a3d44" metalness={0.6} roughness={0.3} /></mesh>
      {a > 0.01 ? cells.map((c, i) => (
        <group key={i} position={[c.p[0] * a, c.p[1] * a, c.p[2]]} rotation={[c.r + f * 0.01, c.r * 2, 0]} scale={c.s * (0.3 + 0.7 * a)}>
          <Diatom glow={a} kind={c.k} />
        </group>
      )) : null}
      {a > 0.01 ? bubbles.map((b, i) => {
        const y = (((b.o + f * 0.008) % 1) * 3.2 - 1.6);
        return (
          <mesh key={`b${i}`} position={[b.x, y, b.z]}>
            <sphereGeometry args={[b.s, 8, 6]} />
            <meshStandardMaterial color="#eaf8ff" transparent opacity={0.7 * a} roughness={0.05} />
          </mesh>
        );
      }) : null}
    </group>
  );
};

/** Marte (para o plano final): globo enferrujado com calotas pequenas e crateras escuras. */
export const MarsGlobe: React.FC<{ f: number; r?: number }> = ({ f, r = 0.55 }) => <DryGlobe f={f + 300} dry={1} mars={1} clouds={0} r={r} />;

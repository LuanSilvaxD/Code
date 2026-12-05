import { useMemo } from "react";
import { AdditiveBlending, BackSide, BufferAttribute, Color, DoubleSide, ExtrudeGeometry, IcosahedronGeometry, Quaternion, ShaderMaterial, Shape, Vector3 } from "three";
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

/* ------------------------------------------------------------------ GLOBO (TERRA → SECA → MARTE) */

// Continentes aproximados por "manchas" (lat, lon, raio em graus). Desenho próprio, simplificado.
const BLOBS: [number, number, number][] = [
  // América do Norte + Groenlândia
  [50, -100, 21], [38, -95, 15], [22, -101, 8], [14, -88, 5], [62, -150, 10], [68, -100, 12], [55, -70, 9], [72, -40, 10],
  // América do Sul
  [-4, -62, 16], [-20, -58, 12], [-35, -66, 8], [-48, -70, 5], [6, -70, 8], [-8, -40, 6],
  // Europa
  [50, 10, 10], [60, 24, 9], [44, 24, 7], [40, -4, 6], [64, 12, 6],
  // África
  [12, 18, 19], [2, 22, 15], [-16, 26, 12], [-28, 25, 7], [26, 8, 14], [24, 30, 10], [8, 40, 7],
  // Ásia
  [56, 80, 21], [62, 120, 17], [36, 100, 16], [22, 79, 9], [14, 103, 7], [46, 58, 13], [24, 46, 9], [68, 150, 9], [36, 138, 4], [-2, 114, 5], [-4, 138, 5],
  // Austrália
  [-25, 134, 12], [-17, 128, 5],
];
const DESERTS: [number, number, number][] = [[23, 10, 13], [24, 32, 7], [23, 47, 7], [-25, 133, 7], [43, 102, 8], [33, -112, 5], [-23, -69, 4]];
const ang = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const r = Math.PI / 180;
  const c = Math.sin(lat1 * r) * Math.sin(lat2 * r) + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.cos((lon1 - lon2) * r);
  return Math.acos(clamp(c, -1, 1)) / r;
};
type Geo = { land: number; lat: number; desert: number; mount: number };
const geoAt = (v: Vector3): Geo => {
  const lat = (Math.asin(clamp(v.y, -1, 1)) * 180) / Math.PI;
  const lon = (Math.atan2(-v.z, v.x) * 180) / Math.PI;
  let land = -40;
  for (const [la, lo, rr] of BLOBS) land = Math.max(land, rr - ang(lat, lon, la, lo));
  if (lat < -66) land = Math.max(land, 6 + (-66 - lat)); // Antártida
  land += (fbm(v) - 0.5) * 16; // costa irregular
  let desert = 0;
  for (const [la, lo, rr] of DESERTS) desert = Math.max(desert, clamp((rr - ang(lat, lon, la, lo)) / rr, 0, 1));
  const mount = clamp((vnoise(v.x * 6, v.y * 6 + 3, v.z * 6) - 0.62) * 3, 0, 1);
  return { land, lat, desert, mount };
};

const rimMat = (color: string) =>
  new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: BackSide,
    uniforms: { uColor: { value: new Color(color) }, uGain: { value: 1 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 wp = modelMatrix*vec4(position,1.0); vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uGain; varying vec3 vN; varying vec3 vV; void main(){ float d = abs(dot(normalize(vN), normalize(vV))); float r = pow(clamp(1.0 - d, 0.0, 1.0), 1.6) * smoothstep(0.0, 0.35, d); gl_FragColor = vec4(uColor * r * uGain, r * uGain); }`,
  });

/**
 * Terra com 3 estados misturáveis (faces de cor sólida, estilo low-poly):
 * dry 0..1 — os oceanos somem (bacias marrons afundadas, sem gelo) · mars 0..1 — tudo vira ferrugem · clouds 0..1.
 */
export const DryGlobe: React.FC<{ f: number; dry?: number; mars?: number; clouds?: number; r?: number; spin?: number }> = ({ f, dry = 0, mars = 0, clouds = 1, r = 1, spin = 0.004 }) => {
  const base = useMemo(() => {
    const g = new IcosahedronGeometry(1, 16).toNonIndexed();
    const pos = g.attributes.position;
    const n = pos.count;
    const v = new Vector3();
    const vGeo: Geo[] = []; const fGeo: Geo[] = [];
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i).normalize(); vGeo.push(geoAt(v)); }
    for (let t = 0; t < n; t += 3) {
      const c = new Vector3();
      for (let k = 0; k < 3; k++) c.add(v.fromBufferAttribute(pos, t + k));
      fGeo.push(geoAt(c.normalize()));
    }
    g.setAttribute("color", new BufferAttribute(new Float32Array(n * 3), 3));
    return { g, vGeo, fGeo, orig: Float32Array.from(pos.array as Float32Array) };
  }, []);
  const d = clamp(dry, 0, 1), m = clamp(mars, 0, 1);
  const { g, vGeo, fGeo, orig } = base;
  const pos = g.attributes.position as BufferAttribute, col = g.attributes.color as BufferAttribute;
  const P = {
    deep: C("#1b4f9a"), mid: C("#2c6fc2"), shallow: C("#4fa3d8"), forest: C("#3f8a3e"), green: C("#62a84a"), tundra: C("#9db08a"),
    desert: C("#d9bd7a"), mount: C("#7d6b52"), ice: C("#f4f8fb"),
    basinDeep: C("#4a2e1e"), basin: C("#7a5a3a"), shelf: C("#a8875a"), dryLand: C("#c9a468"),
    rustDeep: C("#7a3218"), rust: C("#b85a32"), rustLight: C("#d68a5a"),
  };
  for (let t = 0; t < fGeo.length; t++) {
    const q = fGeo[t];
    const alat = Math.abs(q.lat);
    const ocean = q.land < 0;
    const depth = ocean ? clamp(-q.land / 22, 0, 1) : 0;
    let wet: Color;
    if (ocean) wet = depth < 0.18 ? P.shallow : mix(P.mid, P.deep, depth);
    else if (alat > 66 || (q.lat < -60)) wet = P.ice;
    else if (q.mount > 0.4) wet = mix(P.mount, P.ice, alat > 45 ? 0.6 : 0);
    else if (q.desert > 0.25) wet = P.desert;
    else if (alat > 55) wet = P.tundra;
    else wet = alat < 20 ? P.forest : P.green;
    const dryC = ocean ? (depth < 0.18 ? P.shelf : mix(P.basin, P.basinDeep, depth)) : q.mount > 0.4 ? P.mount : P.dryLand;
    const marsC = ocean ? mix(P.rust, P.rustDeep, depth) : q.mount > 0.4 ? P.rustDeep : P.rustLight;
    const c = mix(mix(wet, dryC, d), marsC, m);
    for (let k = 0; k < 3; k++) col.setXYZ(t * 3 + k, c.r, c.g, c.b);
  }
  for (let i = 0; i < vGeo.length; i++) {
    const q = vGeo[i];
    const ocean = q.land < 0;
    const depth = ocean ? clamp(-q.land / 22, 0, 1) : 0;
    const k = ocean ? 1 - d * (0.01 + depth * 0.045) : 1 + 0.008 + 0.022 * q.mount;
    pos.setXYZ(i, orig[i * 3] * k * r, orig[i * 3 + 1] * k * r, orig[i * 3 + 2] * k * r);
  }
  pos.needsUpdate = true; col.needsUpdate = true; g.computeVertexNormals();
  const atm = useMemo(() => rimMat("#7cc4ff"), []);
  atm.uniforms.uColor.value.copy(mix(mix(C("#7cc4ff"), C("#e8d2a8"), d), C("#f0a070"), m));
  atm.uniforms.uGain.value = 1.1 - 0.55 * d;
  // nuvens: faixas finas e alongadas rente à superfície (zona equatorial e latitudes médias)
  const wisps = useMemo(() => Array.from({ length: 60 }, (_, i) => {
    const band = [6, -8, 45, -48, 58, -58][i % 6];
    const lat = ((band + (rand(`wl${i}`) - 0.5) * 16) * Math.PI) / 180, lon = rand(`wo${i}`) * Math.PI * 2;
    const nrm = new Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon));
    const qn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), nrm);
    const east = new Vector3(-Math.sin(lon), 0, -Math.cos(lon));
    const qa = new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0).applyQuaternion(qn), east).multiply(qn);
    return { p: nrm.multiplyScalar(1.022), q: qa, s: [0.09 + rand(`ws${i}`) * 0.13, 0.008, 0.025 + rand(`wt${i}`) * 0.03] as Vec3 };
  }), []);
  const cl = clamp(clouds, 0, 1);
  return (
    <group rotation={[0.35, -0.6 + f * spin, 0]}>
      <mesh geometry={g}>
        <meshStandardMaterial vertexColors roughness={0.8} flatShading />
      </mesh>
      {cl > 0.01 ? wisps.map((w, i) => (
        <mesh key={i} position={[w.p.x * r, w.p.y * r, w.p.z * r]} quaternion={w.q} scale={[w.s[0] * r * (0.4 + 0.6 * cl), w.s[1] * r, w.s[2] * r * (0.4 + 0.6 * cl)]}>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.75 * cl} roughness={0.95} flatShading depthWrite={false} />
        </mesh>
      )) : null}
      <mesh scale={1.1} material={atm}><sphereGeometry args={[r, 48, 32]} /></mesh>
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

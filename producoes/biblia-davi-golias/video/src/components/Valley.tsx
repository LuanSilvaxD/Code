import { Billboard } from "@react-three/drei";
import { useMemo } from "react";
import { AdditiveBlending, BackSide, BufferAttribute, Color, DoubleSide, PlaneGeometry, Quaternion, ShaderMaterial, Vector3 } from "three";
import { clamp, rand, type Vec3 } from "../utils/animation";

/**
 * Vale de Elá ao entardecer (1 Sm 17:1-3): dois morros em lados opostos (Israel em z < 0, filisteus em z > 0),
 * o vale no meio com o riacho seco/raso e pedras lisas. Desenho próprio, esquemático. 1 u = 1 m.
 */

const C = (h: string) => new Color(h);
const hash = (x: number, z: number) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
const vn = (x: number, z: number) => {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return (hash(xi, zi) * (1 - u) + hash(xi + 1, zi) * u) * (1 - v) + (hash(xi, zi + 1) * (1 - u) + hash(xi + 1, zi + 1) * u) * v;
};
/** Leito do riacho: serpenteia ao longo de x, perto de z = 0. */
export const streamZ = (x: number) => Math.sin(x * 0.07) * 2.2 + Math.sin(x * 0.19 + 1) * 0.8;
/** Altura do terreno. */
export const groundY = (x: number, z: number) => {
  const d = Math.abs(z - streamZ(x) * 0.3);
  const ridge = 9 * Math.pow(clamp((d - 7) / 28, 0, 1), 1.4);
  const bed = -0.35 * Math.exp(-((z - streamZ(x)) ** 2) / 1.2);
  const n = (vn(x * 0.08, z * 0.08) - 0.5) * 1.6 + (vn(x * 0.3 + 5, z * 0.3) - 0.5) * 0.35;
  return ridge + bed + n * clamp(d / 6, 0.15, 1);
};

export const Terrain: React.FC<{ size?: number; seg?: number }> = ({ size = 140, seg = 150 }) => {
  const geo = useMemo(() => {
    const g = new PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).toNonIndexed();
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, groundY(pos.getX(i), pos.getZ(i)));
    const col = new Float32Array(pos.count * 3);
    const sand = C("#dcc496"), dirt = C("#b8966a"), grass = C("#7a8e46"), dry = C("#b8a870"), rock = C("#a09484");
    for (let t = 0; t < pos.count; t += 3) {
      const cx = (pos.getX(t) + pos.getX(t + 1) + pos.getX(t + 2)) / 3, cz = (pos.getZ(t) + pos.getZ(t + 1) + pos.getZ(t + 2)) / 3;
      const a = new Vector3(pos.getX(t), pos.getY(t), pos.getZ(t)), b = new Vector3(pos.getX(t + 1), pos.getY(t + 1), pos.getZ(t + 1)), c = new Vector3(pos.getX(t + 2), pos.getY(t + 2), pos.getZ(t + 2));
      const nrm = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      const slope = 1 - Math.abs(nrm.y);
      const h = groundY(cx, cz);
      const nz = vn(cx * 0.25, cz * 0.25);
      let col3 = h < 0.6 ? sand.clone().lerp(dirt, nz * 0.6) : (nz > 0.55 ? grass : dry).clone().lerp(dirt, 0.25);
      if (slope > 0.32) col3 = rock.clone().lerp(dirt, nz * 0.4);
      col3.multiplyScalar(0.92 + hash(cx, cz) * 0.14);
      for (let k = 0; k < 3; k++) col.set([col3.r, col3.g, col3.b], (t + k) * 3);
    }
    g.setAttribute("color", new BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, [size, seg]);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.95} flatShading />
    </mesh>
  );
};

/** Riacho raso com brilho + pedras lisas nas margens. */
export const Stream: React.FC<{ f: number; from?: number; to?: number }> = ({ f, from = -60, to = 60 }) => {
  const stones = useMemo(() => Array.from({ length: 140 }, (_, i) => {
    const x = from + rand(`sx${i}`) * (to - from);
    const z = streamZ(x) + (rand(`sz${i}`) - 0.5) * 1.8;
    return { p: [x, groundY(x, z) + 0.03, z] as Vec3, s: 0.05 + rand(`ss${i}`) * 0.12, r: rand(`sr${i}`) * 3, c: ["#cfc6b4", "#b8ad98", "#a09482", "#d8d0c0"][i % 4] };
  }), [from, to]);
  const water = useMemo(() => {
    const pts: number[] = [], idx: number[] = [];
    const N = 160;
    for (let i = 0; i <= N; i++) {
      const x = from + (i / N) * (to - from), z = streamZ(x), w = 0.55 + 0.25 * Math.sin(i * 0.3);
      pts.push(x, -0.22, z - w, x, -0.22, z + w);
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    return { pts: new Float32Array(pts), idx };
  }, [from, to]);
  return (
    <group>
      <mesh>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[water.pts, 3]} />
          <bufferAttribute attach="index" args={[new Uint16Array(water.idx), 1]} />
        </bufferGeometry>
        <meshStandardMaterial color="#8cc4dc" roughness={0.08} metalness={0.1} transparent opacity={0.88} side={DoubleSide} emissive="#9ad0ff" emissiveIntensity={0.25 + 0.06 * Math.sin(f / 9)} />
      </mesh>
      {stones.map((s, i) => (
        <mesh key={i} position={s.p} rotation={[0, s.r, 0]} scale={[s.s * 1.3, s.s * 0.55, s.s]} castShadow receiveShadow>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={s.c} roughness={0.5} flatShading />
        </mesh>
      ))}
    </group>
  );
};

/** Carvalho-terebinto ("Elá"): tronco torto e copa larga e baixa. */
export const Terebinth: React.FC<{ s?: number; seed?: number }> = ({ s = 1, seed = 0 }) => {
  const blobs = useMemo(() => Array.from({ length: 7 }, (_, i) => ({ p: [(rand(`tb${seed}${i}`) - 0.5) * 2.4, 2.2 + rand(`tby${seed}${i}`) * 0.8, (rand(`tbz${seed}${i}`) - 0.5) * 2.0] as Vec3, r: 0.7 + rand(`tbr${seed}${i}`) * 0.5 })), [seed]);
  return (
    <group scale={s}>
      <mesh position={[0, 1.0, 0]} rotation={[0, 0, 0.12]} castShadow><cylinderGeometry args={[0.13, 0.2, 2.1, 7]} /><meshStandardMaterial color="#5a4632" roughness={0.9} flatShading /></mesh>
      <mesh position={[0.35, 1.8, 0]} rotation={[0, 0, -0.7]} castShadow><cylinderGeometry args={[0.06, 0.1, 1.0, 6]} /><meshStandardMaterial color="#5a4632" flatShading /></mesh>
      {blobs.map((b, i) => (
        <mesh key={i} position={b.p} scale={[b.r, b.r * 0.62, b.r]} castShadow>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={i % 2 ? "#6a7a3a" : "#5a6a32"} roughness={0.9} flatShading />
        </mesh>
      ))}
    </group>
  );
};

export const Rock: React.FC<{ s?: number; seed?: number }> = ({ s = 1, seed = 0 }) => (
  <mesh scale={[s * (1 + rand(`rk${seed}`) * 0.5), s * 0.6, s]} rotation={[0, rand(`rr${seed}`) * 3, 0]} castShadow receiveShadow>
    <dodecahedronGeometry args={[1, 0]} />
    <meshStandardMaterial color="#9a8a76" roughness={0.9} flatShading />
  </mesh>
);

/** Tenda de acampamento em duas águas (pano sobre cumeeira), com abertura escura e cordas. */
export const Tent: React.FC<{ c?: string; s?: number }> = ({ c = "#c8b48a", s = 1 }) => (
  <group scale={s}>
    {[-1, 1].map((k) => (
      <mesh key={k} position={[0.55 * k, 0.6, 0]} rotation={[0, 0, k * 0.72]} castShadow receiveShadow>
        <boxGeometry args={[0.03, 1.55, 2.2]} />
        <meshStandardMaterial color={c} roughness={0.95} flatShading />
      </mesh>
    ))}
    <mesh position={[0, 0.5, 1.1]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.7, 0.7, 0.02]} /><meshStandardMaterial color="#2a1c12" /></mesh>
    <mesh position={[0, 1.18, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.03, 0.03, 2.4, 5]} /><meshStandardMaterial color="#5a3a22" /></mesh>
    {[-1, 1].map((k) => <mesh key={`r${k}`} position={[1.1 * k, 0.5, 1.2]} rotation={[0.5, 0, -0.9 * k]}><cylinderGeometry args={[0.006, 0.006, 1.2, 3]} /><meshStandardMaterial color="#8a7a5a" /></mesh>)}
  </group>
);

/** Estandarte tremulando. */
export const Banner: React.FC<{ f: number; c: string; c2?: string; seed?: number }> = ({ f, c, c2, seed = 0 }) => {
  const wav = Math.sin(f / 9 + seed) * 0.25;
  return (
    <group>
      <mesh position={[0, 1.4, 0]} castShadow><cylinderGeometry args={[0.03, 0.035, 2.8, 6]} /><meshStandardMaterial color="#5a3a22" flatShading /></mesh>
      <group position={[0.02, 2.4, 0]} rotation={[0, wav, 0]}>
        <mesh position={[0.45, 0, 0]}><planeGeometry args={[0.9, 0.6, 6, 1]} /><meshStandardMaterial color={c} side={DoubleSide} roughness={0.9} /></mesh>
        {c2 ? <mesh position={[0.45, 0, 0.002]}><planeGeometry args={[0.9, 0.14]} /><meshStandardMaterial color={c2} side={DoubleSide} /></mesh> : null}
      </group>
    </group>
  );
};

/** Ovelha low-poly (lã em bolinhas). */
export const Sheep: React.FC<{ f: number; seed?: number }> = ({ f, seed = 0 }) => {
  const bob = Math.abs(Math.sin(f / 10 + seed)) * 0.02;
  return (
    <group position={[0, bob, 0]}>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} position={[(i % 3 - 1) * 0.14, 0.45 + (i > 4 ? 0.08 : 0), (Math.floor(i / 3) - 1) * 0.14]} castShadow><icosahedronGeometry args={[0.15, 0]} /><meshStandardMaterial color="#efe8da" roughness={0.95} flatShading /></mesh>
      ))}
      <mesh position={[0, 0.5, 0.3]} rotation={[0.3, 0, 0]}><boxGeometry args={[0.13, 0.15, 0.2]} /><meshStandardMaterial color="#3a2e28" flatShading /></mesh>
      {[[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.14], [0.12, 0.14]].map(([x, z], i) => <mesh key={i} position={[x, 0.18, z]}><cylinderGeometry args={[0.025, 0.025, 0.36, 5]} /><meshStandardMaterial color="#3a2e28" /></mesh>)}
    </group>
  );
};

/* ------------------------------------------------------------------ céu, sol, luz, poeira */

/** Cúpula de céu do entardecer (degradê vertical, sol baixo). */
export const SkyDome: React.FC<{ sunDir?: Vec3; warm?: number }> = ({ sunDir = [1, 0.12, -0.4], warm = 1 }) => {
  const mat = useMemo(() => new ShaderMaterial({
    side: BackSide, depthWrite: false,
    uniforms: { uSun: { value: new Vector3(...sunDir).normalize() }, uWarm: { value: warm } },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 uSun; uniform float uWarm; varying vec3 vD;
      void main(){ float h = clamp(vD.y, -0.2, 1.0);
        vec3 top = vec3(0.16,0.20,0.42), mid = vec3(0.86,0.52,0.42), hor = vec3(1.0,0.70,0.38);
        vec3 c = mix(hor, mid, smoothstep(0.0, 0.18, h)); c = mix(c, top, smoothstep(0.15, 0.75, h));
        float s = max(dot(normalize(vD), uSun), 0.0);
        c += vec3(1.0,0.62,0.28) * pow(s, 8.0) * 0.55 * uWarm + vec3(1.0,0.9,0.7) * pow(s, 400.0) * 3.0;
        gl_FragColor = vec4(c, 1.0); }`,
  }), []);
  mat.uniforms.uSun.value.set(...sunDir).normalize();
  mat.uniforms.uWarm.value = warm;
  return <mesh material={mat}><sphereGeometry args={[400, 32, 20]} /></mesh>;
};

/** Raios de sol (planos aditivos em leque saindo do sol). */
export const GodRays: React.FC<{ from: Vec3; to: Vec3; k?: number; f: number }> = ({ from, to, k = 1, f }) => {
  const dir = new Vector3(...to).sub(new Vector3(...from));
  const len = dir.length();
  const yaw = Math.atan2(dir.x, dir.z), pitch = Math.asin(dir.y / len);
  return (
    <group position={from} rotation={[0, yaw, 0]}>
      <group rotation={[-pitch, 0, 0]}>
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i} position={[(i - 3) * 2.5, 0, len / 2]} rotation={[0, 0, (i - 3) * 0.08]}>
            <planeGeometry args={[1.6 + (i % 3) * 0.8, len, 1, 1]} />
            <meshBasicMaterial color="#ffc890" transparent opacity={k * (0.05 + 0.03 * Math.sin(f / 30 + i))} depthWrite={false} blending={AdditiveBlending} side={DoubleSide} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/** Poeira dourada flutuando (P3) em volta de um ponto. */
export const Dust: React.FC<{ f: number; center?: Vec3; R?: number; n?: number; burst?: number }> = ({ f, center = [0, 0, 0], R = 6, n = 90, burst = 0 }) => {
  const ps = useMemo(() => Array.from({ length: n }, (_, i) => ({ x: (rand(`dx${i}`) - 0.5) * 2 * R, y: rand(`dy${i}`) * 3, z: (rand(`dz${i}`) - 0.5) * 2 * R, s: 0.015 + rand(`ds${i}`) * 0.03, v: 0.004 + rand(`dv${i}`) * 0.008 })), [n, R]);
  return (
    <group position={center}>
      {ps.map((p, i) => {
        const x = p.x + Math.sin(f * 0.01 + i) * 0.4 + f * p.v * 4 % (2 * R);
        const y = (p.y + f * p.v * 0.3) % 3 + burst * 1.2 * rand(`db${i}`);
        return (
          <mesh key={i} position={[((x + R) % (2 * R)) - R, y, p.z]}>
            <sphereGeometry args={[p.s * (1 + burst * 3), 5, 4]} />
            <meshBasicMaterial color="#ffd9a0" transparent opacity={0.5} toneMapped={false} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Nuvem de poeira de impacto (queda de Golias): anel que se expande + bolhas que sobem. t 0..1. */
export const DustBurst: React.FC<{ t: number; at: Vec3; s?: number }> = ({ t, at, s = 1 }) => {
  if (t <= 0 || t >= 1) return null;
  const e = 1 - (1 - t) ** 3;
  return (
    <group position={at} scale={s}>
      {Array.from({ length: 22 }, (_, i) => {
        const a = (i / 22) * Math.PI * 2;
        const r = 0.4 + e * (1.6 + rand(`bb${i}`) * 0.8);
        return (
          <mesh key={i} position={[Math.cos(a) * r, 0.15 + e * 0.5 * rand(`bh${i}`), Math.sin(a) * r]} scale={0.18 + e * 0.45}>
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial color="#e0c8a0" roughness={1} flatShading transparent opacity={0.4 * (1 - t)} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Rastro da pedra voando (linha brilhante + pedra). from→to, t 0..1. */
export const StoneShot: React.FC<{ t: number; from: Vec3; to: Vec3 }> = ({ t, from, to }) => {
  if (t <= 0 || t > 1) return null;
  const a = new Vector3(...from), b = new Vector3(...to);
  const p = a.clone().lerp(b, t); p.y += Math.sin(t * Math.PI) * 0.4;
  const tail = a.clone().lerp(b, Math.max(0, t - 0.18)); tail.y += Math.sin(Math.max(0, t - 0.18) * Math.PI) * 0.4;
  const mid = p.clone().add(tail).multiplyScalar(0.5);
  const len = p.distanceTo(tail);
  const dir = p.clone().sub(tail).normalize();
  return (
    <group>
      <mesh position={p}><sphereGeometry args={[0.045, 10, 8]} /><meshStandardMaterial color="#d8d0c0" roughness={0.5} /></mesh>
      <mesh position={mid} quaternion={new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir)}>
        <cylinderGeometry args={[0.03, 0.002, len, 6]} />
        <meshBasicMaterial color="#fff2d0" transparent opacity={0.8} toneMapped={false} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
};

/** Onda de choque do impacto (T4): anel brilhante que se expande. t 0..1. */
export const Shockwave: React.FC<{ t: number; at: Vec3; face?: Vec3 }> = ({ t, at, face = [0, 0, 0] }) => {
  if (t <= 0 || t >= 1) return null;
  return (
    <Billboard position={at}>
      <mesh scale={0.1 + t * 1.6}><ringGeometry args={[0.9, 1, 48]} /><meshBasicMaterial color="#fff6e0" transparent opacity={1 - t} toneMapped={false} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} /></mesh>
      <mesh scale={0.04 + t * 0.35}><circleGeometry args={[1, 24]} /><meshBasicMaterial color="#ffe8b0" transparent opacity={(1 - t) * 0.7} toneMapped={false} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} /></mesh>
      {Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; const r = 0.2 + t * 1.3; return <mesh key={i} position={[Math.cos(a) * r, Math.sin(a) * r, 0]} rotation={[0, 0, a]}><planeGeometry args={[0.35 * (1 - t), 0.03]} /><meshBasicMaterial color="#fff2c8" transparent opacity={1 - t} toneMapped={false} blending={AdditiveBlending} depthWrite={false} /></mesh>; })}
    </Billboard>
  );
};

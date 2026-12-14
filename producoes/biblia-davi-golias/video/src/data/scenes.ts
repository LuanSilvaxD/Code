import { evaluateTrack, type EaseName, type TrackAnimation, type Vec3 } from "../utils/animation";
import { DURATION, FPS, HEIGHT, s, SCENE_FRAMES, voLocal, WIDTH, wordLocal, type VoKey } from "../utils/timing";
import { fx } from "../utils/fx";
import { groundY } from "../components/Valley";
import { D0, D1, GOL, SAUL_AT, STREAM_SPOT, T } from "../components/World";
import { hookTracks, likeSubscribeSfx, likeSubscribeTracks } from "../opening";

// Contrato de dados do vídeo (o scene-plan.ts da Fase 1 vira este arquivo na Fase 2).
// Frames de animações, badges, legendas, câmera e áudio são LOCAIS à cena; startFrame é global.
// Os cortes vêm de utils/timing.ts (planejados antes do TTS, medidos depois).

export type VideoConfig = {
  width: number;
  height: number;
  fps: number;
  durationInFrames: number;
  theme: string;
  language: string;
};

export const VIDEO: VideoConfig = { width: WIDTH, height: HEIGHT, fps: FPS, durationInFrames: DURATION, theme: "low-poly-3d", language: "pt-BR" };

/** negative = problema (✖ vermelho), positive = solução (✔ verde), info = termo/neutro, warning = pergunta/atenção. */
export type BadgeVariant = "positive" | "negative" | "info" | "warning";

/** Pose de passagem da câmera (a câmera interpola em coordenadas orbitais entre as chaves). */
export type CameraKey = { at: number; position: Vec3; target: Vec3; zoom?: number; easing?: EaseName };

export type CameraPlan = {
  projection: "perspective" | "orthographic";
  movement: "dolly-in" | "dolly-out" | "vertical" | "orbit" | "tracking" | "split" | "hold";
  /** keys[0] é a pose inicial do plano; inclua uma chave no último frame para continuidade. */
  keys: CameraKey[];
};

/** Objeto persistente do sistema: ids estáveis entre cenas; `visible` controla a montagem. */
export type SceneObject = { id: string; type: string; visible: boolean; state?: { start: string; end: string } };

export type SceneBadge = {
  text: string;
  variant: BadgeVariant;
  appearAt: number;
  disappearAt?: number;
  subtitle?: string;
  /** Coluna central (padrão) ou metade esquerda/direita de uma tela dividida. */
  slot?: "center" | "left" | "right";
  icon?: "?";
  size?: "normal" | "large";
};

/** Legenda provisória (antes do TTS). Depois do alinhamento, as legendas vêm palavra a palavra de vo.json. */
export type CaptionBlock = { text: string; from: number; to: number };

export type AudioCue = {
  kind: "narration" | "sfx";
  /** Caminho em public/ (ex.: "audio/vo/s1.wav", "audio/sfx/whoosh.wav"). */
  src: string;
  at: number;
  volume: number;
  /** "planned" ainda não existe em disco e não é tocado; "ready" foi gerado/medido. */
  status: "planned" | "ready";
};

export type ScenePlan = {
  id: string;
  startFrame: number;
  durationInFrames: number;
  voKey: VoKey;
  narration: string;
  camera: CameraPlan;
  objects: SceneObject[];
  animations: TrackAnimation[];
  badges: SceneBadge[];
  /** Palavras-chave (MAIÚSCULAS, sem pontuação) coloridas na legenda. */
  highlights: string[];
  captions: CaptionBlock[];
  audioCues: AudioCue[];
};

const sc = (i: number) => ({ startFrame: SCENE_FRAMES[i].from, durationInFrames: SCENE_FRAMES[i].durationInFrames });
const end = (i: number) => SCENE_FRAMES[i].durationInFrames;
const W = wordLocal;
type Pose = { position: Vec3; target: Vec3 };
const key = (at: number, pose: Pose, easing?: EaseName, zoom?: number): CameraKey => ({ at, ...pose, easing, zoom });
const narration = (k: VoKey): AudioCue => ({ kind: "narration", src: `audio/vo/${k}.wav`, at: voLocal(k), volume: 1, status: "ready" });
const sfx = (name: string, at: number, volume: number): AudioCue => ({ kind: "sfx", src: `audio/sfx/${name}.wav`, at, volume, status: "ready" });

// câmeras em coordenadas do mundo (9:16; zoom > 1 fecha o campo de visão, < 1 abre)
const gy = (x: number, z: number) => groundY(x, z);
const at = (pos: Vec3, tgt: Vec3): Pose => ({ position: pos, target: tgt });
const GOLY = GOL[1];
const cut = (fr: number, pose: Pose, zoom = 1): CameraKey[] => [key(fr, pose, "linear", zoom)];
const cap = (k: VoKey, i: number, text: string): CaptionBlock => ({ text, from: voLocal(k), to: end(i) });

export const scenes: ScenePlan[] = [
  {
    id: "s1", ...sc(0), voKey: "s1",
    narration: "Por quarenta dias, um gigante desafiou o exército de Israel. E ninguém teve coragem de enfrentá-lo.",
    camera: { projection: "perspective", movement: "vertical", keys: [
      key(0, at([-26, 21, -36], [1, 2, 1]), "inOut", 0.9),
      key(W("s1", 11), at([2.4, gy(2.4, -18.4) + 3.3, -18.4], [1, GOLY + 1.8, 4]), "inOut", 1.45),
      key(end(0), at([2.2, gy(2.2, -17.8) + 3.1, -17.8], [1, GOLY + 1.9, 4]), "inOut", 1.6),
    ] },
    objects: [{ id: "valley", type: "Vale de Elá, exércitos e Golias", visible: true }],
    animations: [...hookTracks(W("s1", 10)), ...fx.shake(W("s1", 5), 14)],
    badges: [],
    highlights: ["QUARENTA", "GIGANTE", "ISRAEL", "NINGUÉM", "CORAGEM"],
    captions: [cap("s1", 0, "Por quarenta dias, um gigante desafiou o exército de Israel. E ninguém teve coragem de enfrentá-lo.")],
    audioCues: [narration("s1"), sfx("wind-cold", 0, 0.3), sfx("rumble-soft", W("s1", 4), 0.35), sfx("murmur", W("s1", 11), 0.25)],
  },
  {
    id: "s2", ...sc(1), voKey: "s2",
    narration: "Era Golias, um guerreiro filisteu de quase três metros, coberto por uma armadura de bronze de mais de cinquenta quilos.",
    camera: { projection: "perspective", movement: "vertical", keys: [
      ...cut(0, at([1.7, GOLY + 0.45, 0.4], [1.0, GOLY + 0.9, 4]), 1),
      key(W("s2", 8), at([2.3, GOLY + 0.7, 0.5], [1.0, GOLY + 2.45, 4]), "inOut", 1),
      key(W("s2", 12), at([3.0, GOLY + 1.7, 0.6], [1.0, GOLY + 1.75, 4]), "inOut", 1),
      key(end(1), at([2.7, GOLY + 1.8, 0.95], [1.0, GOLY + 1.8, 4]), "inOut", 1),
    ] },
    objects: [{ id: "golias", type: "Golias de perto", visible: true }],
    animations: [...fx.punch(W("s2", 1)), ...fx.flash(W("s2", 14), 8)],
    badges: [],
    highlights: ["GOLIAS", "TRÊS", "METROS", "BRONZE", "CINQUENTA", "QUILOS"],
    captions: [cap("s2", 1, "Era Golias, um guerreiro filisteu de quase três metros, coberto por uma armadura de bronze de mais de cinquenta quilos.")],
    audioCues: [narration("s2"), sfx("thud", W("s2", 1), 0.35), sfx("whoosh-soft", W("s2", 6), 0.25), sfx("chains", W("s2", 12), 0.25), sfx("clunk", W("s2", 14), 0.3)],
  },
  {
    id: "s3", ...sc(2), voKey: "s3",
    narration: "Até que chegou Davi, um jovem pastor que só tinha ido levar comida para os irmãos.",
    camera: { projection: "perspective", movement: "tracking", keys: [
      ...cut(0, at([-11.0, gy(-11.0, -6.6) + 1.3, -6.6], [-11.2, gy(-11.2, -12) + 0.95, -12]), 1),
      key(end(2), at([-7.5, gy(-7.5, -6.9) + 1.3, -6.9], [-7.6, gy(-7.6, -12) + 0.95, -12]), "inOut", 1),
    ] },
    objects: [{ id: "camp", type: "acampamento de Israel", visible: true }],
    animations: [...fx.whipIn(1)],
    badges: [],
    highlights: ["DAVI", "PASTOR", "COMIDA", "IRMÃOS"],
    captions: [cap("s3", 2, "Até que chegou Davi, um jovem pastor que só tinha ido levar comida para os irmãos.")],
    audioCues: [narration("s3"), sfx("whoosh", 0, 0.25), sfx("shimmer", W("s3", 3), 0.2), sfx("bird-chirp", s(1.0), 0.15)],
  },
  {
    id: "s4", ...sc(3), voKey: "s4",
    narration: "O rei Saul ofereceu a própria armadura. Davi recusou. Pegou só o cajado, uma funda e cinco pedras lisas do riacho.",
    camera: { projection: "perspective", movement: "dolly-in", keys: [
      ...cut(0, at([-6.6, gy(-6.6, -5.4) + 1.5, -5.4], [-6.95, SAUL_AT[1] + 1.05, -12]), 1),
      key(W("s4", 9) - 1, at([-6.75, gy(-6.75, -6.2) + 1.45, -6.2], [-6.95, SAUL_AT[1] + 1.05, -12]), "inOut", 1),
      ...cut(W("s4", 9), at([-0.6, STREAM_SPOT[1] + 1.5, 1.2], [-3, STREAM_SPOT[1] + 0.65, -1.2]), 0.85),
      key(end(3), at([-0.9, STREAM_SPOT[1] + 1.3, 0.9], [-3, STREAM_SPOT[1] + 0.55, -1.2]), "inOut", 0.85),
    ] },
    objects: [{ id: "camp", type: "tenda do rei → riacho", visible: true }, { id: "ls", type: "LikeSubscribe", visible: true }],
    animations: [...likeSubscribeTracks(s(0.3)), ...fx.whipOut(W("s4", 9), 1), ...fx.whipIn(1).map((a) => ({ ...a, startFrame: a.startFrame + W("s4", 9), endFrame: a.endFrame + W("s4", 9) })).filter((a) => a.startFrame > 0)],
    badges: [],
    highlights: ["SAUL", "ARMADURA", "RECUSOU", "CAJADO", "FUNDA", "CINCO", "PEDRAS"],
    captions: [cap("s4", 3, "O rei Saul ofereceu a própria armadura. Davi recusou. Pegou só o cajado, uma funda e cinco pedras lisas do riacho.")],
    audioCues: [narration("s4"), ...likeSubscribeSfx(s(0.3)).map((c) => sfx(c.name, c.at, c.volume)), sfx("clunk", W("s4", 5), 0.35), sfx("chains", W("s4", 5) + 4, 0.25), sfx("whoosh", W("s4", 8), 0.3), sfx("whoosh", W("s4", 9) - 5, 0.3), sfx("flow", W("s4", 9), 0.3), ...[0, 1, 2, 3, 4].map((i) => sfx("pop-high", W("s4", 16) + i * 4, 0.22))],
  },
  {
    id: "s5", ...sc(4), voKey: "s5",
    narration: "Golias zombou dele. E Davi respondeu: você vem com espada e lança, mas eu vou em nome do Senhor.",
    camera: { projection: "perspective", movement: "hold", keys: [
      ...cut(0, at([-0.35, D0[1] + 1.75, -6.6], [1.0, GOLY + 2.0, 4]), 1.15),
      key(W("s5", 3) - 1, at([-0.3, D0[1] + 1.7, -6.2], [1.0, GOLY + 2.1, 4]), "inOut", 1.2),
      ...cut(W("s5", 3), at([-2.2, D0[1] + 0.45, -2.0], [0.6, D0[1] + 1.3, -3.4]), 1),
      key(end(4), at([-1.45, D0[1] + 0.55, -2.35], [0.6, D0[1] + 1.35, -3.4]), "inOut", 1),
    ] },
    objects: [{ id: "faceoff", type: "Golias × Davi", visible: true }],
    animations: [...fx.punch(W("s5", 16), 16)],
    badges: [],
    highlights: ["ZOMBOU", "ESPADA", "LANÇA", "NOME", "SENHOR"],
    captions: [cap("s5", 4, "Golias zombou dele. E Davi respondeu: você vem com espada e lança, mas eu vou em nome do Senhor.")],
    audioCues: [narration("s5"), sfx("murmur", 0, 0.2), sfx("whoosh-soft", W("s5", 3), 0.25), sfx("shimmer", W("s5", 15), 0.3), sfx("sub-bell", W("s5", 18), 0.25)],
  },
  {
    id: "s6", ...sc(5), voKey: "s6",
    narration: "Davi correu, girou a funda, e uma única pedra acertou a testa do gigante. Golias caiu com o rosto no chão.",
    camera: { projection: "perspective", movement: "tracking", keys: [
      ...cut(0, at([4.2, D0[1] + 1.15, -3.2], [0.6, D0[1] + 1.0, -2.8]), 1),
      key(W("s6", 4), at([4.0, D1[1] + 1.3, -0.6], [0.6, D1[1] + 1.4, -0.4]), "inOut", 1),
      key(W("s6", 7), at([1.05, D1[1] + 1.0, -2.85], [0.85, GOLY + 1.7, 4]), "inOut", 0.8),
      key(W("s6", 8), at([1.05, D1[1] + 1.0, -2.7], [0.85, GOLY + 1.8, 4]), "linear", 0.82),
      ...cut(W("s6", 9), at([2.7, GOLY + 2.95, 2.0], [1.0, GOLY + 2.78, 3.85]), 1),
      key(W("s6", 14), at([2.85, GOLY + 2.9, 1.85], [1.0, GOLY + 2.75, 3.85]), "linear", 1),
      ...cut(W("s6", 14) + 1, at([7.2, GOLY + 1.7, 2.0], [1.0, GOLY + 1.3, 2.4]), 0.85),
      key(end(5), at([6.8, GOLY + 1.4, 1.9], [1.0, GOLY + 0.9, 2.3]), "inOut", 0.85),
    ] },
    objects: [{ id: "fight", type: "corrida, funda, pedra, queda", visible: true }],
    animations: [...fx.flash(T.impact() - SCENE_FRAMES[5].from, 12), ...fx.shake(T.impact() - SCENE_FRAMES[5].from, 18), ...fx.punch(T.impact() - SCENE_FRAMES[5].from, 8), ...fx.shake(T.fallEnd() - SCENE_FRAMES[5].from, 26)],
    badges: [],
    highlights: ["CORREU", "FUNDA", "ÚNICA", "PEDRA", "TESTA", "CAIU", "CHÃO"],
    captions: [cap("s6", 5, "Davi correu, girou a funda, e uma única pedra acertou a testa do gigante. Golias caiu com o rosto no chão.")],
    audioCues: [narration("s6"), sfx("gallop", 0, 0.15), ...[0, 1, 2, 3, 4, 5, 6].map((i) => sfx("whoosh-soft", W("s6", 2) + i * 7, 0.18)), sfx("whoosh-big", W("s6", 8), 0.35), sfx("thud", W("s6", 9), 0.55), sfx("spark", W("s6", 9), 0.3), sfx("rumble", T.fallEnd() - SCENE_FRAMES[5].from - 2, 0.55), sfx("dust", T.fallEnd() - SCENE_FRAMES[5].from, 0.35)],
  },
  {
    id: "s7", ...sc(6), voKey: "s7",
    narration: "O menor de todos venceu o maior, sem uma espada na mão. Primeiro Samuel, capítulo dezessete.",
    camera: { projection: "perspective", movement: "vertical", keys: [
      ...cut(0, at([D1[0] - 2.5, D1[1] + 0.55, D1[2] + 1.25], [D1[0], D1[1] + 1.25, D1[2]]), 1),
      key(W("s7", 7), at([-5.5, D1[1] + 3.6, -6.5], [0.9, D1[1] + 1.0, 1.2]), "inOut", 1),
      key(end(6), at([-13, 13, -19], [1.0, 1.8, 2.5]), "inOut", 0.95),
    ] },
    objects: [{ id: "victory", type: "vitória", visible: true }],
    animations: [],
    badges: [],
    highlights: ["MENOR", "MAIOR", "ESPADA", "SAMUEL", "DEZESSETE"],
    captions: [cap("s7", 6, "O menor de todos venceu o maior, sem uma espada na mão. Primeiro Samuel, capítulo dezessete.")],
    audioCues: [narration("s7"), sfx("murmur", 0, 0.35), sfx("bells", s(0.4), 0.2), sfx("shimmer", W("s7", 12), 0.3), sfx("final", W("s7", 15), 0.25)],
  },
];

/** Valor de uma trilha de animação (ex.: "subject.scale") no frame global. */
export const track = (target: string, frame: number, fallback = 0) => evaluateTrack(scenes, target, frame, FPS, fallback);

/** Cena ativa no frame global. */
export const sceneAt = (frame: number) => {
  for (let i = scenes.length - 1; i >= 0; i--) {
    if (frame >= scenes[i].startFrame) return scenes[i];
  }
  return scenes[0];
};

export const isVisible = (id: string, frame: number) => sceneAt(frame).objects.some((o) => o.id === id && o.visible);

// Verificação de integridade da timeline (executada ao importar): contígua, começa em 0, soma DURATION.
scenes.forEach((cur, i) => {
  const prev = scenes[i - 1];
  if (prev && prev.startFrame + prev.durationInFrames !== cur.startFrame) {
    throw new Error(`Buraco/sobreposição entre ${prev.id} e ${cur.id}`);
  }
});
const total = scenes.reduce((acc, cur) => acc + cur.durationInFrames, 0);
if (total !== DURATION || scenes[0].startFrame !== 0) {
  throw new Error(`As cenas somam ${total} frames (esperado ${DURATION})`);
}

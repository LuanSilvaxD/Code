import { evaluateTrack, orbit, type EaseName, type TrackAnimation, type Vec3 } from "../utils/animation";
import { DURATION, FPS, HEIGHT, s, SCENE_FRAMES, voLocal, WIDTH, wordLocal, type VoKey } from "../utils/timing";
import { fx } from "../utils/fx";
import { mascot } from "../utils/mascot";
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
const cap = (k: VoKey, i: number, text: string): CaptionBlock => ({ text, from: voLocal(k), to: end(i) });
const lin = (target: string, a: number, b: number, from: number | undefined, to: number, easing: EaseName = "inOut", unit: TrackAnimation["unit"] = "0-1"): TrackAnimation => ({ type: "interpolate", target, startFrame: a, endFrame: b, from, to, easing, unit });
const set = (target: string, at: number, v: number): TrackAnimation => lin(target, at, at + 1, v, v, "linear");
const popIn = (target: string, at: number, len = 10): TrackAnimation => lin(target, at, at + len, 0, 1, "out");
const popOut = (target: string, at: number, len = 8): TrackAnimation => lin(target, at, at + len, undefined, 0, "in");

const SETS = ["set.globe", "set.dio", "set.algae"] as const;
const scene = (at: number, k: (typeof SETS)[number]): TrackAnimation[] => SETS.map((t) => set(t, at, t === k ? 1 : 0));
const Z = 0.55;

// câmeras (9:16; zoom < 1 abre o campo de visão)
const P = {
  globeA: orbit([0, 0, 0], 7.2, 0, 6),
  globeB: orbit([0, 0, 0], 6.4, 12, 8),
  ocean: orbit([2.2, -1.2, 0], 19, 12, 10),
  ocean2: orbit([2.6, -1.9, 0], 17, 18, 8),
  trench: orbit([5.3, -2.9, 0.3], 11, 18, 14),
  sky: orbit([0.4, 0.2, 0], 25, 10, 14),
  sky2: orbit([0.4, 0.0, 0], 23, -6, 12),
  land: orbit([-4.2, 0.6, 0], 8.5, 25, 22),
  land2: orbit([-3.9, 0.6, 0.3], 7.2, 40, 18),
  algae: orbit([0, 0, 0], 8.5, 0, 4),
  algae2: orbit([0, 0, 0], 7.5, 10, 6),
  body: orbit([1.4, -2.0, 1.0], 6.5, 12, 6),
  body2: orbit([1.4, -2.05, 1.0], 5.8, 0, 4),
  globeC: orbit([0.55, 0.05, -0.2], 9.5, 4, 6),
  globeD: orbit([0.55, 0.05, -0.2], 8.6, -8, 6),
};
const ZERO = ["globe.dry", "globe.mars", "mars.in", "wilt", "sun.t", "algae", "ruler.v", "trench.v", "thermo.v", "o2.v", "body.v", "body", "days", "days.v", "esq.v", "person", "ls"];
const ONE = ["globe.clouds", "sea.level", "river", "clouds", "o2"];

export const scenes: ScenePlan[] = [
  {
    id: "s1", ...sc(0), voKey: "s1",
    narration: "E se toda a água dos mares, dos rios e das nuvens sumisse agora? O planeta azul ficaria marrom em um segundo.",
    camera: { projection: "perspective", movement: "orbit", keys: [key(0, P.globeA, "inOut", Z), key(end(0), P.globeB, "inOut", Z)] },
    objects: [{ id: "globe", type: "Terra molhada → seca", visible: true }],
    animations: [
      ...scene(0, "set.globe"), ...ZERO.map((t) => set(t, 0, 0)), ...ONE.map((t) => set(t, 0, 1)),
      ...hookTracks(W("s1", 13)),
      lin("globe.dry", W("s1", 12), W("s1", 18) + 6, 0, 1, "inOut"), lin("globe.clouds", W("s1", 12), W("s1", 15), 1, 0, "in"),
      ...fx.shake(W("s1", 18), 16),
      ...mascot.place([-0.85, -1.05, 1.4], 0.5, 0.3, 0), ...mascot.float(0, true, 1), ...mascot.face(W("s1", 13), "surprise", s(2)),
    ],
    badges: [],
    highlights: ["ÁGUA", "SUMISSE", "AZUL", "MARROM"],
    captions: [cap("s1", 0, "E se toda a água dos mares, dos rios e das nuvens sumisse agora? O planeta azul ficaria marrom em um segundo.")],
    audioCues: [narration("s1"), sfx("deep-amb", 0, 0.2), sfx("drain", W("s1", 12), 0.35), sfx("thud", W("s1", 18), 0.3)],
  },
  {
    id: "s2", ...sc(1), voKey: "s2",
    narration: "O mar cobre setenta e um por cento da Terra. Sem ele, aparecem vales de quase quatro quilômetros de fundura. E a Fossa das Marianas vira um buraco de onze quilômetros.",
    camera: { projection: "perspective", movement: "dolly-in", keys: [key(0, P.ocean, "inOut", Z), key(W("s2", 19), P.ocean2, "inOut", Z), key(W("s2", 21), P.trench, "inOut", 0.7), key(end(1), orbit([5.4, -3.2, 0.3], 9.5, 26, 10), "inOut", 0.7)] },
    objects: [{ id: "dio", type: "diorama do oceano esvaziando", visible: true }],
    animations: [
      ...scene(0, "set.dio"), set("esq.v", 0, 1), set("sea.level", 0, 1), set("river", 0, 1), set("clouds", 0, 1),
      lin("sea.level", W("s2", 10), W("s2", 19) + 10, 1, 0, "inOut"),
      popIn("ruler.v", W("s2", 15), 20), popOut("ruler.v", W("s2", 21)),
      popIn("trench.v", W("s2", 29), 14), popOut("trench.v", end(1) - 6),
      ...fx.punch(W("s2", 29)),
      ...mascot.place([0.2, -1.1, 1.3], 0.2, 0.45, 0), ...mascot.float(0, false, 1), ...mascot.face(W("s2", 12), "surprise", s(1.4)), ...mascot.hide(W("s2", 21), 2),
    ],
    badges: [
      { text: "71% DA TERRA", variant: "info", appearAt: W("s2", 3), disappearAt: W("s2", 10) + 10 },
      { text: "FOSSA DAS MARIANAS", variant: "warning", appearAt: W("s2", 22), disappearAt: end(1) - 4 },
    ],
    highlights: ["71", "QUATRO", "MARIANAS", "ONZE"],
    captions: [cap("s2", 1, "O mar cobre 71% da Terra. Sem ele, aparecem vales de quase 4 km de fundura. E a Fossa das Marianas vira um buraco de 11 km.")],
    audioCues: [narration("s2"), sfx("drain", W("s2", 10), 0.4), sfx("whoosh-big", W("s2", 21), 0.3), sfx("thud", W("s2", 29), 0.3)],
  },
  {
    id: "s3", ...sc(2), voKey: "s3",
    narration: "O céu fica limpo pra sempre: sem nuvem e sem chuva. E sem o mar pra guardar o calor, o dia queima e a noite congela, como num deserto do tamanho do mundo.",
    camera: { projection: "perspective", movement: "orbit", keys: [key(0, P.sky, "inOut", Z), key(end(2), P.sky2, "inOut", Z)] },
    objects: [{ id: "dio", type: "diorama seco + céu", visible: true }],
    animations: [
      ...scene(0, "set.dio"), set("esq.v", 0, 0), set("sea.level", 0, 0), set("ruler.v", 0, 0), set("trench.v", 0, 0),
      lin("clouds", W("s3", 6), W("s3", 10) + 8, 1, 0, "in"),
      lin("sun.t", W("s3", 11), end(2) - 4, 0.0, 2.0, "linear"),
      popIn("thermo.v", W("s3", 19)), popOut("thermo.v", end(2) - 6),
      ...mascot.place([0.6, -2.4, 1.4], 0.3, 0.5, 0), ...mascot.face(W("s3", 25), "sad", s(1.6)),
    ],
    badges: [{ text: "SEM CHUVA", variant: "negative", appearAt: W("s3", 9), disappearAt: W("s3", 18) }],
    highlights: ["NUVEM", "CHUVA", "QUEIMA", "CONGELA", "DESERTO"],
    captions: [cap("s3", 2, "O céu fica limpo pra sempre: sem nuvem e sem chuva. E sem o mar pra guardar o calor, o dia queima e a noite congela, como num deserto do tamanho do mundo.")],
    audioCues: [narration("s3"), sfx("wind-cold", W("s3", 11), 0.25), sfx("fire", W("s3", 20), 0.15), sfx("wind-cold", W("s3", 24), 0.3)],
  },
  {
    id: "s4", ...sc(3), voKey: "s4",
    narration: "Os rios viram valas secas. As plantas murcham em poucos dias, e as plantações somem junto.",
    camera: { projection: "perspective", movement: "orbit", keys: [key(0, P.land, "inOut", 0.8), key(end(3), P.land2, "inOut", 0.8)] },
    objects: [{ id: "dio", type: "continente: rio e plantas", visible: true }],
    animations: [
      ...scene(0, "set.dio"), set("sun.t", 0, 0), set("thermo.v", 0, 0), set("clouds", 0, 0),
      lin("river", W("s4", 1), W("s4", 4) + 10, 1, 0, "inOut"),
      lin("wilt", W("s4", 6), W("s4", 10) + 20, 0, 1, "inOut"),
      ...mascot.place([-3.7, 0.57, 1.2], 0.6, 0.45, 0), ...mascot.walk(W("s4", 1), W("s4", 6), [-3.7, 0.57, 1.2], [-4.6, 0.57, 0.8]), ...mascot.face(W("s4", 7), "sad", s(2)),
    ],
    badges: [{ text: "PLANTAS MORREM", variant: "negative", appearAt: W("s4", 7), disappearAt: end(3) - 4 }],
    highlights: ["RIOS", "SECAS", "MURCHAM", "PLANTAÇÕES"],
    captions: [cap("s4", 3, "Os rios viram valas secas. As plantas murcham em poucos dias, e as plantações somem junto.")],
    audioCues: [narration("s4"), sfx("dust", W("s4", 2), 0.3), sfx("crumble", W("s4", 8), 0.2)],
  },
  {
    id: "s5", ...sc(4), voKey: "s5",
    narration: "E tem o oxigênio: cerca de metade dele é feita por algas minúsculas do mar. O ar não acaba de uma vez, mas a fábrica para.",
    camera: { projection: "perspective", movement: "dolly-in", keys: [key(0, P.algae, "inOut", 0.8), key(end(4), P.algae2, "inOut", 0.8)] },
    objects: [{ id: "algae", type: "lupa com algas", visible: true }, { id: "ls", type: "LikeSubscribe", visible: true }],
    animations: [
      ...scene(0, "set.algae"), set("algae", 0, 1),
      ...likeSubscribeTracks(s(0.3)),
      popIn("o2.v", W("s5", 3)), lin("algae", W("s5", 22), W("s5", 25) + 10, 1, 0, "inOut"), lin("o2", W("s5", 22), W("s5", 25) + 10, 1, 0.5, "inOut"), popOut("o2.v", end(4) - 6),
      ...mascot.hide(0, 1),
    ],
    badges: [{ text: "~50% DO OXIGÊNIO", variant: "info", appearAt: W("s5", 6), disappearAt: W("s5", 15) }, { text: "O AR NÃO ACABA DE UMA VEZ", variant: "warning", appearAt: W("s5", 15), disappearAt: end(4) - 4 }],
    highlights: ["OXIGÊNIO", "METADE", "ALGAS", "FÁBRICA"],
    captions: [cap("s5", 4, "E tem o oxigênio: cerca de metade dele é feita por algas minúsculas do mar. O ar não acaba de uma vez, mas a fábrica para.")],
    audioCues: [narration("s5"), sfx("bubbles", 0, 0.3), sfx("bubbles", s(1.6), 0.3), ...likeSubscribeSfx(s(0.3)).map((c) => sfx(c.name, c.at, c.volume)), sfx("power-down", W("s5", 23), 0.3)],
  },
  {
    id: "s6", ...sc(5), voKey: "s6",
    narration: "E você? Seu corpo é uns sessenta por cento água. Sem beber nada, uma pessoa aguenta mais ou menos três dias.",
    camera: { projection: "perspective", movement: "dolly-in", keys: [key(0, P.body, "inOut", 0.8), key(end(5), P.body2, "inOut", 0.8)] },
    objects: [{ id: "dio", type: "pessoa no fundo seco", visible: true }],
    animations: [
      ...scene(0, "set.dio"), set("o2.v", 0, 0), set("sea.level", 0, 0), set("river", 0, 0), set("wilt", 0, 1), set("clouds", 0, 0), set("person", 0, 1),
      popIn("body.v", W("s6", 2)), lin("body", W("s6", 3), W("s6", 9), 0, 0.6, "out"),
      popIn("days.v", W("s6", 15)), lin("days", W("s6", 15), W("s6", 20) + 6, 0, 3, "linear", "count"), popOut("body.v", end(5) - 6), popOut("days.v", end(5) - 6),
      ...mascot.place([1.9, -2.44, 1.3], -0.4, 0.27, 0), ...mascot.face(W("s6", 15), "sad", s(2)),
    ],
    badges: [{ text: "≈ 60% ÁGUA", variant: "info", appearAt: W("s6", 6), disappearAt: W("s6", 14) }, { text: "≈ 3 DIAS SEM BEBER", variant: "warning", appearAt: W("s6", 15), disappearAt: end(5) - 4 }],
    highlights: ["VOCÊ", "SESSENTA", "TRÊS", "DIAS"],
    captions: [cap("s6", 5, "E você? Seu corpo é uns 60% água. Sem beber nada, uma pessoa aguenta mais ou menos três dias.")],
    audioCues: [narration("s6"), sfx("water-rise", W("s6", 3), 0.3), sfx("tick", W("s6", 16), 0.3), sfx("tick", W("s6", 18), 0.3), sfx("tick", W("s6", 20), 0.3)],
  },
  {
    id: "s7", ...sc(6), voKey: "s7",
    narration: "Sem água, a Terra vira um Marte. Pronto: agora você sabe por que, pra procurar vida em outro planeta, a NASA primeiro procura água.",
    camera: { projection: "perspective", movement: "dolly-out", keys: [key(0, P.globeB, "inOut", Z), key(W("s7", 6), P.globeC, "inOut", Z), key(end(6), P.globeD, "inOut", Z)] },
    objects: [{ id: "globe", type: "Terra seca → Marte", visible: true }],
    animations: [
      ...scene(0, "set.globe"), set("person", 0, 0), set("globe.dry", 0, 1), set("globe.clouds", 0, 0),
      lin("globe.mars", W("s7", 3), W("s7", 6) + 12, 0, 1, "inOut"),
      { type: "spring", target: "mars.in", startFrame: W("s7", 6), endFrame: W("s7", 6) + 30, from: 0, to: 1, damping: 13, unit: "0-1" },
      ...mascot.place([-0.75, -1.1, 1.6], 0.6, 0.3, 0), ...mascot.float(0, true, 1), ...mascot.point(W("s7", 22), s(1.6), 0.9),
    ],
    badges: [{ text: "SIGA A ÁGUA", variant: "positive", appearAt: W("s7", 20), disappearAt: end(6) - 4 }],
    highlights: ["MARTE", "PRONTO", "VIDA", "ÁGUA"],
    captions: [cap("s7", 6, "Sem água, a Terra vira um Marte. Pronto: agora você sabe por que, pra procurar vida em outro planeta, a NASA primeiro procura água.")],
    audioCues: [narration("s7"), sfx("deep-amb", 0, 0.2), sfx("shimmer", W("s7", 6), 0.3), sfx("ding", W("s7", 22), 0.25)],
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

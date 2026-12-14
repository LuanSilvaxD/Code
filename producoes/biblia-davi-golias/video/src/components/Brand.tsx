import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { BRAND } from "../brand";
import { FONT } from "../theme";
import { EASE } from "../utils/animation";

// Marca BÍBLIA EM 3D: um livro aberto do qual sai luz (raios) com uma cruz pequena no centro.
// Tudo vetorial (SVG), sem PNG. `open` (0..1) abre o livro; `glow` (0..1) acende a luz.

export const Logo: React.FC<{ size: number; opacity?: number; open?: number; glow?: number }> = ({ size, opacity = 1, open = 1, glow = 1 }) => {
  const { accent, accentDeep, core, umbra } = BRAND.colors;
  const lift = 1 - open; // páginas fechando para cima
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" style={{ opacity, overflow: "visible" }}>
      <defs>
        <radialGradient id="bib-halo" cx="50%" cy="52%" r="50%">
          <stop offset="0%" stopColor={core} stopOpacity={0.95 * glow} />
          <stop offset="35%" stopColor={accent} stopOpacity={0.55 * glow} />
          <stop offset="100%" stopColor={accentDeep} stopOpacity={0} />
        </radialGradient>
        <linearGradient id="bib-ray" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor={core} stopOpacity={0.9 * glow} />
          <stop offset="100%" stopColor={accent} stopOpacity={0} />
        </linearGradient>
        <linearGradient id="bib-page" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#f3e2bd" />
          <stop offset="100%" stopColor="#fff8e6" />
        </linearGradient>
      </defs>
      <circle cx="100" cy="104" r="96" fill="url(#bib-halo)" />
      {/* raios */}
      {Array.from({ length: 9 }, (_, i) => {
        const a = (-70 + i * 17.5) * (Math.PI / 180);
        const L = i % 2 ? 70 : 92;
        const x = 100 + Math.sin(a) * L, y = 112 - Math.cos(a) * L;
        const w = 4.5;
        const px = Math.cos(a) * w, py = Math.sin(a) * w;
        return <polygon key={i} points={`${100 - px},${112 - py} ${100 + px},${112 + py} ${x},${y}`} fill="url(#bib-ray)" />;
      })}
      {/* cruz de luz */}
      <g opacity={glow}>
        <rect x="96.5" y="58" width="7" height="44" rx="2" fill={core} />
        <rect x="85" y="70" width="30" height="7" rx="2" fill={core} />
      </g>
      {/* livro aberto */}
      <g>
        <path d={`M100 ${118 + 6 * lift} C 80 ${108 - 10 * lift}, 52 ${108 - 4 * lift}, 30 ${116 - 30 * lift} L 30 ${150 - 22 * lift} C 52 ${142 - 4 * lift}, 80 ${143}, 100 ${152} Z`} fill="url(#bib-page)" stroke={umbra} strokeWidth="2" />
        <path d={`M100 ${118 + 6 * lift} C 120 ${108 - 10 * lift}, 148 ${108 - 4 * lift}, 170 ${116 - 30 * lift} L 170 ${150 - 22 * lift} C 148 ${142 - 4 * lift}, 120 ${143}, 100 ${152} Z`} fill="url(#bib-page)" stroke={umbra} strokeWidth="2" />
        {[0, 1, 2].map((i) => <path key={i} d={`M${42 + i * 4} ${124 + i * 7} C 62 ${118 + i * 7}, 82 ${120 + i * 7}, 94 ${128 + i * 7}`} fill="none" stroke="#c8a878" strokeWidth="1.6" opacity={open} />)}
        {[0, 1, 2].map((i) => <path key={`r${i}`} d={`M${158 - i * 4} ${124 + i * 7} C 138 ${118 + i * 7}, 118 ${120 + i * 7}, 106 ${128 + i * 7}`} fill="none" stroke="#c8a878" strokeWidth="1.6" opacity={open} />)}
        <path d="M26 152 C 52 144, 80 146, 100 156 C 120 146, 148 144, 174 152 L 174 160 C 148 152, 120 154, 100 164 C 80 154, 52 152, 26 160 Z" fill="#7a2e22" stroke={umbra} strokeWidth="2" />
      </g>
    </svg>
  );
};

/** Marca escrita: BÍBLIA (creme) EM 3D (dourado). */
export const Wordmark: React.FC<{ size?: number; opacity?: number }> = ({ size = 34, opacity = 1 }) => {
  const { accent, cream } = BRAND.colors;
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: size * 0.3, opacity, fontFamily: FONT, fontWeight: 900, fontSize: size, letterSpacing: size * 0.14, color: cream, textShadow: "0 4px 14px rgba(0,0,0,0.6)" }}>
      <span>BÍBLIA</span>
      <span style={{ color: accent }}>EM 3D</span>
    </div>
  );
};

/** Abertura alternativa (OPENING = "fenda" no template): um clarão dourado revela a cena. */
export const BrandIntro: React.FC = () => {
  const frame = useCurrentFrame();
  const { openStart, openEnd, wordmarkUntil } = BRAND.intro;
  if (frame > wordmarkUntil + 2) return null;
  const p = interpolate(frame, [openStart, openEnd], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE.inOut });
  const wm = interpolate(frame, [openStart + 4, openStart + 12, wordmarkUntil - 12, wordmarkUntil], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 45%, ${BRAND.colors.core} 0%, ${BRAND.colors.accent} 30%, ${BRAND.colors.umbra} 75%)`, opacity: p }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 205, display: "flex", justifyContent: "center" }}><Wordmark size={30} opacity={wm} /></div>
    </AbsoluteFill>
  );
};

/** Encerramento: a cena escurece, raios de luz sobem, o livro se abre e a marca aparece. */
export const BrandOutro: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();
  const len = Math.round(BRAND.outro.seconds * fps);
  const local = frame - (durationInFrames - len);
  if (local < 0) return null;
  const k = (a: number, b: number, e = EASE.inOut) => interpolate(local, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: e });
  const dark = k(0, 16);
  const open = k(10, 30, EASE.out);
  const glow = k(16, 34);
  const wm = k(24, 36, EASE.out);
  const cta = k(30, 42);
  const { umbra, accent } = BRAND.colors;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 42%, #3a2418 0%, ${umbra} 70%)`, opacity: dark }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 40%, ${accent}55 0%, transparent 55%)`, opacity: glow }} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 30, opacity: dark }}>
        <div style={{ scale: String(0.8 + 0.2 * open), translate: `0px ${(1 - open) * 30}px` }}>
          <Logo size={380} open={open} glow={glow} />
        </div>
        <div style={{ scale: String(0.9 + 0.1 * wm) }}><Wordmark size={72} opacity={wm} /></div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 38, color: BRAND.colors.light, opacity: cta, letterSpacing: 1, translate: `0px ${(1 - cta) * 14}px`, textAlign: "center", padding: "0 90px" }}>{BRAND.cta}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

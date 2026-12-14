// Identidade do canal BÍBLIA EM 3D — histórias da Bíblia contadas com animação 3D.
// Conceito: a LUZ que sai de um livro aberto. Abertura = gancho escrito no frame 1 + selo no canto;
// encerramento = raios de luz, o livro se abre e a marca aparece. Paleta quente de entardecer (dourado sobre roxo-noite).

import { OUTRO_SECONDS } from "./utils/timing";

export const BRAND = {
  name: "BÍBLIA EM 3D",
  /** chamada escrita no encerramento */
  cta: "Siga e compartilhe com quem precisa ouvir",
  /**
   * Chamada FALADA pelo narrador no encerramento (a "propaganda" do canal). Vai em scripts/narration.json
   * com a chave "cta" — sempre este texto, igual em todo vídeo, para virar a assinatura sonora do canal.
   * Curta de propósito (~4 s): cada segundo aqui sai do tempo da explicação.
   */
  ctaVoice: "Segue o Bíblia em 3D e compartilha com quem precisa ouvir isso.",
  // paleta do logo (public/brand/logo.png): sombra arroxeada + fenda de luz roxa com núcleo quase branco
  colors: {
    umbra: "#120c16", // noite quente (fundo da marca)
    umbra2: "#231824", // cartões
    accent: "#e8a23a", // dourado da luz (destaque da marca, cápsula da legenda)
    accentDeep: "#b8641e", // brilho/halo âmbar
    light: "#f6d9a0", // creme dourado (texto secundário)
    core: "#fff6e0", // núcleo da luz
    cream: "#fff4dc", // texto principal da marca
  },
  /** logo oficial em public/brand/logo.png (800×800, fundo escuro — aparece com máscara radial) */
  logo: "brand/logo.png", // não usado: o logo é vetorial (components/Brand.tsx)
  intro: {
    /** fenda abre entre estes frames (a 1ª fala entra em ~0,45 s = frame 13) */
    openStart: 2,
    openEnd: 22,
    /** marca pequena no topo some até este frame */
    wordmarkUntil: 62,
  },
  outro: { seconds: OUTRO_SECONDS },
} as const;

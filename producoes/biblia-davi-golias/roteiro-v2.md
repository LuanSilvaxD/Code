# Roteiro v2 — "Davi e Golias" (Bíblia em 3D) — refeito do zero

## 1. O que muda em relação à v1

| | v1 | v2 |
| --- | --- | --- |
| Visual | bonecos lisos, vale chapado, luz marrom | **skill lowpoly-3d-art-director**: vale como **diorama-ilha em corte** (grama / terra / rocha), relevo fBm, morros assimétricos, **céu em gradiente**, riacho **escavado** com margem de areia, luz quente × sombras frias + **luz de recorte**, fogueiras acesas nos acampamentos |
| Personagens | modelos próprios arredondados | **kit `Character`**: rosto com nariz facetado, sobrancelhas pela emoção, articulações, túnica com cinto, capa com volume, **bronze metálico de verdade**, soldados anti-clone |
| Ritmo | 7 planos (1 por fala, ~7 s cada) | **28 planos, ~1,9 s cada** — o ritmo medido nos vídeos de referência (1,6–2,3 s por corte) |
| Variedade de plano | quase tudo plano médio | plano geral de diorama, **closes de rosto**, **planos de detalhe** (pé, couraça, mão nas pedras, funda), contra-plongée, POV, câmera lenta |
| Legenda | cápsula dourada | **estilo das referências**: 2–3 palavras, branca com contorno escuro, palavra-chave em **dourado**, sem cápsula |

**Narração: a mesma da v1** (já aprovada e conferida versículo por versículo com 1 Samuel 17). Voz edge-tts
`pt-BR-AntonioNeural`, −2%, grave. Trilha épica sem tema da Fenda Umbra. Marca Bíblia em 3D (dourado).

## 2. Direção de arte (skill lowpoly-3d-art-director)

- **Mundo:** uma ilha-diorama oval (~30 × 22 u3d) com o **Vale de Elá**: morro de Israel ao sul, morro dos filisteus ao norte,
  riacho escavado no meio (bacia + margem de areia e terra úmida), corte da base em 3 camadas visível nos planos gerais.
- **Grande / médio / pequeno:** morros e montanhas ao fundo · tendas, terebintos, rochas, exércitos · pedrinhas lisas, arbustos, ovelhas, fumaça das fogueiras.
- **Hero asset:** a **tenda real de Saul** (estandarte, fogueira, braseiros) no terço esquerdo do acampamento de Israel; nos planos de duelo, o hero é o próprio Golias.
- **Luz:** pôr do sol quente (key a ~40°), Hemisphere fria (azul-arroxeada), **recorte atrás** dos personagens (silhueta legível), fogueiras e braseiros com PointLight.
- **Paleta:** terrosos e dourados; céu do horizonte pêssego ao zênite azul-ardósia; bronze de Golias metálico; Israel em linho/creme, filisteus em ocre/vermelho-tijolo com penacho.
- **9:16:** rostos e ação na faixa central; terço de cima para o selo/gancho, terço de baixo para a legenda.

## 3. Storyboard (28 planos — tempos estimados; serão encaixados na voz real)

| Timestamp (Início - Fim) | Quadro (Frame Inicial - Final a 30 fps) | Narração (Locução TTS) | Descrição da Cena & Câmera | Props & Elementos 3D/2D | Animações & Transições (Remotion Props / Spring / Interpolate) | Badges & Textos (Highlights) |
| --- | --- | --- | --- | --- | --- | --- |
| 00:00:00 - 00:02:00 | 0 - 60 | Por quarenta dias, | **P1** Plano geral do diorama-ilha ao pôr do sol: dois morros, dois acampamentos, riacho brilhando. Câmera desce do céu. | Ilha em corte, morros, tendas, fogueiras, exércitos pequenos | dolly-in + tilt-down 0→60, ease inOut; nuvens derivam | Gancho no frame 0: "POR 40 DIAS" / "NINGUÉM" / "TEVE CORAGEM" |
| 00:02:00 - 00:03:24 | 60 - 114 | um gigante desafiou | **P2** Time-lapse: o sol cruza o céu rápido, sombras giram sobre o vale. | Céu em gradiente, sol | ângulo do sol interpolado; contador DIA 1→40 | Contador "DIA 1 → 40" |
| 00:03:24 - 00:05:18 | 114 - 168 | o exército de Israel. | **P3** Câmera baixa atrás dos israelitas: uma sombra gigante cresce sobre eles. | 8 soldados israelitas (anti-clone), sombra de Golias | sombra desliza; leve tremor | — |
| 00:05:18 - 00:07:18 | 168 - 228 | E ninguém teve coragem de enfrentá-lo. | **P4** Close de 3 rostos israelitas com medo; dão um passo atrás. | Soldados (emotion "medo") | passo atrás em "coragem"; punch-in leve | palavra-chave "CORAGEM" |
| 00:07:18 - 00:09:12 | 228 - 282 | Era Golias, | **P5** Detalhe: o pé de Golias pisa a terra, poeira levanta. Câmera rente ao chão. | Golias (pé, perneira de bronze), poeira | impacto do passo + tremor; som de baque | — |
| 00:09:12 - 00:11:12 | 282 - 342 | um guerreiro filisteu de quase três metros, | **P6** Contra-plongée: câmera sobe do pé ao elmo, sol atrás (recorte dourado). Soldado comum ao lado para escala. | Golias inteiro, soldado comum | tilt-up 0→1 inOut; régua cresce | "≈ 2,9 M (TEXTO HEBRAICO)" |
| 00:11:12 - 00:13:12 | 342 - 402 | coberto por uma armadura de bronze | **P7** Detalhe: couraça de escamas de bronze refletindo o sol. | Couraça metálica, ombreiras | órbita lenta 15°; reflexo desliza | — |
| 00:13:12 - 00:15:18 | 402 - 468 | de mais de cinquenta quilos. | **P8** Plano médio: Golias (raiva) com escudeiro à frente, lança erguida. | Golias, escudeiro com escudo | lança sobe; capa/penacho balançam | "ARMADURA ≈ 57 KG" |
| 00:15:18 - 00:17:12 | 468 - 522 | Até que chegou Davi, | **P9** Corte para a encosta de Israel: Davi sobe com a bolsa de pães e queijos, ovelhas atrás. Tracking lateral. | Davi, bolsa, pães/queijos, 3 ovelhas | caminhada; câmera acompanha | — |
| 00:17:12 - 00:19:06 | 522 - 576 | um jovem pastor | **P10** Close de Davi (neutro → surpresa) olhando o vale. | Davi (rosto) | sobrancelhas sobem; recorte no cabelo | "DAVI · JOVEM PASTOR" |
| 00:19:06 - 00:21:00 | 576 - 630 | que só tinha ido levar comida para os irmãos. | **P11** Sobre o ombro de Davi: Golias ao longe, do outro lado do riacho. | Davi (costas), Golias pequeno ao fundo | rack de foco simulado por névoa; deriva lenta | — |
| 00:21:00 - 00:23:00 | 630 - 690 | O rei Saul ofereceu | **P12** Tenda real (hero): Saul (autoridade) estende a armadura; braseiros acesos. | Saul (coroa, manto com borda), tenda, braseiros, armadura | Saul ergue o braço; fogo cintila | — |
| 00:23:00 - 00:24:24 | 690 - 744 | a própria armadura. | **P13** Davi dentro da armadura grande demais: ela sobra, o elmo cai sobre os olhos. | Davi + armadura de Saul (escala 1,3) | armadura "cai" no corpo (spring); balanço | — |
| 00:24:24 - 00:26:12 | 744 - 792 | Davi recusou. | **P14** Davi balança a cabeça; a armadura cai no chão com estrondo. | Armadura no chão | queda + baque + poeira | — |
| 00:26:12 - 00:28:12 | 792 - 852 | Pegou só o cajado, uma funda | **P15** Detalhe: a mão de Davi pega o cajado e a funda. | Cajado, funda | mão fecha; leve zoom | — |
| 00:28:12 - 00:30:18 | 852 - 918 | e cinco pedras lisas do riacho. | **P16** Riacho escavado: mão tira pedras da água, uma a uma, para a bolsa. | Água (bacia), pedras lisas com brilho | 5 pedras pulam com pop; ondinhas | Contador "1 … 5 PEDRAS LISAS" |
| 00:30:18 - 00:32:18 | 918 - 978 | Golias zombou dele. | **P17** Golias ri (boca aberta), aponta a lança; filisteus riem atrás. | Golias, filisteus | cabeça para trás; tremor leve | — |
| 00:32:18 - 00:34:12 | 978 - 1032 | E Davi respondeu: | **P18** Câmera alta: Davi pequeno no meio do vale, sozinho. | Davi, vale vazio | plongée lento, câmera recua | — |
| 00:34:12 - 00:36:12 | 1032 - 1092 | você vem com espada e lança, | **P19** Close Davi (coragem), sol baixo atrás dele (bloom + recorte). | Davi (rosto) | push-in; raios de luz | — |
| 00:36:12 - 00:38:12 | 1092 - 1152 | mas eu vou em nome do Senhor. | **P20** Plano aberto contra o sol: raios de luz sobre o vale; Davi firme. | Vale, raios de luz | luz cresce; trilha pausa | Citação "EU VOU EM NOME DO SENHOR" · "1 SAMUEL 17:45" |
| 00:38:12 - 00:40:00 | 1152 - 1200 | Davi correu, | **P21** Tracking rente ao chão: Davi corre para o gigante. | Davi correndo, poeira nos pés | ciclo de corrida; câmera acompanha | — |
| 00:40:00 - 00:41:18 | 1200 - 1248 | girou a funda, | **P22** Detalhe: a funda gira sobre a cabeça, com rastro. | Funda, rastro | rotação rápida; whoosh | — |
| 00:41:18 - 00:43:12 | 1248 - 1302 | e uma única pedra | **P23** Câmera lenta: a pedra voa em direção à câmera (rastro dourado). | Pedra, rastro | slow-mo 0,3×; whoosh grave | — |
| 00:43:12 - 00:44:18 | 1302 - 1338 | acertou a testa do gigante. | **P24** Impacto na testa do elmo aberto: clarão, onda de choque. | Golias (rosto), onda | flash + tremor forte; corte seco | — |
| 00:44:18 - 00:47:00 | 1338 - 1410 | Golias caiu com o rosto no chão. | **P25** Golias tomba de cara no chão; poeira explode; a lança cai. | Golias caindo, poeira, lança | queda com spring; silêncio 0,4 s antes do baque | — |
| 00:47:00 - 00:49:06 | 1410 - 1476 | O menor de todos venceu o maior, | **P26** Israelitas comemoram (braços para cima); filisteus fogem ao fundo. | Exércitos anti-clone | braços sobem defasados; fuga | — |
| 00:49:06 - 00:51:18 | 1476 - 1548 | sem uma espada na mão. | **P27** Davi de pé, pequeno ao lado do gigante caído; câmera sobe (crane). Mão vazia em close rápido. | Davi, Golias caído | crane-up; luz dourada | — |
| 00:51:18 - 00:54:00 | 1548 - 1620 | Primeiro Samuel, capítulo dezessete. | **P28** Afasta até o diorama inteiro (corte da ilha visível), fogueiras acesas. | Ilha-diorama completa | dolly-out; nuvens | "LEIA NA BÍBLIA · 1 SAMUEL 17" |
| 00:54:00 - 01:00:12 | 1620 - 1812 | Segue o Bíblia em 3D e compartilha com quem precisa ouvir isso. | **Encerramento da marca** (livro aberto com luz). | Logo Bíblia em 3D | escurece; livro abre | Chamada escrita |

Convenção: MM:SS:FF (FF 00–29), intervalos [início, fim). Os tempos finais vêm da voz real (cortes derivados do TTS).

## 4. Designs novos (folha para aprovar antes do vídeo)
Diorama-ilha do Vale de Elá (vista geral + corte) · tenda real de Saul (hero) com braseiros · Golias com bronze metálico e escudeiro ·
Davi (pastor, bolsa, cajado, funda) · Saul (coroa, manto com borda) · israelitas × filisteus anti-clone · rostos nas emoções do roteiro
(medo, raiva, coragem, autoridade, surpresa) · ovelhas low-poly · fogueira e pedras lisas.

## 5. Fidelidade ao texto (1 Samuel 17) — igual à v1
Vale de Elá entre dois montes (v. 1–3) · Golias ≈ 2,9 m no texto massorético (Septuaginta/Qumran ≈ 2 m → "texto hebraico" na tela) (v. 4) ·
couraça de 5.000 siclos ≈ 57 kg (v. 5) · 40 dias (v. 16) · comida para os irmãos (v. 17–20) · recusa a armadura (v. 38–39) ·
cajado, 5 pedras lisas do ribeiro, funda (v. 40) · "em nome do Senhor" (v. 45) · pedra na testa, cai com o rosto em terra (v. 49) ·
sem espada na mão (v. 50). Sem a decapitação (v. 51).

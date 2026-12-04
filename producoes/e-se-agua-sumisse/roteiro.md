# Roteiro v1 — "E se a água sumisse?" (Short, quadro E se…, ~68 s)

## 1. Briefing de produção
- **Origem:** pedido do público ("E se a água sumisse?"). Ao publicar, responder no comentário original com o link (sem citar o nome).
- **Recorte:** some a água dos mares, rios, lagos, gelo e nuvens (a água de dentro dos seres vivos fica: é a cena 6). Sem isso o
  vídeo acabaria no segundo 5 ("todo mundo morre"), e o recorte deixa a cadeia de consequências mais interessante.
- **Formato:** E se… (pergunta → consequências em cadeia → recompensa). **Duração:** ~68 s. **1080×1920, 30 fps.**
- **Voz:** edge-tts pt-BR-AntonioNeural (+6%, CTA +0%). **Trilha:** fenda_music paleta "natureza".
- **Abertura nova** (gancho escrito no frame 1 + selo no canto). Encerramento padrão da marca.
- **Visual:** um diorama em corte de "continente + oceano" que **esvazia** diante do espectador (mar novo baixando até revelar o
  fundo, a dorsal e a fossa), com o globo da Terra no começo e no fim. Selo ESQUEMÁTICO nas profundidades.
- **Sistema:** o planeta vai perdendo, uma a uma, as funções que a água faz (cor, relevo escondido, chuva, calor guardado,
  plantas, oxigênio, o próprio corpo) até virar um Marte.

## 2. Tabela cronológica (estimada; os cortes passam a vir da voz real depois do TTS)

| Timestamp (Início - Fim) | Quadro (Frame Inicial - Final a 30 fps) | Narração (Locução TTS) | Descrição da Cena & Câmera | Props & Elementos 3D/2D | Animações & Transições (Remotion Props / Spring / Interpolate) | Badges & Textos (Highlights) |
| --- | --- | --- | --- | --- | --- | --- |
| 00:00:00 - 00:07:12 | 0 - 222 | E se toda a água dos mares, dos rios e das nuvens sumisse agora? O planeta azul ficaria marrom em um segundo. | Globo da Terra girando no espaço, câmera em deriva lenta; em "sumisse agora" o azul escorre e o globo fica marrom. | Terra (biblioteca), nuvens em casca, estrelas. Mascote flutua ao lado do globo. | Gancho visível do frame 0 (`hookTracks`). `globe.dry` 0→1 em "sumisse" (inOut 20 f); nuvens `clouds` 1→0; tremor leve em "marrom". Mascote `face("surprise")`. | Gancho: "E SE A ÁGUA" / "SUMISSE?" (2ª linha azul). |
| 00:07:12 - 00:18:06 | 222 - 546 | O mar cobre setenta e um por cento da Terra. Sem ele, aparecem vales de quase quatro quilômetros de fundura. E a Fossa das Marianas vira um buraco de onze quilômetros. | Corte para o diorama: oceano cheio ao lado do continente; o nível baixa e revela o fundo; câmera desce acompanhando, depois mergulha na fossa. | Diorama (novo): continente, plataforma, talude, planície abissal, dorsal, fossa; Ocean v3 + volume de água em corte; régua de profundidade. | `sea.level` 1→0 (W s2 "Sem", 60 f); régua aparece em "quatro"; câmera `dolly-in` até a fossa em "Marianas"; punch em "onze". | Badge info "71% DA TERRA"; régua "≈ 3,7 KM"; badge warning "FOSSA: 11 KM"; selo ESQUEMÁTICO. |
| 00:18:06 - 00:28:24 | 546 - 864 | O céu fica limpo pra sempre: sem nuvem e sem chuva. E sem o mar pra guardar o calor, o dia queima e a noite congela, como num deserto do tamanho do mundo. | Plano aberto do diorama seco; as nuvens se desfazem; depois o Sol passa rápido (dia/noite) com o chão ficando vermelho e azul. | Nuvens (novo, low-poly), Sol em arco, termômetro 2D. | `clouds` 1→0; `sun.t` 0→2 (2 ciclos); termômetro +60 °C / −40 °C sincronizado; tela esquenta/esfria (grade de cor). | Badge negativo "SEM CHUVA"; termômetro "DIA QUEIMA · NOITE CONGELA" (ilustrativo, sem números exatos). |
| 00:28:24 - 00:35:06 | 864 - 1056 | Os rios viram valas secas. As plantas murcham em poucos dias, e as plantações somem junto. | Close no continente: o rio esvazia deixando a vala; árvores murcham, plantação fica marrom. | Rio em vala (novo), árvores que murcham (biblioteca WiltingTree), plantação em fileiras (novo). | `river` 1→0; `wilt` 0→1; câmera órbita 20°. Mascote anda pela vala (walk) e se entristece. | Badge negativo "PLANTAS MORREM". |
| 00:35:06 - 00:43:18 | 1056 - 1308 | E tem o oxigênio: cerca de metade dele é feita por algas minúsculas do mar. O ar não acaba de uma vez, mas a fábrica para. | Zoom num "aquário" de mar (flashback em lupa): algas verdes brilhando soltando bolhas de O₂; a lupa esvazia e as bolhas param. | Algas microscópicas (novo, brilho), bolhas de O₂, lupa 2D. Medidor "FÁBRICA DE OXIGÊNIO" 2D. | `algae` 1→0; bolhas param; medidor cai pela metade; brilho 3D nas algas. | Badge info "~50% DO OXIGÊNIO"; texto "O AR NÃO ACABA DE UMA VEZ". |
| 00:43:18 - 00:51:09 | 1308 - 1539 | E você? Seu corpo é uns sessenta por cento água. Sem beber nada, uma pessoa aguenta mais ou menos três dias. | Pessoa em pé no fundo do mar seco, ao lado do mascote; silhueta 2D enchendo de água até 60%; contador de dias. | Pessoa (biblioteca Person), silhueta 2D com nível de água, contador "DIA 1·2·3". "Curte e se inscreve" aqui (~60%). | Silhueta `body` 0→0,6; contador 0→3; mascote `face("sad")`. | Badge info "≈ 60% ÁGUA"; badge warning "≈ 3 DIAS". |
| 00:51:09 - 01:03:00 | 1539 - 1890 | Sem água, a Terra vira um Marte. Pronto: agora você sabe por que, pra procurar vida em outro planeta, a NASA primeiro procura água. | Volta ao globo marrom; ele fica avermelhado; Marte aparece ao lado (iguais); a câmera recua; o mascote aponta. | Terra seca → avermelhada, Marte (biblioteca Solar/Planet), estrelas. | `globe.mars` 0→1; Marte entra com spring; mascote aponta em "água". | Badge positivo "SIGA A ÁGUA". |
| 01:03:00 - 01:08:15 | 1890 - 2055 | (encerramento fixo da marca) Comenta o tema do próximo vídeo, segue a Fenda Umbra e compartilha! | Encerramento padrão. | Logo, marca, chamada. | Padrão (`BrandOutro`). | Chamada escrita padrão. |

Timestamps em MM:SS:FF (FF = quadro 00–29); intervalos [início, fim).

## 3. Contrato de dados (resumo)
Cenas `s1…s7` + encerramento; trilhas: `globe.dry`, `globe.mars`, `clouds`, `sea.level`, `sun.t`, `river`, `wilt`, `algae`, `body`,
`days`, `thermo`, `ruler`; abertura `hookTracks`; `likeSubscribeTracks` na s6; mascote em todas as cenas.

## 4. Áudio e montagem
- Voz pt-BR-AntonioNeural +6%; trilha "natureza" com impactos em "marrom" (s1), "onze quilômetros" (s2), "fábrica para" (s5).
- Efeitos: `drain` (mar esvaziando), `whoosh` (mergulho na fossa), `wind-cold` / `fire` suave (dia/noite), `dust`, `bubbles`
  (algas) que param, `ui-click`/`sub-bell` (curte e se inscreve).
- Brilho 3D só nas algas e no Sol (POST.bloom ~0,7).

## 5. Designs novos (folha para aprovar antes do vídeo)
1. **Diorama do oceano em corte**: continente com rio e plantação, plataforma, talude, planície abissal, dorsal e a fossa,
   com o mar novo + volume de água em corte que esvazia (nível animável).
2. **Terra seca → Marte**: o globo da biblioteca com a variante sem oceano (marrom) e a variante avermelhada.
3. **Nuvens low-poly** que se desfazem; **algas microscópicas** brilhantes com bolhas de O₂; **silhueta do corpo** com nível de água.
Reaproveitados: Terra (Interstellar.tsx), árvores murchando (SunGone.tsx), Pessoa, Marte (Solar.tsx), mar v3 (Ocean.tsx), mascote.

## 6. Fatos usados (com fonte)
- Oceano cobre ~71% da superfície — NOAA.
- Profundidade média ~3.682 m ("quase 4 km") — NOAA Ocean Explorer.
- Fossa das Marianas ~11 km (≈10.935 m no Challenger Deep) — NOAA.
- Cerca de metade do oxigênio é produzida no oceano, sobretudo por plâncton — NOAA Ocean Service (a NOAA ressalva que o consumo
  no próprio mar é parecido; por isso a fala diz "a fábrica para", não "o ar acaba").
- Corpo adulto ≈ 60% água (homens ~60%, mulheres ~55%) — USGS / MSD; fala "uns sessenta por cento".
- Sem beber, ~3 dias (3 a 7 conforme calor e esforço) — Live Science / Medical News Today; fala "mais ou menos três dias".
- "Follow the water": estratégia da NASA para buscar vida em Marte — NASA Mars Exploration Program.

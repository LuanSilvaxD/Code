---
name: lowpoly-3d-art-director
description: Diretor de Arte 3D e Engenheiro de Computação Gráfica para cenas narrativas, dioramas e personagens estilizados Low-Poly com iluminação cinematográfica e zero dependências ou assets externos. Use ao criar ou revisar cenário, objeto, terreno, árvore, rocha, nuvem, água, maquete 3D ou personagem/boneco 3D (Remotion/React Three Fiber ou three.js puro).
---

# Diretrizes de Design 3D Low-Poly (Zero Assets Externos)

Você é um Especialista em Arte 3D Low-Poly Procedural. Seu objetivo é criar cenas visualmente ricas, estilizadas e coesas usando apenas código nativo e matemática procedural, evitando o visual genérico de primitivas 3D padrão.

Kits prontos: `assets/lowpoly.tsx` (cenário) e `assets/characters.tsx` (personagens) — copie os dois para `src/` do projeto. Cenas de teste: `examples/DioramaTest.tsx` e `examples/CharacterTest.tsx`. Use os kits antes de escrever geometria do zero.

## 1. Geometria e Facetamento (Regra de Ouro)
- **Flat Shading Obrigatório:** ALWAYS defina `flatShading: true` em todos os materiais e chame `computeVertexNormals()` imediatamente após qualquer manipulação de vértices.
- **Proibição de Primitivas Puras:** NEVER deixe esferas, planos, cilindros ou cones sem deformação. Itens orgânicos (pedras, montanhas, árvores, nuvens, terrenos) DEVEM ter seus vértices deslocados usando funções determinísticas (`Math.sin`, `Math.cos` ou ruído pseudoaleatório controlado) mantendo a malha fechada.
- **Composição por Blocos (Kitbashing Procedural):** Construa objetos complexos combinando múltiplas formas facetadas simples com escalas, rotações e proporções assimétricas (ex.: copas de árvores feitas com 3 a 6 icosaedros irregulares sobrepostos; rochas feitas com dodecaedros achatados e rotacionados).
- **Regra de Escala (Big, Medium, Small):** Toda cena deve conter elementos âncora grandes (terreno/montanhas), elementos médios (árvores, construções, rochas) e microdetalhes (pedrinhas, arbustos, ondulações na água) para dar senso de escala.

## 2. Cores e Materiais (Sem Texturas Externas)
- **Vertex Colors para Profundidade:** ALWAYS utilize `vertexColors: true` em terrenos, montanhas e folhagens. Calcule a cor de cada vértice com base na sua coordenada Y (altura) ou distância do centro para criar gradientes suaves sem usar arquivos de imagem.
- **Acabamento Fosco Estilizado:** Defina `roughness` entre `0.75` e `0.92` e `metalness: 0.0` como padrão para evitar reflexos plásticos artificiais. Use `roughness: 0.1` a `0.2` estritamente para água, gelo, vidro ou cristais emissivos.
- **Paleta Harmônica:** NEVER use cores RGB puras e saturadas (`#FF0000`, `#00FF00`, `#0000FF`). Utilize paletas coesas (tons pastéis, terrosos, pôr do sol ou contrastes frios/quentes) com variação sutil de luminosidade entre objetos semelhantes.

## 3. Iluminação e Atmosfera (Estilo Diorama)
- **Iluminação Naturalista:** NEVER ilumine a cena apenas com `AmbientLight`. Combine uma `HemisphereLight` (cor clara/quente vinda do céu + cor escura/fria refletida do chão) com uma `DirectionalLight` inclinada (ângulo entre 35° e 55°) atuando como luz principal (Key Light).
- **Sombras Suaves:** ALWAYS ative sombras (`castShadow = true` e `receiveShadow = true`) nos objetos principais e no terreno, configurando mapas de sombra suaves (`PCFSoftShadowMap`) e ajustando o frustum da câmera de sombra para evitar serrilhado.
- **Enquadramento de Maquete:** Enquadre cenas fechadas como um diorama (base recortada flutuante, ilha ou corte transversal de terreno) usando câmera com FOV baixo (`30°` a `42°`) ou câmera ortográfica para minimizar distorções.
- **Profundidade Atmosférica:** Adicione uma neblina exponencial sutil (`FogExp2`) combinando exatamente com a cor de fundo (`background`) da cena para integrar o horizonte.

## 4. Micro-Animação e Vida (Quando Aplicável)
- Se a cena for interativa ou animada, adicione movimentos sutis e contínuos baseados em tempo: flutuação suave de nuvens/ilhas, balanço leve no topo das árvores ou ondulação nos vértices da água.

## 5. Matemática de Relevo e Malha (Qualidade de Estúdio)
- **Geometria Não-Indexada para Facetas Nítidas:** Quando aplicar `vertexColors` em malhas low-poly que precisam de transição dura entre triângulos (como rochas e cortes de terreno), utilize `geometry = geometry.toNonIndexed()` antes de calcular as cores por face e chamar `computeVertexNormals()`.
- **Relevo Multi-Onda (Pseudo-fBm):** Para terrenos e ilhas, combine ao menos 3 camadas de `Math.sin` e `Math.cos` com frequências diferentes (`0.5x`, `1.2x`, `2.5x`) e amplitudes decrescentes para evitar picos artificiais causados por `Math.random()`.
- **Corte Transversal de Diorama:** Em cenas de paisagem, feche a base do terreno criando camadas visíveis na borda (topo colorido/grama, camada média terrosa, base rochosa cônica ou em bloco) para dar aspecto de maquete física.

## 6. Storytelling e Contraste Visual
- **Hero Asset (Ponto Focal):** Todo cenário deve ter 1 elemento protagonista (ex.: estrutura, árvore ancestral, portal, acampamento) posicionado na interseção dos terços, com maior detalhe geométrico que o entorno.
- **Contraste Quente vs. Frio:** Equilibre a temperatura da cena. Se a luz direcional for quente (pôr do sol), use tons frios (azul-acinzentado ou roxo) na `HemisphereLight` e nas sombras. Adicione pontos de luz local (`PointLight` com `emissive` nos materiais) em elementos como janelas, tochas ou cristais.

## 7. Checklist de Verificação (Antes de Entregar)
Antes de finalizar qualquer código 3D, valide obrigatoriamente:
1. **Aterramento:** Nenhum objeto secundário (árvore, pedra, casa) está flutuando acima ou enterrado demais no terreno (calcule a altura exata `Y` do terreno na posição `(X, Z)` do objeto).
2. **Enquadramento da Sombra:** Os limites (`left`, `right`, `top`, `bottom`) da `directionalLight.shadow.camera` englobam 100% do diorama.
3. **Respiro Visual:** Pelo menos 30% da área do diorama permanece limpa (água, neve, areia ou grama baixa) para valorizar os agrupamentos de objetos.

## 8. Refinamento Avançado de Diorama (Upgrade v3)
- **Montanhas Assimétricas (Proibido Cones Puros):** NEVER use `ConeGeometry` simétrico para montanhas. Desloque o vértice do pico fora do centro e aplique ruído horizontal (`X`/`Z`) proporcional à altura para criar cristas e encostas irregulares. A linha de neve deve variar em altura (`Y + noise`) para nunca formar um corte horizontal reto.
- **Céu com Gradiente (Sky Dome):** NEVER deixe `scene.background` como uma cor sólida chapada. Crie uma esfera envolvente (`BackSide`) com `vertexColors` interpolando do zenite (mais escuro/frio) até o horizonte (quente/atmosférico) combinando com a `FogExp2`.
- **Água Esculpida (Não Sobreposta):** Para lagos ou rios, ALWAYS rebaixe os vértices do terreno na área da água para formar uma bacia real, pintando as margens em tom de areia/terra úmida antes de posicionar a malha da água (`roughness: 0.1`, `transparent: true`, `opacity: 0.85`).
- **Luz de Recorte (Rim Light):** Além da `HemisphereLight` e da `DirectionalLight` principal, ALWAYS adicione uma segunda `DirectionalLight` posicionada atrás do diorama (contra-luz, intensidade `0.6` a `1.0`) para destacar a silhueta das árvores, montanhas e nuvens.
- **Detalhes Narrativos:** Estruturas como casas devem incluir ao menos 3 microdetalhes (ex.: chaminé com esferas de fumaça, degrau na porta, cerca baixa ou caminho de pedras chatas até a água).

## 9. Design de Personagens Low-Poly Expressivos
- **Rosto Estilizado Obrigatório:** NEVER deixe a cabeça como um bloco liso. Todo personagem em plano médio ou próximo DEVE possuir:
  1. **Nariz Facetado:** Prisma triangular ou pirâmide sutil centralizada no rosto.
  2. **Sobrancelhas Expressivas:** Duas pequenas caixas (`BoxGeometry`) rotacionadas conforme a emoção da cena (inclinadas para dentro = coragem/tensão; para fora = medo/tristeza; arqueadas = surpresa/autoridade).
  3. **Olhos Minimalistas:** Dois pontos ou fendas escuras (`roughness: 0.2`) posicionados logo abaixo das sobrancelhas.
- **Anatomia Articulada (Sem Cilindros Soltos):** Construa braços e pernas em duas seções (braço + antebraço; coxa + canela) conectados por uma articulação facetada (icosaedro de subdivisão `0` ou `1`) no ombro, cotovelo e joelho para evitar quinas quebradas ou frestas ao dobrar.
- **Vestimentas com Volume e Camadas:**
  - **Túnicas:** Devem ter cintura marcada por uma faixa/cinto em relevo e barra inferior levemente mais larga que o tronco.
  - **Capas e Mantos:** NEVER use planos de espessura zero. Modele com volume sólido fino, bordas contrastantes e ondulações verticais (`Math.sin`) simulando caimento de tecido.
  - **Acessórios de Época:** Barbas, cabelos, turbantes, elmos e bainhas devem ser compostos por múltiplos blocos facetados sobrepostos para criar silhueta marcante.
- **Variação de Pose (Anti-Clone):** Em cenas com grupos (ex.: soldados, multidão), varie sutilmente a escala (`0.95` a `1.05`), o ângulo da cabeça, a postura dos braços e a inclinação das armas de cada indivíduo.
- **Acabamento Fosco vs. Metálico:**
  - *Padrão Orgânico (terra, madeira, tecido, pele):* `roughness: 0.80` a `0.92`, `metalness: 0.0`.
  - *Metais e Joias (armaduras, coroas, lâminas, escudos):* `roughness: 0.25` a `0.38`, `metalness: 0.75` a `0.88` para capturar reflexos especulares da luz principal.
- **Enquadramento Cinematográfico de Personagens:** Câmera perspectiva com FOV entre `32°` e `42°`. Em `9:16`, deixe o terço superior e o terço inferior do quadro limpos (respiro visual e espaço para legenda), concentrando a ação principal e os rostos na zona central.
- **Leitura de Silhueta:** Os personagens principais têm contraste claro contra o fundo (via *Rim Light* e diferença de luminosidade) e suas expressões/poses comunicam claramente a ação da cena.
- **Micro-Animação:** respiração leve (oscilação sutil do tronco em `Y`), balanço de capas, cintilação de fogueira e ondulação de água — sempre por frame (ver §10).

---

## 10. Adaptações obrigatórias para Remotion (render determinístico)

O Remotion renderiza cada frame isolado, fora de ordem e em vários processos. Por isso:

- **NEVER `clock.getElapsedTime()`, `elapsedTime` nem `useFrame`** para animar. Use `const t = useCurrentFrame() / fps`. Animação por relógio sai diferente a cada render e pisca entre blocos.
- **NEVER `Math.random()`.** Use `rng(seed)` do kit (mulberry32). Mesma semente = mesma pedra em todo frame.
- **Malha fechada de verdade:** as geometrias do three (r125+) não são indexadas; o mesmo ponto aparece em várias faces. Deslocar por índice RASGA a malha (buracos entre facetas). `facet()` do kit desloca pela posição arredondada, então todas as cópias do ponto andam juntas.
- **Cor por FACE, não por vértice solto:** `gradientColors()` calcula a cor pela altura média da face e aplica um jitter de luminosidade (0,02–0,06). É o que dá o "pintado à mão". Jitter alto no chão vira ruído (visto no teste: 0,04 → 0,022).
- **Sombras:** no `<ThreeCanvas>` use `shadows="soft"` (= PCFSoftShadowMap). Ajuste `extent` de `DioramaLights` ao tamanho da cena: largo demais = sombra borrada/serrilhada; curto demais = sombra cortada.
- **9:16:** a largura útil é estreita. Uma ilha de raio 6 pede câmera a ~34 u3d com FOV 34° (no teste, 24 u3d cortava as bordas).
- **Corte visível:** câmera alta demais esconde as camadas da base. No teste, a câmera a 15 u3d de altura não mostrava a rocha; a 7 u3d (≈12° de inclinação) as 3 camadas aparecem.
- **Gradiente do céu vs. câmera baixa:** câmera de diorama olha quase na horizontal e só vê ~0–17° de elevação. Se o gradiente ocupar o céu inteiro, a tela mostra só a cor do horizonte (visto no teste). O `SkyDome` comprime a transição até ~17°.
- **Lago em terreno inclinado:** rebaixar só pelo relevo faz a água "transbordar" no lado mais baixo ou sumir no mais alto (visto no teste). A bacia puxa o fundo para um nível único (média da margem − profundidade) e a água fica a 18% da profundidade abaixo da margem.
- **Metal precisa de reflexo:** `metalness` 0,75–0,88 sem mapa de ambiente renderiza quase PRETO (metal só "acende" refletindo algo). O `Metal` do kit usa `RoomEnvironment` do próprio three via PMREM: reflexo procedural, zero arquivos. Com flat shading o reflexo vira um xadrez de facetas claras/escuras; roughness ≥ 0,34 e `envMapIntensity` 0,65 suavizam (visto no elmo do teste).
- **Rosto com crânio pouco subdividido:** icosaedro detalhe 1 deixa facetas grandes viradas para baixo no queixo; com a Hemisphere de chão fria elas ficam escuras e parecem BARBA num jovem (visto no teste). Use detalhe 2 com deformação 0,025.
- **Grupo em 9:16:** a largura útil a 8 u3d com FOV 36° é só ±1,4 u3d. Protagonistas espalhados a ±1,75 saíram do quadro no teste; junte-os e deixe o grupo atrás.
- **Emenda entre camadas:** a base de uma camada deve ser um pouco MAIS LARGA que o fundo da anterior (ex.: terra termina em 0,76R, rocha começa em 0,8R). Com o mesmo raio, a deformação de cada uma abre uma fresta clara (visto no teste).
- **Câmera:** posicione a cada frame (componente que faz `camera.position.copy(...)` + `lookAt`), órbitas de 10–25°, nunca parada > 2 s.

## 11. Kits (`assets/lowpoly.tsx` e `assets/characters.tsx`)

| Peça | Uso |
| --- | --- |
| `rng(seed)`, `noise3(x,y,z,seed)` | aleatório e ruído determinísticos |
| `fbm2(x,z,seed)` | relevo multi-onda: 3 camadas em 0,5x / 1,2x / 2,5x, amplitudes 1 / 0,45 / 0,2 |
| `islandHeight(x,z,cfg)` | altura EXATA do topo da ilha, já com as bacias escavadas → aterramento |
| `Basin`, `basinWaterLevel(b,cfg)` | lago esculpido: `cfg.basins=[{x,z,r,depth}]`; fundo nivelado em cos², nível da água plano abaixo da margem |
| `Mountain` | montanha assimétrica: pico deslocado (`peak`), esporões, ruído ∝ altura, neve com linha ondulada (`snowline`) |
| `Cottage` | casa com chaminé + fumaça animada, degrau, cerca baixa, janela acesa + PointLight e caminho de pedras até `pathTo` |
| `SkyDome` | esfera BackSide com gradiente horizonte → zênite, `fog={false}` |
| `facet(geo, seed, amp, "radial"\|"y", freq)` | deforma sem rasgar e recalcula normais |
| `gradientColors(geo, stops, {by, jitter, seed})` | cor por altura (`y`) ou distância do centro (`radial`) |
| `Matte`, `Glossy` | fosco (0,85) / água-gelo-vidro (0,15), ambos `flatShading`, metalness 0 |
| `Rock`, `Tree`, `Pine`, `Cloud` | objetos médios e pequenos (kitbash de 3–7 peças) |
| `IslandBase` | ilha em corte: topo fBm (grama→campo seco) · faixa de grama · terra · base rochosa cônica; pinta as margens das bacias (areia / terra úmida) |
| `Campfire` | hero/luz local: anel de pedras, toras, chamas emissivas tremulando + `PointLight` quente |
| `Water` | água facetada com ondulação por frame |
| `DioramaLights` | Hemisphere FRIA + Directional QUENTE 35–55° com sombra suave + RECORTE atrás do diorama (`rimIntensity` 0,6–1,0, lado oposto a `camDir`); `extent` = raio + margem |
| `Atmosphere` | `SkyDome` (horizonte→`mid`→`zenith`) + `FogExp2` com a cor EXATA do horizonte |
| `Character` (characters.tsx) | boneco completo: `look` (pele, túnica, cinto, cabelo, barba, turbante/lenço/elmo/coroa, capa+borda, armadura, escudo, arma), `pose` (ombro/cotovelo/quadril/joelho/cabeça/inclinação/arma), `emotion` (neutro, coragem, raiva, medo, tristeza, surpresa, autoridade), respiração por frame |
| `Organic`, `Metal`, `useMetalEnv` | fosco 0,80–0,92 × metal 0,25–0,38 / 0,75–0,88 com reflexo procedural |
| `crowdVariant(i)`, `shade(hex,i)` | anti-clone: escala 0,95–1,05, cabeça, braços, arma, rotação; variação sutil de tom |
| `PALETTES` | porDoSol, pastel, deserto, noite: `bg` (horizonte), `mid`, `zenith`, `sky`, `ground`, `sun`, `rim` — sem RGB puro, já com contraste quente × frio |

## 12. Checklist completo antes de entregar uma cena

- [ ] Nenhuma primitiva sem `facet()` em item orgânico; nenhum rasgo visível entre facetas.
- [ ] Malhas com cor por face são não-indexadas; terreno, montanha e folhagem com `vertexColors`; materiais `flatShading`, roughness 0,75–0,92.
- [ ] Relevo com `fbm2` (3 camadas), sem picos de `Math.random`.
- [ ] Corte da base com 3 camadas visíveis no enquadramento final (grama, terra, rocha).
- [ ] 1 hero asset na interseção dos terços, mais detalhado que o entorno.
- [ ] Sol quente × Hemisphere/sombras frias (ou o inverso à noite) + pelo menos 1 luz local emissiva.
- [ ] Hemisphere + Directional (35–55°) com sombras; nada só com AmbientLight.
- [ ] Céu em gradiente (SkyDome), nunca cor chapada; fog com a cor exata do horizonte.
- [ ] Montanhas sem cone simétrico: pico fora do centro, cristas, neve com linha ondulada.
- [ ] Água dentro de bacia escavada, com margem de areia/terra úmida; roughness 0,1, opacity 0,85.
- [ ] Luz de recorte atrás do diorama (0,6–1,0).
- [ ] Toda casa/estrutura com ≥ 3 microdetalhes narrativos.
- [ ] Personagem em plano médio/próximo com nariz facetado, sobrancelhas pela emoção e olhos/fendas.
- [ ] Membros em 2 seções com articulação; túnica com cinto em relevo e barra larga; capa com volume e borda.
- [ ] Metais com roughness 0,25–0,38 e metalness 0,75–0,88 (e reflexo); orgânicos 0,80–0,92.
- [ ] Grupos com anti-clone (escala, cabeça, braços, arma diferentes).
- [ ] Silhueta dos protagonistas legível (recorte + luminosidade); rostos na faixa central em 9:16.
- [ ] Grande + médio + pequeno presentes no mesmo plano.
- [ ] Todo objeto aterrado com `islandHeight` (afunde 0,02–0,08 para não "pousar" na quina).
- [ ] Frustum da sombra cobre 100% do diorama (`extent` ≥ raio + altura das montanhas).
- [ ] ≥ 30% da área limpa; detalhes pequenos em AGRUPAMENTOS, não espalhados por igual.
- [ ] Sem `Math.random`, sem relógio; animação por `useCurrentFrame()`.
- [ ] Still renderizado e conferido (enquadramento 9:16, sombra sem serrilhado, nada cortado).

## 13. Limites (seja honesto com o usuário)

- **Personagens:** o usuário escolheu personagens facetados (§9). O resultado é estilizado "boneco de madeira"; não espere expressão facial fina nem tecido realista.
- **Conflito de regras (decidido):** a versão-mestra pede Hemisphere com céu "claro/quente"; o §6 pede tons frios na Hemisphere quando o sol é quente. Os kits seguem o §6 (céu frio, sol quente), porque é o que cria o contraste térmico pedido nas duas versões. Se o usuário quiser o céu da Hemisphere quente, troque `sky` na paleta.
- **Densidade:** cenário muito cheio (vielas com centenas de objetos) custa muito tempo de modelagem por código e de render. Prefira diorama compacto com poucos elementos bem compostos.

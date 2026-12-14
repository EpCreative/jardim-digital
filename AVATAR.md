# Personagem do Jardim

## Estado atual

A referência feminina v1 é uma prancha visual. O checkout não contém o modelo 3D correspondente. O arquivo [woman-v1.glb](assets/characters/woman-v1.glb) é um GLB vazio com o marcador `asset.extras.jardimPlaceholder`. Esse marcador mantém visível o avatar articulado anterior, identificado como temporário ao entrar. Durante o carregamento ou após uma falha, o mesmo avatar permite continuar o passeio. O elemento `#garden-app` expõe o estado em `data-character-state` (`loading`, `placeholder`, `ready`, `error` ou `disposed`).

## Instalar o modelo final

Substitua `assets/characters/woman-v1.glb` pelo GLB final sem o marcador `jardimPlaceholder` e recarregue a página. Use glTF 2.0, corpo inteiro em pose neutra, eixo Y para cima e frente em +Z. Exporte de preferência um único GLB com armature, malhas com skinning e texturas embutidas. O controlador centraliza o volume horizontal, assenta a base no solo e aplica escala uniforme para 1,68 m por padrão. A altura é uma escolha de integração e pode ser ajustada.

Modele rosto, proporções, cabelo castanho longo e ondulado, pele castanha clara e olhos castanhos seguindo a prancha v1. Use top preto de gola alta e mangas curtas, calça creme de pernas largas com listras angulares em vermelho, azul, verde suavizado e carvão, e sandálias escuras. Incorpore a tatuagem floral na posição visível do antebraço e as inscrições “Pai.” e “Mãe.” nas clavículas quando a resolução permitir. Faça a revisão visual em vista frontal, lateral e de costas antes de exportar.

- Separe materiais de pele, olhos, cabelo, roupa e calçados quando útil. Grave tatuagens no mapa de cor da pele ou exporte uma camada própria devidamente alinhada. Use materiais PBR com base color, normal, roughness, metallic e oclusão conforme necessário. O GLTFLoader interpreta os espaços de cor do glTF. Para mechas com recorte, prefira `alphaMode: MASK` quando o visual comportar. Materiais com transparência por mistura ficam fora da passagem de sombras.
- Inclua `Idle` com respiração e pequenos ajustes naturais. `Walk` deve ser cíclico e no lugar, pois a navegação desloca o avatar. `Sit` também deve ser no lugar e alinhado ao assento do jardim, cerca de 0,63 m acima do piso da plataforma. Sem clipes correspondentes, a pose permanece neutra e, sem `Sit`, fica à frente do banco. Valide o contato dos pés, o assento e a cadência com o modelo final.
- Quando nenhum clipe anima morph targets, o módulo aceita shapes dedicados como `Blink`, `EyeBlinkLeft` e `EyeBlinkRight`. Se o GLB já contém animação facial, o controlador preserva os canais do arquivo.
- Exporte inicialmente sem Draco, KTX2 e Meshopt. Não há decodificadores para essas extensões no checkout. Comprima apenas após medir com o GLB final. Malhas, resolução de texturas, membros do esqueleto e complexidade do cabelo influenciam a memória e a taxa de quadros.

Configure em [src/main.js](src/main.js) a chamada de `createCharacter`. O módulo aceita `modelUrl`, `position` (deslocamento em metros em relação ao jogador), `rotation` (correção Euler em radianos), `height`, `scale` (multiplicador uniforme), `idleClip`, `walkClip`, `sitClip`, `animationSpeed`, `shadowQuality` (`standard`, `cast-only`, `off`), `shadowDistance` (9 m por padrão) e `visibleDistance` (sem limite por padrão). O controle por distância limita sombras e permite ocultar o modelo distante. A cena usa Three.js r180, WebGL, saída sRGB, ACES e as luzes dinâmicas do jardim. Não há mapa HDR de ambiente na cena. Os módulos GLTFLoader e BufferGeometryUtils são da mesma versão do Three.js vendorizado e usam a licença MIT em `vendor/THREE-LICENSE.txt`.

## Executar e verificar

O site é estático. Instalação, gerenciador de pacotes e compilação são dispensados. Na raiz do checkout, verifique a porta com `lsof -nP -iTCP:4341 -sTCP:LISTEN` e `ss -ltnp`. Se estiver livre, execute `python3 serve.py`. Reutilize a sessão se já for deste projeto.

Com o servidor em execução, valide as rotas e a sintaxe (Node.js só é necessário para os comandos `node --check`):

```bash
set -o pipefail
curl -fsS http://127.0.0.1:4341/ | cmp - index.html
curl -fsS http://127.0.0.1:4341/assets/characters/woman-v1.glb | cmp - assets/characters/woman-v1.glb
node --check src/character.js
node --check src/main.js
node --check src/navigation.js
git diff --check
```

No navegador com WebGL 2, abra a raiz local e entre no jardim. Confira a composição inicial em três quartos, o estado `ready` do modelo final, primeira/terceira pessoa, movimento, mapa, banco e um tamanho de tela móvel. Revise a iluminação e as sombras nos dois horários. A semelhança, a fidelidade do figurino, os detalhes de pele e cabelo e o desempenho dependem do GLB final.

## Avatar temporário anterior

Personagem estilizado inspirado na fotografia fornecida pelo usuário. A partir de uma única foto, esta versão aproxima aparência e características visíveis; não é uma reconstrução 3D idêntica nem uma digitalização do rosto.

O personagem veste moletom azul-marinho carvão, com caimento solto e capuz abaixado, calça escura e tênis claros. Cabelo castanho claro com franja lateral, sobrancelhas escuras e bigode acompanham a primeira referência. O perfil e o caimento do moletom foram refinados usando as duas fotos adicionais enviadas pelo usuário. Os calçados e as partes não visíveis do corpo continuam sendo aproximações.

## Controles

- O passeio começa em **terceira pessoa**, com o personagem visível.
- **W A S D**, setas ou direcional: caminhar; **Shift**: acelerar.
- Arraste para girar a câmera em torno do personagem.
- **Ver de frente** aproxima a câmera do rosto.
- **V** ou o botão de câmera alterna primeira e terceira pessoa.
- As interações, o mapa, o banco, a fonte e o lago continuam disponíveis.

## Referência facial

Arquivo: `assets/avatar-face.webp`.
Preparado com geração de imagens a partir da referência fotográfica fornecida pelo proprietário do projeto. O original não foi alterado. A textura é aplicada ao rosto e à frente do cabelo, sobre superfícies 3D; corpo e membros são geometria articulada.

Após a revisão do usuário, a projeção da foto passou a usar uma escala única para preservar olhos, nariz e boca. O rosto mantém uma folga positiva em relação à cabeça, impedindo que a malha oculte os olhos. A iluminação foi suavizada para não duplicar as sombras já presentes na imagem. O cabelo frontal usa os fios da referência em uma superfície arredondada, substituindo as mechas sólidas anteriores.

As laterais e a parte de trás do cabelo também recebem textura dos fios. A proporção da cabeça em relação ao corpo foi reduzida para um aspecto mais adulto. O queixo e a parte inferior do rosto têm maior projeção, usando as novas fotos de perfil como referência. As mãos incluem dedos separados e falanges, e os tênis têm solados, calcanhar e biqueira modelados.

## Referência de perfil

Arquivo: `assets/avatar-profile.webp`, gerado uma vez pela ferramenta nativa de imagens usando a selfie inicial, as duas fotos adicionais e a referência frontal já preparada. A imagem resultante tem 1254 × 1254 px e mostra um perfil para a esquerda, com luz difusa e a aparência de cabelo/bigode da primeira selfie. É uma interpretação guiada pelas fotos, não uma medição ou digitalização da pessoa.

A referência é projetada sobre as superfícies laterais curvas e as orelhas, com uma transição gradual para a referência frontal. Os dois lados reutilizam a mesma referência; assimetrias não visíveis nas fotos não podem ser reconstruídas com precisão. As fotos originais permanecem inalteradas.

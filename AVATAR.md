# Personagem do Jardim

## Estado atual

O avatar masculino é o jogador. A personagem feminina permanece parada perto da entrada e usa um avatar 3D estilizado provisório durante o carregamento e em caso de falha. A cena pode mostrar os dois em terceira pessoa. O arquivo [woman-v1.glb](assets/characters/woman-v1.glb) contém o marcador `asset.extras.jardimPlaceholder` e serve para acionar o substituto. O elemento `#garden-app` expõe o estado da personagem feminina em `data-woman-state` (`loading`, `placeholder`, `ready`, `error` ou `disposed`).

## Instalar o modelo final

Substitua `assets/characters/woman-v1.glb` pelo GLB final sem o marcador `jardimPlaceholder` e recarregue a página. Use glTF 2.0, corpo inteiro em pose neutra, eixo Y para cima e frente em +Z. Exporte de preferência um único GLB com armature, malhas com skinning e texturas embutidas. O controlador centraliza o volume horizontal, assenta a base no solo e aplica escala uniforme para 1,68 m por padrão. A altura é uma escolha de integração e pode ser ajustada.

Modele rosto, proporções, cabelo castanho longo e ondulado, pele castanha clara e olhos castanhos seguindo a prancha v1. Use top preto de gola alta e mangas curtas, calça creme de pernas largas com listras angulares em vermelho, azul, verde suavizado e carvão, e sandálias escuras. Incorpore a tatuagem floral na posição visível do antebraço e as inscrições “Pai.” e “Mãe.” nas clavículas quando a resolução permitir. Faça a revisão visual em vista frontal, lateral e de costas antes de exportar.

- Separe materiais de pele, olhos, cabelo, roupa e calçados quando útil. Grave tatuagens no mapa de cor da pele ou exporte uma camada própria devidamente alinhada. Use materiais PBR com base color, normal, roughness, metallic e oclusão conforme necessário. O GLTFLoader interpreta os espaços de cor do glTF. Para mechas com recorte, prefira `alphaMode: MASK` quando o visual comportar. Materiais com transparência por mistura ficam fora da passagem de sombras.
- Inclua `Idle` no lugar, com respiração e pequenos ajustes naturais. Na ausência desse clipe, a personagem mantém a pose neutra do arquivo. O avatar masculino tem seu próprio sistema de animação.
- Quando nenhum clipe anima morph targets, o módulo aceita shapes dedicados como `Blink`, `EyeBlinkLeft` e `EyeBlinkRight`. Se o GLB já contém animação facial, o controlador preserva os canais do arquivo.
- Exporte inicialmente sem Draco, KTX2 e Meshopt. Não há decodificadores para essas extensões no checkout. Comprima apenas após medir com o GLB final. Malhas, resolução de texturas, membros do esqueleto e complexidade do cabelo influenciam a memória e a taxa de quadros.

Edite `womanConfig` em [src/main.js](src/main.js). `modelUrl` também aceita um caminho para um glTF com seus arquivos auxiliares. `position` é uma posição absoluta no jardim, em metros. `rotation` é a correção Euler em radianos. `height` e `scale` ajustam a altura por escala uniforme. `idleClip` e `animationSpeed` controlam a animação. `visible` e `visibleDistance` controlam a exibição. `shadowQuality` aceita `standard`, `cast-only` ou `off`, e `shadowDistance` limita o alcance das sombras. `interactionRadius` configura a consulta de proximidade `isNearby`, disponível para futuras interações. A iluminação e o gerenciamento de cor usam a configuração existente do jardim (Three.js r180, WebGL, sRGB e ACES).

## Executar e verificar

O site é estático. Instalação, gerenciador de pacotes e compilação são dispensados. Na raiz do checkout, verifique a porta com `lsof -nP -iTCP:4341 -sTCP:LISTEN` e `ss -ltnp`. Se estiver livre, execute `python3 serve.py`. Reutilize a sessão se já for deste projeto.

Com o servidor em execução, valide as rotas e a sintaxe (Node.js só é necessário para os comandos `node --check`):

```bash
set -o pipefail
curl -fsS http://127.0.0.1:4341/ | cmp - index.html
curl -fsS http://127.0.0.1:4341/assets/characters/woman-v1.glb | cmp - assets/characters/woman-v1.glb
node --check src/character.js
node --check src/main.js
node --check src/player-avatar.js
git diff --check
```

No navegador com WebGL 2, abra a raiz local e entre no jardim. Confira os dois personagens juntos na entrada, o estado `ready` do modelo final, primeira/terceira pessoa, movimento, mapa, banco e um tamanho de tela móvel. Revise a iluminação e as sombras nos dois horários. A semelhança, a fidelidade do figurino, os detalhes de pele e cabelo e o desempenho dependem do GLB final.

## Avatar feminino estilizado

O substituto é construído em JavaScript com malhas 3D articuladas. O cabelo longo castanho, o cropped preto, a calça creme com listras coloridas e as sandálias seguem a prancha de referência. O rosto e a tatuagem floral do antebraço são interpretações estilizadas. A gola alta cobre as clavículas. A calça usa uma textura local gerada no navegador e a malha dobra no joelho ao caminhar e sentar.

O passeio começa em terceira pessoa. Use W A S D ou as setas para caminhar, arraste para girar a câmera e pressione V para alternar a perspectiva. Use **Ver de frente** para aproximar a câmera do rosto.

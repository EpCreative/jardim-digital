# Personagem do Jardim

## Estado atual

A referência feminina v1 é uma prancha visual. O checkout não contém o modelo 3D correspondente. O arquivo [woman-v1.glb](assets/characters/woman-v1.glb) é um GLB vazio com o marcador `asset.extras.jardimPlaceholder`. Esse marcador mantém visível o avatar feminino estilizado, identificado ao entrar. Durante o carregamento ou após uma falha, o mesmo avatar permite continuar o passeio. O elemento `#garden-app` expõe o estado em `data-character-state` (`loading`, `placeholder`, `ready`, `error` ou `disposed`).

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

## Avatar feminino estilizado

O substituto é construído em JavaScript com malhas 3D articuladas. O cabelo longo castanho, o cropped preto, a calça creme com listras coloridas e as sandálias seguem a prancha de referência. O rosto e a tatuagem floral do antebraço são interpretações estilizadas. A gola alta cobre as clavículas. A calça usa uma textura local gerada no navegador e a malha dobra no joelho ao caminhar e sentar.

O passeio começa em terceira pessoa. Use W A S D ou as setas para caminhar, arraste para girar a câmera e pressione V para alternar a perspectiva. Use **Ver de frente** para aproximar a câmera do rosto.

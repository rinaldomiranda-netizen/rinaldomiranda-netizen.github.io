# RMD Projection Studio 3.0

Projeção mapeada (projection mapping) para computador, projetor e celular. Funciona no navegador (Chrome ou Edge) e pode ser instalado como aplicativo.

- **Site:** https://rinaldomiranda-netizen.github.io/projection/
- **No computador da RMD:** ícone **RMD Projection Studio** na Área de Trabalho (liga o servidor local e o controle pelo celular).

## O que ele faz

| Recurso | Como usar |
|---|---|
| Importar imagem e vídeo | **＋ Adicionar mídia**, **Escolher imagem ou vídeo** ou arrastar o arquivo para a área central. Aceita JPG, PNG, WEBP, GIF, SVG, AVIF, MP4 (H.264), WebM e os demais formatos que o navegador abre. Arquivo inválido mostra o motivo e não trava o editor. |
| Biblioteca de mídia | Aba **Mídia**: os arquivos ficam guardados no próprio aparelho (IndexedDB) e voltam quando o projeto é aberto de novo. Usar, trocar e remover. |
| Várias superfícies | **＋ Superfície**. Cada uma tem nome, mídia ou padrão de teste, opacidade, brilho, recorte, malha, mistura de bordas, projetor de destino e pode ser ocultada, duplicada, reordenada e excluída. |
| Corner pin (perspectiva real) | Ferramenta **Cantos**: os 4 cantos são independentes e a imagem é deformada por homografia (perspectiva de verdade, não só “esticar”). |
| Malha de deformação | Ferramenta **Malha**: 1 a 12 colunas e linhas de pontos para deformar partes da imagem (objetos curvos). **Restaurar malha** volta ao normal. |
| Recorte (máscara) | **Recorte** (retângulo) e **Polígono**: desenha a área visível dentro da superfície, edita os pontos, inverte e suaviza a borda. |
| Mistura de bordas | Esquerda, direita, cima e baixo + curva (gama): escurece suavemente a área em comum entre dois projetores (edge blending). |
| Vários projetores | Aba **Projeto › Projetores (saídas)**: cada projetor mostra uma parte da área de trabalho. **＋** cria o próximo projetor à direita com 15% de sobreposição. Cada um abre em `output.html?saida=N`. |
| Saída do projetor | **▣ Abrir saída**: arraste a janela para o projetor e toque em **Tela cheia** (ou duplo clique / tecla F). Sem menus na projeção (os botões somem sozinhos). Teclas: F tela cheia, B tela preta, I identificar. |
| Calibração | Grade (cantos numerados, centro e círculo para conferir a proporção), barras de cores com escala de cinza, tela branca, tela preta e identificação das superfícies — vão direto para o projetor. |
| Prévia no ambiente | Foto da parede + 4 cantos com perspectiva real, opacidade, luminosidade e modo “luz sobre a parede”. A foto e os cantos ficam lembrados. |
| Projetos | Salvamento automático no aparelho. Aba **Projeto**: novo, abrir, duplicar, renomear, excluir. Exportar configuração (`.rmdproj.json`) ou **pacote com as mídias** (`.rmdpack.json`) para levar a outro computador. Importa também projetos da versão 2. |
| Controle pelo celular | Abrindo pelo ícone do computador, a aba **Projeto** mostra um QR Code. O celular (mesmo Wi-Fi, sem internet) controla: tela preta, padrões, identificar, superfícies (mostrar/ocultar, opacidade, mídia, tocar/pausar vídeo), ajuste fino dos cantos com setas, mover a superfície, desfazer e abrir projetos. |
| Desfazer / refazer | Ctrl+Z / Ctrl+Y (até 80 passos). |

## Usar só com celular ou tablet (sem computador)

1. **Instalar:** no celular/tablet, abra https://rinaldomiranda-netizen.github.io/projection/ no Chrome › menu ⋮ › **Instalar aplicativo**. Aparece o ícone **RMD Projection** na tela inicial. Depois de aberto uma vez com internet, ele funciona **sem internet** no local do evento.
2. **Preparar em casa:** adicione as imagens e vídeos e monte as superfícies. Tudo fica guardado no próprio aparelho.
3. **Ligar ao projetor:** cabo **USB-C → HDMI** (o celular precisa ter saída de vídeo) ou **espelhamento sem fio** (Transmitir/Smart View/Chromecast). O projetor mostra a tela do aparelho.
4. **Projetar:** toque em **⛶ Projetar daqui**. A tela fica cheia, deitada, só com a imagem, e não apaga sozinha.
5. **Ajustar na parede:** toque e segure (ou toque com 2 dedos) para abrir o menu › **Ajustar cantos na parede**. Arraste os números 1-4 até os cantos do objeto real. Você vê o resultado direto na parede. Também tem malha, próxima superfície, grade, tela preta e tocar/pausar vídeo.
6. **Voltar ao editor:** menu › **Voltar ao editor**.

Dicas: use a resolução do projeto igual à do projetor (aba Projeto), deixe o aparelho na tomada e, no espelhamento sem fio, prefira o cabo para vídeos (o sem fio pode atrasar).

## Instalação

**Windows (computador da RMD):** pasta `Desktop\ALFA\modules\projection-studio`. O arquivo `RMD Projection Studio.bat` cria o ícone na Área de Trabalho e abre o editor. Precisa do Python 3 (já instalado no computador). Na primeira vez o Windows pode perguntar sobre o Firewall: permita em **redes privadas** para o celular conseguir conectar. Com internet, ele baixa sozinho a versão nova do site.

**Qualquer computador:** abra o site no Chrome ou Edge e use **Instalar o RMD Projection Studio** (aba Projeto) ou o ícone de instalar na barra de endereço.

**Android:** abra o site no Chrome › menu ⋮ › **Instalar aplicativo**. Para usar como controle remoto, leia o QR Code mostrado no computador.

## Arquivos

- `index.html` + `editor.js` — editor.
- `engine.js` — motor compartilhado: banco local, geometria (homografia, malha, recorte) e renderização WebGL.
- `output.html` — saída do projetor (`?saida=2` para o segundo projetor).
- `environment.html` — prévia no ambiente.
- `remoto.html` — controle pelo celular.
- `servidor/` — servidor local em Python (sem instalar nada): serve o aplicativo, liga o celular por Server-Sent Events + HTTP na rede local e atualiza os arquivos pelo site.
- `testes/teste_aceitacao.py` — teste automático no Chrome (Playwright) com todos os itens da lista de aceitação; resultado em `testes/resultado.json` e capturas em `testes/fotos/`.
- `qrcode.js` — gerador de QR Code (Kazuhiko Arase, licença MIT).

## Formatos e limites

- Vídeo: prefira **MP4 (H.264)** ou **WebM**. HEVC/H.265 e alguns MOV não abrem no Chrome/Edge do Windows sem extensão.
- As mídias ficam no navegador/aparelho onde foram adicionadas. Para outro computador, use **Exportar com as mídias**.
- Arquivos muito grandes (vídeos de vários GB) dependem do espaço livre que o navegador permite.
- O controle pelo celular só funciona abrindo pelo ícone do computador (servidor local). Pelo site na internet ele não liga, porque o navegador não deixa uma página da internet falar com a rede de casa.
- A prévia no ambiente é uma simulação visual; não mede lente, distância nem brilho real do projetor.
- O som do vídeo sai na janela do projetor (o editor fica mudo). Se o navegador bloquear o som, toque em **🔈 Ativar som** na janela do projetor.

## Solução de problemas

- **Botão não abre a janela do projetor:** o navegador bloqueou pop-up. Clique no ícone de bloqueio na barra de endereço e permita para o site.
- **Projetor mostra a versão antiga:** feche e abra de novo com internet (o aplicativo sempre busca a versão nova primeiro).
- **Celular não conecta:** confira o mesmo Wi-Fi, permita o Python no Firewall (redes privadas) e use o endereço mostrado na aba Projeto.
- **Imagem desalinhada:** use a Grade de calibração e ajuste os cantos; o círculo da grade deve aparecer redondo.

## Histórico de versões

- **3.2.2 (23/12/2026)** — ícone próprio novo (projetor projetando numa tela mapeada), também em versão para Android e iPhone.
- **3.2.1 (23/12/2026)** — fotos do celular: reduz fotos enormes para até 4096 px, corrige a rotação da câmera, abre fotos que o navegador recusava, avisa sobre fotos HEIC e mostra na tela qualquer erro ao adicionar mídia.
- **3.2.0 (23/12/2026)** — no celular: a imagem ocupa a tela e as ferramentas ficam num menu embaixo (Mídia, Ferramentas, Superfícies, Projetor, Projeto) que abre as opções em pastas; correção para guardar fotos da galeria do Android; pontos maiores na prévia no ambiente.
- **3.1.0 (23/12/2026)** — modo **Projetar daqui** para usar só o celular/tablet ligado ao projetor: tela cheia deitada, tela sempre acesa, menu por toque longo, ajuste dos cantos e da malha na própria projeção; layout compacto para celular deitado; pontos de toque maiores.
- **3.0.0 (23/12/2026)** — várias superfícies, corner pin com perspectiva real, malha de deformação, recortes editáveis, mistura de bordas, vários projetores, biblioteca de mídia guardada no aparelho, gerenciador de projetos, pacote com mídias, padrões de calibração completos, prévia no ambiente com perspectiva real, controle pelo celular (servidor local), ícone no computador e teste automático no Chrome.
- **2.x (14/12/2026)** — editor com uma máscara poligonal, saída em segunda janela e prévia no ambiente.

Referência de estudo: projetos públicos de projection mapping (ex.: SurfaceMap). Implementação própria, sem código copiado.

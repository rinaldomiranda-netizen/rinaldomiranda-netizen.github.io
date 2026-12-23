# RMD Projection Studio — o que está pronto e o que falta

Atualizado em 23/12/2026 (versão 3.0.0). Resultado detalhado dos testes: `testes/resultado.json`.

## Diagnóstico do estado inicial (versão 2, 14/12/2026)

- Os botões pararam de responder por causa de um erro de sintaxe no JavaScript, que travava a página inteira. Ele foi corrigido no próprio dia 14/12 (commit 33cd9fc).
- Testado no Chrome em 23/12, a versão 2 já abria o seletor de arquivo, a saída e a prévia. Faltavam: perspectiva real, várias superfícies, malha, vários projetores, controle pelo celular, mídia guardada (ao recarregar, perdia tudo) e ícone no computador.

## Pronto e testado automaticamente no Chrome (42 de 42 itens aprovados)

Abrir sem erro · importar imagem · importar vídeo MP4 e reproduzir · pausar e retomar · arrastar e soltar (WebM) · arquivo inválido mostra erro sem travar · substituir mídia · escala e enquadramento · remover mídia · cantos com perspectiva real · desfazer e refazer · nova superfície · recorte retangular · inverter recorte · recorte poligonal · editar pontos do recorte · malha de deformação · restaurar malha · opacidade · ocultar superfície · abrir a saída e enviar a imagem · indicador de projetor conectado · tela preta · padrões de calibração (barras, branca, grade) · fechar e reabrir a saída · prévia no ambiente com foto e cantos · salvar e abrir de novo com a mídia · exportar configuração · exportar pacote com mídias · importar projeto e pacote · arquivo de projeto errado mostra erro · duplicar e excluir projetos · tela cheia · editor no celular (toque) · celular conecta pelo servidor local · celular liga/desliga a tela preta · celular ajusta os cantos · celular muda a opacidade · nenhum erro de JavaScript.

## Usar só com celular/tablet (3.1.0)

Modo **Projetar daqui**: tela cheia deitada, tela sempre acesa, menu por toque longo, ajuste dos cantos e da malha na própria projeção. Testado com tela de celular simulada (42 de 42 itens aprovados). Falta testar com o seu celular e o cabo/espelhamento de verdade.

## Pronto, mas depende de teste com o equipamento real

- Segunda tela / projetor físico (a janela de saída foi testada no navegador; arrastar para o projetor e a tela cheia dependem do Windows reconhecer o projetor).
- Dois ou mais projetores com mistura de bordas: o cálculo foi feito e aparece na saída, mas o ajuste fino só se confirma com dois projetores reais.
- Celular Android real na mesma rede Wi-Fi. O teste foi feito com tela de celular simulada no Chrome, e o Firewall do Windows precisa permitir o Python em redes privadas.
- Instalação como aplicativo (PWA) no Android e no Windows: manifesto, ícones e cache estão prontos; a instalação em si é feita pelo navegador do aparelho.
- Som do vídeo na janela do projetor: o navegador pode pedir um toque em “Ativar som”.

## Ainda não feito

- **Aplicativo Android nativo (APK em Kotlin):** não foi construído. O celular funciona pelo navegador, como aplicativo instalado (PWA), na tela de controle `remoto.html`. A transferência proíbe um APK que não tenha sido testado de verdade.
- **Comunicação:** a ligação celular ↔ computador usa Server-Sent Events + HTTP pela rede local, e não WebSocket. Assim funciona só com o Python que já vem no computador, sem instalar nada, e se reconecta sozinha. Se for preciso, dá para trocar por WebSocket no futuro.
- **Descoberta automática do computador:** o celular entra pelo QR Code ou pelo endereço mostrado na aba Projeto.
- **Malha curva suave:** a malha deforma por interpolação bilinear. A interpolação bicúbica, mais suave em objetos muito curvos, fica para uma próxima versão.
- **Ajuste por câmera** (calibração automática filmando a parede) não está no escopo atual.

# RMD Projection Studio

Aplicação web instalável (PWA) para edição de máscaras de projeção.

## Interface e ferramentas
- Editor redesenhado em painel de trabalho com ferramentas laterais, área de cena e inspetor de propriedades.
- Importação de imagens e vídeos por seletor ou arrastar e soltar.
- Ferramentas de seleção, retângulo e polígono.
- Ajuste dos pontos da máscara, desfazer/refazer e restauração da forma.
- Controle de opacidade, escala, enquadramento, volume e suavização da borda.
- Padrões de calibração: grade, barras de cores e tela preta.
- Prévia de ambiente em janela separada: carregue uma foto do local, ajuste quatro cantos em perspectiva, opacidade, luminosidade e escala; exporte uma captura da simulação.
- Exportação e importação das configurações do projeto em JSON.
- Atalhos de teclado e layout adaptável para tablet e computador.

## Saída independente
Abra **Abrir saída**, mova a janela `output.html` para a segunda tela/projetor e coloque-a em tela cheia. O editor e a saída se comunicam em tempo real pelo BroadcastChannel do navegador. O navegador pode bloquear pop-ups; permita pop-ups para este site se necessário.

## Instalação
Abra `/projection/` em Chrome ou Edge. No Android, use o menu do navegador e escolha **Instalar aplicativo** ou **Adicionar à tela inicial**.

## Prévia no ambiente
Use **Prévia no ambiente** no computador, envie uma foto da parede ou do local, e arraste os quatro pontos para encaixar a projeção na superfície. A ferramenta é uma simulação visual aproximada; não mede distância, brilho real, lente ou geometria física do projetor.

## Limitações atuais
- Esta versão usa uma máscara poligonal para recortar a mídia; o mapeamento de perspectiva por quatro cantos (corner-pin), malha de deformação, múltiplas superfícies independentes e mistura entre projetores ainda não estão implementados.
- A saída em segunda janela depende de o navegador permitir pop-ups e de o sistema operacional reconhecer o projetor como segunda tela.
- Para melhor compatibilidade de vídeo, prefira MP4 (H.264) ou WebM.
- Os arquivos de mídia permanecem no aparelho; o arquivo de projeto exporta configurações, não incorpora a mídia.
- O processamento é local no navegador; não existe envio de mídia para servidor.

## Referência de pesquisa
A organização das ferramentas e os recursos de saída independente foram planejados após estudar projetos públicos de projection mapping, incluindo SurfaceMap. Este projeto tem implementação própria; não incorpora código ou ativos do repositório de referência.

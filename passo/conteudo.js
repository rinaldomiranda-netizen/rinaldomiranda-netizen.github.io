/* Passo a Passo (RMD): tarefas, imprevistos, rotinas prontas e frases.
   passo: [id, frase, dica curta, cena]. imprevisto: [situação, cena, [[opção, resposta, boa?]]] */
const TAREFAS = {
  dentes: { nome: 'Escovar os dentes', passos: [
    ['d1', 'Pegue a escova', 'Escova', 'escova'],
    ['d2', 'Ponha um pouco de pasta', 'Pasta', 'pasta'],
    ['d3', 'Escove todos os dentes', 'Escovar', 'escovar'],
    ['d4', 'Cuspa a espuma na pia', 'Cuspir', 'cuspir'],
    ['d5', 'Lave a escova', 'Lavar', 'lavar'],
    ['d6', 'Guarde a escova', 'Guardar', 'guardar']],
    imp: [['A pasta de dente acabou.', 'pasta', [
      ['Avisar alguém da casa', 'Boa. Assim a pessoa pode comprar outra.', 1],
      ['Escovar só com água hoje', 'Pode ser. Hoje a água ajuda, e depois você avisa que acabou.', 1],
      ['Não escovar', 'Melhor escovar só com água do que não escovar.', 0]]]] },
  banho: { nome: 'Tomar banho', passos: [
    ['b1', 'Separe a toalha e a roupa limpa', 'Toalha e roupa', 'separar'],
    ['b2', 'Ponha a roupa usada no cesto', 'Cesto', 'cesto'],
    ['b3', 'Abra o chuveiro e teste a água com a mão', 'Testar a água', 'chuveiro'],
    ['b4', 'Passe o sabonete no corpo', 'Sabonete', 'sabonete'],
    ['b5', 'Tire todo o sabão com água', 'Tirar o sabão', 'enxaguar'],
    ['b6', 'Feche o chuveiro e use a toalha', 'Toalha', 'toalha'],
    ['b7', 'Vista a roupa limpa', 'Roupa limpa', 'vestido']],
    imp: [['A água ficou muito quente.', 'chuveiro', [
      ['Sair de perto da água e chamar ajuda', 'Isso. Primeiro saia da água, depois chame.', 1],
      ['Ficar debaixo da água', 'A água quente pode machucar. Saia de perto e chame ajuda.', 0]]],
      ['Acabou a luz no meio do banho.', 'escuro', [
      ['Ficar parado e chamar alguém', 'Isso. Parado você não escorrega.', 1],
      ['Sair correndo', 'O chão molhado escorrega. Fique parado e chame alguém.', 0]]]] },
  mochila: { nome: 'Arrumar a mochila', passos: [
    ['m1', 'Veja o que você vai fazer amanhã', 'Amanhã', 'agenda'],
    ['m2', 'Guarde os cadernos', 'Cadernos', 'cadernos'],
    ['m3', 'Guarde o estojo', 'Estojo', 'estojo'],
    ['m4', 'Ponha a garrafa de água', 'Água', 'garrafa'],
    ['m5', 'Feche o zíper', 'Zíper', 'ziper'],
    ['m6', 'Deixe a mochila perto da porta', 'Porta', 'porta']],
    imp: [['Você não achou o caderno.', 'cadernos', [
      ['Procurar onde você usou por último', 'Boa. Muitas vezes ele está lá.', 1],
      ['Pedir ajuda para procurar', 'Boa. Duas pessoas acham mais rápido.', 1],
      ['Ir sem avisar ninguém', 'Melhor avisar. Assim alguém pode ajudar.', 0]]]] },
  fila: { nome: 'Esperar na fila', passos: [
    ['f1', 'Procure o fim da fila', 'Fim da fila', 'fimfila'],
    ['f2', 'Fique atrás da última pessoa', 'Atrás', 'atras'],
    ['f3', 'Deixe um espaço para a pessoa da frente', 'Espaço', 'espaco'],
    ['f4', 'Ande quando a fila andar', 'Andar', 'andar'],
    ['f5', 'Na sua vez, diga o que você quer', 'Minha vez', 'suavez']],
    imp: [['A fila parou e está demorando.', 'espaco', [
      ['Respirar devagar e esperar', 'Boa. A fila vai andar.', 1],
      ['Dizer que preciso de uma pausa', 'Boa. Você pode sair um pouco e voltar depois.', 1],
      ['Passar na frente dos outros', 'As outras pessoas também estão esperando. Respire e fique no seu lugar.', 0]]],
      ['Uma pessoa entrou na sua frente.', 'atras', [
      ['Dizer: com licença, eu estava aqui', 'Boa. Fale com calma.', 1],
      ['Avisar quem trabalha no lugar', 'Boa. Essa pessoa pode resolver.', 1],
      ['Empurrar', 'Empurrar machuca. Fale ou chame quem trabalha no lugar.', 0]]]] },
  compra: { nome: 'Fazer uma compra', passos: [
    ['c1', 'Pegue o que você quer comprar', 'Pegar', 'pegar'],
    ['c2', 'Veja o preço', 'Preço', 'preco'],
    ['c3', 'Vá até o caixa', 'Caixa', 'caixa'],
    ['c4', 'Entregue o produto', 'Entregar', 'entregar'],
    ['c5', 'Pague', 'Pagar', 'pagar'],
    ['c6', 'Guarde o troco e a nota', 'Troco e nota', 'troco']],
    imp: [['O produto que você queria acabou.', 'vazia', [
      ['Perguntar se tem mais', 'Boa. Quem trabalha na loja sabe responder.', 1],
      ['Escolher outro produto', 'Boa. Mudar de plano também resolve.', 1],
      ['Gritar na loja', 'É chato quando acaba. Respire e pergunte se tem mais.', 0]]],
      ['O dinheiro não deu.', 'pagar', [
      ['Devolver o produto', 'Boa. Isso acontece com todo mundo.', 1],
      ['Escolher um mais barato', 'Boa. Veja o preço antes de voltar ao caixa.', 1],
      ['Levar sem pagar', 'Só pode levar depois de pagar. Você pode devolver o produto.', 0]]]] },
  ajuda: { nome: 'Pedir ajuda', passos: [
    ['a1', 'Pare e respire', 'Respirar', 'respirar'],
    ['a2', 'Procure alguém da família ou que trabalha no lugar', 'Procurar', 'procurar'],
    ['a3', 'Chegue perto e diga: com licença', 'Com licença', 'licenca'],
    ['a4', 'Diga: preciso de ajuda', 'Preciso de ajuda', 'preciso'],
    ['a5', 'Conte o que aconteceu', 'Contar', 'contar'],
    ['a6', 'Diga: obrigado', 'Obrigado', 'obrigado']],
    imp: [['A pessoa não ouviu você.', 'licenca', [
      ['Falar de novo, um pouco mais alto', 'Boa. Às vezes o lugar tem barulho.', 1],
      ['Mostrar a frase no celular', 'Boa. O botão Pausa e ajuda fala por você.', 1],
      ['Desistir', 'Tente mais uma vez ou procure outra pessoa que trabalha no lugar.', 0]]],
      ['Você se perdeu de quem estava com você.', 'procurar', [
      ['Ficar no lugar e falar com quem trabalha ali', 'Isso. Parado fica mais fácil achar você.', 1],
      ['Sair do lugar com uma pessoa desconhecida', 'Não saia com quem você não conhece. Fique no lugar e fale com quem trabalha ali.', 0]]]] },
};
const ORDEM = ['dentes', 'banho', 'mochila', 'fila', 'compra', 'ajuda'];
const FRASES = ['Preciso de uma pausa', 'Preciso de ajuda', 'Não entendi', 'Está muito barulhento', 'Quero água', 'Quero ir ao banheiro', 'Estou com dor', 'Quero parar'];
/* rotina pronta: [nome, hora, figura, tarefa, minutos, dias] */
const SEMANA = [1, 2, 3, 4, 5];
const ROTINAS = {
  crianca: [['Acordar', '06:30', 'sol'], ['Escovar os dentes', '06:45', '', 'dentes'], ['Café da manhã', '07:00', 'cafe'], ['Ir para a escola', '07:30', 'escola', '', 0, SEMANA], ['Almoço', '12:30', 'prato'], ['Descansar', '13:30', 'sofa', '', 40], ['Lição de casa', '15:00', 'livro', '', 30, SEMANA], ['Brincar', '16:00', 'bola', '', 45], ['Tomar banho', '18:00', '', 'banho'], ['Jantar', '19:00', 'prato'], ['Arrumar a mochila', '19:45', '', 'mochila', 0, [0, 1, 2, 3, 4]], ['Dormir', '20:30', 'lua']],
  adulto: [['Acordar', '07:00', 'sol'], ['Tomar banho', '07:15', '', 'banho'], ['Café da manhã', '07:45', 'cafe'], ['Escovar os dentes', '08:15', '', 'dentes'], ['Estudar ou trabalhar', '09:00', 'livro', '', 45, SEMANA], ['Pausa', '10:30', 'sofa', '', 15], ['Almoço', '12:00', 'prato'], ['Cuidar da casa', '14:00', 'casa', '', 30], ['Tempo livre', '16:00', 'musica', '', 60], ['Jantar', '19:00', 'prato'], ['Dormir', '22:00', 'lua']],
  vazia: [],
};
const FIGS = ['sol', 'cafe', 'escola', 'prato', 'sofa', 'livro', 'bola', 'lua', 'casa', 'musica', 'onibus', 'coracao'];
const NOMEFIG = { sol: 'Sol', cafe: 'Xícara', escola: 'Escola', prato: 'Prato', sofa: 'Sofá', livro: 'Livro', bola: 'Bola', lua: 'Lua', casa: 'Casa', musica: 'Música', onibus: 'Ônibus', coracao: 'Coração' };
const DITOS = { primeiro: 'O que vem primeiro?', agora: 'O que vem agora?', borda: 'Olhe a figura com a borda amarela', ensaio: 'Ensaio pronto', fim: 'Você terminou', livre: 'Agora é tempo livre', tudo: 'Você fez tudo de hoje', cinco: 'Daqui a cinco minutos', acabou: 'O tempo acabou', puxe: 'Puxe o ar', solte: 'Solte o ar', faria: 'O que você faria?', voz: 'Voz ligada' };
if (typeof module !== 'undefined') module.exports = { TAREFAS, ORDEM, FRASES, ROTINAS, DITOS };

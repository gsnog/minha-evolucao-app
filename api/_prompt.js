// Pedido de POSE para a IA. O próprio app desenha o boneco a partir desse JSON,
// então o estilo fica igual em todos os cards e os músculos caem no lugar certo.

export const MUS = ['Peito', 'Costas', 'Ombros', 'Bíceps', 'Tríceps', 'Antebraço', 'Abdômen', 'Quadríceps', 'Posterior', 'Glúteos', 'Panturrilha', 'Corpo inteiro'];
export const MUSCULOS = ['peitoral', 'dorsal', 'trapezio', 'lombar', 'abdomen', 'obliquos', 'deltoide', 'deltoide_anterior', 'deltoide_posterior', 'biceps', 'triceps', 'antebraco', 'gluteos', 'quadriceps', 'posterior_coxa', 'adutores', 'panturrilha'];
export const EQUIP = ['banco', 'assento', 'encosto', 'apoio', 'maquina', 'cabo', 'barra', 'barra_fixa', 'anilha', 'halter', 'kettlebell'];

const EX1 = { musculo: 'Quadríceps', peito_para: 'direita',
  pose: { cabeca: [116, 63], ombro: [109, 84], cotovelo: [92, 102], mao: [100, 86], quadril: [78, 128], joelho: [118, 134], tornozelo: [104, 182], pe: [119, 184] },
  equipamentos: [{ tipo: 'anilha', pontos: [[97, 84]] }],
  musculos: { primarios: ['quadriceps', 'gluteos'], secundarios: ['posterior_coxa', 'lombar'] } };

const EX2 = { musculo: 'Peito', peito_para: 'cima',
  pose: { cabeca: [44, 146], ombro: [64, 150], cotovelo: [64, 122], mao: [64, 97], quadril: [118, 150], joelho: [152, 140], tornozelo: [160, 180], pe: [174, 184] },
  equipamentos: [{ tipo: 'banco', pontos: [[34, 160], [132, 160]] }, { tipo: 'anilha', pontos: [[64, 93]] }],
  musculos: { primarios: ['peitoral'], secundarios: ['triceps', 'deltoide_anterior'] } };

const EX3 = { musculo: 'Costas', peito_para: 'direita',
  pose: { cabeca: [86, 67], ombro: [83, 89], cotovelo: [76, 114], mao: [100, 94], quadril: [92, 142], joelho: [130, 140], tornozelo: [131, 178], pe: [145, 183] },
  equipamentos: [
    { tipo: 'maquina', pontos: [[58, 186], [58, 14], [100, 14]] },
    { tipo: 'cabo', pontos: [[96, 18], [98, 92]] },
    { tipo: 'barra', pontos: [[86, 93], [114, 93]] },
    { tipo: 'assento', pontos: [[70, 150], [114, 150]] },
    { tipo: 'apoio', pontos: [[122, 130], [140, 130]] }],
  musculos: { primarios: ['dorsal'], secundarios: ['biceps', 'deltoide_posterior', 'trapezio'] } };

export const posePrompt = name => `Você descreve a POSE de um exercício de academia para um programa que desenha um boneco visto de PERFIL.
Exercício: "${name}"

Regras:
- Tela 200x200, origem no canto superior esquerdo, y cresce para baixo. Chão em y=186.
- Mostre o instante mais característico do movimento (ex.: puxada = barra junto ao peito; supino = braços estendidos para cima; agachamento = posição de fundo; rosca = antebraço dobrado para cima; remada curvada = tronco inclinado para a frente com a barra perto do abdômen).
- Proporções aproximadas: cabeça→ombro 22, ombro→quadril 54, ombro→cotovelo 28, cotovelo→mão 25, quadril→joelho 40, joelho→tornozelo 38, pé 14. Pés no chão (y 180-186) quando estiver em pé ou sentado com os pés apoiados.
- "peito_para": para onde o PEITO está virado (direita, esquerda, cima ou baixo).
- Campos com "2" (cotovelo2, mao2, joelho2, tornozelo2, pe2) são o braço/perna do outro lado; use só se estiverem numa posição diferente.
- Equipamentos de perfil: barra com anilhas vista de lado = "anilha" com 1 ponto (onde as mãos seguram ou onde apoia nas costas); halter = "halter" com 1 ponto (na mão); banco/assento = 2 pontos da superfície (o programa desenha os pés até o chão); cabo = 2 pontos (polia → mão); barra de puxada/barra fixa = 2 pontos; maquina = vários pontos formando a estrutura; apoio/encosto = 2 pontos.
- "musculos": use SOMENTE nomes desta lista: ${MUSCULOS.join(', ')}.
- "musculo": exatamente um destes: ${MUS.join(', ')}.

Responda SOMENTE com o JSON, sem texto antes ou depois.

Exemplo — Agachamento livre:
${JSON.stringify(EX1)}

Exemplo — Supino reto:
${JSON.stringify(EX2)}

Exemplo — Puxada alta:
${JSON.stringify(EX3)}

Agora o JSON para "${name}":`;

// Confere se a resposta é um JSON de pose utilizável.
export function parsePose(text) {
  const s = String(text || '');
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  let j; try { j = JSON.parse(s.slice(a, b + 1)); } catch { return null; }
  const p = j && j.pose;
  const ok = k => Array.isArray(p?.[k]) && p[k].length === 2 && p[k].every(n => typeof n === 'number' && isFinite(n));
  if (!['cabeca', 'ombro', 'cotovelo', 'mao', 'quadril', 'joelho', 'tornozelo'].every(ok)) return null;
  return j;
}

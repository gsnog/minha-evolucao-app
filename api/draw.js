// POST /api/draw  { name }  →  { text }
// Desenha o exercício com IA (Groq/Llama primeiro, depois Gemini como reserva). Só para usuários logados.
import { firebaseConfig } from './_firebase.js';
import { runChain } from './_ai.js';

export const config = { maxDuration: 60 };

const MUS = ['Peito', 'Costas', 'Ombros', 'Bíceps', 'Tríceps', 'Antebraço', 'Abdômen', 'Quadríceps', 'Posterior', 'Glúteos', 'Panturrilha', 'Corpo inteiro'];
const BODY = '#9eaaa7', PRI = '#f07f62', SEC = '#f6b9a3', EQ = '#4d5a57', FLOOR = '#c3ccc9';

const prompt = name => `Você é um ilustrador de fitness. Desenhe o exercício de academia "${name}" como uma SILHUETA ANATÔMICA estilizada, na vista (geralmente de perfil) que melhor mostra o movimento, no instante mais característico da execução.

Regras do SVG:
- Comece com <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">. Sem width/height, sem texto, sem fundo, sem gradientes, sem <defs>, sem <style>, sem atributos style/class/id, sem scripts. Use apenas g, path, circle, ellipse, rect, line, polyline, polygon.
- Corpo: manequim com proporções humanas reais, todo na cor ${BODY}. Cabeça: circle r≈11. Tronco: path preenchido com forma de peito, cintura e quadril. Braços e pernas: paths com fill="none", stroke-linecap="round", stroke-linejoin="round", com espessuras braço 11, antebraço 9, coxa 17, canela 12, pés 8. Articulações (ombro, cotovelo, quadril, joelho, tornozelo) em ângulos coerentes com a biomecânica do exercício.
- Músculos: sobreponha formas (ellipse ou path) exatamente sobre os músculos principais trabalhados na cor ${PRI} e sobre os secundários na cor ${SEC}, em posição anatômica correta.
- Equipamento (barra com anilhas, halteres, banco, máquina, polia/cabo, etc.) em ${EQ}, simples e legível; as mãos tocam o equipamento. Chão: linha ${FLOOR} stroke-width 3 em y≈186 quando fizer sentido.
- A figura ocupa ~80% da altura, centralizada, sem cortar nada.
- Se o texto entre aspas não for um exercício de academia, desenhe apenas o manequim em pé.

Responda EXATAMENTE neste formato, sem mais nada:
MUSCULO: <exatamente um destes: ${MUS.join(', ')}>
<svg ...>...</svg>`;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });

  const fb = firebaseConfig();
  if (!fb.apiKey) return res.status(500).json({ error: 'config', detail: 'FIREBASE_CONFIG não encontrada no Vercel' });
  if (!process.env.GROQ_API_KEY && !process.env.GEMINI_API_KEY) return res.status(500).json({ error: 'config', detail: 'nenhuma chave de IA (GROQ_API_KEY ou GEMINI_API_KEY) no Vercel' });

  // 1) Só usuários logados podem gastar a cota da IA (confere o token no Firebase)
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return res.status(401).json({ error: 'auth' });
  const who = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(fb.apiKey)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: auth.slice(7) })
  });
  const whoJ = who.ok ? await who.json().catch(() => ({})) : {};
  if (!whoJ.users || !whoJ.users.length) return res.status(401).json({ error: 'auth', detail: 'login não confirmado pelo Firebase' });

  // 2) Nome do exercício
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  const name = String(body?.name || '').replace(/["\n\r]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!name) return res.status(400).json({ error: 'name' });

  // 3) IA com reservas: aceita a primeira resposta que traga um <svg> completo
  const out = await runChain(prompt(name), t => /<svg[\s\S]*<\/svg>/i.test(t), 50000);
  if (out.text) return res.status(200).json({ text: out.text, model: out.model });
  return res.status(out.status).json({ error: out.status === 429 ? 'limit' : 'ai', detail: out.detail });
}

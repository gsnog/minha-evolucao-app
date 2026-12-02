// POST /api/draw  { name }  →  { text }
// Pede à IA a POSE do exercício (JSON); o app desenha o boneco. Só para usuários logados.
// Ordem: Claude (se houver ANTHROPIC_API_KEY) → Groq → Gemini.
import { firebaseConfig } from './_firebase.js';
import { runChain } from './_ai.js';
import { posePrompt, parsePose } from './_prompt.js';

export const config = { maxDuration: 60 };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });

  const fb = firebaseConfig();
  if (!fb.apiKey) return res.status(500).json({ error: 'config', detail: 'FIREBASE_CONFIG não encontrada no Vercel' });
  if (!process.env.ANTHROPIC_API_KEY && !process.env.GROQ_API_KEY && !process.env.GEMINI_API_KEY) return res.status(500).json({ error: 'config', detail: 'nenhuma chave de IA no Vercel' });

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

  // 3) IA com reservas: aceita a primeira resposta com uma pose válida
  const out = await runChain(posePrompt(name), t => !!parsePose(t), 50000, { json: true });
  if (out.text) return res.status(200).json({ pose: parsePose(out.text), model: out.model });
  return res.status(out.status).json({ error: out.status === 429 ? 'limit' : 'ai', detail: out.detail });
}

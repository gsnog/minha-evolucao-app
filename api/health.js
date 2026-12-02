// GET /api/health → diagnóstico rápido da configuração (não mostra nenhuma chave).
import { firebaseConfig } from './_firebase.js';
import { chain, runChain, groqModels } from './_ai.js';

export const config = { maxDuration: 60 };

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const fb = firebaseConfig();
  const out = {
    firebase_config: fb.apiKey && fb.projectId ? 'ok (' + fb.projectId + ')' : 'FALTANDO',
    anthropic_api_key: process.env.ANTHROPIC_API_KEY ? 'ok' : 'não configurada (opcional)',
    groq_api_key: process.env.GROQ_API_KEY ? 'ok' : 'FALTANDO',
    gemini_api_key: process.env.GEMINI_API_KEY ? 'ok' : 'não configurada (opcional)',
    ordem_dos_modelos: chain().map(c => c.id),
    teste: {}
  };
  out.modelos_groq_da_sua_conta = (await groqModels()) || 'não consegui listar';
  // testa cada modelo com uma pergunta curtinha
  for (const c of chain()) {
    const save = process.env.AI_CHAIN;
    process.env.AI_CHAIN = c.id;
    const r = await runChain('Responda só: ok', t => !!t, 20000);
    process.env.AI_CHAIN = save === undefined ? '' : save;
    if (save === undefined) delete process.env.AI_CHAIN;
    out.teste[c.id] = r.text ? 'ok' : 'erro: ' + r.detail;
  }
  res.status(200).json(out);
}

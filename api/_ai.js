// Cadeia de modelos de IA com reservas (fallbacks).
// Ordem padrão: Claude Sonnet (só se houver ANTHROPIC_API_KEY) → Groq GPT-OSS 120B → Groq Llama 3.3 70B
//               → Gemini Flash → Groq GPT-OSS 20B → Gemini Flash-Lite → Groq Llama 3.1 8B.
// Modelos do Groq que a sua conta não pode usar são pulados automaticamente.
// Para mudar, crie no Vercel a variável AI_CHAIN, ex.: "groq:llama-3.3-70b-versatile,gemini:gemini-3.5-flash"
// Provedores sem chave configurada são pulados.

const DEFAULT_CHAIN = [
  'claude:' + (process.env.CLAUDE_MODEL || 'claude-sonnet-5-5'),
  'groq:openai/gpt-oss-120b',
  'groq:llama-3.3-70b-versatile',
  'gemini:' + (process.env.GEMINI_MODEL || 'gemini-3.5-flash'),
  'groq:openai/gpt-oss-20b',
  'gemini:gemini-3.1-flash-lite',
  'groq:llama-3.1-8b-instant'
].join(',');

export function chain() {
  return [...new Set((process.env.AI_CHAIN || DEFAULT_CHAIN).split(',').map(s => s.trim()).filter(Boolean))]
    .map(s => { const i = s.indexOf(':'); return { provider: s.slice(0, i), model: s.slice(i + 1), id: s }; })
    .filter(x => (x.provider === 'groq' && process.env.GROQ_API_KEY) || (x.provider === 'gemini' && process.env.GEMINI_API_KEY) || (x.provider === 'claude' && process.env.ANTHROPIC_API_KEY));
}

// Lista de modelos que a conta do Groq pode usar (guardada por 10 min).
let groqCache = { at: 0, ids: null };
export async function groqModels() {
  if (!process.env.GROQ_API_KEY) return null;
  if (groqCache.ids && Date.now() - groqCache.at < 600000) return groqCache.ids;
  try {
    const r = await fetch('https://api.groq.com/openai/v1/models', { headers: { Authorization: 'Bearer ' + process.env.GROQ_API_KEY } });
    if (!r.ok) return null;
    const j = await r.json();
    groqCache = { at: Date.now(), ids: (j.data || []).filter(m => m.active !== false).map(m => m.id) };
    return groqCache.ids;
  } catch { return null; }
}

const msg = t => { try { return JSON.parse(t).error.message; } catch { return String(t).slice(0, 160); } };

async function callOne({ provider, model }, prompt, signal, opts = {}) {
  if (provider === 'claude') {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', signal,
      headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model, max_tokens: 4000, messages: [{ role: 'user', content: prompt }] })
    });
    if (!r.ok) return { status: r.status === 529 ? 503 : r.status, detail: msg(await r.text()) };
    const j = await r.json();
    return { text: (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('') };
  }
  if (provider === 'groq') {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST', signal,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.GROQ_API_KEY },
      body: JSON.stringify({
        model, temperature: 0.4,
        max_completion_tokens: model.includes('gpt-oss') ? 16000 : 8000,
        messages: [{ role: 'user', content: prompt }],
        ...(opts.json ? { response_format: { type: 'json_object' } } : {})
      })
    });
    if (!r.ok) return { status: r.status, detail: msg(await r.text()) };
    const j = await r.json();
    return { text: j.choices?.[0]?.message?.content || '' };
  }
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST', signal,
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.5, maxOutputTokens: 16000, ...(opts.json ? { responseMimeType: 'application/json' } : {}) } })
  });
  if (!r.ok) return { status: r.status, detail: msg(await r.text()) };
  const j = await r.json();
  return { text: (j.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('') };
}

// Tenta cada modelo em ordem até um responder algo que passe em `accept`.
export async function runChain(prompt, accept = t => !!t, budgetMs = 50000, opts = {}) {
  const started = Date.now();
  const tried = [];
  let status = 502, onlyLimits = true;
  const groqIds = await groqModels();
  for (const m of chain()) {
    if (m.provider === 'groq' && groqIds && !groqIds.includes(m.model)) { tried.push(`${m.id}: indisponível na sua conta do Groq`); continue; }
    const left = budgetMs - (Date.now() - started);
    if (left < 4000) break;
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), Math.min(left, 30000));
    try {
      const r = await callOne(m, prompt, ac.signal, opts);
      if (r.text && accept(r.text)) return { text: r.text, model: m.id };
      const why = r.status ? `${r.status} ${r.detail}` : 'resposta sem desenho';
      console.error('IA falhou', m.id, why);
      tried.push(`${m.id}: ${why}`);
      if (r.status !== 429) onlyLimits = false;
    } catch (e) {
      console.error('IA falhou', m.id, e && e.message);
      tried.push(`${m.id}: ${e && e.name === 'AbortError' ? 'demorou demais' : (e && e.message)}`);
      onlyLimits = false;
    } finally { clearTimeout(timer); }
  }
  if (!tried.length) return { status: 500, detail: 'nenhum modelo de IA configurado' };
  if (onlyLimits) status = 429;
  else if (tried.every(t => / 50[0-9] /.test(t))) status = 503;
  return { status, detail: tried.join(' | ').slice(0, 600) };
}

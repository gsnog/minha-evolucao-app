// Lê a variável FIREBASE_CONFIG (o bloco "firebaseConfig" copiado do console do Firebase).
// Aceita JSON ou o trecho de JavaScript do jeito que o Firebase mostra.
export function firebaseConfig() {
  const raw = process.env.FIREBASE_CONFIG || '';
  try {
    const j = JSON.parse(raw);
    if (j && j.apiKey) return pick(j);
  } catch {}
  const o = {};
  const re = /([A-Za-z]+)\s*:\s*["']([^"']+)["']/g;
  let m;
  while ((m = re.exec(raw))) o[m[1]] = m[2];
  return pick(o);
}
function pick(o) {
  const keys = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
  const out = {};
  for (const k of keys) if (o[k]) out[k] = String(o[k]);
  return out;
}

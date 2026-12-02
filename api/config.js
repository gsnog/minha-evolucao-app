// GET /api/config → configuração pública do Firebase para o navegador.
// (Esses valores são feitos para ficar no navegador; a segurança vem das regras do Firestore.)
import { firebaseConfig } from './_firebase.js';

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ firebase: firebaseConfig() });
}

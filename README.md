# Minha evolução

App para acompanhar sua evolução de cargas na academia, com login, dados na nuvem e desenho de cada exercício feito por IA.

- **Site:** Vercel (grátis)
- **Login e banco de dados:** Firebase, do Google (plano gratuito Spark, sem cartão)
- **IA dos desenhos:** Groq (Llama) com Gemini de reserva, ambos no plano gratuito

É mais fácil fazer no computador. Leva uns 15 minutos.

---

## 1. Chaves da IA

O app usa o **Groq (Llama)** como IA principal e o **Gemini** como reserva. As duas são gratuitas e não pedem cartão.

**Groq (principal):**
1. Entre em **console.groq.com** (pode entrar com o Google).
2. Abra **API Keys → Create API Key**, dê um nome e copie a chave (começa com `gsk_`). Guarde para o passo 4.

**Gemini (reserva, opcional mas recomendado):**
1. Entre em **aistudio.google.com**.
2. Clique em **Get API key → Create API key** e copie a chave. Guarde para o passo 4.

## 2. Firebase (login e banco)

Entre em **console.firebase.google.com** com a mesma conta Google.

**a) Criar o projeto**
1. Clique em **Criar projeto** (ou **Add project**), dê um nome (ex.: `minha-evolucao`) e avance.
2. O Google Analytics pode ser desativado. Clique em **Criar projeto**.

**b) Ativar o login por email**
1. No menu lateral, abra **Criação → Authentication** (ou **Build → Authentication**) e clique em **Vamos começar**.
2. Na aba **Método de login**, escolha **E-mail/senha**, ative a primeira chave e clique em **Salvar**.
3. *(Opcional)* Na aba **Modelos**, mude o idioma dos emails para **Português**.

**c) Criar o banco**
1. No menu lateral, abra **Firestore Database** e clique em **Criar banco de dados**.
2. Se perguntar a edição, escolha **Standard**. Em local, escolha **southamerica-east1 (São Paulo)**.
3. Escolha **Iniciar no modo de produção** e clique em **Criar**.
4. Abra a aba **Regras**, apague tudo, cole o conteúdo do arquivo `firestore.rules` e clique em **Publicar**.

**d) Pegar a configuração do app**
1. Clique na **engrenagem → Configurações do projeto**.
2. Em **Seus apps**, clique no ícone **Web** (`</>`), dê um apelido e clique em **Registrar app**. Não precisa marcar o Firebase Hosting.
3. Copie o bloco que aparece, desde `const firebaseConfig = {` até `};`. Guarde para o passo 4.

## 3. Subir os arquivos no GitHub

1. Em **github.com**, clique em **New repository**, dê um nome (ex.: `minha-evolucao`) e crie. Pode ser privado.
2. Na página do repositório vazio, clique em **uploading an existing file**.
3. Arraste **todos os arquivos e a pasta `api`** (descompactados do .zip) e clique em **Commit changes**.

## 4. Publicar no Vercel

1. Entre em **vercel.com** com a sua conta do GitHub.
2. Clique em **Add New → Project** e importe o repositório `minha-evolucao`.
3. Em **Framework Preset**, deixe **Other**.
4. Em **Environment Variables**, adicione estas variáveis:

| Nome | Valor |
|---|---|
| `GROQ_API_KEY` | a chave do Groq do passo 1 |
| `GEMINI_API_KEY` | a chave do Gemini do passo 1 (reserva) |
| `ANTHROPIC_API_KEY` *(opcional)* | chave da API do Claude (platform.claude.com). Se existir, o Claude vira a 1ª opção |
| `FIREBASE_CONFIG` | o bloco inteiro do passo 2d, colado do jeito que veio |

5. Clique em **Deploy**. No fim, o Vercel mostra o endereço do site (ex.: `minha-evolucao.vercel.app`).

## 5. Último ajuste no Firebase

Em **Authentication → Configurações → Domínios autorizados**, clique em **Adicionar domínio** e coloque o endereço do Vercel, sem `https://` (ex.: `minha-evolucao.vercel.app`).

Pronto: o site abre na tela de **Entrar / Criar conta**. 🎉

## 6. Trazer os treinos do app antigo (no Claude)

1. No app antigo, role até o fim da lista e toque em **Exportar meus dados**.
2. No app novo, crie sua conta, toque no **ícone de pessoa** (canto de cima) → cole em **Importar treinos** → **Importar**.

## 7. Colocar na tela inicial

- **iPhone:** abra o site no Safari → Compartilhar → **Adicionar à Tela de Início**.
- **Android:** abra no Chrome → menu ⋮ → **Instalar app** (ou **Adicionar à tela inicial**).

---

### Se algo não funcionar

- **Aparece "Modo local" em vez da tela de login:** confira se a variável `FIREBASE_CONFIG` existe no Vercel (**Settings → Environment Variables**). Depois, em **Deployments**, toque nos **⋯** do deploy mais recente → **Redeploy**.
- **"Login por email ainda não foi ativado":** refaça o passo 2b.
- **"Não consegui salvar na nuvem":** confira se as regras do passo 2c (item 4) foram publicadas.
- **O desenho não sai:** abra `seu-site.vercel.app/api/health`. A página testa cada modelo e mostra qual está com erro.
- **Como o desenho funciona:** a IA só descreve a pose (posição de cabeça, ombro, cotovelo, mão, quadril, joelho…), os equipamentos e os músculos trabalhados. O próprio app desenha o boneco e pinta cada músculo no lugar certo.
- **Ordem dos modelos:** o padrão é Claude (só se houver `ANTHROPIC_API_KEY`) → Groq Llama 3.3 70B → Groq GPT-OSS 120B → Gemini Flash → Gemini Flash-Lite → Groq Llama 3.1 8B. Se um falhar ou estiver sobrecarregado, o app passa para o próximo sozinho. Para mudar a ordem, crie a variável `AI_CHAIN`, por exemplo `groq:llama-3.3-70b-versatile,gemini:gemini-3.5-flash`, e faça **Redeploy**.
- **"Limite gratuito da IA atingido":** todos os modelos bateram o limite gratuito. Em geral volta em alguns minutos (Groq) ou no dia seguinte (Gemini).

### Limites gratuitos

O Firebase grátis permite 50 mil leituras e 20 mil gravações por dia. Isso sobra para você e bastante gente usando o app.

### Atualizações

Toda vez que um arquivo mudar no GitHub, o Vercel publica a nova versão sozinho.

### Arquivos

- `index.html`: o app inteiro
- `api/draw.js`: pede o desenho à IA (só para quem está logado)
- `api/_ai.js`: ordem dos modelos e troca automática quando um falha
- `api/_prompt.js`: o pedido de pose enviado à IA, com exemplos
- `api/health.js`: diagnóstico em `/api/health`
- `api/config.js` e `api/_firebase.js`: entregam ao navegador a configuração pública do Firebase
- `firestore.rules`: regras do banco, para cada pessoa ver só os próprios dados
- `manifest.webmanifest` e ícones: deixam o site instalável como app

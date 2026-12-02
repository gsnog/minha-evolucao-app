# Minha evolução

App para acompanhar sua evolução de cargas na academia, com login, dados na nuvem e desenho de cada exercício feito por IA.

- **Site:** Vercel (grátis)
- **Login e banco de dados:** Firebase, do Google (plano gratuito Spark, sem cartão)
- **IA dos desenhos:** Google Gemini (plano gratuito)

É mais fácil fazer no computador. Leva uns 15 minutos.

---

## 1. Chave do Gemini (IA)

1. Entre em **aistudio.google.com** com sua conta Google.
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
4. Em **Environment Variables**, adicione duas variáveis:

| Nome | Valor |
|---|---|
| `GEMINI_API_KEY` | a chave do passo 1 |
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
- **O desenho não sai:** confira a `GEMINI_API_KEY`. O Google troca os nomes dos modelos de tempos em tempos: em **aistudio.google.com**, veja qual modelo **Flash** está no plano gratuito, adicione a variável `GEMINI_MODEL` com esse nome (padrão: `gemini-3.5-flash`) e faça **Redeploy**.
- **"Limite gratuito da IA atingido":** é o limite diário do plano gratuito do Gemini. No dia seguinte ele volta.

### Limites gratuitos

O Firebase grátis permite 50 mil leituras e 20 mil gravações por dia. Isso sobra para você e bastante gente usando o app.

### Atualizações

Toda vez que um arquivo mudar no GitHub, o Vercel publica a nova versão sozinho.

### Arquivos

- `index.html`: o app inteiro
- `api/draw.js`: pede o desenho ao Gemini (só para quem está logado)
- `api/config.js` e `api/_firebase.js`: entregam ao navegador a configuração pública do Firebase
- `firestore.rules`: regras do banco, para cada pessoa ver só os próprios dados
- `manifest.webmanifest` e ícones: deixam o site instalável como app

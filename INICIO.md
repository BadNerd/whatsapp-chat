# 🚀 Começar do zero — passo a passo

Este guia liga tudo na ordem certa: instalar os programas, colocar o projeto no lugar, criar
as contas (Supabase e Meta), preencher os dados manuais, rodar no seu PC e testar. Reserve
cerca de 1 hora. Os guias detalhados de cada parte (`SUPABASE.md`, `CATALOGO.md`, `DEPLOY.md`)
estão na mesma pasta.

> Convenção: quando eu disser "no terminal", é a janela de comandos. No **VS Code** você abre em
> **Terminal → New Terminal**. No Windows também serve o *PowerShell*; no Mac, o app *Terminal*.

---

## Parte 1 — Instalar os programas

1. **Node.js (versão LTS)** — é o que roda o bot. Baixe em **https://nodejs.org** e instale
   (avançar → avançar → concluir). Pra conferir, no terminal:
   ```bash
   node --version
   ```
   Tem que aparecer algo como `v20.x` ou `v22.x` (precisa ser 18 ou maior).

2. **VS Code** — pra abrir e editar os arquivos. Baixe em **https://code.visualstudio.com**.

3. **Git** *(só vai precisar na hora de publicar)* — baixe em **https://git-scm.com** e crie
   uma conta no **https://github.com**. Pode deixar pra Parte 9.

---

## Parte 2 — Colocar o projeto no lugar

Você recebeu o arquivo **`whatsapp-mdf-bot.zip`** com tudo já organizado.

1. **Descompacte** numa pasta fácil de achar (ex.: `Documentos`). Vai surgir a pasta
   `whatsapp-mdf-bot` com a estrutura abaixo já pronta — você **não** precisa criar pasta nenhuma:
   ```
   whatsapp-mdf-bot/
   ├─ src/          (o código do bot)
   ├─ public/       (o painel)
   ├─ test/         (o teste)
   ├─ .env.example  (modelo das configurações)
   ├─ package.json
   └─ ...os guias (.md), o Dockerfile, o catalogo-mdf.csv
   ```
2. **Abra a pasta no VS Code:** *File → Open Folder…* → selecione `whatsapp-mdf-bot`.
3. **Abra o terminal** (*Terminal → New Terminal*). Confira que ele está dentro da pasta
   (o caminho no prompt deve terminar em `whatsapp-mdf-bot`).
4. **Instale as dependências:**
   ```bash
   npm install
   ```
   Isso cria a pasta `node_modules` (as bibliotecas). Não precisa mexer nela.

---

## Parte 3 — Criar o banco no Supabase (grátis)

Detalhes em `SUPABASE.md`. Resumo:

1. Crie conta em **https://supabase.com** → **New project**.
2. Defina uma **Database Password** (👉 **anote**, vai na conexão) e escolha a região mais perto
   (São Paulo / `sa-east-1`). Aguarde provisionar.
3. Clique em **Connect** (no topo) → aba **Connection string** → **Transaction pooler** (porta
   **6543**). Copie a URI e troque `[YOUR-PASSWORD]` pela senha do passo 2. Fica assim:
   ```
   postgresql://postgres.SEU-REF:SUA-SENHA@aws-0-sa-east-1.pooler.supabase.com:6543/postgres
   ```
   👉 **Guarde essa URL** — é o `DATABASE_URL`.

---

## Parte 4 — Criar o app no WhatsApp / Meta (grátis)

Detalhes no `README.md` (passo 3). Resumo:

1. Entre em **https://developers.facebook.com** → **Criar app** → tipo **Empresa / Business**.
2. **Adicionar produto → WhatsApp → Configurar** (vincule/crie a conta comercial quando pedir).
3. Em **WhatsApp → Configuração da API**, anote:
   - o **Token de acesso temporário** (vale 24h),
   - o **Identificador do número de telefone** (*Phone number ID* — é o **ID**, não o número),
   - e adicione **seu WhatsApp pessoal** no campo **Para** (confirme com o código que chega no celular).
4. *(Pode deixar pra depois)* **Configurações do app → Básico → Chave Secreta do App** = `APP_SECRET`.

---

## Parte 5 — Preencher o arquivo `.env` (as informações manuais)

1. Na pasta do projeto, **copie** o `.env.example` e **renomeie a cópia para `.env`**.
   - No VS Code: clique direito no `.env.example` → *Copy*, *Paste*, depois *Rename* para `.env`.
   - Ou no terminal: `cp .env.example .env` (Mac/Linux) / `copy .env.example .env` (Windows).
2. Abra o `.env` e preencha. **De onde vem cada valor:**

   | Variável | O que pôr | De onde vem |
   |---|---|---|
   | `PORT` | `3000` | deixe assim |
   | `WHATSAPP_TOKEN` | o token | Meta → WhatsApp → Configuração da API (Parte 4) |
   | `PHONE_NUMBER_ID` | o ID | Meta → WhatsApp → Configuração da API (Parte 4) |
   | `VERIFY_TOKEN` | invente uma palavra secreta | você escolhe (vai repetir na Parte 7) |
   | `APP_SECRET` | a chave secreta | Meta → Configurações → Básico (pode deixar vazio no começo) |
   | `GRAPH_API_VERSION` | `v22.0` | deixe (confira a versão no painel se quiser) |
   | `DATABASE_URL` | a URL do Supabase | Parte 3 |
   | `PANEL_USER` | um usuário (ex.: `pedro`) | você escolhe |
   | `PANEL_PASS` | uma senha forte | você escolhe |
   | `USE_AI` | `true` (pra usar o Gemini) ou `false` | você escolhe |
   | `GEMINI_API_KEY` | a chave da API | Google AI Studio → https://aistudio.google.com/apikey |
   | `GEMINI_MODEL` | `gemini-2.5-flash` | deixe (dá pra trocar depois) |
   | `STORE_NAME` | o nome da sua loja | você escolhe |
   | `USE_CATALOG` | `false` | deixe (muda na Parte 8) |
   | `CATALOG_ID` | vazio | preenche na Parte 8 |

3. **Salve** o arquivo (Ctrl/Cmd + S).

> ⚠️ O `.env` guarda segredos — nunca compartilhe nem suba pro GitHub (o projeto já o ignora).

> 🤖 **Sobre o atendente de IA (Gemini):** a `GEMINI_API_KEY` vem do **Google AI Studio** e é
> **separada da assinatura do app Gemini** (Gemini Advanced / Google One) — pagar o app **não**
> libera a API. No AI Studio você gera a chave (tem nível grátis; pra mais volume, ative o billing).
> Se você deixar `USE_AI=false` (ou sem chave), o bot funciona no modo **palavras-chave**, sem IA.

---

## Parte 6 — Personalizar a loja (recomendado)

Abra **`src/catalog.js`** e:
- troque **`[Sua Loja]`** na saudação pelo nome da sua loja;
- ajuste os **produtos e preços** de cada categoria (mesas, racks, guarda-roupas, etc.).

São só textos — não precisa saber programar pra editar.

---

## Parte 7 — Rodar e testar no seu PC

1. No terminal, dentro da pasta:
   ```bash
   npm start
   ```
   Deve aparecer **"Banco conectado e tabelas prontas"** e **"Servidor ouvindo na porta 3000"**.
   (Se der erro de banco, revise o `DATABASE_URL`.)

2. **Abra o painel:** no navegador, vá em **http://localhost:3000/**. Ele vai pedir o
   **usuário e senha** que você definiu (`PANEL_USER` / `PANEL_PASS`). Sem contatos ainda, mostra
   "nenhum contato"; pra ver a aparência com exemplos, abra **http://localhost:3000/?demo=1**.

3. **Conectar o WhatsApp** (pra Meta alcançar seu PC, use o ngrok):
   1. Baixe o **ngrok** em **https://ngrok.com**, crie conta grátis e rode uma vez o comando de
      autenticação que eles mostram (`ngrok config add-authtoken SEU-TOKEN`).
   2. Em **outro** terminal (deixe o `npm start` rodando no primeiro):
      ```bash
      ngrok http 3000
      ```
      Copie a URL **https** que ele mostra (algo como `https://abc123.ngrok-free.app`).
   3. Na Meta: **WhatsApp → Configuração → Webhook → Editar**:
      - **URL de callback:** a do ngrok **+ `/webhook`** (ex.: `https://abc123.ngrok-free.app/webhook`)
      - **Token de verificação:** o **mesmo** `VERIFY_TOKEN` do `.env`
      - clique em **Verificar e salvar** e depois **assine o campo `messages`**.
   4. Do **seu WhatsApp pessoal**, mande uma mensagem pro **número de teste**. O bot responde, e o
      contato aparece no painel. 🎉

> Lembre: o token da Meta é **temporário (24h)**. Pra testar por mais dias, gere um **token
> permanente** (README, passo 7) e atualize o `WHATSAPP_TOKEN`.

---

## Parte 8 — (Depois) Carrossel com fotos

Pra trocar a lista de texto por um carrossel com imagem e preço: criar um catálogo no Commerce
Manager, subir o **`catalogo-mdf.csv`** (trocando as URLs de imagem pelas suas fotos), vincular
ao número, e pôr `USE_CATALOG=true` + `CATALOG_ID` no `.env`. Passo a passo no **`CATALOGO.md`**.

---

## Parte 9 — (Depois) Publicar pra ficar no ar sem o PC

Enquanto você usa o ngrok, o bot só funciona com o PC ligado. Pra deixá-lo no ar 24h: subir o
projeto no GitHub, criar um *Web Service* no **Render** (tem plano grátis), configurar lá as
mesmas variáveis do `.env`, e trocar a URL do webhook na Meta pelo endereço do Render. Passo a
passo no **`DEPLOY.md`**.

---

## Cola rápida dos comandos

```bash
npm install        # 1x, instala as bibliotecas
npm start          # liga o bot + painel (http://localhost:3000/)
ngrok http 3000    # em outro terminal, expõe pra Meta durante os testes
npm run simulate   # testa a lógica sem WhatsApp (precisa do DATABASE_URL)
```

## Se algo der errado

- **"Banco indisponível" / erro ao iniciar:** revise o `DATABASE_URL`; confirme que o projeto do
  Supabase não está pausado (dê *Resume* no painel).
- **O painel não pede senha / fica aberto:** você deixou `PANEL_USER`/`PANEL_PASS` vazios.
- **A Meta não valida o webhook:** o `VERIFY_TOKEN` no `.env` tem que ser idêntico ao colado na Meta,
  e a URL precisa terminar em `/webhook`.
- **O bot não responde:** confirme que assinou o campo `messages` e que o `npm start` e o `ngrok`
  estão rodando ao mesmo tempo.

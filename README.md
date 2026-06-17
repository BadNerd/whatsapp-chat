# Bot de atendimento no WhatsApp — Móveis em MDF

Webhook em Node.js que recebe mensagens dos clientes pela **WhatsApp Cloud API**, responde
automaticamente, detecta o que a pessoa procura (mesas, racks, guarda-roupas, etc.), mostra
um "carrossel" com os modelos daquela categoria e registra tudo num **funil** (Postgres, no
Supabase) pra você montar o painel depois.

Fluxo: cliente manda mensagem → bot cumprimenta e pergunta o interesse → se a pessoa fala
em **mesas**, o bot mostra os modelos de mesa → ao tocar num modelo, o lead vai pra
"negociando". Cada etapa é gravada no banco.

---

## 1. O que você vai precisar (tudo gratuito pra testar)

**Na sua máquina**
- **Node.js 18 ou superior.** Confira com `node --version`.
- **ngrok** (ou `cloudflared`) — cria um túnel HTTPS público apontando pro seu servidor local, pra Meta conseguir entregar os webhooks. Plano grátis resolve. https://ngrok.com

**Banco de dados**
- Uma conta no **Supabase** (Postgres gerenciado **grátis**). O passo a passo está em **`SUPABASE.md`** — você vai pegar uma `DATABASE_URL` e colar no `.env`. É necessário até pra rodar localmente.

**Contas na Meta (grátis)**
- **Conta no Facebook/Meta** comum.
- **Meta for Developers** — https://developers.facebook.com (criar o *app*).
- **Conta Comercial da Meta (Meta Business)** — https://business.facebook.com (a WhatsApp Business Account fica vinculada aqui). Normalmente é criada/escolhida no fluxo de configuração do app.
- **Número de teste** — a Meta te dá um número de teste grátis durante o desenvolvimento, que pode enviar pra até 5 números verificados. Pra produção você registra o seu próprio número.

**Depois (opcional, pra recursos extras)**
- **Commerce Manager** (catálogo) — só se quiser o carrossel visual de produtos com fotos. Grátis.
- **Hospedagem** (Render, Railway, Fly.io, ou um VPS) — pra deixar rodando em produção. Têm tier grátis.

---

## 2. Instalar

```bash
npm install
cp .env.example .env
```

Isso baixa `express`, `dotenv` e `pg` (puro JavaScript, instala em segundos).

Depois, configure o banco no **Supabase** seguindo o **`SUPABASE.md`** e cole a `DATABASE_URL`
no `.env`. As tabelas são criadas sozinhas no primeiro start.

---

## 3. Criar o app na Meta e pegar as credenciais

1. Acesse https://developers.facebook.com → **Meus Apps** → **Criar app**.
   Escolha o tipo **Empresa / Business**.
2. No painel do app, em **Adicionar produto**, escolha **WhatsApp** → **Configurar**.
   (Vincule ou crie sua conta comercial quando ele pedir.)
3. Vá em **WhatsApp → Configuração da API**. Aqui você encontra:
   - **Token de acesso temporário** (vale 24h) → vai no `WHATSAPP_TOKEN`.
   - **Número de teste** e o **Identificador do número de telefone** (*Phone number ID*) → vai no `PHONE_NUMBER_ID`. (Cuidado: é o **ID**, não o número em si.)
   - Campo **Para** → adicione o **seu WhatsApp pessoal** como destinatário de teste e confirme com o código que chega no seu celular.
4. (Recomendado depois) **Configurações do app → Básico → Chave Secreta do App** → vai no `APP_SECRET` (valida a assinatura dos webhooks).

---

## 4. Configurar o `.env`

Abra o `.env` e preencha pelo menos:

```env
WHATSAPP_TOKEN=EAAG... (o token temporário de 24h)
PHONE_NUMBER_ID=123456789012345
VERIFY_TOKEN=meu-token-secreto-123   # invente um; você vai colar o MESMO na Meta
GRAPH_API_VERSION=v22.0              # confira a versão atual no painel
```

Deixe `USE_CATALOG=false` e `APP_SECRET` vazio por enquanto, só pra subir rápido.

### Atendente de IA (Gemini) — opcional

Pra deixar o bot conversando de forma natural com IA (em vez de só palavras-chave),
preencha também:

```env
USE_AI=true
GEMINI_API_KEY=sua-chave-do-google-ai-studio
GEMINI_MODEL=gemini-2.5-flash
STORE_NAME=Sua Loja MDF
```

> ⚠️ **Importante sobre a chave:** a chave da API vem do **Google AI Studio**
> (https://aistudio.google.com/apikey) e é **cobrada/liberada à parte** da assinatura do
> **app Gemini** (Gemini Advanced / Google One). Pagar o app **não** dá acesso à API — você
> precisa gerar a chave no AI Studio (tem um nível grátis; pra volume maior, ative o billing lá).
>
> Sem `USE_AI=true` **e** uma chave, o bot continua funcionando no modo palavras-chave.
> Se a API do Gemini falhar numa mensagem, o bot cai automaticamente nesse modo.

---

## 5. Rodar local + abrir o túnel

Em um terminal:

```bash
npm start
```

Em outro terminal:

```bash
ngrok http 3000
```

O ngrok mostra uma URL tipo `https://abc123.ngrok-free.app`. Guarde ela.

---

## 6. Conectar o webhook no painel da Meta

1. No app, vá em **WhatsApp → Configuração** (Configuration) → seção **Webhook** → **Editar**.
2. Preencha:
   - **URL de callback**: `https://abc123.ngrok-free.app/webhook` (a URL do ngrok + `/webhook`)
   - **Token de verificação**: exatamente o que você pôs em `VERIFY_TOKEN`.
3. Clique em **Verificar e salvar**. No terminal do servidor deve aparecer `✅ Webhook verificado pela Meta.`
4. Ainda na seção Webhook, em **Gerenciar/Campos do webhook**, **assine o campo `messages`**.

---

## 7. Testar

Pelo **seu WhatsApp pessoal** (o número que você cadastrou como destinatário no passo 3),
mande uma mensagem pro **número de teste**. Você deve receber a saudação. Responda
"quero ver mesas" e o bot mostra a lista de mesas. Toque num modelo e veja a mensagem de
negociação.

> **Atenção aos limites do ambiente de teste:**
> - O **token temporário expira em 24h**. Pra testar por mais tempo, gere um **token permanente**: vá em https://business.facebook.com → **Configurações do negócio → Usuários → Usuários do sistema**, crie um usuário do sistema, dê acesso ao app e gere um token com as permissões `whatsapp_business_messaging` e `whatsapp_business_management`.
> - O número de teste só conversa com os **até 5 números verificados**. Pra atender clientes de verdade, registre o **seu próprio número** na WhatsApp Business Account.
> - Suas respostas dentro da **janela de 24h** (aberta quando o cliente te manda mensagem) são **gratuitas**.

---

## 8. Modo simulação (sem WhatsApp)

Pra testar a lógica do funil sem credencial nenhuma:

```bash
npm run simulate
```

Ele roda uma conversa fake, mostra o que o bot **enviaria** e imprime o estado final do
funil. Útil pra ajustar mensagens e categorias antes de plugar no WhatsApp.

Você também pode rodar `npm start` **sem token**: o servidor sobe em modo `DRY_RUN`
(recebe os webhooks de verdade, mas só imprime as respostas no console em vez de enviar).

---

## 9. Carrossel "de verdade" (com fotos)

A lista interativa que já funciona é o jeito mais rápido de testar. Pra um carrossel visual
com foto/preço dos produtos, o código já chama `sendProductList` (Multi-Product Message)
quando você liga o catálogo — **gratuito dentro da janela de 24h**.

O passo a passo completo está em **`CATALOGO.md`**, e o arquivo **`catalogo-mdf.csv`** já traz
seus 18 produtos prontos pra subir no Commerce Manager (os `id` batem com o `src/catalog.js`).
Resumo: criar catálogo → subir o CSV → vincular ao número → pôr `USE_CATALOG=true` e
`CATALOG_ID` no `.env` → reiniciar.

---

## 10. Painel (dashboard)

Já está pronto e é servido pelo próprio servidor: com `npm start`, abra
**http://localhost:3000/**. Ele mostra o funil (chapas empilhadas, por estágio) e a lista de
contatos ordenada pela última mensagem, e **atualiza sozinho a cada 7s**. Pra ver uma prévia
com dados de exemplo (sem precisar de leads reais), abra **http://localhost:3000/?demo=1**.

Por baixo ele consome dois endpoints só de leitura:

- `GET /api/contacts` → todos que entraram em contato, com estágio e interesse.
- `GET /api/funnel` → contagem por estágio.

A tabela `events` registra cada mudança de estágio (com data/hora), então dá pra evoluir o
painel com gráfico de conversão ao longo do tempo. O front-end é um arquivo único em
`public/index.html` (sem build).

**Senha:** o painel e os endpoints `/api/*` ficam protegidos por usuário e senha (Basic Auth)
quando você define `PANEL_USER` e `PANEL_PASS` no `.env`. O `/webhook` continua público (a Meta
precisa alcançá-lo). Em dev você pode deixar as credenciais vazias para acesso livre, mas
**defina-as antes de publicar.**

**Assumir uma conversa (atendimento humano):** no painel, **clique numa linha de contato** pra
abrir a conversa. Ali você vê o histórico, pode clicar em **"Assumir conversa"** (o bot fica em
silêncio nessa conversa) e **responder você mesmo** pela caixa de texto. Quando terminar, clique
em **"Devolver pro bot"**. O bot também passa pra atendimento humano sozinho quando o cliente
pede pra falar com uma pessoa (a IA aciona isso). Contatos em modo humano aparecem com o selo
🙋 **humano** na lista.

---

## 11. Custos e a regra nova de IA (importante)

- Mensagens **iniciadas pelo cliente** e respondidas em até 24h: **grátis e ilimitadas**.
- Você só paga se **você** iniciar com *templates* (marketing/utilidade) fora da janela.
- Desde **15/01/2026** a Meta proíbe chatbots de **IA de propósito geral** (tipo ChatGPT aberto)
  na API. Bots focados numa função de negócio — vendas, atendimento, dúvidas de produto —
  continuam permitidos. Este bot está no permitido; só mantenha ele **restrito ao assunto
  móveis/loja**, sem virar assistente genérico.
- O atendente de IA aqui usa o **Gemini** e já vem com instruções pra ficar **só no assunto da
  loja** e não inventar preços. A chave da API é cobrada por uso (veja a ressalva na seção 4),
  com um nível grátis pra começar.

---

## 12. Publicar (deploy)

Pra deixar rodando sem o ngrok, com URL fixa e HTTPS, veja **`DEPLOY.md`**. Como os dados ficam
no Supabase, o app pode rodar até num host **grátis** (ex.: Render free); o guia cobre também
Railway, VPS (com Docker + Caddy) e Fly.io. O `Dockerfile` já vem pronto.

---

## Estrutura dos arquivos

```
whatsapp-mdf-bot/
├─ package.json
├─ .env.example          # modelo de configuração (copie pra .env)
├─ README.md
├─ SUPABASE.md           # como criar o banco Postgres grátis no Supabase
├─ schema.sql            # tabelas (criadas sozinhas no start; aqui caso queira rodar à mão)
├─ CATALOGO.md           # passo a passo do carrossel via catálogo
├─ DEPLOY.md             # como publicar (Render grátis, Railway, VPS, Fly.io)
├─ Dockerfile            # imagem pronta pra deploy
├─ .dockerignore
├─ catalogo-mdf.csv      # seus 18 produtos prontos pra subir no Commerce Manager
├─ public/
│  └─ index.html         # painel (dashboard) servido em http://localhost:3000/
├─ src/
│  ├─ config.js          # lê as variáveis de ambiente
│  ├─ db.js              # banco Postgres + funil (contacts, messages, events)
│  ├─ catalog.js         # categorias, palavras-chave e produtos em MDF  <-- edite aqui
│  ├─ whatsapp.js        # envio de mensagens (texto, lista, produtos)
│  ├─ gemini.js          # chamada à API do Gemini (atendente de IA)
│  ├─ bot.js             # lógica da conversa: IA (Gemini) + palavras-chave + modo humano
│  ├─ webhook.js         # lê o payload da Meta e chama o bot
│  └─ server.js          # servidor Express + webhook + painel + atendimento (com senha)
└─ test/
   └─ simulate.js        # testa o fluxo sem precisar do WhatsApp (precisa de DATABASE_URL)
```

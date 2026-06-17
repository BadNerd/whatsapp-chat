# Publicar (deploy) sem ngrok

O ngrok é ótimo pra testar, mas a URL morre quando você fecha o PC. Em produção você quer um
endereço **fixo, com HTTPS, sempre no ar** pra Meta entregar as mensagens a qualquer hora.

## Banco primeiro

Os dados ficam no **Postgres do Supabase** (veja **`SUPABASE.md`**). Como o banco é externo, o
host do app pode ser **efêmero** — não precisa de disco/volume. Tenha o `DATABASE_URL` em mãos
antes de publicar.

## 💸 Custo

Agora dá pra rodar **de graça**: host gratuito (ex.: Render free) + Supabase free. O ponto fraco
do grátis é a hibernação por inatividade (a primeira mensagem depois de um tempo parado demora
alguns segundos enquanto o app acorda — a Meta reenvia o webhook, então não se perde). Pra algo
sempre-ligado e instantâneo, ~**US$ 5/mês** resolve.

---

## Antes de qualquer opção

- Use o **token permanente** do WhatsApp (não o de 24h). Veja o README, passo 7.
- Defina **`PANEL_USER`** e **`PANEL_PASS`** (senha do painel).
- Defina **`APP_SECRET`** (liga a verificação de assinatura dos webhooks).
- Tenha o **`DATABASE_URL`** do Supabase.
- **Nunca** suba o `.env` (já está no `.gitignore`); configure as variáveis no painel do provedor.
- Depois de publicado, troque a URL do webhook na Meta para `https://SEU-DOMINIO/webhook`.

As variáveis a configurar no host: `WHATSAPP_TOKEN`, `PHONE_NUMBER_ID`, `VERIFY_TOKEN`,
`APP_SECRET`, `DATABASE_URL`, `PANEL_USER`, `PANEL_PASS`, `GRAPH_API_VERSION` e, se já tiver
catálogo, `USE_CATALOG=true` + `CATALOG_ID`.

---

## Opção A — Render (tem plano grátis, fácil)

1. Suba o projeto pro GitHub.
2. Em **render.com** → *New* → *Web Service* → conecte o repositório. Ele detecta Node (ou usa o `Dockerfile`).
3. Em **Environment**, adicione as variáveis acima.
4. Render dá um domínio **https** automático. Use-o no webhook da Meta: `https://<app>.onrender.com/webhook`.

No plano grátis o serviço **hiberna após ~15 min** sem tráfego; a primeira mensagem depois disso
acorda o app em alguns segundos (a Meta reenvia). Pra evitar isso, use um plano pago (sempre-ligado).

## Opção B — Railway (interface simples)

1. Suba pro GitHub.
2. **railway.com** → *New Project* → *Deploy from GitHub repo*. Builda sozinho (ou usa o `Dockerfile`).
3. Em **Variables**, adicione as variáveis acima.
4. Use o domínio https gerado no webhook da Meta.

Custo: trial com US$ 5 de crédito; depois, na prática, ~**US$ 5/mês** (Hobby). Sem volume necessário (o banco é o Supabase).

## Opção C — VPS (controle, ~US$ 5/mês)

O `Dockerfile` já está pronto. Num VPS (Hetzner, DigitalOcean, etc.) com Docker:

1. Aponte um domínio para o IP do VPS.
2. Build e run, passando as variáveis:
   ```bash
   docker build -t mdf-bot .
   docker run -d --restart unless-stopped -p 3000:3000 --env-file .env mdf-bot
   ```
3. Coloque o **Caddy** na frente (HTTPS automático). `Caddyfile` mínimo:
   ```
   seu-dominio.com.br {
       reverse_proxy localhost:3000
   }
   ```
4. Webhook na Meta: `https://seu-dominio.com.br/webhook`.

## Opção D — Fly.io (linha de comando)

1. Instale o `flyctl` e rode **`fly launch`** (usa o `Dockerfile`, gera o `fly.toml`).
2. Configure os segredos:
   ```bash
   fly secrets set WHATSAPP_TOKEN=... PHONE_NUMBER_ID=... VERIFY_TOKEN=... \
     APP_SECRET=... DATABASE_URL=... PANEL_USER=... PANEL_PASS=...
   ```
3. **`fly deploy`**. Use o domínio `.fly.dev` no webhook da Meta.

Sem volume necessário (banco no Supabase). Custo: ~US$ 2/mês por uma máquina mínima.

---

## Checklist pós-deploy

- [ ] `DATABASE_URL` do Supabase configurado no host
- [ ] URL do webhook trocada na Meta (e campo **messages** assinado)
- [ ] Token **permanente** nas variáveis
- [ ] `PANEL_USER` / `PANEL_PASS` definidos
- [ ] `APP_SECRET` definido
- [ ] Número de **produção** registrado (saiu do número de teste)

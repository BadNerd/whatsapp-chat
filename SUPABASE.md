# Banco no Supabase (Postgres grátis)

Com os dados no Supabase, o funil não fica mais preso a um arquivo local — então o app pode
rodar num host **efêmero/grátis** (Render free, etc.) sem perder nada. O código já cria as
tabelas sozinho no primeiro start.

## Passo 1 — Criar o projeto

1. Crie uma conta em **https://supabase.com** e clique em **New project**.
2. Defina uma **Database Password** (guarde — ela vai na string de conexão) e escolha a região mais perto (ex.: São Paulo / `sa-east-1`).
3. Espere o projeto provisionar (~1 min).

## Passo 2 — Pegar a string de conexão

1. No topo do projeto, clique em **Connect**.
2. Na aba **Connection string**, escolha **Transaction pooler** (porta **6543**).
3. Copie a URI e troque `[YOUR-PASSWORD]` pela senha do banco. Ela tem este formato:

```
postgresql://postgres.SEU-REF:SUA-SENHA@aws-0-sa-east-1.pooler.supabase.com:6543/postgres
```

## Passo 3 — Configurar o `.env`

```env
DATABASE_URL=postgresql://postgres.SEU-REF:SUA-SENHA@aws-0-sa-east-1.pooler.supabase.com:6543/postgres
```

(Em produção, coloque esse valor nas **variáveis do host**, não no código.)

## Passo 4 — Tabelas

Não precisa fazer nada: ao rodar `npm start` (ou `npm run simulate`), o app executa os
`CREATE TABLE IF NOT EXISTS`. Se preferir criar manualmente, cole o **`schema.sql`** no
**SQL Editor** do Supabase.

## Passo 5 — Testar

```bash
# logica do funil, sem WhatsApp (limpa os dados de teste no fim):
DATABASE_URL="postgresql://..." npm run simulate

# ou o app completo + painel:
npm start
```

Dá pra conferir os dados no Supabase em **Table Editor** (tabelas `contacts`, `messages`, `events`).

---

## Coisas do plano grátis que vale saber

- **Pausa por inatividade:** projetos grátis pausam depois de cerca de **1 semana sem uso**. É só clicar em **Resume** no painel. Um bot recebendo mensagens mantém o projeto ativo; se for ficar parado, pode pausar.
- **Pooler de transação (6543)** não suporta *prepared statements* nomeados — o código deste projeto já não usa, então funciona direto. Se algum dia aparecer erro de prepared statement, troque para a porta **5432** (Session mode) na string de conexão.
- **Conexão direta** (`db.SEU-REF.supabase.co`) exige IPv6 ou o add-on de IPv4. Por isso usamos o **pooler**, que funciona em IPv4 e na maioria dos hosts.
- O SSL já é tratado pelo código automaticamente para conexões que não sejam locais.

Pronto o banco, siga o **`DEPLOY.md`** pra publicar o app.

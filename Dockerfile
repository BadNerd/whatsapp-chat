# Imagem do bot (painel + webhook). Roda em Render, Railway, Fly.io, VPS, etc.
# Como os dados ficam no Postgres/Supabase, o host pode ser efemero (sem volume).
FROM node:22-slim

WORKDIR /app

# Dependencias (so producao: express, dotenv, pg)
COPY package.json ./
RUN npm install --omit=dev

# Codigo
COPY . .

ENV NODE_ENV=production

# A plataforma normalmente injeta a variavel PORT; 3000 e o padrao do app.
EXPOSE 3000

CMD ["node", "src/server.js"]

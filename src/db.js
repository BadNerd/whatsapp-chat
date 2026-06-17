// src/db.js — armazenamento em Postgres (Supabase).
// Todas as funcoes sao assincronas (await).

import pg from 'pg';
import { config } from './config.js';

if (!config.databaseUrl) {
  throw new Error(
    'DATABASE_URL nao definido. Coloque a string de conexao do Postgres/Supabase no .env. ' +
    'Veja SUPABASE.md.'
  );
}

// Supabase exige SSL; localhost nao.
const isLocal = /(localhost|127\.0\.0\.1)/.test(config.databaseUrl);

const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  max: 5,
  ssl: isLocal ? false : { rejectUnauthorized: false },
});

pool.on('error', (err) => console.error('Erro inesperado no pool do Postgres:', err));

// Estagios do funil, em ordem
export const STAGES = [
  'novo',
  'aguardando_interesse',
  'interessado',
  'negociando',
  'ganho',
  'perdido',
];

// Cria as tabelas se ainda nao existirem (roda 1x no start).
export async function init() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS contacts (
      wa_id            TEXT PRIMARY KEY,
      name             TEXT,
      stage            TEXT NOT NULL DEFAULT 'novo',
      interest         TEXT,
      mode             TEXT NOT NULL DEFAULT 'bot',   -- 'bot' | 'humano'
      first_contact_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      last_message_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
      notes            TEXT
    );

    CREATE TABLE IF NOT EXISTS messages (
      wamid      TEXT PRIMARY KEY,
      wa_id      TEXT NOT NULL,
      direction  TEXT NOT NULL,            -- 'in' (cliente) | 'out' (bot)
      body       TEXT,
      type       TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    -- Cada mudanca de estagio vira um evento (base do funil de conversao)
    CREATE TABLE IF NOT EXISTS events (
      id         BIGSERIAL PRIMARY KEY,
      wa_id      TEXT NOT NULL,
      from_stage TEXT,
      to_stage   TEXT,
      detail     TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS idx_messages_wa ON messages(wa_id);
    CREATE INDEX IF NOT EXISTS idx_events_wa   ON events(wa_id);
  `);

  // Garante a coluna 'mode' em bancos criados antes dessa versao
  await pool.query(`ALTER TABLE contacts ADD COLUMN IF NOT EXISTS mode TEXT NOT NULL DEFAULT 'bot';`);
}

export async function getOrCreateContact(waId, name) {
  const { rows } = await pool.query(
    `INSERT INTO contacts (wa_id, name)
     VALUES ($1, $2)
     ON CONFLICT (wa_id) DO UPDATE
       SET name = COALESCE(NULLIF(contacts.name, ''), EXCLUDED.name)
     RETURNING *`,
    [waId, name ?? null]
  );
  return rows[0];
}

export async function touch(waId) {
  await pool.query('UPDATE contacts SET last_message_at = now() WHERE wa_id = $1', [waId]);
}

export async function setStage(waId, stage, detail) {
  const { rows } = await pool.query('SELECT stage FROM contacts WHERE wa_id = $1', [waId]);
  const from = rows[0]?.stage ?? null;
  if (from === stage) return; // nao registra "transicao" pro mesmo estagio
  await pool.query('UPDATE contacts SET stage = $2 WHERE wa_id = $1', [waId, stage]);
  await pool.query(
    'INSERT INTO events (wa_id, from_stage, to_stage, detail) VALUES ($1, $2, $3, $4)',
    [waId, from, stage, detail ?? null]
  );
}

export async function setInterest(waId, interest) {
  await pool.query('UPDATE contacts SET interest = $2 WHERE wa_id = $1', [waId, interest]);
}

// 'bot' (responde sozinho) ou 'humano' (bot fica em silencio)
export async function setMode(waId, mode) {
  await pool.query('UPDATE contacts SET mode = $2 WHERE wa_id = $1', [waId, mode]);
}

// Ultimas N mensagens da conversa, da mais antiga pra mais nova
export async function getRecentMessages(waId, limit = 12) {
  const { rows } = await pool.query(
    `SELECT direction, body, type, created_at
     FROM (
       SELECT * FROM messages WHERE wa_id = $1 ORDER BY created_at DESC LIMIT $2
     ) sub
     ORDER BY created_at ASC`,
    [waId, limit]
  );
  return rows;
}

export async function isDuplicate(wamid) {
  if (!wamid) return false;
  const { rowCount } = await pool.query('SELECT 1 FROM messages WHERE wamid = $1', [wamid]);
  return rowCount > 0;
}

export async function logMessage({ wamid, waId, direction, body, type }) {
  await pool.query(
    `INSERT INTO messages (wamid, wa_id, direction, body, type)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (wamid) DO NOTHING`,
    [wamid, waId, direction, body ?? null, type ?? null]
  );
}

// Usadas pelo painel / pela simulacao
export async function listContacts() {
  const { rows } = await pool.query('SELECT * FROM contacts ORDER BY last_message_at DESC');
  return rows;
}

export async function funnelCounts() {
  const { rows } = await pool.query(
    'SELECT stage, COUNT(*)::int AS n FROM contacts GROUP BY stage'
  );
  return rows;
}

// Remove um contato e seus registros (util em testes)
export async function removeContact(waId) {
  await pool.query('DELETE FROM messages WHERE wa_id = $1', [waId]);
  await pool.query('DELETE FROM events   WHERE wa_id = $1', [waId]);
  await pool.query('DELETE FROM contacts WHERE wa_id = $1', [waId]);
}

export async function close() {
  await pool.end();
}

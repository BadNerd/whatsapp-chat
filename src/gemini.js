// src/gemini.js — chamada a API do Gemini (Google AI Studio).
import { config } from './config.js';

const endpoint = () =>
  `https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent`;

/**
 * Chama o Gemini.
 * @param {object} p
 * @param {Array}  p.contents          historico no formato [{role:'user'|'model', parts:[{text}]}]
 * @param {string} p.systemInstruction instrucoes do sistema
 * @param {Array}  [p.tools]           function declarations
 * @returns {Promise<{text:string, functionCalls:Array<{name:string,args:object}>}>}
 */
export async function generate({ contents, systemInstruction, tools }) {
  const body = {
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents,
    generationConfig: { temperature: 0.4, maxOutputTokens: 400 },
  };
  if (tools?.length) body.tools = [{ functionDeclarations: tools }];

  const res = await fetch(endpoint(), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': config.geminiApiKey,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Gemini ${res.status}: ${detail.slice(0, 300)}`);
  }

  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  const text = parts
    .filter((p) => p.text)
    .map((p) => p.text)
    .join('\n')
    .trim();
  const functionCalls = parts.filter((p) => p.functionCall).map((p) => p.functionCall);
  return { text, functionCalls };
}

require('dotenv').config();
const Groq = require('groq-sdk');

let groq;
try {
  groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  console.log('✅ Groq AI initialized');
} catch (err) {
  console.error('❌ Groq init failed:', err.message);
}

async function chat(userPrompt, systemPrompt = '', history = [], maxTokens = 500) {
  if (!groq) throw new Error('Groq client not initialized — check GROQ_API_KEY in .env');

  const messages = [];
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
  for (const h of history) messages.push({ role: h.role, content: h.content });
  messages.push({ role: 'user', content: userPrompt });

  const res = await groq.chat.completions.create({
    model: 'llama-3.1-8b-instant',
    messages,
    max_tokens: maxTokens,
    temperature: 0.1,
  });

  return res.choices[0].message.content;
}

function extractJSON(raw) {
  // Try direct parse first
  try {
    return JSON.parse(raw.trim());
  } catch {}

  // Strip markdown fences
  let cleaned = raw
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {}

  // Extract first { ... } block
  const objMatch = raw.match(/\{[\s\S]*\}/);
  if (objMatch) {
    try {
      return JSON.parse(objMatch[0]);
    } catch {}
  }

  // Extract first [ ... ] block
  const arrMatch = raw.match(/\[[\s\S]*\]/);
  if (arrMatch) {
    try {
      return JSON.parse(arrMatch[0]);
    } catch {}
  }

  console.error('❌ Could not extract JSON from:', raw);
  throw new Error('AI returned invalid JSON. Please try again.');
}

async function chatJSON(prompt, systemPrompt = '', maxTokens = 800) {
  const jsonSystem = (systemPrompt ? systemPrompt + '\n\n' : '') +
    'Respond with RAW JSON only. No markdown, no backticks, no explanation. Start your response with { or [ directly.';

  const raw = await chat(prompt, jsonSystem, [], maxTokens);
  console.log('AI raw response:', raw.substring(0, 200));
  return extractJSON(raw);
}

module.exports = { chat, chatJSON };
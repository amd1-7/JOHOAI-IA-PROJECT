const axios = require('axios');

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const MODEL = process.env.MODEL || 'llama3.2:3b';

async function generate(system, prompt) {
  const res = await axios.post(`${OLLAMA_URL}/api/generate`, {
    model: MODEL,
    system: system,
    prompt: prompt,
    stream: false,
  }, { timeout: 60000 });
  return res.data.response;
}

async function summarizeArticle(article, language) {
  const system = `You are a friendly dev news assistant. Respond in ${language}. Be concise and engaging. Use a casual, approachable tone.`;
  const prompt = `Summarize this article in 2-3 short sentences. Make it interesting and easy to read:\nTitle: ${article.title}\nContent: ${article.body}`;
  return generate(system, prompt);
}

async function isITQuestion(question) {
  const system = 'You are a strict classifier. Answer ONLY "yes" or "no", nothing else.';
  const prompt = `Is the following question related to IT, software development, programming, tech, or computer science?\nQuestion: ${question}`;
  const res = await generate(system, prompt);
  return res.trim().toLowerCase().startsWith('yes');
}

async function answerQuestion(question, articles, language) {
  const context = articles
    .map((a, i) => `[${a.title}]: ${a.body.slice(0, 500)}`)
    .join('\n\n');

  const system = `You are a friendly dev news assistant. Respond in ${language}. Answer concisely in 3-5 sentences max. Use a casual, approachable tone. Base your answer on the provided articles.`;
  const prompt = `Articles:\n${context}\n\nQuestion: ${question}`;
  return generate(system, prompt);
}

module.exports = { summarizeArticle, answerQuestion, isITQuestion };

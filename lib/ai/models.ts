/**
 * Groq chat model used for resume parsing, skill matching and question generation.
 * Groq retires models regularly (llama-3.3-70b-versatile was removed), so it's configurable:
 * set GROQ_MODEL in .env to switch without a code change.
 */
export const GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b'

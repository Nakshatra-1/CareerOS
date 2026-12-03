export function getGroqConfigStatus() {
  const apiKey = process.env.GROQ_API_KEY;
  const configured = Boolean(
    apiKey &&
      apiKey.trim().length > 0 &&
      apiKey.trim() !== 'your_groq_api_key_here'
  );

  return {
    provider: 'groq',
    configured,
    model: (process.env.GROQ_MODEL || 'openai/gpt-oss-120b').trim(),
  };
}

const MAX_PROMPT_LENGTH = 50000;
const SENSITIVE_MARKERS = [
  /identity document/i,
  /id number/i,
  /passport/i,
  /bank account/i,
  /banking details/i,
  /signature/i,
  /credit card/i
];

const json = (statusCode, body) => ({
  statusCode,
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  },
  body: JSON.stringify(body)
});

function extractOutputText(payload) {
  if (typeof payload.output_text === 'string' && payload.output_text.trim()) {
    return payload.output_text.trim();
  }
  if (!Array.isArray(payload.output)) return '';
  return payload.output
    .flatMap(item => Array.isArray(item.content) ? item.content : [])
    .filter(content => content.type === 'output_text' && typeof content.text === 'string')
    .map(content => content.text)
    .join('\n')
    .trim();
}

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return json(405, { error: 'Method not allowed.' });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL;
  if (!apiKey || !model) {
    return json(503, {
      error: 'AI mode is not configured. Add OPENAI_API_KEY and OPENAI_MODEL as Netlify environment variables, then redeploy the site.'
    });
  }

  let request;
  try {
    request = JSON.parse(event.body || '{}');
  } catch (_error) {
    return json(400, { error: 'Invalid request body.' });
  }

  const prompt = typeof request.prompt === 'string' ? request.prompt.trim() : '';
  if (!prompt || prompt.length > MAX_PROMPT_LENGTH) {
    return json(400, { error: 'Prompt is empty or exceeds the permitted length.' });
  }

  if (SENSITIVE_MARKERS.some(marker => marker.test(prompt))) {
    return json(400, {
      error: 'Remove possible identity, banking, signature or unnecessary personal-data references before sending content to AI.'
    });
  }

  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model,
        store: false,
        instructions: 'You are preparing internal draft residential property marketing material for Blue Lily Properties in South Africa. Never invent facts. Mark uncertain claims for verification. Avoid sensitive targeting and unsupported legal, safety, financial, school or investment claims. Use South African English and practical headings or tables where useful.',
        input: prompt,
        max_output_tokens: 8000
      })
    });

    const payload = await response.json();
    if (!response.ok) {
      const detail = payload?.error?.message || 'The AI request could not be completed.';
      return json(response.status, { error: detail });
    }

    const output = extractOutputText(payload);
    if (!output) return json(502, { error: 'No readable AI output was returned.' });
    return json(200, { output });
  } catch (_error) {
    return json(502, { error: 'The AI service could not be reached from the serverless function.' });
  }
};

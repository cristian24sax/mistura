const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) return json({ suggestions: [], source: 'none', warning: 'GEMINI_API_KEY is not configured' }, 500);

  let participants: { dish?: string; beverage?: string; preference?: string }[] = [];
  let totalPeople = 0;
  let previousSuggestions: string[] = [];
  let requestText = '';

  try {
    const payload = await request.json();
    participants = payload.participants || [];
    totalPeople = payload.totalPeople || 0;
    previousSuggestions = payload.previousSuggestions || [];
    requestText = payload.request || '';

    const existingDishes = participants
      .map((item) => `${item.dish || ''}${item.beverage ? `; bebida: ${item.beverage}` : ''}${item.preference ? `; nota: ${item.preference}` : ''}`)
      .filter(Boolean)
      .join(', ');

    const prompt = `You are an expert advisor on Peruvian cuisine for a family gathering.

People: ${totalPeople}
Already registered dishes: ${existingDishes || 'none'}
Suggestions shown in previous rounds: ${previousSuggestions.join(', ') || 'none'}
Family preference or idea: ${requestText || 'none; suggest options directly'}

Generate up to 4 new recommendations based on your knowledge of Peruvian gastronomy. Do not use a fixed catalog and do not repeat registered dishes or suggestions shown in previous rounds. Treat clearly different variants as different contributions: "seco de pollo" and "seco de res" are allowed together, while the exact same dish must not be repeated. Preserve the protein or other variant in each dish name. Use the family preference when provided; otherwise suggest options directly. Remember this is a buffet: the family does not need to prepare one exact portion per attendee. Consider any Peruvian dish, appetizer, main dish, side dish, dessert, or drink suitable for sharing. Suggestions must be real Peruvian dishes.

Respond only with valid JSON in this exact shape:
{"suggestions":[{"name":"...","category":"...","servings":0,"reason":"..."}]}`;

    const model = Deno.env.get('GEMINI_MODEL') || 'gemini-3.5-flash-lite';
    const searchEnabled = Boolean(requestText.trim());
    const requestBody = {
      model,
      input: prompt,
      system_instruction: 'Return only valid JSON. Do not use Markdown or code fences.',
      generation_config: { thinking_level: 'minimal', max_output_tokens: 400 },
      store: false,
    };
    let response = await callGemini(apiKey, { ...requestBody, ...(searchEnabled ? { tools: [{ type: 'google_search', search_types: ['web_search'] }] } : {}) });
    let usedSearch = searchEnabled;

    // If only the Google Search quota is exhausted, retry the same request without web grounding.
    if (response.status === 429 && searchEnabled) {
      await response.text();
      response = await callGemini(apiKey, requestBody);
      usedSearch = false;
    }

    if (!response.ok) {
      const upstreamBody = await response.text();
      console.error('Gemini error:', response.status, upstreamBody);
      const status = response.status === 429 ? 429 : 502;
      return json({ suggestions: [], source: 'none', warning: 'Gemini rejected the request', model, upstreamStatus: response.status, details: upstreamBody }, status);
    }

    const result = await response.json();
    const { text, sources } = extractOutput(result);
    if (!text) throw new Error(`Gemini returned no text: ${JSON.stringify(result).slice(0, 1000)}`);
    const parsed = JSON.parse(text.replace(/^```json\s*|\s*```$/g, '').trim());
    return json({ suggestions: parsed.suggestions || [], sources, source: 'gemini', usedSearch });
  } catch (error) {
    console.error(error);
    const message = error instanceof Error ? error.message : String(error);
    const status = error instanceof DOMException && error.name === 'TimeoutError' ? 504 : 500;
    return json({ suggestions: [], source: 'none', warning: 'Could not generate suggestions with Gemini', details: message }, status);
  }
});

function callGemini(apiKey: string, body: Record<string, unknown>) {
  return fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
}

function extractOutput(result: { output_text?: string; steps?: unknown[] }) {
  if (result.output_text) return { text: result.output_text, sources: [] };
  const textParts: string[] = [];
  const sources: { title: string; url: string }[] = [];
  for (const step of result.steps || []) {
    if (!step || typeof step !== 'object') continue;
    const item = step as { type?: string; content?: unknown[]; output_text?: string };
    if (item.type !== 'model_output') continue;
    if (item.output_text) textParts.push(item.output_text);
    for (const content of item.content || []) {
      if (typeof content === 'string') textParts.push(content);
      else if (content && typeof content === 'object' && 'text' in content) {
        const block = content as { text?: string; annotations?: { type?: string; title?: string; url?: string }[] };
        textParts.push(String(block.text || ''));
        for (const annotation of block.annotations || []) {
          if (annotation.type === 'url_citation' && annotation.url) sources.push({ title: annotation.title || annotation.url, url: annotation.url });
        }
      }
    }
  }
  return { text: textParts.join(''), sources: [...new Map(sources.map((source) => [source.url, source])).values()] };
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
}

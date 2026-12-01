// Optional Bring-Your-Own-Key (BYOK) / Local Ollama client for real stochastic model comparison.
// API keys remain strictly in memory / sessionStorage and never touch localStorage or telemetry.

export async function invokeLiveModel({ provider, apiKey, model, systemPrompt, userPrompt }) {
  const cleanProvider = provider || 'ollama';

  if (cleanProvider === 'ollama') {
    const res = await fetch('http://localhost:11434/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: model || 'llama3.2',
        stream: false,
        messages: [
          ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
          { role: 'user', content: userPrompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Ollama returned HTTP ${res.status}`);
    const data = await res.json();
    return {
      text: data?.message?.content || '',
      modelUsed: data?.model || model || 'ollama-local',
      live: true,
    };
  }

  if (cleanProvider === 'anthropic') {
    if (!apiKey?.trim()) throw new Error('Anthropic API key is required for live Anthropic calls.');
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey.trim(),
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: model || 'claude-3-5-haiku-latest',
        max_tokens: 450,
        system: systemPrompt || 'You are a concise coding assistant.',
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Anthropic HTTP ${res.status}: ${errText.slice(0, 140)}`);
    }
    const data = await res.json();
    const text = (data?.content || []).map((b) => b.text || '').join('\n');
    return { text, modelUsed: data?.model || model, live: true };
  }

  // OpenAI / OpenAI-compatible
  if (!apiKey?.trim()) throw new Error('API key is required for OpenAI-compatible calls.');
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: model || 'gpt-4o-mini',
      max_tokens: 450,
      messages: [
        ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
        { role: 'user', content: userPrompt },
      ],
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`OpenAI HTTP ${res.status}: ${errText.slice(0, 140)}`);
  }
  const data = await res.json();
  return {
    text: data?.choices?.[0]?.message?.content || '',
    modelUsed: data?.model || model,
    live: true,
  };
}

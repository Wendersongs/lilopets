// Conversa com a IA. Funciona com vários fornecedores; a chave fica só no navegador (localStorage).
(function () {
  const FORNECEDORES = {
    openrouter: {
      nome: 'OpenRouter (Claude, GPT, Gemini, modelos grátis…)',
      chaveUrl: 'https://openrouter.ai/settings/keys',
      prefer: [/anthropic\/claude-sonnet/, /anthropic\/claude/],
      async modelos(cfg) {
        const r = await fetch('https://openrouter.ai/api/v1/models');
        if (!r.ok) throw new Error('Não consegui buscar a lista (' + r.status + ')');
        const j = await r.json();
        return j.data.map(m => ({
          id: m.id, nome: m.name || m.id, criado: m.created || 0,
          gratis: m.id.endsWith(':free') || (m.pricing && +m.pricing.prompt === 0 && +m.pricing.completion === 0)
        }));
      },
      async conversar(cfg, sistema, msgs) {
        const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + cfg.chave, 'X-Title': 'Lillopets criar banner' },
          body: JSON.stringify({ model: cfg.modelo, messages: [{ role: 'system', content: sistema }, ...msgs], temperature: 0.3 })
        });
        const j = await lerJson(r);
        return j.choices[0].message.content;
      }
    },
    anthropic: {
      nome: 'Anthropic (Claude direto)',
      chaveUrl: 'https://console.anthropic.com/settings/keys',
      prefer: [/claude-sonnet/, /claude/],
      async modelos(cfg) {
        const r = await fetch('https://api.anthropic.com/v1/models?limit=100', { headers: cabAnthropic(cfg) });
        const j = await lerJson(r);
        return j.data.map(m => ({ id: m.id, nome: m.display_name || m.id, criado: Date.parse(m.created_at) / 1000 || 0 }));
      },
      async conversar(cfg, sistema, msgs) {
        const r = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST', headers: { ...cabAnthropic(cfg), 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: cfg.modelo, max_tokens: 2000, system: sistema, messages: msgs })
        });
        const j = await lerJson(r);
        return j.content.filter(b => b.type === 'text').map(b => b.text).join('');
      }
    },
    gemini: {
      nome: 'Google Gemini (tem cota grátis)',
      chaveUrl: 'https://aistudio.google.com/apikey',
      prefer: [/gemini-.*flash(?!.*lite)/, /gemini/],
      async modelos(cfg) {
        const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=' + encodeURIComponent(cfg.chave));
        const j = await lerJson(r);
        return j.models.filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
          .map(m => ({ id: m.name.replace('models/', ''), nome: m.displayName || m.name, criado: versao(m.name) }));
      },
      async conversar(cfg, sistema, msgs) {
        const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(cfg.modelo) + ':generateContent?key=' + encodeURIComponent(cfg.chave);
        const r = await fetch(url, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: sistema }] },
            contents: msgs.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
            generationConfig: { temperature: 0.3, responseMimeType: 'application/json' }
          })
        });
        const j = await lerJson(r);
        return j.candidates[0].content.parts.map(p => p.text || '').join('');
      }
    },
    compativel: {
      nome: 'Outro compatível com OpenAI (OpenAI, Groq, DeepSeek…)',
      chaveUrl: '',
      prefer: [],
      async modelos(cfg) {
        const r = await fetch(base(cfg) + '/models', { headers: { Authorization: 'Bearer ' + cfg.chave } });
        const j = await lerJson(r);
        return (j.data || []).map(m => ({ id: m.id, nome: m.id, criado: m.created || 0 }));
      },
      async conversar(cfg, sistema, msgs) {
        const r = await fetch(base(cfg) + '/chat/completions', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + cfg.chave },
          body: JSON.stringify({ model: cfg.modelo, messages: [{ role: 'system', content: sistema }, ...msgs] })
        });
        const j = await lerJson(r);
        return j.choices[0].message.content;
      }
    }
  };
  function base(cfg) { return (cfg.base || 'https://api.openai.com/v1').replace(/\/+$/, ''); }
  function versao(nome) { const m = nome.match(/(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) * 1e9 : 0; }
  function cabAnthropic(cfg) {
    return { 'x-api-key': cfg.chave, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' };
  }
  async function lerJson(r) {
    let j = null; try { j = await r.json(); } catch (e) { }
    if (!r.ok) {
      const msg = j && (j.error && (j.error.message || j.error)) || r.statusText;
      const dica = r.status === 401 || r.status === 403 ? ' Confira a chave.' : r.status === 402 ? ' Sem crédito: troque para um modelo grátis.' : r.status === 429 ? ' Limite atingido: espere um pouco ou troque de modelo.' : '';
      throw new Error('Erro ' + r.status + ': ' + (typeof msg === 'string' ? msg : JSON.stringify(msg)) + dica);
    }
    return j;
  }
  // tira o JSON de dentro da resposta (alguns modelos mandam texto ou ``` junto)
  function extrairJson(t) {
    t = String(t || '').replace(/```(?:json)?/g, '');
    const i = t.indexOf('{'), f = t.lastIndexOf('}');
    if (i < 0 || f < i) throw new Error('A IA não respondeu no formato esperado. Tente de novo ou troque de modelo.');
    return JSON.parse(t.slice(i, f + 1));
  }
  function escolherPadrao(lista, prefer) {
    for (const re of prefer) {
      const ok = lista.filter(m => re.test(m.id) && !/:free$/.test(m.id)).sort((a, b) => b.criado - a.criado);
      if (ok.length) return ok[0].id;
    }
    return lista[0] && lista[0].id;
  }
  window.IA = { FORNECEDORES, extrairJson, escolherPadrao };
})();

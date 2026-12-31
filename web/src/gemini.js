// Calls Gemini straight from the maker's browser with their own key. The key is never sent to MakeSite's server.
export const MODELS = ['gemini-helium', 'gemini-3.8-flash', 'gemini-3.5-flash-lite'];   // tried in this order

const SYSTEM = `You build complete websites. Reply with ONE self-contained HTML document and nothing else: no explanation, no markdown fences.
Rules:
- Start with <!doctype html>. Put CSS in <style> and JavaScript in <script> inside the file.
- Responsive for phones first, accessible, modern and attractive. Include a <title> and the viewport meta tag.
- Several "pages" are sections of this one file, linked with #anchors.
- The page cannot send or fetch data: no fetch, no form posting, no backend. Storage is not kept between visits.
- Use inline SVG or CSS for graphics. Do not invent image URLs. Scripts may only come from cdnjs.cloudflare.com or cdn.jsdelivr.net.
- Never make sign-in, password or payment forms, never imitate a real company, bank or government, and never make adult, hateful or scam content. If asked for these, make a harmless page saying it cannot be built.
- Do not invent reviews, testimonials, phone numbers or addresses. Use clearly marked placeholders.`;

export function extractHtml(text) {
  const t = String(text).replace(/^\s*```(?:html)?\s*/i, '').replace(/\s*```\s*$/, '');
  const start = t.search(/<!doctype html|<html/i), end = t.toLowerCase().lastIndexOf('</html>');
  if (start < 0 || end < start) throw new Error('Gemini did not return a complete website. Try again.');
  return t.slice(start, end + 7);
}

/** Make a new website, or change `current` when given. */
export async function generateSite({ key, title, prompt, current, fetchFn = fetch }) {
  const ask = current
    ? `Change this website as described. Keep everything else. Return the whole updated file.\n\nChange: ${prompt}\n\nCurrent file:\n${current}`
    : `Website name: ${title}\n\nWhat I want:\n${prompt}`;
  let last = 'Gemini is not available right now. Try again in a minute.';
  for (const model of MODELS) {
    let r;
    try {
      r = await fetchFn(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key.trim() },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM }] }, contents: [{ role: 'user', parts: [{ text: ask }] }], generationConfig: { maxOutputTokens: 65536 } }),
      });
    } catch { throw new Error('Could not reach Gemini. Check your internet connection.'); }
    const j = await r.json().catch(() => ({}));
    if (r.ok) {
      const c = j.candidates?.[0];
      if (c?.finishReason === 'MAX_TOKENS') throw new Error('The website was too long to finish. Ask for something simpler.');
      const text = (c?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
      if (!text) throw new Error('Gemini would not create this. Change your description and try again.');
      return extractHtml(text);
    }
    const msg = String(j.error?.message || '');
    if (r.status === 401 || r.status === 403 || /api key/i.test(msg)) throw new Error('Google rejected that API key. Copy it again from Google AI Studio.');
    if (r.status === 429) last = 'Your Gemini key has reached its limit. Wait a while, or check your quota in AI Studio.';
    else if (![404, 500, 503].includes(r.status)) throw new Error(`Gemini error ${r.status}: ${msg.slice(0, 160)}`);
  }
  throw new Error(last);
}

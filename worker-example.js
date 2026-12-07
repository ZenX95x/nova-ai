// Exemple de backend facultatif Cloudflare Workers AI.
// Ne publie pas de clé secrète dans le code du site.
// Configure un binding AI dans les paramètres du Worker avant utilisation.
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json; charset=utf-8"
};

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (request.method !== "POST") return Response.json({ error: "Méthode non autorisée" }, { status: 405, headers: cors });
    if (!env.AI) return Response.json({ error: "Le service IA n'est pas configuré." }, { status: 503, headers: cors });
    try {
      const body = await request.json();
      const messages = Array.isArray(body.messages) ? body.messages.slice(-12) : [];
      if (!messages.length || messages.some(m => !["user", "assistant"].includes(m.role) || typeof m.content !== "string")) {
        return Response.json({ error: "Messages invalides." }, { status: 400, headers: cors });
      }
      const safeMessages = messages.map(m => ({ role: m.role, content: m.content.slice(0, 2000) }));
      const result = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
        messages: [
          { role: "system", content: "Tu es NOVA, un assistant utile, clair et prudent. Réponds en français sauf demande contraire. Adapte les explications à un adolescent. Ne prétends pas avoir effectué une action que tu n'as pas faite." },
          ...safeMessages
        ]
      });
      return Response.json({ reply: result.response || "Je n'ai pas pu produire de réponse." }, { headers: cors });
    } catch (error) {
      return Response.json({ error: "Le service IA a rencontré un problème. Réessaie plus tard." }, { status: 500, headers: cors });
    }
  }
};
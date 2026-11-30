export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);

    if (request.method === "POST" && url.pathname === "/chat") {
      try {
        const body = await request.json();
        const prompt = (body && body.prompt ? String(body.prompt) : "").trim();

        if (!prompt) {
          return new Response(JSON.stringify({ error: "Falta el campo prompt" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }

        const aiResult = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
          messages: [
            { role: "system", content: "Eres 2B-IA, asistente técnico directo y claro en español." },
            { role: "user", content: prompt }
          ]
        });

        const reply = (aiResult && aiResult.response ? String(aiResult.response) : "Sin respuesta del modelo.").trim();

        const db = env["api-2b-ia"];
        if (db) {
          await db
            .prepare("INSERT INTO chat_logs (prompt, reply) VALUES (?, ?)")
            .bind(prompt, reply)
            .run();
        }

        return new Response(JSON.stringify({ reply }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      } catch (err) {
        return new Response(JSON.stringify({ error: err.message || "Error interno en 2B-IA" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }
    }

    return new Response(JSON.stringify({ status: "2B-IA Worker activo" }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  }
};

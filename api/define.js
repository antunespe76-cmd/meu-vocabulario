

export default {
  async fetch(request) {
    if (request.method !== "POST") {
      return Response.json(
        { error: "Método não permitido." },
        { status: 405 }
      );
    }

    try {
      const entrada = await request.json();
      const nome = String(entrada.word || entrada.palavra || "").trim();
      const apiKey = process.env.GEMINI_API_KEY;

      if (!nome) {
        return Response.json(
          { error: "Informe uma palavra." },
          { status: 400 }
        );
      }

      if (!apiKey) {
        console.error("GEMINI_API_KEY não encontrada.");
        return Response.json(
          { error: "Chave Gemini não configurada na Vercel." },
          { status: 500 }
        );
      }

      const prompt = `
Explique a palavra "${nome}" em português brasileiro.
Use linguagem simples, didática e exemplos contextualizados.
Informe também diferenças de sentido e possíveis pegadinhas.
`;

      const resposta = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/interactions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey
          },
          body: JSON.stringify({
            model: "gemini-3.8-flash",
            input: prompt,
            store: false,
            response_format: {
              type: "text",
              mime_type: "application/json",
              schema: {
                type: "object",
                properties: {
                  grammar: { type: "string" },
                  meaning: { type: "string" },
                  synonyms: { type: "string" },
                  antonyms: { type: "string" },
                  examples: { type: "string" },
                  etymology: { type: "string" },
                  nuances: { type: "string" }
                },
                required: [
                  "grammar",
                  "meaning",
                  "synonyms",
                  "antonyms",
                  "examples",
                  "etymology",
                  "nuances"
                ]
              }
            })
          }),
          signal: AbortSignal.timeout(50000)
        }
      );

      const dados = await resposta.json();

      if (!resposta.ok) {
        console.error("Erro retornado pelo Gemini:", dados);

        return Response.json(
          {
            error: dados.error?.message ||
              "O Gemini recusou a solicitação. Verifique a cota da API."
          },
          { status: 502 }
        );
      }

      const texto = (dados.steps || [])
        .filter(step => step.type === "model_output")
        .flatMap(step => step.content || [])
        .filter(item => item.type === "text")
        .map(item => item.text || "")
        .join("")
        .trim();

      if (!texto) {
        console.error("Resposta sem texto:", dados);

        return Response.json(
          { error: "O Gemini não retornou uma explicação." },
          { status: 502 }
        );
      }

      const limpo = texto
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/, "")
        .trim();

      const resultado = JSON.parse(limpo);

      return Response.json(resultado);

    } catch (erro) {
      console.error("Erro na função define:", erro);

      return Response.json(
        {
          error: erro.name === "TimeoutError"
            ? "O Gemini demorou demais. Tente novamente."
            : "Falha na IA: " + erro.message
        },
        { status: 500 }
      );
    }
  }
};

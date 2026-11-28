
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
      const nome = String(
        entrada.word || entrada.palavra || ""
      ).trim();

      const apiKey = process.env.GEMINI_API_KEY;

      if (!nome) {
        return Response.json(
          { error: "Informe uma palavra." },
          { status: 400 }
        );
      }

      if (!apiKey) {
        return Response.json(
          { error: "Chave Gemini não configurada." },
          { status: 500 }
        );
      }

      const prompt = `
Explique a palavra "${nome}" em português brasileiro.

Use linguagem simples, didática e completa.
Inclua:
- Classe gramatical.
- Significado explicado.
- Sinônimos.
- Antônimos.
- Dois exemplos contextualizados.
- Etimologia, se conhecida.
- Nuances de significado e pegadinhas de concurso.

Não invente etimologias. Se não houver informação
confiável, informe isso.
`;

      const resposta = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt }
                ]
              }
            ],
            generationConfig: {
              responseMimeType: "application/json",
              responseJsonSchema: {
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
              },
              maxOutputTokens: 1200
            })
          }),
          signal: AbortSignal.timeout(25000)
        }
      );

      const dados = await resposta.json();

      if (!resposta.ok) {
        console.error("Erro Gemini:", dados);

        return Response.json(
          {
            error:
              dados.error?.message ||
              "Erro na comunicação com o Gemini."
          },
          { status: 502 }
        );
      }

      const texto =
        dados.candidates?.[0]?.content?.parts
          ?.map(parte => parte.text || "")
          .join("")
          .trim();

      if (!texto) {
        return Response.json(
          { error: "O Gemini não retornou uma explicação." },
          { status: 502 }
        );
      }

      const resultado = JSON.parse(texto);

      return Response.json(resultado);

    } catch (erro) {
      console.error("Erro na função:", erro);

      return Response.json(
        {
          error:
            erro.name === "TimeoutError"
              ? "O Gemini demorou mais de 25 segundos. Tente novamente."
              : erro.message || "Erro ao consultar a IA."
        },
        { status: 500 }
      );
    }
  }
};


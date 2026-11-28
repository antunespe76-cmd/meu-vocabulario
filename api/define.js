
export default {
  async fetch(request) {
    if (request.method !== "POST") {
      return Response.json(
        { error: "Método não permitido." },
        { status: 405 }
      );
    }

    try {
      const { word, palavra } = await request.json();
      const nome = word || palavra;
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
Explique a palavra "${nome}" em português brasileiro,
de forma didática e completa.

Retorne somente um JSON válido, sem comentários ou
blocos de código, com estas propriedades:

{
  "grammar": "classe gramatical",
  "meaning": "significado explicado",
  "synonyms": "sinônimos",
  "antonyms": "antônimos",
  "examples": "dois exemplos contextualizados",
  "etymology": "etimologia",
  "nuances": "diferenças de sentido e pegadinhas"
}`;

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
            store: false
          }),
          signal: AbortSignal.timeout(55000)
        }
      );

      const dados = await resposta.json();

      if (!resposta.ok) {
        return Response.json(
          { error: dados.error?.message || "Erro no Gemini." },
          { status: resposta.status }
        );
      }

      const texto = (dados.steps || [])
        .filter(step => step.type === "model_output")
        .flatMap(step => step.content || [])
        .filter(item => item.type === "text")
        .map(item => item.text)
        .join("");

      if (!texto) {
        throw new Error("A IA não retornou uma explicação.");
      }

      const limpo = texto
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/, "")
        .trim();

      return Response.json(JSON.parse(limpo));

    } catch (erro) {
      return Response.json(
        { error: erro.name === "TimeoutError"
          ? "A IA demorou demais para responder. Tente novamente."
          : erro.message || "Erro ao consultar a IA."
        },
        { status: 500 }
      );
    }
  }
};

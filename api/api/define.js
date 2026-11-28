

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

Retorne somente JSON válido com estas propriedades:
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
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.4
            }
          })
        }
      );

      const dados = await resposta.json();

      if (!resposta.ok) {
        return Response.json(
          { error: dados.error?.message || "Erro no Gemini." },
          { status: resposta.status }
        );
      }

      const texto = dados.candidates?.[0]?.content?.parts
        ?.map(p => p.text || "")
        .join("");

      if (!texto) {
        throw new Error("A IA não retornou uma explicação.");
      }

      return Response.json(JSON.parse(texto));

    } catch (erro) {
      return Response.json(
        { error: erro.message || "Erro ao consultar a IA." },
        { status: 500 }
      );
    }
  }
};

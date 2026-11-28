
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método não permitido." });
  }

  try {
    const word = req.body?.word || req.body?.palavra;
    const apiKey = process.env.GEMINI_API_KEY;

    if (!word) {
      return res.status(400).json({ error: "Informe uma palavra." });
    }

    if (!apiKey) {
      return res.status(500).json({ error: "Chave Gemini não configurada." });
    }

    const prompt = `
Explique a palavra "${word}" em português brasileiro,
de maneira didática, clara e completa.

Retorne somente um JSON válido com estas propriedades:
{
  "grammar": "classe gramatical",
  "meaning": "significado explicado",
  "synonyms": "sinônimos",
  "antonyms": "antônimos",
  "examples": "dois exemplos contextualizados",
  "etymology": "etimologia",
  "nuances": "diferenças de sentido e pegadinhas de uso"
}
`;

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [
            { parts: [{ text: prompt }] }
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.4
          }
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: result.error?.message || "Erro ao consultar o Gemini."
      });
    }

    const answer = result.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("");

    if (!answer) {
      throw new Error("Resposta vazia da IA.");
    }

    return res.status(200).json(JSON.parse(answer));

  } catch (error) {
    return res.status(500).json({
      error: error.message || "Erro ao gerar explicação."
    });
  }
};

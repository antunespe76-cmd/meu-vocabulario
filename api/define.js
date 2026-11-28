

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Método não permitido."
    });
  }

  try {
    const entrada = req.body || {};

    const nome = String(
      entrada.word || entrada.palavra || ""
    ).trim();

    const apiKey = process.env.GEMINI_API_KEY;

    if (!nome) {
      return res.status(400).json({
        error: "Informe uma palavra."
      });
    }

    if (!apiKey) {
      console.error("GEMINI_API_KEY não encontrada.");

      return res.status(500).json({
        error: "Chave Gemini não configurada na Vercel."
      });
    }

    const prompt = `
Explique a palavra "${nome}" em português brasileiro.

Utilize linguagem simples, didática e completa.

Retorne somente um JSON válido com estas propriedades:

{
  "grammar": "classe gramatical",
  "meaning": "significado explicado",
  "synonyms": "sinônimos",
  "antonyms": "antônimos",
  "examples": "dois exemplos contextualizados",
  "etymology": "etimologia, se conhecida",
  "nuances": "diferenças de sentido e pegadinhas de concurso"
}

Não invente informações etimológicas.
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
            temperature: 0.3,
            maxOutputTokens: 1200
          }
        }),

        signal: AbortSignal.timeout(25000)
      }
    );

    const dados = await resposta.json();

    if (!resposta.ok) {
      console.error("Erro Gemini:", dados);

      return res.status(502).json({
        error:
          dados.error?.message ||
          "Erro na comunicação com o Gemini."
      });
    }

    const texto =
      dados.candidates?.[0]?.content?.parts
        ?.map(parte => parte.text || "")
        .join("")
        .trim();

    if (!texto) {
      console.error("Resposta vazia do Gemini:", dados);

      return res.status(502).json({
        error: "O Gemini não retornou uma explicação."
      });
    }

    const limpo = texto
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();

    const resultado = JSON.parse(limpo);

    return res.status(200).json(resultado);

  } catch (erro) {
    console.error("Erro na função define:", erro);

    return res.status(500).json({
      error:
        erro.name === "TimeoutError"
          ? "O Gemini demorou mais de 25 segundos."
          : erro.message || "Erro ao consultar a IA."
    });
  }
}



import { GoogleGenAI } from '@google/genai'

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })

export type ImageInput = {
  base64: string
  mimeType: string
}

export async function askGeminiJSON<T>(
  prompt: string,
  image?: ImageInput | ImageInput[]
): Promise<T> {
  const fullPrompt = `${prompt}\n\nRespond ONLY with valid raw JSON. Do not wrap in markdown code fences.`
  const images = Array.isArray(image) ? image : image ? [image] : []

  let text = '{}'

  if (images.length > 0) {
    const res = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        fullPrompt,
        ...images.map((img) => ({
          inlineData: { data: img.base64, mimeType: img.mimeType },
        })),
      ],
    })
    text = res.text || '{}'
  } else {
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: fullPrompt,
    })
    text = interaction.output_text || '{}'
  }

  const raw = text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim()

  return JSON.parse(raw) as T
}

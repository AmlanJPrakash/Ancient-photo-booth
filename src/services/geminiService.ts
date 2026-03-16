import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function analyzeTimeTraveler(base64Image: string, mimeType: string, eraName: string): Promise<string> {
  const prompt = `Analyze this person's face, expression, and any accessories. Write a fun, short (3-4 sentences) "Time Traveler Profile" for them arriving in ${eraName}. 
  
Describe how their specific features (hair, expression, glasses, etc.) will help them blend in or stand out in this historical period. Be creative, humorous, and write in the second person ("You look like...").`;
  
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: {
      parts: [
        {
          inlineData: {
            data: base64Image,
            mimeType: mimeType,
          },
        },
        {
          text: prompt,
        },
      ],
    },
  });
  
  return response.text || "Time traveler profile could not be generated.";
}

export async function generateHistoricalPhoto(base64Image: string, mimeType: string, eraPrompt: string): Promise<string> {
  const prompt = `Transform this person into a character from ${eraPrompt}. Keep their facial features identical so they are recognizable, but change their clothing, hair styling, and the background to match the era. Make it look like an authentic historical photograph or painting from that time period.`;
  
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-image",
    contents: {
      parts: [
        {
          inlineData: {
            data: base64Image,
            mimeType: mimeType,
          },
        },
        {
          text: prompt,
        },
      ],
    },
  });
  
  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
    }
  }
  
  throw new Error("Failed to generate historical photo.");
}

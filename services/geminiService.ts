import { GoogleGenAI, Type } from "@google/genai";
import { FortuneResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper to convert file to base64
export const fileToGenerativePart = async (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      // Remove the data URL prefix (e.g., "data:image/jpeg;base64,")
      const base64Data = base64String.split(',')[1];
      resolve(base64Data);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

/**
 * Step 1: Analyze the face image (Physiognomy)
 * Uses gemini-2.5-flash-image for efficient vision analysis.
 */
async function analyzeFaceImage(base64Image: string | null): Promise<string> {
  if (!base64Image) return "No image provided by user. Skip physiognomy details.";

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg', // Assuming jpeg/png, standard base64
              data: base64Image
            }
          },
          {
            text: "Analyze this face/ear image for Chinese Physiognomy (Face Reading). Describe the facial structure, ear shape, and any visible moles. Be mystical and interpretive."
          }
        ]
      }
    });
    return response.text || "Could not analyze image.";
  } catch (error) {
    console.error("Face analysis error:", error);
    return "Error analyzing face image.";
  }
}

/**
 * Step 2: Generate the main fortune (Text)
 * Uses gemini-3-pro-preview for complex reasoning and Zi Wei Dou Shu logic.
 */
export async function generateFortune(
  name: string,
  birthDate: string,
  birthTime: string,
  zodiac: string,
  base64Image: string | null
): Promise<FortuneResult> {
  
  // 1. First, get the visual analysis if image exists
  const visualAnalysis = await analyzeFaceImage(base64Image);

  // 2. Generate the structured fortune
  const prompt = `
    You are a grandmaster of Zi Wei Dou Shu (Purple Star Astrology) and Chinese Physiognomy.
    
    User Profile:
    Name: ${name}
    Birth Date: ${birthDate}
    Birth Time: ${birthTime}
    Zodiac: ${zodiac}
    
    Visual Analysis of User's Face/Ears:
    ${visualAnalysis}

    Task:
    Generate a detailed fortune report JSON. 
    1. Calculate the 'Life Palace' and major stars based on the birth info (simulate calculation).
    2. Predict the current year's fortune.
    3. Predict 3 future key milestones (years and events).
    4. Provide the physiognomy analysis based on the visual input description provided above. Focus on Face, Ears, and Moles.
    5. Determine a 'Personality Color' (Hex code and name) that represents their aura.
    6. A short Zi Wei Summary.

    Return ONLY valid JSON.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          currentYearFortune: { type: Type.STRING },
          futureMilestones: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                year: { type: Type.STRING },
                event: { type: Type.STRING },
                description: { type: Type.STRING },
              }
            }
          },
          physiognomyAnalysis: {
            type: Type.OBJECT,
            properties: {
              face: { type: Type.STRING },
              ears: { type: Type.STRING },
              moles: { type: Type.STRING },
            }
          },
          personalityColor: {
            type: Type.OBJECT,
            properties: {
              colorName: { type: Type.STRING },
              hexCode: { type: Type.STRING },
              meaning: { type: Type.STRING },
            }
          },
          ziWeiSummary: { type: Type.STRING },
        }
      }
    }
  });

  if (!response.text) throw new Error("No response from Oracle.");
  
  return JSON.parse(response.text) as FortuneResult;
}

/**
 * Step 3: Generate the Aura Image
 * Uses gemini-3-pro-image-preview
 */
export async function generateAuraImage(colorName: string, meaning: string): Promise<string> {
  try {
    const prompt = `Abstract mystical art representing the spiritual aura color: ${colorName}. ${meaning}. High quality, 4k, ethereal, stars, nebula, deep emotion, cinematic lighting.`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
          imageSize: "1K"
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return "https://picsum.photos/500/500"; // Fallback
  } catch (e) {
    console.error("Image gen error", e);
    return "https://picsum.photos/500/500";
  }
}

/**
 * Chatbot functionality
 */
export const createChatSession = () => {
  return ai.chats.create({
    model: 'gemini-3-pro-preview',
    config: {
      systemInstruction: "You are a mystical fortune teller AI specialized in Zi Wei Dou Shu and Tarot. Speak in a mysterious, wise, yet helpful tone. Keep answers concise but profound.",
    }
  });
};

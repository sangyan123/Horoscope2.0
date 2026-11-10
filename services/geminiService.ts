import { GoogleGenAI, Type } from "@google/genai";
import { FortuneResult, ImagePart } from "../types";

// Lazily constructed: importing this module in mock mode must not build a client
// (it logs "API key should be set" to the console and looks like an error).
let client: GoogleGenAI | null = null;
const getClient = (): GoogleGenAI => {
  if (!client) client = new GoogleGenAI({ apiKey: process.env.API_KEY });
  return client;
};

/**
 * Vision model for physiognomy. Must be a TEXT model that accepts image input —
 * image-GENERATION models (gemini-*-image) return no usable text here.
 */
const FACE_ANALYSIS_MODEL = 'gemini-2.5-flash';

/** Sentinels injected into the fortune prompt so the model stops inventing features. */
const NO_PHOTO = 'NO_PHOTO_PROVIDED';
const ANALYSIS_FAILED = 'IMAGE_ANALYSIS_FAILED';

/** Longest edge after downscaling — the model doesn't need more, uploads shrink 5-10x. */
const MAX_IMAGE_EDGE = 1024;
const JPEG_QUALITY = 0.85;
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

const loadImage = (file: File): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    // Decoding through <img> applies EXIF orientation; canvas alone ignores it,
    // which would rotate half the phone photos taken in portrait.
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode that image. Try a JPEG or PNG.'));
    };
    img.src = url;
  });

/**
 * Downscale and re-encode the uploaded photo, then return the raw base64 payload
 * (no `data:` prefix). Uploading a 12MP original both wastes memory and slows
 * the request for no accuracy gain.
 */
export const fileToGenerativePart = async (file: File): Promise<ImagePart> => {
  if (!file.type.startsWith('image/')) {
    throw new Error('That file is not an image.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Image is larger than 15 MB. Pick a smaller one.');
  }

  const img = await loadImage(file);
  const longestEdge = Math.max(img.naturalWidth, img.naturalHeight) || 1;
  const scale = Math.min(1, MAX_IMAGE_EDGE / longestEdge);
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable in this browser.');

  // JPEG has no alpha channel — paint white first so transparent PNGs don't go black.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const match = /^data:([^;]+);base64,(.*)$/.exec(canvas.toDataURL('image/jpeg', JPEG_QUALITY));
  if (!match) throw new Error('Could not encode that image.');

  return { mimeType: match[1], data: match[2] };
};

/**
 * Step 1: Analyze the face image (Physiognomy)
 * Uses a text vision model so the result is descriptive prose we can feed forward.
 */
async function analyzeFaceImage(photo: ImagePart | null): Promise<string> {
  if (!photo) return NO_PHOTO;

  try {
    const response = await getClient().models.generateContent({
      model: FACE_ANALYSIS_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: photo.mimeType,
              data: photo.data,
            },
          },
          {
            text: "Analyze this face/ear image for Chinese Physiognomy (Face Reading). Describe the facial structure, ear shape, and any clearly visible moles. Only describe what you can actually see. Be mystical and interpretive."
          }
        ]
      }
    });

    const text = response.text?.trim();
    if (!text) {
      console.warn("Face analysis returned no text — physiognomy will be marked unavailable.");
      return ANALYSIS_FAILED;
    }
    return text;
  } catch (error) {
    console.error("Face analysis error:", error);
    return ANALYSIS_FAILED;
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
  photo: ImagePart | null
): Promise<FortuneResult> {
  
  // 1. First, get the visual analysis if image exists
  const visualAnalysis = await analyzeFaceImage(photo);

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
       If the visual analysis above is exactly "${NO_PHOTO}", set face/ears/moles to "No photo provided, so no physiognomy reading was made."
       If it is exactly "${ANALYSIS_FAILED}", set face/ears/moles to "The photo could not be analyzed, so no physiognomy reading was made."
       Never invent facial features that were not described.
    5. Determine a 'Personality Color' (Hex code and name) that represents their aura.
    6. A short Zi Wei Summary.

    Return ONLY valid JSON.
  `;

  const response = await getClient().models.generateContent({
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
    
    const response = await getClient().models.generateContent({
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
  return getClient().chats.create({
    model: 'gemini-3-pro-preview',
    config: {
      systemInstruction: "You are a mystical fortune teller AI specialized in Zi Wei Dou Shu and Tarot. Speak in a mysterious, wise, yet helpful tone. Keep answers concise but profound.",
    }
  });
};

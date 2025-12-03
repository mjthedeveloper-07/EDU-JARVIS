import { GoogleGenAI, Chat } from "@google/genai";
import { SYSTEM_INSTRUCTION } from '../constants';
import { ChatMode, ModelType } from '../types';

// Initialize the API client
const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

let chatSession: Chat | null = null;

export const initChatSession = async (modelName: string = 'gemini-3-pro-preview') => {
  chatSession = ai.chats.create({
    model: modelName,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      temperature: 0.7,
      topK: 40,
      topP: 0.95,
    },
  });
  return chatSession;
};

interface ServiceResponse {
  text: string;
  image?: string;
  sources?: { uri: string; title: string }[];
}

export const sendMessageToGemini = async (
  message: string,
  imageBase64: string | undefined,
  mode: ChatMode = ChatMode.CHAT,
  modelType: ModelType = ModelType.PRO
): Promise<ServiceResponse> => {
  
  try {
    // 1. IMAGE EDITING MODE (Gemini 2.5 Flash Image)
    if (mode === ChatMode.IMAGE_EDIT) {
      if (!imageBase64) {
        throw new Error("Image is required for editing mode.");
      }

      const cleanBase64 = imageBase64.split(',')[1] || imageBase64;
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: 'image/jpeg',
                data: cleanBase64
              }
            },
            { text: message }
          ]
        }
      });

      let generatedImage: string | undefined;
      let generatedText = '';

      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            generatedImage = `data:image/png;base64,${part.inlineData.data}`;
          } else if (part.text) {
            generatedText += part.text;
          }
        }
      }

      return {
        text: generatedText || "Here is your edited image:",
        image: generatedImage
      };
    }

    // 2. SEARCH MODE (Gemini 2.5 Flash + Google Search)
    if (mode === ChatMode.SEARCH) {
      const parts: any[] = [{ text: message }];
      
      if (imageBase64) {
         const cleanBase64 = imageBase64.split(',')[1] || imageBase64;
         parts.unshift({
            inlineData: {
              mimeType: 'image/jpeg',
              data: cleanBase64
            }
         });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts },
        config: {
          tools: [{ googleSearch: {} }]
        }
      });

      const text = response.text || '';
      
      const sources: { uri: string; title: string }[] = [];
      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      
      if (chunks) {
        chunks.forEach((chunk: any) => {
          if (chunk.web) {
            sources.push({
              uri: chunk.web.uri,
              title: chunk.web.title
            });
          }
        });
      }

      return { text, sources };
    }

    // 3. STANDARD CHAT / FAST / THINKING / IMAGE ANALYSIS
    
    // Determine Model and Config
    let selectedModel = 'gemini-3-pro-preview';
    let config: any = {
      systemInstruction: SYSTEM_INSTRUCTION
    };

    if (modelType === ModelType.FAST) {
      selectedModel = 'gemini-2.5-flash-lite';
    } else if (modelType === ModelType.THINKING) {
      selectedModel = 'gemini-3-pro-preview';
      // Add Thinking Config
      config.thinkingConfig = { thinkingBudget: 32768 }; 
      // Do not set maxOutputTokens when using thinking
    }

    // Single Turn (GenerateContent) if Image is present (Image Analysis) or Thinking Mode (stateless preferred for simplicity here, or if chat session reuse is complex with thinking)
    // However, we want to maintain chat history if possible. 
    // Note: Thinking models in preview might work best with generateContent for single complex queries.
    // For this implementation, if Image is present, we MUST use generateContent (multimodal).
    
    if (imageBase64) {
      const cleanBase64 = imageBase64.split(',')[1] || imageBase64;
      const parts = [
        {
          inlineData: {
            mimeType: 'image/jpeg', // Standardize to jpeg/png
            data: cleanBase64
          }
        },
        { text: message }
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview', // Use Pro for image understanding
        contents: { parts },
        config: config
      });

      return { text: response.text || '' };
    }

    // Text-only Chat
    // For simplicity in switching models dynamically, we will use generateContent with history context or just reset session.
    // To support "Thinking" and "Fast" switching, let's just use generateContent for now to ensure config is applied per request correctly without session state conflicts, 
    // OR we re-init session if model changes.
    // Let's try to maintain a session for standard PRO chat, but use generateContent for FAST/THINKING to avoid state complexity in this demo.
    
    // Actually, for "Thinking", it's better to be fresh or handle history carefully. 
    // Let's use `generateContent` for everything in this demo to ensure the specific model/config is used exactly as requested every time.
    // We will prepend history manually if needed, but for now single turn + context is acceptable, or we can just send the message.
    // To make it a true "Chat", we should keep history.
    
    // Re-implementation with simple history management:
    // (In a real app, you'd manage history array manually and pass it to generateContent or use Chats properly)
    // For this demo, let's use the Chat Session for PRO model (default) to keep context, 
    // and generateContent for special modes (Fast/Thinking) to ensure specific model usage.
    
    if (modelType === ModelType.PRO && !imageBase64) {
        if (!chatSession) {
            await initChatSession();
        }
        const result = await chatSession!.sendMessage({ message });
        return { text: result.text || '' };
    } else {
        // Fast or Thinking or Image Analysis
        const response = await ai.models.generateContent({
            model: selectedModel,
            contents: message, // Simplification: we aren't passing full history here for Fast/Thinking in this snippet to keep it robust
            config: config
        });
        return { text: response.text || '' };
    }

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};

export const resetChat = () => {
  chatSession = null;
};
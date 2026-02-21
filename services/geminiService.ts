
import { GoogleGenAI, Modality, Type } from "@google/genai";

const getApiKey = () => {
    // Try to get the injected API_KEY first (for paid/video features)
    const injectedKey = (window as any).process?.env?.API_KEY || process.env.API_KEY;
    if (injectedKey && injectedKey !== 'undefined') return injectedKey;
    
    // Fallback to the environment GEMINI_API_KEY (usually the free key)
    return process.env.GEMINI_API_KEY;
};

const getAi = () => {
    const apiKey = getApiKey();
    if (!apiKey) {
        throw new Error("No API key found. Please select an API key.");
    }
    return new GoogleGenAI({ apiKey: apiKey });
};


const getWhiteningDescription = (intensity: number): string => {
    if (intensity === 1) return "a very subtle, natural brightening, just enough to look healthy and clean";
    if (intensity <= 3) return "a natural whitening, similar to the effect of professional cleaning and polishing";
    if (intensity <= 5) return "a noticeable cosmetic whitening, like using whitening strips for a few weeks";
    if (intensity <= 7) return "a bright, professional cosmetic whitening treatment look";
    if (intensity <= 9) return "a very bright, brilliant 'Hollywood' style white";
    return "an extremely bright, dazzling white, the maximum level of cosmetic whitening";
};

export const detectPupils = async (base64ImageData: string, mimeType: string): Promise<{ leftPupil: {x: number, y: number}, rightPupil: {x: number, y: number} }> => {
    try {
        const ai = getAi();
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: {
                parts: [
                    {
                        inlineData: {
                            data: base64ImageData,
                            mimeType: mimeType,
                        },
                    },
                    {
                        text: `Analyze this image and provide the pixel coordinates for the center of the left and right pupils. The origin (0,0) is the top-left corner. Return a JSON object.`,
                    },
                ],
            },
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        leftPupil: {
                            type: Type.OBJECT,
                            properties: {
                                x: { type: Type.NUMBER },
                                y: { type: Type.NUMBER }
                            },
                            required: ["x", "y"]
                        },
                        rightPupil: {
                            type: Type.OBJECT,
                            properties: {
                                x: { type: Type.NUMBER },
                                y: { type: Type.NUMBER }
                            },
                             required: ["x", "y"]
                        }
                    }
                }
            },
        });
        
        const jsonStr = response.text.trim();
        return JSON.parse(jsonStr);

    } catch (error) {
        console.error("Error in detectPupils:", error);
        throw new Error("Failed to detect pupils with Gemini API.");
    }
};

export const simulateSmileImage = async (base64ImageData: string, mimeType: string, intensity: number): Promise<{ base64: string, mimeType: string }> => {
    try {
        const ai = getAi();
        const whiteningPrompt = getWhiteningDescription(intensity);

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [
                    {
                        inlineData: {
                            data: base64ImageData,
                            mimeType: mimeType,
                        },
                    },
                    {
                        text: `Enhance the smile in this photo to a high-resolution, photorealistic quality. Make the teeth perfectly aligned and apply ${whiteningPrompt}. Maintain all other facial features and the original background without any pixelation or compression artifacts.`,
                    },
                ],
            },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });
        
        const imagePart = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);
        if (imagePart && imagePart.inlineData) {
            return {
                base64: imagePart.inlineData.data,
                mimeType: imagePart.inlineData.mimeType,
            };
        } else {
            throw new Error("No image was returned from the API.");
        }
    } catch (error) {
        console.error("Error in simulateSmileImage:", error);
        throw new Error("Failed to process image with Gemini API.");
    }
};

const videoGenerationMessages = [
    "Warming up the video engine...",
    "Composing the first few frames...",
    "This can take a few minutes, thank you for your patience.",
    "Rendering the smile animation...",
    "Adding cinematic touches...",
    "Finalizing your video, almost there!",
];

export const generateSmileVideo = async (base64ImageData: string, mimeType: string, onProgress: (message: string) => void): Promise<string> => {
    try {
        const ai = getAi();
        onProgress(videoGenerationMessages[0]);
        let operation = await ai.models.generateVideos({
            model: 'veo-3.1-fast-generate-preview',
            prompt: 'A high-quality, cinematic close-up video of this person naturally and gently breaking into a warm, beautiful smile. The movement should be smooth and realistic, showing the transition from a neutral expression to a full, happy smile. 4K detail, photorealistic, vertical orientation.',
            image: {
                imageBytes: base64ImageData,
                mimeType: mimeType,
            },
            config: {
                numberOfVideos: 1,
                resolution: '720p',
                aspectRatio: '9:16'
            },
        });

        let messageIndex = 1;
        while (!operation.done) {
            onProgress(videoGenerationMessages[messageIndex % videoGenerationMessages.length]);
            messageIndex++;
            await new Promise(resolve => setTimeout(resolve, 10000));
            operation = await ai.operations.getVideosOperation({ operation: operation });
        }

        onProgress("Downloading your video...");

        const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
        if (!downloadLink) {
            throw new Error("Video generation completed, but no download link was provided.");
        }

        const videoResponse = await fetch(`${downloadLink}&key=${getApiKey()}`);
        if (!videoResponse.ok) {
            throw new Error(`Failed to download the video file. Status: ${videoResponse.status}`);
        }
        
        const videoBlob = await videoResponse.blob();
        return URL.createObjectURL(videoBlob);

    } catch (error) {
        console.error("Error in generateSmileVideo:", error);
        throw new Error("Failed to generate video with Gemini API.");
    }
};

import { GoogleGenAI } from "@google/genai";

const apiKey = "AIzaSyArqJNTKGHJht_4T_3sqLpbry9s_9pMKLY";
const ai = new GoogleGenAI({ apiKey });

async function testModel() {
    try {
        console.log("Testing gemini-2.0-flash with @google/genai SDK...");
        const response = await ai.models.generateContent({
            model: 'gemini-2.0-flash',
            contents: { parts: [{ text: "Hello, are you working?" }] }
        });

        console.log("Response:", response.text);
    } catch (error) {
        console.error("Error testing model:", error);
    }
}

testModel();

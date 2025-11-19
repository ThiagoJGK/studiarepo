import { GoogleGenAI } from "@google/genai";

const apiKey = "AIzaSyArqJNTKGHJht_4T_3sqLpbry9s_9pMKLY";
const ai = new GoogleGenAI({ apiKey });

async function listModels() {
    try {
        console.log("Listing models via SDK...");
        // Attempt to list models using the SDK. 
        // Note: The exact method signature might vary, so we wrap in try/catch.
        // If this fails, we fall back to REST.
        const response = await ai.models.list();

        console.log("Models found (SDK):");
        // The response might be an async iterable or a simple array wrapper
        if (response && typeof response[Symbol.asyncIterator] === 'function') {
            for await (const model of response) {
                console.log(`- ${model.name}`);
            }
        } else if (Array.isArray(response)) {
            response.forEach(m => console.log(`- ${m.name}`));
        } else {
            console.log("Response structure:", response);
        }

    } catch (error) {
        console.error("Error listing models with SDK:", error.message);

        // Fallback to REST API
        try {
            console.log("\nAttempting fallback via REST API...");
            const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
            const data = await resp.json();
            if (data.models) {
                console.log("Models found (REST):");
                data.models.forEach(m => console.log(`- ${m.name}`));
            } else {
                console.log("No models found or error in REST:", JSON.stringify(data, null, 2));
            }
        } catch (e) {
            console.error("REST fallback failed:", e);
        }
    }
}

listModels();

import { Elysia, file } from "elysia"
import { staticPlugin } from '@elysiajs/static'

// Store messages and images
const messages: { sender: string, text: string, image?: string }[] = [];

// OpenAI API configuration
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || ''
const OPENAI_ENDPOINT = process.env.OPENAI_ENDPOINT || ''
const MODEL_NAME = 'google/medgemma-27b-it'; // Use a model that supports vision for image processing

async function getBotResponse(text: string, image?: string, systemPrompt?: string): Promise<string> {
    try {
        const content = image 
            ? [
                { type: 'text', text: text },
                // Image is received as a base64-encoded string from the client
                // Format it as a Data URL for OpenAI API
                { type: 'image_url', image_url: { url: image } }
            ]
            : text;

        const systemMessageContent = systemPrompt && systemPrompt.trim() !== '' 
            ? systemPrompt 
            : 'You are an expert in identifying allergies.';

        const response = await fetch(OPENAI_ENDPOINT, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${OPENAI_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: MODEL_NAME,
                messages: [
                    { role: 'system', content: systemMessageContent },
                    { role: 'user', content: content }
                ],
                max_tokens: 300
            })
        });

        if (!response.ok) {
            throw new Error(`OpenAI API error: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        return data.choices[0].message.content || 'Sorry, I couldn\'t generate a response.';
    } catch (error) {
        console.error('Error fetching bot response:', error);
        return 'Error: Could not get response from AI.';
    }
}

const app = new Elysia()
                .use(staticPlugin({ prefix: "/"}))
                .get("/", () => file('./public/index.html'))
                .get("/messages", () => messages)
                .post("/send", async ({ body }) => {
                    const { text, image, systemPrompt } = body as { text: string, image?: string, systemPrompt?: string };
                    messages.push({ sender: 'user', text, image });
                    
                    // Get response from OpenAI-compatible endpoint
                    const botResponse = await getBotResponse(text, image, systemPrompt);
                    messages.push({ sender: 'bot', text: botResponse });
                    
                    return { success: true };
                })
                .listen(3000)

console.log(
  `🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`
);

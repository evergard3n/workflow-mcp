import { OPENROUTER_API_KEY } from "@/helpers/env";
import z, { string } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";

/**
 * GeminiOpenRouterFunctions - Uses OpenRouter API with Gemini 2.5 Flash model
 * Implements the same interface as GeminiFunctions but routes through OpenRouter
 */
export async function generate({
  prompt,
  apiKey,
}: {
  prompt: string;
  apiKey?: string;
}): Promise<string> {
  const response = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey || OPENROUTER_API_KEY}`,
        "HTTP-Referer": "https://github.com/yourusername/mcp-thesis",
        "X-Title": "MCP Thesis - Use Case Management",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "user", content: prompt }],
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenRouter API error: ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  const content = data.choices[0].message.content;
  console.log(content + "\n");
  return content;
}

export async function generateStructured<T extends z.ZodType>({
  prompt,
  schema,
  apiKey,
}: {
  prompt: string;
  schema: T;
  apiKey?: string;
}): Promise<z.infer<T>> {
  const jsonSchema = zodToJsonSchema(schema);

  const response = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey || OPENROUTER_API_KEY}`,
        "HTTP-Referer": "https://github.com/yourusername/mcp-thesis",
        "X-Title": "MCP Thesis - Use Case Management",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "user", content: prompt }],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "response_schema",
            strict: true,
            schema: jsonSchema,
          },
        },
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenRouter API error: ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  const content = data.choices[0].message.content;
  console.log(content + "\n");
  let cleanedText = content.trim();
  if (cleanedText.startsWith("```json")) {
    cleanedText = cleanedText.slice(7); // Remove ```json
  } else if (cleanedText.startsWith("```")) {
    cleanedText = cleanedText.slice(3); // Remove ```
  }
  if (cleanedText.endsWith("```")) {
    cleanedText = cleanedText.slice(0, -3); // Remove trailing ```
  }
  cleanedText = cleanedText.trim();

  return schema.parse(JSON.parse(cleanedText));
}

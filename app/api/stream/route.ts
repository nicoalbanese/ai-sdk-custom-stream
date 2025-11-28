import { tools } from "@/ai/tools";
import { generateId, stepCountIs, streamText } from "ai";

const encoder = new TextEncoder();
const encodeChunk = (data: Record<string, unknown>) =>
  encoder.encode(JSON.stringify(data) + "\n");

export async function POST(request: Request) {
  const { prompt } = await request.json();
  const result = streamText({
    prompt,
    model: "gpt-5.1-instant",
    tools,
    stopWhen: stepCountIs(5),
  });

  const stream = new ReadableStream({
    async start(controller) {
      const messageId = generateId();
      let stepId: string | undefined;

      controller.enqueue(encodeChunk({ type: "start", messageId }));

      for await (const part of result.fullStream) {
        let data: Record<string, unknown> | null = null;

        switch (part.type) {
          case "start-step":
            stepId = generateId();
            break;
          case "text-delta":
            data = { type: "text-delta", textDelta: part.text };
            break;
          case "tool-call":
            data = {
              type: "tool-call",
              toolName: part.toolName,
              input: part.input,
            };
            break;
          case "tool-result":
            data = {
              type: "tool-result",
              toolName: part.toolName,
              output: part.output,
            };
            break;
        }

        if (data) {
          controller.enqueue(encodeChunk({ ...data, messageId, stepId }));
        }
      }

      controller.enqueue(encodeChunk({ type: "end", messageId }));

      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Transfer-Encoding": "chunked",
    },
  });
}

import { tools } from "@/ai/tools";
import { generateId, stepCountIs, streamText } from "ai";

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
      let stepId;
      const encoder = new TextEncoder();

      controller.enqueue(
        encoder.encode(JSON.stringify({ type: "start" }) + "\n"),
      );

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
          controller.enqueue(
            encoder.encode(JSON.stringify({ ...data, stepId }) + "\n"),
          );
        }
      }

      controller.enqueue(
        encoder.encode(JSON.stringify({ type: "end", stepId }) + "\n"),
      );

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

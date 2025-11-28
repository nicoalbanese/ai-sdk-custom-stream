import { tools } from "@/ai/tools"; // your tools
import { streamText } from "ai";

export type StreamEvent =
  | { type: "text"; text: string }
  | { type: "tool-call"; toolName: string; input: unknown }
  | { type: "tool-result"; toolName: string; result: unknown };

const encoder = new TextEncoder();

export async function POST(request: Request) {
  const { prompt } = await request.json();

  const result = streamText({
    prompt,
    model: "anthropic/claude-sonnet-4.5",
    tools,
  });

  const formatEvent = (data: StreamEvent) => {
    return encoder.encode("data: " + JSON.stringify(data) + "\n\n");
  };

  const stream = new ReadableStream({
    async start(controller) {
      for await (const part of result.fullStream) {
        switch (part.type) {
          case "text-delta":
            controller.enqueue(formatEvent({ type: "text", text: part.text }));
            break;
          case "tool-call":
            controller.enqueue(
              formatEvent({
                type: "tool-call",
                toolName: part.toolName,
                input: part.input,
              }),
            );
            break;
          case "tool-result":
            controller.enqueue(
              formatEvent({
                type: "tool-result",
                toolName: part.toolName,
                result: part.output,
              }),
            );
            break;
        }
      }
      controller.close();
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream" },
  });
}

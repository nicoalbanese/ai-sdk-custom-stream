"use client";

import { useState } from "react";

type StreamPart =
  | { type: "start" }
  | { type: "text-delta"; textDelta: string; stepId: string }
  | { type: "tool-call"; toolName: string; input: unknown; stepId: string }
  | { type: "tool-result"; toolName: string; output: unknown; stepId: string }
  | { type: "end"; stepId: string };

type Step = {
  id: string;
  text: string;
  toolCalls: { toolName: string; input: unknown; output?: unknown }[];
};

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [steps, setSteps] = useState<Step[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);

  const handleSubmit = async () => {
    setSteps([]);
    setIsStreaming(true);

    const response = await fetch("/api/stream", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
    });

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();

    if (reader) {
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (line.trim()) {
            const part = JSON.parse(line) as StreamPart;
            handlePart(part);
          }
        }
      }
    }

    setIsStreaming(false);
  };

  const handlePart = (part: StreamPart) => {
    switch (part.type) {
      case "text-delta":
        setSteps((prev) => {
          const existing = prev.find((s) => s.id === part.stepId);
          if (existing) {
            return prev.map((s) =>
              s.id === part.stepId ? { ...s, text: s.text + part.textDelta } : s
            );
          }
          return [...prev, { id: part.stepId, text: part.textDelta, toolCalls: [] }];
        });
        break;
      case "tool-call":
        setSteps((prev) => {
          const existing = prev.find((s) => s.id === part.stepId);
          if (existing) {
            return prev.map((s) =>
              s.id === part.stepId
                ? { ...s, toolCalls: [...s.toolCalls, { toolName: part.toolName, input: part.input }] }
                : s
            );
          }
          return [...prev, { id: part.stepId, text: "", toolCalls: [{ toolName: part.toolName, input: part.input }] }];
        });
        break;
      case "tool-result":
        setSteps((prev) =>
          prev.map((s) =>
            s.id === part.stepId
              ? {
                  ...s,
                  toolCalls: s.toolCalls.map((tc) =>
                    tc.toolName === part.toolName && tc.output === undefined
                      ? { ...tc, output: part.output }
                      : tc
                  ),
                }
              : s
          )
        );
        break;
    }
  };

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-lg font-medium mb-6">Stream</h1>

        <div className="flex gap-2 mb-8">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Enter a prompt..."
            className="flex-1 bg-zinc-900 border border-zinc-800 rounded px-3 py-2 text-sm placeholder:text-zinc-600 focus:outline-none focus:border-zinc-700"
          />
          <button
            onClick={handleSubmit}
            disabled={isStreaming}
            className="bg-zinc-100 text-zinc-900 px-4 py-2 rounded text-sm font-medium disabled:opacity-50"
          >
            {isStreaming ? "..." : "Send"}
          </button>
        </div>

        <div className="space-y-3">
          {steps.length === 0 && !isStreaming && (
            <p className="text-zinc-600 text-sm">Output will appear here...</p>
          )}

          {steps.map((step, index) => (
            <div key={step.id} className="border border-zinc-800 rounded-lg p-4">
              <div className="text-xs text-zinc-500 mb-3 font-mono">
                step {index + 1}
              </div>

              {step.text && (
                <p className="text-sm whitespace-pre-wrap mb-3">{step.text}</p>
              )}

              {step.toolCalls.length > 0 && (
                <div className="space-y-2">
                  {step.toolCalls.map((tc, i) => (
                    <div key={i} className="bg-zinc-900 rounded p-3 text-xs font-mono">
                      <div className="text-zinc-400 mb-2">{tc.toolName}</div>
                      <pre className="text-zinc-500 overflow-auto">{JSON.stringify(tc.input, null, 2)}</pre>
                      {tc.output !== undefined && (
                        <pre className="text-zinc-300 mt-2 pt-2 border-t border-zinc-800 overflow-auto">
                          {JSON.stringify(tc.output, null, 2)}
                        </pre>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

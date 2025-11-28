"use client";

import { useState } from "react";

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [output, setOutput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);

  const handleSubmit = async () => {
    setOutput("");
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
            const parsed = JSON.parse(line);
            setOutput((prev) => prev + JSON.stringify(parsed, null, 2) + "\n\n");
          }
        }
      }
    }

    setIsStreaming(false);
  };

  return (
    <main className="p-8 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Stream Demo</h1>
      <div className="flex gap-2 mb-4">
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Enter a prompt..."
          className="flex-1 border rounded px-3 py-2"
        />
        <button
          onClick={handleSubmit}
          disabled={isStreaming}
          className="bg-blue-500 text-white px-4 py-2 rounded disabled:opacity-50"
        >
          {isStreaming ? "Streaming..." : "Send"}
        </button>
      </div>
      <pre className="bg-zinc-100 dark:bg-zinc-900 p-4 rounded whitespace-pre-wrap min-h-[200px]">
        {output || "Output will appear here..."}
      </pre>
    </main>
  );
}

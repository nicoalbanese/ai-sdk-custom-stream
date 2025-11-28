# Custom Streaming with Tool Execution

Create custom AI streams using the Vercel AI SDK. This example shows how to stream LLM responses with tool calls using Server-Sent Events.

## Quick Start

1. Set up your environment variable:
   ```bash
   export AI_GATEWAY_API_KEY=your_api_key_here
   ```

2. Install dependencies:
   ```bash
   pnpm install
   ```

3. Run the dev server:
   ```bash
   pnpm dev
   ```

4. Open http://localhost:3000

## How It Works

- **Server** (`app/api/stream/route.ts`): Uses `streamText` to process prompts and tool calls, then formats each event as a Server-Sent Event and streams it to the client.
- **Client** (`app/page.tsx`): Fetches the stream, parses each SSE event, and displays the responses.

## Learn More

See [COOKBOOK.md](./COOKBOOK.md) for detailed implementation.

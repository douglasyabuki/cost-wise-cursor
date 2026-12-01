import type { IncomingMessage, ServerResponse } from "node:http";

const LEADERBOARD_URL = "https://aicodingdaily.com/mcp/leaderboard";

/**
 * Serves the public leaderboard by issuing a fixed server-to-server MCP request.
 * @param request - Incoming HTTP request. The route accepts GET.
 * @param response - HTTP response that receives the leaderboard or a JSON error.
 * @returns A promise that resolves when the response has been written.
 */
const handleAiCodingDaily = async (
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> => {
  response.setHeader("Content-Type", "application/json; charset=utf-8");

  if (request.method !== "GET") {
    response.statusCode = 405;
    response.setHeader("Allow", "GET");
    response.end(JSON.stringify({ message: "Only GET is supported." }));
    return;
  }

  try {
    const upstream = await fetch(LEADERBOARD_URL, {
      method: "POST",
      signal: AbortSignal.timeout(10_000),
      headers: {
        Accept: "application/json, text/event-stream",
        "Content-Type": "application/json",
        "MCP-Protocol-Version": "2025-06-18",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "query-leaderboard", arguments: { limit: 200 } },
      }),
    });

    if (!upstream.ok) {
      throw new Error(`Leaderboard request returned HTTP ${upstream.status}.`);
    }

    const payload: unknown = await upstream.json();

    response.end(JSON.stringify(payload));
  } catch (error) {
    console.error("AI Coding Daily leaderboard request failed.", error);
    response.statusCode = 502;
    response.end(
      JSON.stringify({
        message: "Could not load the AI Coding Daily leaderboard.",
      }),
    );
  }
};

export default handleAiCodingDaily;

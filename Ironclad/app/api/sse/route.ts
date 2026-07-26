import { sseRegistry } from "@/lib/sse";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { readable, writable } = new TransformStream();
  const writer = writable.getWriter();
  const encoder = new TextEncoder();

  const clientId = Math.random().toString(36).substring(7);

  // Send initial connection message
  try {
    await writer.write(encoder.encode("event: open\ndata: connected\n\n"));
  } catch (err) {
    console.error("[SSE] Initial write error:", err);
  }

  const writeMessage = (message: string) => {
    try {
      writer.write(encoder.encode(message));
    } catch (e) {
      console.warn(`[SSE] Write failed for client ${clientId}, closing connection.`, e);
      sseRegistry.remove(clientId);
    }
  };

  sseRegistry.add({
    id: clientId,
    write: writeMessage,
  });

  // Clean up on client disconnect
  request.signal.addEventListener("abort", () => {
    sseRegistry.remove(clientId);
    try {
      writer.close();
    } catch (e) {
      // Stream might already be closed
    }
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
    },
  });
}

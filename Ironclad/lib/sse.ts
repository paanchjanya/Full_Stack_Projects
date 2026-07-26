type SSEClient = {
  id: string;
  write: (data: string) => void;
};

// Global registry of active SSE clients
declare global {
  // eslint-disable-next-line no-var
  var sseClients: SSEClient[] | undefined;
}

if (!global.sseClients) {
  global.sseClients = [];
}

export const sseRegistry = {
  add(client: SSEClient) {
    global.sseClients = global.sseClients || [];
    global.sseClients.push(client);
    console.log(`[SSE] Client connected. Active clients: ${global.sseClients.length}`);
  },

  remove(id: string) {
    global.sseClients = global.sseClients || [];
    global.sseClients = global.sseClients.filter((c) => c.id !== id);
    console.log(`[SSE] Client disconnected. Active clients: ${global.sseClients.length}`);
  },

  broadcast(event: string, payload: any) {
    global.sseClients = global.sseClients || [];
    const message = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
    global.sseClients.forEach((client) => {
      try {
        client.write(message);
      } catch (e) {
        console.error(`[SSE] Error writing to client ${client.id}:`, e);
      }
    });
  },
};

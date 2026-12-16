// Memory-held Bearer auth token + WebSocket real-time hub client
let activeAuthToken: string | null = null;

export function setAuthToken(token: string | null) {
  activeAuthToken = token;
}

export function getAuthToken(): string | null {
  return activeAuthToken;
}

export async function apiFetch<T = unknown>(
  url: string,
  options: RequestInit & { json?: unknown } = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (activeAuthToken) {
    headers.set('Authorization', `Bearer ${activeAuthToken}`);
  }
  let body = options.body;
  if (options.json !== undefined) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(options.json);
  }

  const res = await fetch(url, { ...options, headers, body });
  const text = await res.text();
  let data: unknown = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }

  if (!res.ok) {
    const errObj = data as { error?: string };
    throw new Error(errObj?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export interface WsConnection {
  send: (event: string, payload: Record<string, unknown>) => void;
  close: () => void;
}

export function connectWs(
  token: string,
  onEvent: (event: string, payload: Record<string, unknown>) => void
): WsConnection {
  let ws: WebSocket | null = null;
  let closedByUser = false;
  let reconnectTimer: number | undefined;

  const openSocket = () => {
    if (closedByUser) return;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws?token=${encodeURIComponent(token)}`;
    ws = new WebSocket(wsUrl);

    ws.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(ev.data) as { event: string; payload: Record<string, unknown> };
        if (parsed?.event) {
          onEvent(parsed.event, parsed.payload || {});
        }
      } catch {
        // Ignore invalid WS messages
      }
    };

    ws.onclose = () => {
      if (!closedByUser) {
        reconnectTimer = window.setTimeout(openSocket, 2500);
      }
    };
  };

  openSocket();

  return {
    send: (event: string, payload: Record<string, unknown>) => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ event, payload }));
      }
    },
    close: () => {
      closedByUser = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      ws?.close();
    },
  };
}

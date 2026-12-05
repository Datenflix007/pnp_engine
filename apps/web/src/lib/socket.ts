import type {
  AckResult,
  AnyView,
  ClientToServerEvents,
  Command,
  GmMeta,
  HandshakeAuth,
  ServerToClientEvents,
} from '@pnp-engine/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';

export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;
export type ConnectionStatus = 'connecting' | 'online' | 'offline' | 'rejected';

export interface GameConnection<V extends AnyView = AnyView> {
  status: ConnectionStatus;
  error?: string;
  view?: V;
  meta?: GmMeta;
  socket?: GameSocket;
  send: (command: Command) => Promise<void>;
}

/** Verbindet sich mit dem Server, der diese Seite ausgeliefert hat. */
export function useGameConnection<V extends AnyView = AnyView>(
  auth: HandshakeAuth | undefined,
): GameConnection<V> {
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [error, setError] = useState<string>();
  const [view, setView] = useState<V>();
  const [meta, setMeta] = useState<GmMeta>();
  const socketRef = useRef<GameSocket | undefined>(undefined);
  const [, forceRender] = useState(0);
  const authKey = auth === undefined ? '' : JSON.stringify(auth);

  useEffect(() => {
    if (!authKey) return undefined;
    const socket: GameSocket = io({
      auth: JSON.parse(authKey) as HandshakeAuth,
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;
    forceRender((count) => count + 1);
    setStatus('connecting');
    socket.on('connect', () => {
      setStatus('online');
      setError(undefined);
    });
    socket.on('disconnect', () => setStatus('offline'));
    socket.on('connect_error', (problem) => {
      if (/PIN/.test(problem.message)) {
        setStatus('rejected');
        setError(problem.message);
        socket.disconnect();
      } else {
        setStatus('offline');
        setError('Server nicht erreichbar – neuer Versuch läuft …');
      }
    });
    socket.on('view', (next) => setView(next as V));
    socket.on('meta', (next) => setMeta(next));
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = undefined;
    };
  }, [authKey]);

  const send = useCallback(async (command: Command) => {
    const socket = socketRef.current;
    if (!socket) throw new Error('Keine Verbindung.');
    await new Promise<void>((resolve, reject) => {
      socket
        .timeout(10_000)
        .emit('command', command, (timeoutError: Error | null, result?: AckResult) => {
          if (timeoutError) reject(new Error('Server antwortet nicht.'));
          else if (result && !result.ok) reject(new Error(result.error));
          else resolve();
        });
    });
  }, []);

  return {
    status,
    ...(error === undefined ? {} : { error }),
    ...(view === undefined ? {} : { view }),
    ...(meta === undefined ? {} : { meta }),
    ...(socketRef.current === undefined ? {} : { socket: socketRef.current }),
    send,
  };
}

/** Promise-Hülle für Socket-Anfragen mit Bestätigung. */
export function request<T>(
  socket: GameSocket | undefined,
  emit: (socket: GameSocket, ack: (result: AckResult<T>) => void) => void,
  timeoutMs = 15_000,
): Promise<T> {
  return new Promise((resolve, reject) => {
    if (!socket?.connected) {
      reject(new Error('Keine Verbindung zum Server.'));
      return;
    }
    const timer = setTimeout(() => reject(new Error('Server antwortet nicht.')), timeoutMs);
    emit(socket, (result) => {
      clearTimeout(timer);
      if (result.ok) resolve(result.data);
      else reject(new Error(result.error));
    });
  });
}

import { useRef } from 'react';
import { useNow } from './hooks';

interface TimedEvent {
  id: string;
  startedAt: number;
  endsAt?: number | undefined;
  status: 'open' | 'closed';
}

const firstSeen = new Map<string, number>();

/**
 * Restzeit eines Ereignisses in Sekunden. Gerechnet ab dem Moment, in dem
 * dieses Gerät das Ereignis zum ersten Mal sah – so stören falsch gehende
 * Uhren auf Handys nicht.
 */
export function useRemaining(event: TimedEvent | undefined): number | undefined {
  const active = event?.status === 'open' && event.endsAt !== undefined;
  const now = useNow(200, active);
  const ref = useRef(firstSeen);
  if (!event || event.endsAt === undefined) return undefined;
  if (!ref.current.has(event.id)) ref.current.set(event.id, Date.now());
  const seen = ref.current.get(event.id) ?? Date.now();
  const duration = event.endsAt - event.startedAt;
  if (event.status !== 'open') return 0;
  return Math.max(0, (seen + duration - now) / 1000);
}

export function markSeen(id: string): number {
  if (!firstSeen.has(id)) firstSeen.set(id, Date.now());
  return firstSeen.get(id) ?? Date.now();
}

import { createHmac, randomBytes } from 'node:crypto';

// Local best-effort resource protection only when the durable limiter is down.
// No paid provider/CMS is unlocked. Distributed protection still requires the
// database limiter and edge controls. The unknown-peer global window prevents
// untrusted forwarding headers from creating unlimited per-process buckets.
type Window = { count: number; end: number };

export function createEmergencyAssistantBudget({
  globalMax = 300,
  globalWindowMs = 60_000,
  peerMax = 30,
  peerWindowMs = 600_000,
  maxPeers = 2048,
  now = () => performance.now(),
} = {}) {
  const secret = randomBytes(32);
  const peers = new Map<string, Window>();
  let global: Window = { count: 0, end: 0 };
  const retry = (window: Window, time: number) => ({
    retryAfter: Math.max(1, Math.ceil((window.end - time) / 1000)),
  });
  return (address: string | null): { retryAfter: number } | null => {
    const time = now();
    if (time >= global.end) global = { count: 0, end: time + globalWindowMs };
    if (global.count >= globalMax) return retry(global, time);
    global.count++;
    if (!address) return null;

    // The address is already normalized by trustedClientAddress. Never retain
    // raw peer addresses or an identifier reusable across process restarts.
    const key = createHmac('sha256', secret).update(address).digest('hex');
    let peer = peers.get(key);
    if (!peer && peers.size >= maxPeers) {
      for (const [k, window] of peers) if (time >= window.end) peers.delete(k);
      // Do not evict a live budget to admit a new peer. The shared emergency
      // global limit still protects the process when the map is full.
      if (peers.size >= maxPeers) return null;
    }
    if (!peer || time >= peer.end) {
      peer = { count: 0, end: time + peerWindowMs };
      peers.set(key, peer);
    }
    if (peer.count >= peerMax) return retry(peer, time);
    peer.count++;
    return null;
  };
}

export const consumeEmergencyAssistantBudget = createEmergencyAssistantBudget();

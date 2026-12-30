// Decides which clipboard events cross the wire.
//
// Copies used to be dropped whenever they matched the last payload this
// device had sent or received, for the whole life of the service. After the
// other device restarted, rebooted or changed its clipboard without telling
// us, a fresh copy of that same text was thrown away silently and never
// reached it. Only two things are suppressed now, and only briefly:
// - the echo of a payload we just applied (setting the clipboard fires our
//   own listeners), and
// - the duplicate event Android raises for one copy (the app listener and
//   the Shizuku listener both fire).
export const ECHO_WINDOW_MS = 5000;
export const DUPLICATE_WINDOW_MS = 2000;

export function createClipboardDedup(now = () => Date.now()) {
  let inbound = {hash: null, at: 0};
  let outbound = {hash: null, at: 0};
  const recent = (entry, hash, windowMs) =>
    entry.hash === hash && now() - entry.at < windowMs;

  return {
    // True when a local clipboard change should be sent to peers.
    shouldSend(hash) {
      if (recent(inbound, hash, ECHO_WINDOW_MS)) return false;
      if (recent(outbound, hash, DUPLICATE_WINDOW_MS)) return false;
      outbound = {hash, at: now()};
      return true;
    },
    // True when a payload from a peer should be written to the clipboard.
    shouldApply(hash) {
      if (recent(outbound, hash, ECHO_WINDOW_MS)) return false;
      if (recent(inbound, hash, DUPLICATE_WINDOW_MS)) return false;
      inbound = {hash, at: now()};
      return true;
    },
  };
}

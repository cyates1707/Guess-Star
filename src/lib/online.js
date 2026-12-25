// Two-phone play over WebRTC using PeerJS and its free public connection
// service (no account or key). Only the room code goes through that service;
// game messages travel directly between the phones when possible.
import Peer from 'peerjs';

const ALPHABET = 'BCDFGHJKLMNPQRSTVWXYZ23456789'; // no vowels, so no accidental words
const makeCode = () => Array.from({ length: 4 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('');
const peerId = (code) => `guesstar-${code}`;

// Local testing only: ?peerhost=localhost&peerport=9000 in `npm run dev`.
function peerOptions() {
  if (import.meta.env.DEV) {
    const q = new URLSearchParams(location.search);
    if (q.get('peerhost')) return { host: q.get('peerhost'), port: Number(q.get('peerport') || 9000), path: '/', secure: false };
  }
  return {};
}

function friendly(err) {
  switch (err?.type) {
    case 'peer-unavailable':
      return 'No room with that code. Check it and try again.';
    case 'network':
    case 'server-error':
    case 'socket-error':
    case 'socket-closed':
      return 'Could not reach the free connection service. Try again in a minute, or play on one phone.';
    default:
      return 'Could not connect. Try again, or play on one phone.';
  }
}

function wrap(dc, peer) {
  const messageHandlers = new Set();
  const closeHandlers = new Set();
  dc.on('data', (m) => messageHandlers.forEach((h) => h(m)));
  const closed = () => closeHandlers.forEach((h) => h());
  dc.on('close', closed);
  dc.on('error', closed);
  return {
    send: (m) => dc.open && dc.send(m),
    onMessage(cb) {
      messageHandlers.add(cb);
      return () => messageHandlers.delete(cb);
    },
    onClose(cb) {
      closeHandlers.add(cb);
      return () => closeHandlers.delete(cb);
    },
    close() {
      try {
        dc.close();
        peer.destroy();
      } catch {
        /* already closed */
      }
    },
  };
}

// Host: makes a room code and waits for one friend. Returns a cancel function.
export function createRoom({ onCode, onConnected, onError }) {
  let peer = null;
  let tries = 0;
  let taken = false;
  let stopped = false;
  const open = () => {
    const code = makeCode();
    peer = new Peer(peerId(code), peerOptions());
    peer.on('open', () => !stopped && onCode(code));
    peer.on('error', (e) => {
      if (stopped) return;
      if (e.type === 'unavailable-id' && tries++ < 5) {
        peer.destroy();
        open();
      } else onError(friendly(e));
    });
    peer.on('connection', (dc) => {
      if (taken) {
        dc.close();
        return;
      }
      taken = true;
      const conn = wrap(dc, peer);
      const off = conn.onMessage((m) => {
        if (m?.t === 'hello') {
          off();
          onConnected(conn, String(m.name || 'Friend').slice(0, 16));
        }
      });
    });
  };
  open();
  return () => {
    stopped = true;
    if (!taken) peer?.destroy();
  };
}

// Guest: joins a room by code. Returns a cancel function.
export function joinRoom(code, name, { onConnected, onError }) {
  const peer = new Peer(peerOptions());
  let done = false;
  const fail = (msg) => {
    if (done) return;
    done = true;
    peer.destroy();
    onError(msg);
  };
  peer.on('error', (e) => fail(friendly(e)));
  peer.on('open', () => {
    const dc = peer.connect(peerId(code.toUpperCase()), { reliable: true });
    const timer = setTimeout(() => fail('Could not reach that room. Check the code, or ask your friend to try again.'), 20000);
    dc.on('open', () => {
      if (done) return;
      clearTimeout(timer);
      done = true;
      dc.send({ t: 'hello', name });
      onConnected(wrap(dc, peer));
    });
    dc.on('error', () => fail('Could not connect. Try again, or play on one phone.'));
  });
  return () => {
    if (!done) {
      done = true;
      peer.destroy();
    }
  };
}

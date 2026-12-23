import { useState } from 'react';
import { Logo } from './Menus.jsx';
import { useAutoFocus } from './useAutoFocus.js';

// Casual passcode screen for the public site. This only keeps casual
// visitors out: the check runs in the browser, so it is not real security.
// The passcode is stored only as a SHA-256 hash of the lowercase text with spaces
// removed. To change it: node -e "console.log(require('crypto').createHash('sha256').update('newcode').digest('hex'))"
const PASS_HASH = '428d1fe771244f16f297a98317a1e8a7d843929151e31f312c85fec05a618743';
const KEY = 'guesstar.unlocked.v1';

async function sha256(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function isUnlocked() {
  try {
    return localStorage.getItem(KEY) === PASS_HASH;
  } catch {
    return false;
  }
}

export default function Gate({ onUnlock }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);
  const inputRef = useAutoFocus();

  const submit = async (e) => {
    e.preventDefault();
    const hash = await sha256(code.toLowerCase().replace(/\s+/g, ''));
    if (hash === PASS_HASH) {
      try {
        localStorage.setItem(KEY, PASS_HASH);
      } catch {
        /* remember for this visit only */
      }
      onUnlock();
    } else {
      setError(true);
      setCode('');
    }
  };

  return (
    <div className="screen gate">
      <Logo />
      <p className="subtitle">Beta. Enter the passcode to play.</p>
      <form className="names-form" onSubmit={submit}>
        <input
          ref={inputRef}
          data-nav
          className="name-input big"
          type="password"
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setError(false);
          }}
          placeholder="Passcode"
          autoComplete="off"
          enterKeyHint="go"
          aria-label="Passcode"
          aria-invalid={error}
        />
        {error && <div className="wrong-flash">Wrong passcode. Try again.</div>}
        <div className="btn-row center">
          <button data-nav type="submit" className="btn btn-gold btn-big">Enter</button>
        </div>
      </form>
    </div>
  );
}

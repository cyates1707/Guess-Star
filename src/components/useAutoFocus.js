import { useEffect, useRef } from 'react';

// Focuses the element on mount so a remote's OK button works immediately.
export function useAutoFocus(deps = []) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

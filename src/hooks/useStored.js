import { useEffect, useState } from 'react';
import { store } from '../utils.js';

// useState que se recuerda en el navegador
export function useStored(key, initial) {
  const [value, setValue] = useState(() => {
    const saved = store.get(key, undefined);
    return saved === undefined ? initial
      : (typeof initial === 'object' && initial && !Array.isArray(initial) ? { ...initial, ...saved } : saved);
  });
  useEffect(() => { store.set(key, value); }, [key, value]);
  return [value, setValue];
}

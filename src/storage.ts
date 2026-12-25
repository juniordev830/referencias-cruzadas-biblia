import { useEffect, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';

export function storeIfUnchanged(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  key: string,
  expected: string | null,
  next: string,
): boolean {
  const current = storage.getItem(key);
  if (current !== expected && current !== next) return false;
  if (current !== next) storage.setItem(key, next);
  return true;
}

export function useLocalState<T>(key: string, fallback: T, decode: (raw: string) => T): [T, Dispatch<SetStateAction<T>>, string] {
  const [initial] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return { value: raw === null ? fallback : decode(raw), error: '', raw };
    } catch {
      return {
        value: fallback, raw: null,
        error: 'Não foi possível abrir os dados locais. Os registros originais serão preservados e as alterações ficarão nesta sessão.',
      };
    }
  });
  const [state, setState] = useState(initial.value);
  const lastSaved = useRef({ value: initial.value, raw: initial.raw });
  const [error, setError] = useState(initial.error);
  useEffect(() => {
    if (initial.error || Object.is(lastSaved.current.value, state)) return;
    let active = true;
    const persist = () => {
      if (!active) return;
      const raw = JSON.stringify(state);
      if (!storeIfUnchanged(localStorage, key, lastSaved.current.raw, raw)) {
        setError('Outra aba alterou estes dados. As alterações desta aba não foram salvas. Recarregue para abrir a versão mais recente.');
        return;
      }
      lastSaved.current = { value: state, raw };
      setError('');
    };
    const reportFailure = () => {
      if (active) setError('O navegador impediu o armazenamento. As alterações podem se perder ao fechar a página.');
    };

    // Serialize cooperating tabs. Without Web Locks, a comparison followed by
    // a write is not atomic; keep edits in memory rather than risk data loss.
    try {
      if (navigator.locks) void navigator.locks.request('referencias-biblicas:' + key, persist).catch(reportFailure);
      else setError('Este navegador não oferece Web Locks. As alterações ficam nesta sessão, sem substituir os dados salvos.');
    } catch {
      reportFailure();
    }
    return () => { active = false; };
  }, [key, state, initial]);
  return [state, setState, error];
}

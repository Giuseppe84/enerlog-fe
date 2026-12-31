import { useEffect, useState } from "react";

// Carica dati asincroni, ignorando le risposte superate quando cambiano le dipendenze
export function useLoad<T>(loader: () => Promise<T>, deps: unknown[], enabled = true) {
  const [state, setState] = useState<{ data: T | null; loading: boolean; error: boolean }>({
    data: null, loading: true, error: false,
  });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    setState((s) => ({ ...s, loading: true, error: false }));
    loader()
      .then((data) => active && setState({ data, loading: false, error: false }))
      .catch(() => active && setState({ data: null, loading: false, error: true }));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version, enabled]);

  return { ...state, reload: () => setVersion((v) => v + 1) };
}
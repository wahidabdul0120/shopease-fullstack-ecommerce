import { useCallback, useEffect, useRef, useState } from 'react';

/** Runs an async loader whenever deps change; ignores results from superseded calls. */
export function useAsync(loader, deps) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const latest = useRef(0);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  const run = useCallback(() => {
    const id = ++latest.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    loaderRef.current()
      .then((data) => { if (id === latest.current) setState({ data, loading: false, error: null }); })
      .catch((error) => {
        if (id === latest.current && error.name !== 'AbortError') setState({ data: null, loading: false, error });
      });
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { run(); return () => { latest.current += 1; }; }, deps);

  return { ...state, reload: run };
}

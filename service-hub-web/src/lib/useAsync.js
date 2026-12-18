import { useCallback, useEffect, useRef, useState } from "react";

/** Runs an async function on mount / when deps change. Returns {data, error, loading, reload, setData}. */
export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const alive = useRef(0);

  const run = useCallback(() => {
    const id = ++alive.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    fn().then(
      (data) => id === alive.current && setState({ data, error: null, loading: false }),
      (error) => id === alive.current && setState({ data: null, error, loading: false })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    run();
    return () => {
      alive.current++;
    };
  }, [run]);

  const setData = useCallback((updater) => {
    setState((s) => ({ ...s, data: typeof updater === "function" ? updater(s.data) : updater }));
  }, []);

  return { ...state, reload: run, setData };
}

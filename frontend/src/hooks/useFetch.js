import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';
import { errorMessage } from '../utils';

// GET `path` dan ulangi saat path berubah atau reload() dipanggil. path null = tidak mengambil apa pun.
const useFetch = (path) => {
  const [state, setState] = useState({ path: null, data: null, error: null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!path) return;
    let cancelled = false;
    api.get(path)
      .then(res => { if (!cancelled) setState({ path, data: res.data, error: null }); })
      .catch(err => { if (!cancelled) setState({ path, data: null, error: errorMessage(err) }); });
    return () => { cancelled = true; };
  }, [path, tick]);

  const reload = useCallback(() => setTick(t => t + 1), []);
  const current = state.path === path;
  return {
    data: current ? state.data : null,
    error: current ? state.error : null,
    loading: !!path && !current,
    reload,
  };
};

export default useFetch;

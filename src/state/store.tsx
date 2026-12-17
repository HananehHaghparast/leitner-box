import { createContext, useContext, useEffect, useReducer, useState, type Dispatch, type ReactNode } from 'react';
import type { AppData } from '../types';
import { loadData, saveData } from '../storage/storage';
import { initRuntime, runtimeReducer, type RuntimeAction, type SessionRuntime } from './sessionRuntime';

interface StoreValue {
  data: AppData;
  dispatch: Dispatch<RuntimeAction>;
  runtime: SessionRuntime;
  warning: string | null;
  saveFailed: boolean;
  dismissWarning: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(loadData);
  const [runtime, dispatch] = useReducer(runtimeReducer, initial.data, initRuntime);
  const { data, deadline } = runtime;
  const [warning, setWarning] = useState(initial.warning);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    setSaveFailed(!saveData(data));
  }, [data]);

  useEffect(() => {
    if (!deadline) return;
    const expire = () => {
      const now = Date.now();
      if (now >= deadline.at) dispatch({ type: 'expireTimedCard', cardId: deadline.cardId, deadline: deadline.at, now });
    };
    const timer = window.setTimeout(expire, Math.max(0, deadline.at - Date.now()));
    document.addEventListener('visibilitychange', expire);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', expire);
    };
  }, [deadline]);

  const value: StoreValue = { data, dispatch, runtime, warning, saveFailed, dismissWarning: () => setWarning(null) };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (value === null) throw new Error('useStore باید داخل StoreProvider استفاده شود.');
  return value;
}

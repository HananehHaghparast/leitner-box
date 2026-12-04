import { createContext, useContext, useEffect, useReducer, useState, type Dispatch, type ReactNode } from 'react';
import type { AppData } from '../types';
import { loadData, saveData } from '../storage/storage';
import { reducer, type Action } from './reducer';

interface StoreValue {
  data: AppData;
  dispatch: Dispatch<Action>;
  warning: string | null;
  saveFailed: boolean;
  dismissWarning: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(loadData);
  const [data, dispatch] = useReducer(reducer, initial.data);
  const [warning, setWarning] = useState(initial.warning);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    setSaveFailed(!saveData(data));
  }, [data]);

  const value: StoreValue = { data, dispatch, warning, saveFailed, dismissWarning: () => setWarning(null) };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (value === null) throw new Error('useStore باید داخل StoreProvider استفاده شود.');
  return value;
}

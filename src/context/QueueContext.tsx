import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { queueProvider } from '../services/localQueueProvider';
import type {
  AppConfig,
  CreateTokenInput,
  EmployeeStatus,
  QueueState,
  Token,
} from '../types/queue';

interface QueueContextValue {
  state: QueueState;
  now: number;
  createToken: (input: CreateTokenInput) => Token;
  callNextToken: (employeeId: string) => void;
  startServingToken: (tokenId: string) => void;
  completeCurrentService: (employeeId: string) => void;
  cancelToken: (tokenId: string) => void;
  skipToken: (tokenId: string) => void;
  setEmployeeStatus: (employeeId: string, status: EmployeeStatus) => void;
  updateConfig: (partial: Partial<AppConfig>) => void;
  resetDemo: () => void;
}

const QueueContext = createContext<QueueContextValue | null>(null);

export const QueueProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<QueueState>(() => queueProvider.loadState());
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    const unsubscribe = queueProvider.subscribe((nextState) => {
      setState(nextState);
    });
    return unsubscribe;
  }, []);

  // 1-second tick for live countdowns across Tablet & LED Display
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const createToken = useCallback((input: CreateTokenInput): Token => {
    const result = queueProvider.createToken(input);
    setState(result.state);
    return result.token;
  }, []);

  const callNextToken = useCallback((employeeId: string) => {
    setState(queueProvider.callNextToken(employeeId));
  }, []);

  const startServingToken = useCallback((tokenId: string) => {
    setState(queueProvider.startServingToken(tokenId));
  }, []);

  const completeCurrentService = useCallback((employeeId: string) => {
    setState(queueProvider.completeCurrentService(employeeId));
  }, []);

  const cancelToken = useCallback((tokenId: string) => {
    setState(queueProvider.cancelToken(tokenId));
  }, []);

  const skipToken = useCallback((tokenId: string) => {
    setState(queueProvider.skipToken(tokenId));
  }, []);

  const setEmployeeStatus = useCallback((employeeId: string, status: EmployeeStatus) => {
    setState(queueProvider.setEmployeeStatus(employeeId, status));
  }, []);

  const updateConfig = useCallback((partial: Partial<AppConfig>) => {
    setState(queueProvider.updateConfig(partial));
  }, []);

  const resetDemo = useCallback(() => {
    setState(queueProvider.resetDemo());
  }, []);

  return (
    <QueueContext.Provider
      value={{
        state,
        now,
        createToken,
        callNextToken,
        startServingToken,
        completeCurrentService,
        cancelToken,
        skipToken,
        setEmployeeStatus,
        updateConfig,
        resetDemo,
      }}
    >
      {children}
    </QueueContext.Provider>
  );
};

export function useQueue(): QueueContextValue {
  const ctx = useContext(QueueContext);
  if (!ctx) throw new Error('useQueue must be used within QueueProvider');
  return ctx;
}

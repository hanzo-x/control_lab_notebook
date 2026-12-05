'use client';

import { createContext, useContext, type ReactNode } from 'react';

const EagerContext = createContext(false);

export function EagerPlots({ children }: { children: ReactNode }) {
  return <EagerContext.Provider value>{children}</EagerContext.Provider>;
}

export function useEagerPlots(): boolean {
  return useContext(EagerContext);
}

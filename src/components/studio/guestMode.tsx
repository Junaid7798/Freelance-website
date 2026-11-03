'use client';

import { createContext, useContext } from 'react';

const GuestModeContext = createContext(false);

/** True while a signed-out visitor is in Studio: features that need an account (uploads, plans) explain that instead of failing. */
export const GuestModeProvider = GuestModeContext.Provider;

export function useGuestMode(): boolean {
  return useContext(GuestModeContext);
}

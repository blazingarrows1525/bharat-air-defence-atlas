"use client";

import React, { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";

interface MotionContextValue {
  reducedMotion: boolean;
  toggleReducedMotion: () => void;
}

const MotionContext = createContext<MotionContextValue>({
  reducedMotion: false,
  toggleReducedMotion: () => {},
});

function subscribeReducedMotion(callback: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getSystemReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function MotionPreferenceProvider({ children }: { children: React.ReactNode }) {
  const [manualOverride, setManualOverride] = useState<boolean | null>(null);
  const systemPrefersReduced = useSyncExternalStore(
    subscribeReducedMotion,
    getSystemReducedMotion,
    () => false
  );

  const reducedMotion = manualOverride ?? systemPrefersReduced;

  useEffect(() => {
    document.documentElement.setAttribute(
      "data-reduced-motion",
      reducedMotion ? "true" : "false"
    );
  }, [reducedMotion]);

  const toggleReducedMotion = () => {
    setManualOverride((prev) => !(prev ?? systemPrefersReduced));
  };

  return (
    <MotionContext.Provider value={{ reducedMotion, toggleReducedMotion }}>
      {children}
    </MotionContext.Provider>
  );
}

export function useMotionPreference() {
  return useContext(MotionContext);
}

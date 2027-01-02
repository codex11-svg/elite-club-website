"use client";

import { createContext, createElement, useContext, type ReactNode, useSyncExternalStore } from "react";
import { campusDate } from "./eventStatus";

function subscribe(refresh: () => void) {
  const timer = window.setInterval(refresh, 60000);
  window.addEventListener("focus", refresh);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener("focus", refresh);
  };
}

const Day = createContext("");

export function CampusDay({initial, children}: {initial: string; children: ReactNode}) {
  const value = useSyncExternalStore(subscribe, campusDate, () => initial);
  return createElement(Day.Provider, {value}, children);
}

export function useCampusDate() {
  return useContext(Day);
}

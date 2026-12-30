import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

// источник истины — data-theme на <html>, его ставит скрипт в index.html
const root = document.documentElement;
const listeners = new Set<() => void>();

const getTheme = (): Theme => (root.dataset.theme === "dark" ? "dark" : "light");

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const toggleTheme = () => {
  const next: Theme = getTheme() === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  try {
    localStorage.setItem("theme", next);
  } catch {
    // хранилище недоступно — тема просто не запомнится
  }
  listeners.forEach((listener) => listener());
};

export const useTheme = () => ({ theme: useSyncExternalStore(subscribe, getTheme), toggleTheme });

import "../styles/globals.css";
import { NotificationProvider } from "../components/Notification";
import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { toggleDarkMode, applyDarkModeClass } from "../lib/utils";

// localStorage throws when the browser blocks site data
function readSavedMode() {
  try {
    return localStorage.getItem("darkMode");
  } catch {
    return null;
  }
}

function readDarkModePreference() {
  if (typeof window === "undefined") return false;
  const savedPreference = readSavedMode();
  const systemPrefersDark = window.matchMedia(
    "(prefers-color-scheme: dark)"
  ).matches;
  return savedPreference === "true" || (!savedPreference && systemPrefersDark);
}

function MyApp({ Component, pageProps }) {
  const router = useRouter();
  // Initialize to false on both server and client to avoid SSR hydration mismatch
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Sync with user's saved preference after hydration
  useEffect(() => {
    const shouldBeDark = readDarkModePreference();
    setIsDarkMode(shouldBeDark);
    applyDarkModeClass(shouldBeDark);

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (e) => {
      const savedMode = readSavedMode();
      if (savedMode === null) {
        setIsDarkMode(e.matches);
        applyDarkModeClass(e.matches);
      }
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  const handleThemeToggle = (nextMode) => {
    const next = typeof nextMode === "boolean" ? nextMode : !isDarkMode;
    toggleDarkMode(!next); // applies the class and saves the preference
    setIsDarkMode(next);
  };

  return (
    <NotificationProvider>
      <Component
        key={router.route}
        {...pageProps}
        isDarkMode={isDarkMode}
        onThemeToggle={handleThemeToggle}
      />
    </NotificationProvider>
  );
}

export default MyApp;

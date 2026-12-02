import { useState, useEffect } from 'react';
import { Wizard } from './components/wizard/Wizard';
import { SplashScreen } from './components/SplashScreen';
import { Toaster } from './components/ui/toaster';

const SPLASH_SESSION_KEY = 'tuntas-pro-splash-seen';

function shouldShowSplash(): boolean {
  try {
    return window.sessionStorage.getItem(SPLASH_SESSION_KEY) !== 'true';
  } catch {
    return true;
  }
}
function App() {
  const [showSplash, setShowSplash] = useState(shouldShowSplash);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const stored = localStorage.getItem('tuntas-pro-dark');
    if (stored !== null) return stored === 'true';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('tuntas-pro-dark', String(darkMode));
  }, [darkMode]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => {
      const stored = localStorage.getItem('tuntas-pro-dark');
      if (stored === null) setDarkMode(e.matches);
    };
    media.addEventListener('change', handler);
    return () => media.removeEventListener('change', handler);
  }, []);

  const handleSplashComplete = () => {
    try {
      window.sessionStorage.setItem(SPLASH_SESSION_KEY, 'true');
    } catch {
      // Continue normally when session storage is unavailable.
    }
    setShowSplash(false);
  };

  return (
    <>
      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}
      <div aria-hidden={showSplash}>
        <Wizard darkMode={darkMode} onToggleDark={() => setDarkMode((v) => !v)} />
        <Toaster />
      </div>
    </>
  );
}

export default App;

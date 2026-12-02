import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useReportStore } from '../store/report';
import './SplashScreen.css';

interface SplashScreenProps {
  onComplete: () => void;
}

type SplashStatus = 'Memeriksa sesi pengguna' | 'Memuat data awal' | 'Menyiapkan dasbor' | 'Memuat, mohon tunggu…' | 'Siap digunakan';

const MIN_DISPLAY_MS = 2500;
const SLOW_LOADING_MS = 3800;
const MAX_DISPLAY_MS = 4500;
const EXIT_MS = 500;
const LOGO_SRC = '/Logo_Astra_Daihatsu-01_(dari_LARAS_FINAL)_(002).png';

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<SplashStatus>('Memeriksa sesi pengguna');
  const [logoFailed, setLogoFailed] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const settledRef = useRef(false);
  const startedAtRef = useRef(performance.now());

  useEffect(() => {
    let active = true;
    const timers: number[] = [];

    const wait = (duration: number): Promise<void> => new Promise((resolve) => {
      const timer = window.setTimeout(resolve, duration);
      timers.push(timer);
    });

    const finish = () => {
      if (!active || settledRef.current) return;
      settledRef.current = true;
      setProgress(100);
      setStatus('Siap digunakan');
      setIsReady(true);
      const exitTimer = window.setTimeout(() => {
        if (!active) return;
        setIsExiting(true);
        const completeTimer = window.setTimeout(onComplete, EXIT_MS);
        timers.push(completeTimer);
      }, 600);
      timers.push(exitTimer);
    };

    const run = async () => {
      setProgress(12);
      setStatus('Memeriksa sesi pengguna');
      try {
        await Promise.race([
          Promise.all([
            supabase.auth.getSession(),
            useReportStore.persist.rehydrate(),
          ]),
          wait(1200),
        ]);
      } catch {
        // The app can continue when an optional startup check is unavailable.
      }
      if (!active || settledRef.current) return;

      setProgress(42);
      setStatus('Memuat data awal');
      await wait(520);
      if (!active || settledRef.current) return;

      setProgress(76);
      setStatus('Menyiapkan dasbor');
      const remaining = Math.max(0, MIN_DISPLAY_MS - (performance.now() - startedAtRef.current));
      await wait(remaining);
      finish();
    };

    const slowTimer = window.setTimeout(() => {
      if (active && !settledRef.current) {
        setStatus('Memuat, mohon tunggu…');
      }
    }, SLOW_LOADING_MS);
    const maxTimer = window.setTimeout(finish, MAX_DISPLAY_MS);
    timers.push(slowTimer, maxTimer);
    void run();

    return () => {
      active = false;
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [onComplete]);

  const handleSkip = () => {
    if (settledRef.current) return;
    settledRef.current = true;
    setIsExiting(true);
    window.setTimeout(onComplete, EXIT_MS);
  };

  const screenClassName = 'splash-screen' + (isReady ? ' splash-screen--ready' : '') + (isExiting ? ' splash-screen--exiting' : '');

  return (
    <section
      className={screenClassName}
      role="status"
      aria-live="polite"
      aria-label="Memuat aplikasi"
    >
      <div className="splash-grid" aria-hidden="true" />
      <div className="splash-orb splash-orb--blue" aria-hidden="true" />
      <div className="splash-orb splash-orb--red" aria-hidden="true" />
      <div className="splash-scan-line" aria-hidden="true" />
      <div className="splash-hud splash-hud--top-left" aria-hidden="true" />
      <div className="splash-hud splash-hud--top-right" aria-hidden="true" />
      <div className="splash-hud splash-hud--bottom-left" aria-hidden="true" />
      <div className="splash-hud splash-hud--bottom-right" aria-hidden="true" />

      <div className="splash-content">
        <div className="splash-connection" aria-label="Sistem terhubung">
          <span className="splash-connection-dot" aria-hidden="true" />
          <span>SISTEM TERHUBUNG</span>
        </div>

        <div className="splash-logo-wrap">
          {logoFailed ? (
            <p className="splash-logo-fallback" aria-label="Logo Astra Daihatsu">
              <span>ASTRA</span> <strong>DAIHATSU</strong>
            </p>
          ) : (
            <img
              className="splash-logo"
              src={LOGO_SRC}
              alt="Logo Astra Daihatsu"
              width="3508"
              height="771"
              decoding="async"
              fetchPriority="high"
              onError={() => setLogoFailed(true)}
            />
          )}
          <div className="splash-logo-sheen" aria-hidden="true" />
          <div className="splash-ready-glow" aria-hidden="true" />
        </div>

        <div className="splash-divider" aria-hidden="true" />
        <div className="splash-copy">
          <h1>Tuntas Pro</h1>
          <p>Laporan Transparan dan Bertanggungjawab</p>
        </div>

        <div className="splash-progress-area">
          <div className="splash-progress-track" aria-hidden="true">
            <div className="splash-progress-fill" style={{ transform: 'scaleX(' + progress / 100 + ')' }}>
              <span className="splash-progress-shine" />
            </div>
          </div>
          <div className="splash-progress-meta">
            <span>{status}</span>
            <span>{progress}%</span>
          </div>
        </div>
      </div>

      <footer className="splash-footer">
        <span>© {new Date().getFullYear()} Astra Daihatsu. All rights reserved.</span>
        <span>v1.0.0</span>
      </footer>

      <button type="button" className="splash-skip" onClick={handleSkip}>
        Lewati
      </button>
    </section>
  );
}

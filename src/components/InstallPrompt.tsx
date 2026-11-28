'use client';
import { useEffect, useState } from 'react';

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export function InstallPrompt() {
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [iosHint, setIosHint] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone;
    if (standalone) return;

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as InstallEvent);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', () => setEvt(null));

    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    let dismissed = false;
    try { dismissed = localStorage.getItem('cf_ios_hint') === '1'; } catch {}
    if (ios && !dismissed) setIosHint(true);

    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  if (evt) {
    return (
      <button
        className="btn alt"
        onClick={async () => {
          await evt.prompt();
          await evt.userChoice;
          setEvt(null);
        }}
      >
        Install app
      </button>
    );
  }
  if (iosHint) {
    return (
      <p className="hint" role="note">
        To install: tap Share, then Add to Home Screen.
        <button
          className="link"
          onClick={() => {
            try { localStorage.setItem('cf_ios_hint', '1'); } catch {}
            setIosHint(false);
          }}
        >
          Dismiss
        </button>
      </p>
    );
  }
  return null;
}

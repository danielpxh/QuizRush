import { App } from '@capacitor/app';
import { useEffect, useState } from 'react';

/**
 * Tracks whether the app is in the foreground. Combines Capacitor's App
 * lifecycle (native) with the browser's visibilitychange event (web/PWA), so
 * gameplay can pause when the app is backgrounded on any platform.
 */
export function useAppActive(): boolean {
  const [active, setActive] = useState(true);

  useEffect(() => {
    let listener: { remove: () => void } | undefined;

    void App.addListener('appStateChange', ({ isActive }) => {
      setActive(isActive);
    })
      .then((handle) => {
        listener = handle;
      })
      .catch(() => undefined);

    const onVisibility = () => setActive(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      listener?.remove();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return active;
}

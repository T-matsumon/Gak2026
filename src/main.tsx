import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

function Root() {
  const [offlineReady, setOfflineReady] = useState(false);

  useEffect(() => {
    registerSW({
      immediate: true,
      onOfflineReady() {
        setOfflineReady(true);
      },
      onRegisteredSW() {
        if (navigator.serviceWorker?.controller) {
          setOfflineReady(true);
        }
      },
    });
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then(() => setOfflineReady(true))
        .catch(() => {});
    }
  }, []);

  return <App offlineReady={offlineReady} />;
}

const el = document.getElementById('root');
if (el) {
  createRoot(el).render(
    <StrictMode>
      <Root />
    </StrictMode>,
  );
}

import '@fontsource/plus-jakarta-sans/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import '@fontsource/plus-jakarta-sans/latin-800.css';
import '@fontsource/noto-sans-devanagari/devanagari-400.css';
import '@fontsource/noto-sans-devanagari/devanagari-600.css';
import '@fontsource/noto-sans-devanagari/devanagari-700.css';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import { isNativePlatformActive } from './utils/apiBase';
import { runSafeIndexedDbToNativeMigration } from './utils/cloudMediaCache';
import {
  markServiceWorkerOfflineReady,
  requestPersistentDeviceStorage,
} from './utils/network';

createRoot(document.getElementById('root')!).render(<App />);

// Request persistent internal storage immediately so downloaded study material survives restarts & low-disk cleanup
requestPersistentDeviceStorage().catch(() => {});

// On native Capacitor Android, safely copy & verify any legacy IndexedDB media into Directory.Data
if (isNativePlatformActive()) {
  runSafeIndexedDbToNativeMigration().catch(() => {});
  markServiceWorkerOfflineReady();
} else if (import.meta.env.PROD) {
  registerSW({
    immediate: true,
    onOfflineReady() {
      markServiceWorkerOfflineReady();
      requestPersistentDeviceStorage().catch(() => {});
    },
    onRegisteredSW(_swUrl, registration) {
      if (registration?.active) {
        markServiceWorkerOfflineReady();
      }
    },
  });
}


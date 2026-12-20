import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { installVitePreloadErrorRecovery } from './app/chunkRecovery';
import './index.css';

installVitePreloadErrorRecovery();

createRoot(document.getElementById('root')!).render(<App />);

if (typeof window !== 'undefined' && 'serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // Silently ignore registration issues in sandboxed preview iframes.
    });
  });
}


import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { installVitePreloadErrorRecovery } from './app/chunkRecovery';
import './index.css';

installVitePreloadErrorRecovery();

createRoot(document.getElementById('root')!).render(<App />);

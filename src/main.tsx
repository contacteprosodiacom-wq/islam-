import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { ContentProvider } from './lib/content-store.tsx';
import { initEarlyPWACapture } from './hooks/usePWAInstall.ts';

initEarlyPWACapture();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ContentProvider>
      <App />
    </ContentProvider>
  </StrictMode>,
);

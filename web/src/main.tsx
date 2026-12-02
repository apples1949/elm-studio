import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { EditorProvider } from './core/store';
import { ToastProvider } from './ui/primitives';

const root = document.getElementById('root');
if (!root) throw new Error('#root not found');

createRoot(root).render(
  <StrictMode>
    <ToastProvider>
      <EditorProvider>
        <App />
      </EditorProvider>
    </ToastProvider>
  </StrictMode>,
);

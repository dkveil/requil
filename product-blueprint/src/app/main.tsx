import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerBuiltInViews } from '@features/views';
import { applyTheme, resolveInitialTheme } from '@shared/lib/theme';
import { App } from './app';
import './styles/classic.css';
import './styles/shell.css';
import './styles/theme-minimal.css';

applyTheme(resolveInitialTheme());
registerBuiltInViews();

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

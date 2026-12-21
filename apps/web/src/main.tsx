/**
 * FILE: apps/web/src/main.tsx
 * PURPOSE: Browser entry point: loads the styles and mounts the React <App /> into index.html.
 * USED BY: apps/web/index.html.
 *
 * HOW TO CHANGE (quick edits):
 *  - To change the global look -> edit the CSS files in apps/web/src/styles/ (colours are CSS variables in base.css).
 *  - To change the page title/favicon -> apps/web/index.html.
 *  - To change anything on screen -> start in App.tsx.
 */
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/pages.css';
import './styles/responsive.css';
import './styles/counsellor-theme.css';
import './styles/assistant.css';

createRoot(document.getElementById('root')!).render(<App />);

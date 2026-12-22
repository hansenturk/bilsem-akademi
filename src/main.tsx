import '@fontsource/fredoka/latin-500.css'; import '@fontsource/fredoka/latin-ext-500.css'; import '@fontsource/fredoka/latin-600.css'; import '@fontsource/fredoka/latin-ext-600.css';
import '@fontsource/lexend/latin-400.css'; import '@fontsource/lexend/latin-ext-400.css'; import '@fontsource/lexend/latin-500.css'; import '@fontsource/lexend/latin-ext-500.css';
import './index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);

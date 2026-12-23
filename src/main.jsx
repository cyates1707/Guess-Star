import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { installSpatialNav } from './lib/spatialNav.js';
import '@fontsource/bungee/latin-400.css';
import './styles.css';

installSpatialNav();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

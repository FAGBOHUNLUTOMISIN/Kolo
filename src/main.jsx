import React from 'react';
import { createRoot } from 'react-dom/client';
import { KoloProvider } from './context/KoloContext';
import App from './App';
import './styles/global.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <KoloProvider><App /></KoloProvider>
  </React.StrictMode>
);

import React from 'react';
import { createRoot } from 'react-dom/client';
import App from '../App';
import { RadiobiologyProvider } from './context/RadiobiologyContext';
import './index.css';

// Register service worker and handle auto-update immediately
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(function(registrations) {
    for(let registration of registrations) {
      registration.unregister();
    }
  });
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = createRoot(rootElement);
root.render(
  <React.StrictMode>
    <RadiobiologyProvider>
      <App />
    </RadiobiologyProvider>
  </React.StrictMode>
);

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const rootElement = document.getElementById('root')!;
const loader = document.getElementById('initial-loader');

const hideLoader = () => {
  if (loader) {
    loader.classList.add('hidden');
    setTimeout(() => {
      loader.remove();
    }, 600);
  }
};

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>
);

if (document.readyState === 'complete') {
  setTimeout(hideLoader, 300);
} else {
  window.addEventListener('load', () => {
    setTimeout(hideLoader, 300);
  });
}

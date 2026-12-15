import React from 'react';
import ReactDOM from 'react-dom/client';

// Ràng buộc kỹ thuật #6: Nạp trực tiếp font Be Vietnam Pro 100% Offline từ bundle
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';

import './index.css';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

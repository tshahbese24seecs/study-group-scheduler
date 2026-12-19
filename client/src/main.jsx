import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { StatusProvider } from './context/StatusContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <StatusProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </StatusProvider>
  </React.StrictMode>
);

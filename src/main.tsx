import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AuthProvider } from './contexts/AuthContext';
import { DraftGuardProvider } from './contexts/DraftGuardContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import 'katex/dist/katex.min.css';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <AuthProvider>
      <DraftGuardProvider>
        <App />
      </DraftGuardProvider>
    </AuthProvider>
  </ErrorBoundary>
);

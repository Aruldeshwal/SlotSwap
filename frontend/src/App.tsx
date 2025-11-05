// frontend/src/App.tsx

import React from 'react';
import { AuthProvider } from './context/AuthContext';
import AppRouter from './components/AppRouter';

const App: React.FC = () => {
  return (
    <AuthProvider>
      {/* AppRouter handles the switch between AuthForm and Dashboard */}
      <AppRouter />
    </AuthProvider>
  );
};

export default App;
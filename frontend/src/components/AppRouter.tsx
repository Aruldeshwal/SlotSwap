// frontend/src/components/AppRouter.tsx

import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import AuthForm from '../pages/AuthForm';
import Dashboard from '../pages/Dashboard'; // Will create this next

const AppRouter: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [isRegistering, setIsRegistering] = useState(false);

  if (!isAuthenticated) {
    return <AuthForm isRegistering={isRegistering} setIsRegistering={setIsRegistering} />;
  }

  // If authenticated, render the main dashboard
  return <Dashboard />;
};

export default AppRouter;
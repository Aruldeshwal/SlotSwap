// frontend/src/pages/AuthForm.tsx

import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import type { User } from '../types/models';
import { StyledButton, LoadingSpinner } from '../components/Utils';
import { LockClosedIcon } from '@heroicons/react/24/solid';

interface AuthFormProps {
  isRegistering: boolean;
  setIsRegistering: React.Dispatch<React.SetStateAction<boolean>>;
}

const AuthForm: React.FC<AuthFormProps> = ({ isRegistering, setIsRegistering }) => {
  const { login, api } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    const endpoint = isRegistering ? '/auth/register' : '/auth/login';
    const payload = isRegistering ? { name, email, password } : { email, password };

    try {
      const response = await api.post(endpoint, payload);
      
      const { token, ...userData } = response.data;
      login(token, userData as User); // Calls the login function from AuthContext
    } catch (err) {
      const errorMessage = axios.isAxiosError(err) && err.response ? 
        (err.response.data.message || `Authentication failed: ${err.response.status}`) : 
        'A network or server error occurred.';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
      <div className="max-w-md w-full bg-white p-8 rounded-xl shadow-2xl border border-indigo-100">
        <div className="flex justify-center mb-6">
            <LockClosedIcon className="h-10 w-10 text-indigo-600" />
        </div>
        <h2 className="text-3xl font-extrabold text-gray-900 text-center mb-6">
          {isRegistering ? 'Sign Up' : 'Log In'} to SlotSwapper
        </h2>
        <form onSubmit={handleSubmit} className="space-y-6">
          {isRegistering && (
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700">Name</label>
              <input
                id="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
          )}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700">Email Address</label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700">Password</label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          
          {error && <p className="text-sm text-red-600 font-medium bg-red-50 p-3 rounded-lg border border-red-200">{error}</p>}

          <StyledButton
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white flex justify-center items-center"
          >
            {loading ? <LoadingSpinner /> : (isRegistering ? 'Sign Up' : 'Log In')}
          </StyledButton>
        </form>
      </div>

      {/* Toggle Button */}
      <div className='text-center mt-4'>
            <StyledButton 
                onClick={() => setIsRegistering(prev => !prev)}
                className='bg-transparent text-indigo-600 hover:text-indigo-800 shadow-none text-sm'
            >
                {isRegistering ? 'Already have an account? Log In' : 'Need an account? Sign Up'}
            </StyledButton>
      </div>
    </div>
  );
};

export default AuthForm;
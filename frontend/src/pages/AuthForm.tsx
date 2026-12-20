import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import type { User } from '../types/models';
import { StyledButton, LoadingSpinner } from '../components/Utils';
import { ArrowsRightLeftIcon, SparklesIcon } from '@heroicons/react/24/solid';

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
      login(token, userData as User);
    } catch (err) {
      const errorMessage =
        axios.isAxiosError(err) && err.response
          ? err.response.data.message || `Authentication failed: ${err.response.status}`
          : 'A network or server error occurred.';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleMode = () => {
    setError(null);
    setIsRegistering((prev) => !prev);
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center overflow-x-hidden bg-gradient-to-br from-sky-100 via-amber-50 to-teal-100 p-3 sm:p-6">
      <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 sm:h-80 sm:w-80 rounded-full bg-teal-300/35 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 -right-24 h-72 w-72 sm:h-80 sm:w-80 rounded-full bg-orange-300/35 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 sm:h-80 sm:w-80 rounded-full bg-sky-300/35 blur-3xl" />

      <div className="relative z-10 max-w-md w-full bg-white/95 backdrop-blur-md rounded-3xl shadow-xl border border-sky-200/80 overflow-hidden">
        <div className="h-2.5 bg-gradient-to-r from-teal-500 via-sky-500 via-amber-400 to-orange-500" />

        <div className="p-5 sm:p-8">
          <div className="flex flex-col items-center mb-6">
            <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-gradient-to-br from-teal-500 to-sky-500 text-white flex items-center justify-center shadow-lg mb-3">
              <ArrowsRightLeftIcon className="h-6 w-6 sm:h-7 sm:w-7" />
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-orange-700 border border-amber-200 mb-3">
              <SparklesIcon className="h-3.5 w-3.5 text-orange-500" />
              Peer-to-Peer Schedule Exchange
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 text-center">
              {isRegistering ? 'Join SlotSwapper' : 'Welcome Back'}
            </h1>
            <p className="text-sm text-slate-600 mt-1 text-center">
              {isRegistering
                ? 'Create an account to trade calendar slots effortlessly'
                : 'Sign in to manage your slots and live swap offers'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegistering && (
              <div>
                <label htmlFor="name" className="block text-sm font-semibold text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  id="name"
                  type="text"
                  required
                  placeholder="Alice Johnson"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="block w-full px-3.5 py-2.5 text-base bg-sky-50/60 border border-sky-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                />
              </div>
            )}
            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-slate-700 mb-1">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="block w-full px-3.5 py-2.5 text-base bg-sky-50/60 border border-sky-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-slate-700 mb-1">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={isRegistering ? 6 : undefined}
                placeholder={isRegistering ? 'At least 6 characters' : 'Enter your password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="block w-full px-3.5 py-2.5 text-base bg-sky-50/60 border border-sky-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
              />
            </div>

            {error && (
              <p className="text-sm text-rose-700 font-semibold bg-rose-50 p-3 rounded-xl border border-rose-200">
                {error}
              </p>
            )}

            <StyledButton
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-teal-500 via-cyan-500 to-sky-500 hover:from-teal-600 hover:via-cyan-600 hover:to-sky-600 text-white flex justify-center items-center text-base"
            >
              {loading ? <LoadingSpinner /> : isRegistering ? 'Create Account' : 'Sign In'}
            </StyledButton>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100 text-center">
            <button
              type="button"
              onClick={handleToggleMode}
              className="min-h-[44px] px-3 py-2 text-sm font-bold text-orange-600 hover:text-orange-700 transition cursor-pointer"
            >
              {isRegistering ? 'Already have an account? Sign In' : 'New to SlotSwapper? Create an account'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthForm;

import { createContext, useContext } from 'react';
import type React from 'react';
import type { User, Event } from '../types/models';
import type axiosInstance from '../api/axios';

export interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  api: typeof axiosInstance;
  refetchData: number;
  setRefetchData: React.Dispatch<React.SetStateAction<number>>;
  mySwappableSlots: Event[];
  fetchMySwappableSlots: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be utilized within an AuthProvider');
  }
  return context;
};

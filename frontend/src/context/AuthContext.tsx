// frontend/src/context/AuthContext.tsx (CONCLUDING FIX)

import React, { useState, useEffect, useContext, createContext, useCallback, useMemo, useRef } from 'react';
import type { User, Event } from '../types/models';
import axiosInstance from '../api/axios'; 
import { io, Socket } from 'socket.io-client';

// --- Context Type ---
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

// --- Context and Hook ---
const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be utilized within an AuthProvider');
  }
  return context;
};

// --- Provider Component ---
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [refetchData, setRefetchData] = useState(0); 
  const [mySwappableSlots, setMySwappableSlots] = useState<Event[]>([]);
  
  // Ref to hold the mutable socket instance without triggering renders
  const socketRef = useRef<Socket | null>(null); 

  // 1. Logout Action: Must be stable (no dependencies)
  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    // Use ref to safely disconnect the socket
    if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
    }
  }, []); // Empty dependency array ensures stability

  // 2. Initial Load / 401 Interceptor: Needs stable logout
  useEffect(() => {
    if (token) {
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    }
    // Interceptor setup
    const interceptor = axiosInstance.interceptors.response.use(
        (response) => response, 
        (error) => {
            // This check uses the token currently in the closure scope, 
            // but calls the stable 'logout' function.
            if (error.response?.status === 401 && token) {
                console.error("Token expired or invalid. Forcing logout.");
                logout(); 
            }
            return Promise.reject(error);
        }
    );
    return () => axiosInstance.interceptors.response.eject(interceptor);
  }, [token, logout]); // logout is stable, token is the only changing dependency

  // 3. Socket Connection Effect: Depends only on token
  useEffect(() => {
    // Only connect if we have a token and a socket isn't already established
    if (token && !socketRef.current) {
        const newSocket = io('http://localhost:5000', {
            path: '/socket.io', // FIX 2: Explicitly set the path on the client
            auth: {
                token: token,
            }
        });
        
        socketRef.current = newSocket; // Store socket in ref

        // Set up listeners
        newSocket.on('newSwapRequest', () => setRefetchData(prev => prev + 1));
        newSocket.on('swapAccepted', () => setRefetchData(prev => prev + 1));
        newSocket.on('swapRejected', () => setRefetchData(prev => prev + 1));

        return () => {
            if (socketRef.current) {
                socketRef.current.close();
                socketRef.current = null;
            }
        };
    } else if (!token && socketRef.current) {
        // Disconnect on logout if token is null
        socketRef.current.disconnect();
        socketRef.current = null;
    }
  }, [token]); // Only depends on token

  // 4. Login Action (Stable)
  const login = useCallback((newToken: string, newUser: User) => {
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    setRefetchData(prev => prev + 1);
  }, []);
  
  // 5. Swappable Slot Fetcher (Stable)
  const fetchMySwappableSlots = useCallback(async () => {
    if (!token) return;
    try {
        const response = await axiosInstance.get('/events');
        const swappable = response.data.filter((e: Event) => e.status === 'SWAPPABLE');
        setMySwappableSlots(swappable);
    } catch (err) {
        console.error("Failure in procuring user's swappable slots.");
    }
  }, [token]); // Stable dependency

  // 6. Initial/Refetch hook for swappable list (Stable)
  useEffect(() => {
    if (user) {
        fetchMySwappableSlots();
    }
  }, [user, refetchData, fetchMySwappableSlots]); // fetchMySwappableSlots is now stable

  const isAuthenticated = !!token && !!user;

  // 7. Context Value Definition
  const value = useMemo(() => ({
    user, token, isAuthenticated, login, logout, 
    api: axiosInstance,
    refetchData, setRefetchData, 
    mySwappableSlots, fetchMySwappableSlots
  }), [user, token, isAuthenticated, login, logout, refetchData, mySwappableSlots, fetchMySwappableSlots]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
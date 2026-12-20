import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import type { User, Event } from '../types/models';
import axiosInstance from '../api/axios';
import { io, Socket } from 'socket.io-client';
import { AuthContext } from '../hooks/useAuth';

const getSocketUrl = (): string | undefined => {
  if (import.meta.env.VITE_SOCKET_URL) {
    return import.meta.env.VITE_SOCKET_URL;
  }
  const apiUrl = import.meta.env.VITE_API_BASE_URL;
  if (apiUrl && /^https?:\/\//i.test(apiUrl)) {
    return new URL(apiUrl).origin;
  }
  if (apiUrl && apiUrl.startsWith('/')) {
    return undefined; // Use same-origin when proxied (e.g. Nginx /api -> backend)
  }
  return 'http://localhost:5000';
};

const readStoredUser = (): User | null => {
  const storedUser = localStorage.getItem('user');
  if (!storedUser) return null;
  try {
    return JSON.parse(storedUser) as User;
  } catch {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    return null;
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
  const [user, setUser] = useState<User | null>(() => (localStorage.getItem('token') ? readStoredUser() : null));
  const [refetchData, setRefetchData] = useState(0);
  const [mySwappableSlots, setMySwappableSlots] = useState<Event[]>([]);

  const socketRef = useRef<Socket | null>(null);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
  }, []);

  useEffect(() => {
    const interceptor = axiosInstance.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401 && token) {
          console.error('Token expired or invalid. Forcing logout.');
          logout();
        }
        return Promise.reject(error);
      }
    );
    return () => axiosInstance.interceptors.response.eject(interceptor);
  }, [token, logout]);

  useEffect(() => {
    if (token && !socketRef.current) {
      const socketUrl = getSocketUrl();
      const socketOptions = {
        path: '/socket.io',
        auth: { token },
      };
      const newSocket = socketUrl ? io(socketUrl, socketOptions) : io(socketOptions);

      socketRef.current = newSocket;

      const triggerRefetch = () => setRefetchData((prev) => prev + 1);
      newSocket.on('newSwapRequest', triggerRefetch);
      newSocket.on('swapAccepted', triggerRefetch);
      newSocket.on('swapRejected', triggerRefetch);
      newSocket.on('swapCancelled', triggerRefetch);

      return () => {
        if (socketRef.current) {
          socketRef.current.close();
          socketRef.current = null;
        }
      };
    } else if (!token && socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
  }, [token]);

  const login = useCallback((newToken: string, newUser: User) => {
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    setRefetchData((prev) => prev + 1);
  }, []);

  const fetchMySwappableSlots = useCallback(async () => {
    if (!token) return;
    try {
      const response = await axiosInstance.get('/events');
      const swappable = response.data.filter((e: Event) => e.status === 'SWAPPABLE');
      setMySwappableSlots(swappable);
    } catch {
      console.error("Failure in procuring user's swappable slots.");
    }
  }, [token]);

  useEffect(() => {
    if (user) {
      fetchMySwappableSlots();
    }
  }, [user, refetchData, fetchMySwappableSlots]);

  const isAuthenticated = !!token && !!user;

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated,
      login,
      logout,
      api: axiosInstance,
      refetchData,
      setRefetchData,
      mySwappableSlots,
      fetchMySwappableSlots,
    }),
    [user, token, isAuthenticated, login, logout, refetchData, mySwappableSlots, fetchMySwappableSlots]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

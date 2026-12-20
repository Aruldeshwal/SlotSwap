import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../hooks/useAuth';
import { StyledButton } from '../components/Utils';
import {
  CalendarIcon,
  ShoppingCartIcon,
  BellIcon,
  ArrowsRightLeftIcon,
  ArrowPathIcon,
  ArrowRightOnRectangleIcon,
} from '@heroicons/react/24/solid';

import MyCalendarView from './MyCalendarView';
import MarketplaceView from './MarketplaceView';
import NotificationsView from './NotificationsView';

type DashboardView = 'calendar' | 'marketplace' | 'notifications';

const VIEW_STYLES: Record<DashboardView, { active: string; iconColor: string }> = {
  calendar: {
    active: 'bg-gradient-to-r from-teal-500 to-sky-500 text-white shadow-sm',
    iconColor: 'text-teal-600',
  },
  marketplace: {
    active: 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm',
    iconColor: 'text-orange-500',
  },
  notifications: {
    active: 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-sm',
    iconColor: 'text-rose-500',
  },
};

const NavButton: React.FC<{
  label: string;
  icon: React.ElementType;
  view: DashboardView;
  currentView: DashboardView;
  onClick: (view: DashboardView) => void;
}> = ({ label, icon: Icon, view, currentView, onClick }) => {
  const isActive = view === currentView;
  const style = VIEW_STYLES[view];

  return (
    <button
      onClick={() => onClick(view)}
      className={`py-2 px-3.5 rounded-xl flex items-center text-sm font-bold transition-all duration-200 cursor-pointer ${
        isActive
          ? style.active
          : 'text-slate-600 hover:text-slate-900 hover:bg-sky-50'
      }`}
    >
      <Icon className={`h-4 w-4 mr-1.5 ${isActive ? 'text-white' : style.iconColor}`} />
      {label}
    </button>
  );
};

const Dashboard: React.FC = () => {
  const { user, logout, refetchData, fetchMySwappableSlots } = useAuth();
  const [view, setView] = useState<DashboardView>('calendar');
  const [showNotification, setShowNotification] = useState(false);
  const lastRefetchRef = useRef(refetchData);

  useEffect(() => {
    fetchMySwappableSlots();
  }, [fetchMySwappableSlots]);

  useEffect(() => {
    if (refetchData !== lastRefetchRef.current) {
      lastRefetchRef.current = refetchData;
      setShowNotification(true);
      const timer = setTimeout(() => {
        setShowNotification(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [refetchData]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-amber-50/40 to-teal-50 flex flex-col">
      <header className="bg-white/95 backdrop-blur-md shadow-sm border-b border-sky-200/80 z-20 sticky top-0">
        <div className="h-1.5 bg-gradient-to-r from-teal-500 via-sky-500 via-amber-400 to-orange-500" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap gap-3 justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-teal-500 to-sky-500 text-white flex items-center justify-center shadow-sm">
              <ArrowsRightLeftIcon className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-teal-600 via-sky-600 to-orange-500 bg-clip-text text-transparent">
                SlotSwapper
              </h1>
              {user?.name && (
                <p className="text-xs font-semibold text-slate-500">Hi, {user.name}</p>
              )}
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-2">
            <NavButton
              label="Calendar"
              icon={CalendarIcon}
              view="calendar"
              currentView={view}
              onClick={setView}
            />
            <NavButton
              label="Marketplace"
              icon={ShoppingCartIcon}
              view="marketplace"
              currentView={view}
              onClick={setView}
            />
            <NavButton
              label="Notifications"
              icon={BellIcon}
              view="notifications"
              currentView={view}
              onClick={setView}
            />
            <StyledButton
              onClick={logout}
              className="ml-1 bg-rose-50 hover:bg-rose-500 text-rose-600 hover:text-white border border-rose-200 hover:border-rose-500 text-sm py-2 px-3 shadow-none flex items-center"
            >
              <ArrowRightOnRectangleIcon className="h-4 w-4 mr-1" />
              Log Out
            </StyledButton>
          </nav>
        </div>
      </header>

      <div
        className={`fixed inset-x-0 top-0 z-30 transition-transform duration-300 pointer-events-none ${
          showNotification ? 'translate-y-20' : '-translate-y-full'
        }`}
      >
        <div className="max-w-md mx-auto px-4">
          <div className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-4 py-2.5 rounded-2xl shadow-lg text-center">
            <p className="text-sm font-bold flex items-center justify-center">
              <ArrowPathIcon className="h-4 w-4 mr-2 animate-spin" />
              Real-time update received — calendar synced!
            </p>
          </div>
        </div>
      </div>

      <main className="grow max-w-7xl w-full mx-auto pb-12">
        {view === 'calendar' && <MyCalendarView />}
        {view === 'marketplace' && <MarketplaceView />}
        {view === 'notifications' && <NotificationsView />}
      </main>
    </div>
  );
};

export default Dashboard;

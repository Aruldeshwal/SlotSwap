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

const VIEW_STYLES: Record<DashboardView, { active: string; mobileActive: string; iconColor: string }> = {
  calendar: {
    active: 'bg-gradient-to-r from-teal-500 to-sky-500 text-white shadow-sm',
    mobileActive: 'text-teal-700 bg-teal-50',
    iconColor: 'text-teal-600',
  },
  marketplace: {
    active: 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm',
    mobileActive: 'text-orange-700 bg-orange-50',
    iconColor: 'text-orange-500',
  },
  notifications: {
    active: 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-sm',
    mobileActive: 'text-rose-700 bg-rose-50',
    iconColor: 'text-rose-500',
  },
};

const NAV_ITEMS: Array<{ label: string; shortLabel: string; icon: React.ElementType; view: DashboardView }> = [
  { label: 'Calendar', shortLabel: 'Calendar', icon: CalendarIcon, view: 'calendar' },
  { label: 'Marketplace', shortLabel: 'Market', icon: ShoppingCartIcon, view: 'marketplace' },
  { label: 'Notifications', shortLabel: 'Requests', icon: BellIcon, view: 'notifications' },
];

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
      className={`min-h-[44px] py-2 px-3.5 rounded-xl flex items-center text-sm font-bold transition-all duration-200 cursor-pointer ${
        isActive ? style.active : 'text-slate-600 hover:text-slate-900 hover:bg-sky-50'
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
    <div className="min-h-screen overflow-x-hidden bg-gradient-to-br from-sky-50 via-amber-50/40 to-teal-50 flex flex-col">
      <header className="bg-white/95 backdrop-blur-md shadow-sm border-b border-sky-200/80 z-20 sticky top-0">
        <div className="h-1.5 bg-gradient-to-r from-teal-500 via-sky-500 via-amber-400 to-orange-500" />
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3 flex justify-between items-center gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-gradient-to-br from-teal-500 to-sky-500 text-white flex items-center justify-center shadow-sm shrink-0">
              <ArrowsRightLeftIcon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight bg-gradient-to-r from-teal-600 via-sky-600 to-orange-500 bg-clip-text text-transparent truncate">
                SlotSwapper
              </h1>
              {user?.name && (
                <p className="text-xs font-semibold text-slate-500 truncate">Hi, {user.name}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <nav className="hidden md:flex items-center gap-2" aria-label="Primary navigation">
              {NAV_ITEMS.map((item) => (
                <NavButton
                  key={item.view}
                  label={item.label}
                  icon={item.icon}
                  view={item.view}
                  currentView={view}
                  onClick={setView}
                />
              ))}
            </nav>

            <StyledButton
              onClick={logout}
              aria-label="Log Out"
              className="bg-rose-50 hover:bg-rose-500 text-rose-600 hover:text-white border border-rose-200 hover:border-rose-500 text-xs sm:text-sm py-2 px-3 shadow-none flex items-center shrink-0"
            >
              <ArrowRightOnRectangleIcon className="h-4 w-4 sm:mr-1" />
              <span className="hidden sm:inline">Log Out</span>
            </StyledButton>
          </div>
        </div>
      </header>

      <div
        className={`fixed inset-x-0 top-0 z-30 transition-transform duration-300 pointer-events-none ${
          showNotification ? 'translate-y-16 sm:translate-y-20' : '-translate-y-full'
        }`}
      >
        <div className="max-w-md mx-auto px-4">
          <div className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-4 py-2.5 rounded-2xl shadow-lg text-center">
            <p className="text-xs sm:text-sm font-bold flex items-center justify-center">
              <ArrowPathIcon className="h-4 w-4 mr-2 animate-spin shrink-0" />
              Real-time update received — calendar synced!
            </p>
          </div>
        </div>
      </div>

      <main className="grow max-w-7xl w-full mx-auto pb-24 md:pb-12">
        {view === 'calendar' && <MyCalendarView />}
        {view === 'marketplace' && <MarketplaceView />}
        {view === 'notifications' && <NotificationsView />}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-sky-200 shadow-[0_-4px_16px_rgba(14,116,144,0.08)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-3 gap-1 px-2 py-1.5">
          {NAV_ITEMS.map(({ shortLabel, icon: Icon, view: itemView }) => {
            const isActive = view === itemView;
            const style = VIEW_STYLES[itemView];
            return (
              <button
                key={itemView}
                onClick={() => setView(itemView)}
                className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-xs font-bold transition-colors cursor-pointer ${
                  isActive ? style.mobileActive : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className={`h-5 w-5 ${style.iconColor}`} />
                <span>{shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default Dashboard;

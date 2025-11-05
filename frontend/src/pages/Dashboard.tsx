// frontend/src/pages/Dashboard.tsx (ENHANCED)

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { StyledButton } from '../components/Utils';
import { CalendarIcon, ShoppingCartIcon, BellIcon, ArrowsRightLeftIcon, ArrowPathIcon } from '@heroicons/react/24/solid';

// Import Page Views (already created)
import MyCalendarView from './MyCalendarView'; 
import MarketplaceView from './MarketplaceView'; 
import NotificationsView from './NotificationsView'; 

const NavButton: React.FC<{ label: string, icon: React.ElementType, view: 'calendar' | 'marketplace' | 'notifications', currentView: string, onClick: (view: any) => void }> = ({ label, icon: Icon, view, currentView, onClick }) => {
    const isActive = view === currentView;
    const activeClass = 'text-indigo-600 border-b-2 border-indigo-600 font-semibold';
    const inactiveClass = 'text-gray-500 hover:text-indigo-600 hover:border-b-2 hover:border-indigo-200';
    return (
        <button
            onClick={() => onClick(view)}
            className={`py-2 px-3 flex items-center transition duration-150 ${isActive ? activeClass : inactiveClass}`}
        >
            <Icon className="h-5 w-5 mr-1" />
            {label}
        </button>
    );
}

const Dashboard: React.FC = () => {
  const { logout, refetchData, fetchMySwappableSlots } = useAuth();
  const [view, setView] = useState<'calendar' | 'marketplace' | 'notifications'>('calendar');
  const [showNotification, setShowNotification] = useState(false); // NEW STATE for UX notification
  const [initialLoad, setInitialLoad] = useState(true); // Prevents notification on first load

  // Trigger initial fetch of swappable slots when dashboard loads
  useEffect(() => {
    fetchMySwappableSlots();
  }, [fetchMySwappableSlots]);
  
  // --- ENHANCEMENT: Listen to global refetch trigger for UI feedback ---
  useEffect(() => {
    if (!initialLoad) {
        setShowNotification(true);
        const timer = setTimeout(() => {
            setShowNotification(false);
        }, 3000); // Notification lasts 3 seconds
        return () => clearTimeout(timer);
    } else {
        setInitialLoad(false);
    }
  }, [refetchData]);
  // --- END ENHANCEMENT ---


  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      {/* Header/Navigation */}
      <header className="bg-white shadow-md z-20 sticky top-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex justify-between items-center">
          <h1 className="text-2xl font-extrabold text-indigo-700 flex items-center">
            SlotSwapper 
            <ArrowsRightLeftIcon className="h-5 w-5 ml-2 text-purple-500" />
          </h1>
          <nav className="flex items-center space-x-4">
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
            <StyledButton onClick={logout} className="bg-red-500 hover:bg-red-600 text-white text-sm">
              Log Out
            </StyledButton>
          </nav>
        </div>
      </header>
      
      {/* Real-Time Notification Banner */}
      <div 
        className={`fixed inset-x-0 top-0 z-30 transition-transform duration-500 ${
            showNotification ? 'translate-y-16' : '-translate-y-full'
        } bg-yellow-400 p-3 shadow-lg text-center`}
      >
        <p className="text-sm font-semibold text-gray-800 flex items-center justify-center">
            <ArrowPathIcon className="h-4 w-4 mr-2 animate-spin" />
            Real-time update received! Data refreshed.
        </p>
      </div>

      {/* Main Content Router */}
      <main className="grow max-w-7xl w-full mx-auto pb-12">
        {view === 'calendar' && <MyCalendarView />}
        {view === 'marketplace' && <MarketplaceView />}
        {view === 'notifications' && <NotificationsView />}
      </main>
    </div>
  );
};

export default Dashboard;
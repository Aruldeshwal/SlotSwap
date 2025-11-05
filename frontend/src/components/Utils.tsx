// frontend/src/components/Utils.tsx

import React from 'react';
import { BellIcon, ExclamationTriangleIcon } from '@heroicons/react/24/solid';

// Styled Button
export const StyledButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = (props) => (
  <button
    {...props}
    className={`px-4 py-2 rounded-lg font-semibold transition duration-150 shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 ${props.className || 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
  />
);

// Loading Spinner
export const LoadingSpinner: React.FC = () => (
  <div className="flex justify-center items-center p-0.5">
    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white-500"></div>
    <p className="ml-2 text-white font-medium text-sm">Loading...</p>
  </div>
);

// Message Modal
export const MessageModal: React.FC<{ message: string; title: string; onClose: () => void; isError?: boolean }> = ({ message, title, onClose, isError = false }) => (
  <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50 p-4 backdrop-blur-sm">
    <div className="bg-white p-6 rounded-xl shadow-2xl max-w-sm w-full transform transition duration-300 scale-100 border-t-4" style={{ borderColor: isError ? '#ef4444' : '#4f46e5' }}>
      <div className="flex items-center mb-4">
        {isError 
            ? <ExclamationTriangleIcon className="h-6 w-6 text-red-500 mr-3" />
            : <BellIcon className="h-6 w-6 text-indigo-600 mr-3" />}
        <h3 className="text-xl font-bold" style={{ color: isError ? '#ef4444' : '#1f2937' }}>{title}</h3>
      </div>
      <p className="text-gray-700 mb-6">{message}</p>
      <StyledButton
        onClick={onClose}
        className={`w-full py-2 rounded-lg font-semibold transition duration-150 ${isError ? 'bg-red-500 text-white hover:bg-red-600' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
      >
        Dismiss
      </StyledButton>
    </div>
  </div>
);

// Date Formatter (Exported for use everywhere)
export const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
};

// Status Badge (Exported for use everywhere)
export const getStatusBadge = (status: string) => {
  let colorClass;
  let label;
  switch (status) {
    case 'SWAPPABLE':
      colorClass = 'bg-green-100 text-green-700 border-green-300';
      label = 'Swappable';
      break;
    case 'BUSY':
      colorClass = 'bg-gray-100 text-gray-700 border-gray-300';
      label = 'Busy';
      break;
    case 'SWAP_PENDING':
    case 'PENDING':
      colorClass = 'bg-yellow-100 text-yellow-700 border-yellow-300 animate-pulse';
      label = 'Pending';
      break;
    case 'ACCEPTED':
      colorClass = 'bg-indigo-100 text-indigo-700 border-indigo-300';
      label = 'Accepted';
      break;
    case 'REJECTED':
      colorClass = 'bg-red-100 text-red-700 border-red-300';
      label = 'Rejected';
      break;
    default:
      colorClass = 'bg-blue-100 text-blue-700 border-blue-300';
      label = 'Unknown';
  }
  return <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${colorClass}`}>{label}</span>;
};
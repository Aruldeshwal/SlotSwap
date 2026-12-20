import React from 'react';
import { BellIcon, ExclamationTriangleIcon } from '@heroicons/react/24/solid';

export const StyledButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({
  className = '',
  ...props
}) => (
  <button
    {...props}
    className={`min-h-[44px] px-4 py-2.5 rounded-xl font-semibold transition-all duration-200 shadow-sm hover:shadow-md active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-teal-500 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
      className || 'bg-gradient-to-r from-teal-500 to-cyan-600 text-white hover:from-teal-600 hover:to-cyan-700'
    }`}
  />
);

export const LoadingSpinner: React.FC = () => (
  <div className="flex justify-center items-center p-1 text-current" role="status" aria-live="polite">
    <div className="animate-spin rounded-full h-5 w-5 border-2 border-current border-t-transparent" />
    <span className="ml-2 font-semibold text-sm">Loading...</span>
  </div>
);

export const MessageModal: React.FC<{
  message: string;
  title: string;
  onClose: () => void;
  isError?: boolean;
}> = ({ message, title, onClose, isError = false }) => (
  <div className="fixed inset-0 bg-sky-950/35 flex justify-center items-end sm:items-center z-50 p-3 sm:p-4 backdrop-blur-sm">
    <div
      className={`bg-white rounded-2xl shadow-2xl max-w-sm w-full max-h-[90vh] overflow-y-auto border ${
        isError ? 'border-rose-200' : 'border-teal-200'
      }`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`h-2 w-full ${
          isError
            ? 'bg-gradient-to-r from-rose-500 to-orange-500'
            : 'bg-gradient-to-r from-teal-500 via-cyan-500 to-sky-500'
        }`}
      />
      <div className="p-5 sm:p-6">
        <div className="flex items-center mb-3">
          <div
            className={`p-2 rounded-xl mr-3 shrink-0 ${
              isError ? 'bg-rose-100 text-rose-600' : 'bg-teal-100 text-teal-600'
            }`}
          >
            {isError ? (
              <ExclamationTriangleIcon className="h-6 w-6" />
            ) : (
              <BellIcon className="h-6 w-6" />
            )}
          </div>
          <h3 className={`text-lg sm:text-xl font-bold ${isError ? 'text-rose-700' : 'text-slate-900'}`}>
            {title}
          </h3>
        </div>
        <p className="text-slate-600 mb-6 text-sm sm:text-base leading-relaxed">{message}</p>
        <StyledButton
          onClick={onClose}
          className={`w-full py-2.5 ${
            isError
              ? 'bg-gradient-to-r from-rose-500 to-orange-500 text-white hover:from-rose-600 hover:to-orange-600'
              : 'bg-gradient-to-r from-teal-500 to-sky-600 text-white hover:from-teal-600 hover:to-sky-700'
          }`}
        >
          Dismiss
        </StyledButton>
      </div>
    </div>
  </div>
);

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  let colorClass: string;
  let label: string;
  switch (status) {
    case 'SWAPPABLE':
      colorClass = 'bg-emerald-100 text-emerald-800 border-emerald-300';
      label = 'Swappable';
      break;
    case 'BUSY':
      colorClass = 'bg-sky-100 text-sky-800 border-sky-300';
      label = 'Busy';
      break;
    case 'SWAP_PENDING':
    case 'PENDING':
      colorClass = 'bg-amber-100 text-amber-800 border-amber-300 animate-pulse';
      label = 'Pending';
      break;
    case 'ACCEPTED':
      colorClass = 'bg-teal-100 text-teal-800 border-teal-300';
      label = 'Accepted';
      break;
    case 'REJECTED':
      colorClass = 'bg-rose-100 text-rose-800 border-rose-300';
      label = 'Rejected';
      break;
    case 'CANCELLED':
      colorClass = 'bg-orange-100 text-orange-800 border-orange-300';
      label = 'Cancelled';
      break;
    default:
      colorClass = 'bg-cyan-100 text-cyan-800 border-cyan-300';
      label = 'Unknown';
  }
  return (
    <span className={`text-xs font-bold px-2.5 py-1 rounded-full border whitespace-nowrap shrink-0 ${colorClass}`}>
      {label}
    </span>
  );
};

import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import type { SwapRequest, User } from '../types/models';
import { StyledButton, LoadingSpinner, StatusBadge, MessageModal } from './Utils';
import { formatDate } from '../utils/date';
import { CheckIcon, XMarkIcon, ArrowsRightLeftIcon } from '@heroicons/react/24/solid';

interface RequestCardProps {
  request: SwapRequest;
  isIncoming: boolean;
}

const getUserName = (party: string | User | null): string => {
  if (!party) return 'Unknown User';
  return typeof party === 'string' ? party : party.name || 'Unknown User';
};

const RequestCard: React.FC<RequestCardProps> = ({ request, isIncoming }) => {
  const { api, setRefetchData } = useAuth();
  const [loading, setLoading] = useState(false);
  const [errorModal, setErrorModal] = useState<{ title: string; message: string } | null>(null);

  const primarySlot = isIncoming ? request.desiredSlot : request.offeredSlot;
  const secondarySlot = isIncoming ? request.offeredSlot : request.desiredSlot;
  const counterParty = isIncoming ? getUserName(request.requester) : getUserName(request.recipient);

  const handleResponse = async (accepted: boolean) => {
    if (
      !window.confirm(
        `Are you sure you want to ${accepted ? 'ACCEPT' : 'REJECT'} this swap? This action updates both calendars.`
      )
    ) {
      return;
    }

    setLoading(true);
    try {
      await api.post(`/swap-response/${request._id}`, { accepted });
      setRefetchData((prev) => prev + 1);
    } catch (err) {
      const message =
        axios.isAxiosError(err) && err.response
          ? err.response.data.message || 'Swap response failed. Transaction aborted.'
          : 'A network error occurred during the transaction process.';
      setErrorModal({ title: 'Transaction Aborted', message });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!window.confirm('Cancel this pending swap request and unlock your slot?')) {
      return;
    }

    setLoading(true);
    try {
      await api.post(`/swap-request/${request._id}/cancel`);
      setRefetchData((prev) => prev + 1);
    } catch (err) {
      const message =
        axios.isAxiosError(err) && err.response
          ? err.response.data.message || 'Failed to cancel swap request.'
          : 'A network error occurred while cancelling the request.';
      setErrorModal({ title: 'Cancellation Failed', message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div
        className={`bg-white rounded-2xl shadow-md hover:shadow-lg transition-all duration-200 overflow-hidden border min-w-0 ${
          isIncoming ? 'border-orange-200' : 'border-sky-200'
        }`}
      >
        <div
          className={`h-1.5 w-full ${
            isIncoming
              ? 'bg-gradient-to-r from-orange-500 to-rose-500'
              : 'bg-gradient-to-r from-sky-500 to-teal-500'
          }`}
        />
        <div className="p-4 sm:p-5">
          <div className="flex justify-between items-center gap-2 mb-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`p-1.5 rounded-lg shrink-0 ${
                  isIncoming ? 'bg-orange-100 text-orange-600' : 'bg-sky-100 text-sky-600'
                }`}
              >
                <ArrowsRightLeftIcon className="h-4 w-4" />
              </span>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {isIncoming ? 'Incoming Offer' : 'Outgoing Request'}
              </h3>
            </div>
            <StatusBadge status={request.status} />
          </div>

          <p className="text-sm text-slate-600 mb-4 font-medium">
            {isIncoming ? (
              <>
                Offered by <span className="font-bold text-orange-700">{counterParty}</span>
              </>
            ) : (
              <>
                Requested from <span className="font-bold text-sky-700">{counterParty}</span>
              </>
            )}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="bg-sky-50/80 p-3.5 rounded-xl border border-sky-200 min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-sky-700 mb-1">Your Slot</p>
              <p className="truncate font-bold text-slate-900">
                {primarySlot ? primarySlot.title : 'Slot deleted'}
              </p>
              <p className="text-xs text-slate-600 mt-1">
                {primarySlot ? formatDate(primarySlot.startTime) : 'Unavailable'}
              </p>
            </div>
            <div className="bg-amber-50/80 p-3.5 rounded-xl border border-amber-200 min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-orange-700 mb-1">
                Their Slot
              </p>
              <p className="truncate font-bold text-slate-900">
                {secondarySlot ? secondarySlot.title : 'Slot deleted'}
              </p>
              <p className="text-xs text-slate-600 mt-1">
                {secondarySlot ? formatDate(secondarySlot.startTime) : 'Unavailable'}
              </p>
            </div>
          </div>

          {isIncoming && request.status === 'PENDING' && (
            <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:justify-end gap-2">
              <StyledButton
                onClick={() => handleResponse(true)}
                className="w-full sm:w-auto justify-center bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-sm py-2 px-4 flex items-center"
                disabled={loading}
              >
                {loading ? (
                  <LoadingSpinner />
                ) : (
                  <>
                    <CheckIcon className="h-4 w-4 mr-1.5" /> Accept Swap
                  </>
                )}
              </StyledButton>
              <StyledButton
                onClick={() => handleResponse(false)}
                className="w-full sm:w-auto justify-center bg-gradient-to-r from-rose-500 to-orange-500 hover:from-rose-600 hover:to-orange-600 text-white text-sm py-2 px-4 flex items-center"
                disabled={loading}
              >
                <XMarkIcon className="h-4 w-4 mr-1.5" /> Reject
              </StyledButton>
            </div>
          )}

          {!isIncoming && request.status === 'PENDING' && (
            <div className="mt-4 pt-4 border-t border-slate-100 flex justify-end">
              <StyledButton
                onClick={handleCancel}
                className="w-full sm:w-auto justify-center bg-orange-50 hover:bg-rose-500 text-orange-700 hover:text-white border border-orange-200 hover:border-rose-500 text-sm py-2 px-4 flex items-center shadow-none"
                disabled={loading}
              >
                {loading ? (
                  <LoadingSpinner />
                ) : (
                  <>
                    <XMarkIcon className="h-4 w-4 mr-1.5" /> Cancel Request
                  </>
                )}
              </StyledButton>
            </div>
          )}
        </div>
      </div>
      {errorModal && (
        <MessageModal
          title={errorModal.title}
          message={errorModal.message}
          onClose={() => setErrorModal(null)}
          isError={true}
        />
      )}
    </>
  );
};

export default RequestCard;

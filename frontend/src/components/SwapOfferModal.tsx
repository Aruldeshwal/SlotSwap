import React, { useState, useMemo } from 'react';
import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import type { Event, User } from '../types/models';
import { StyledButton, LoadingSpinner, MessageModal, StatusBadge } from './Utils';
import { formatDate } from '../utils/date';
import { ArrowPathIcon } from '@heroicons/react/24/solid';

interface SwapOfferModalProps {
  desiredSlot: Event;
  onClose: (refreshNeeded?: boolean) => void;
}

const SwapOfferModal: React.FC<SwapOfferModalProps> = ({ desiredSlot, onClose }) => {
  const { api, mySwappableSlots, setRefetchData } = useAuth();
  const [selectedOfferSlotId, setSelectedOfferSlotId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resultModal, setResultModal] = useState<{
    title: string;
    message: string;
    isError: boolean;
  } | null>(null);

  const selectedOfferSlot = useMemo(() => {
    return mySwappableSlots.find((slot) => slot._id === selectedOfferSlotId);
  }, [selectedOfferSlotId, mySwappableSlots]);

  const ownerName =
    typeof desiredSlot.owner === 'object' && desiredSlot.owner !== null
      ? (desiredSlot.owner as User).name
      : 'Unknown';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOfferSlotId) {
      setResultModal({
        title: 'Selection Required',
        message: 'You must specify which of your swappable slots you are offering.',
        isError: true,
      });
      return;
    }

    setLoading(true);
    const payload = {
      mySlotId: selectedOfferSlotId,
      theirSlotId: desiredSlot._id,
    };

    try {
      await api.post('/swap-request', payload);
      setRefetchData((prev) => prev + 1);
      setResultModal({
        title: 'Swap Request Sent',
        message: 'Your swap request has been successfully dispatched to the other user for review.',
        isError: false,
      });
    } catch (err) {
      const message =
        axios.isAxiosError(err) && err.response
          ? err.response.data.message || 'The swap request failed due to a server error or conflict.'
          : 'A network error occurred while submitting the request.';
      setResultModal({ title: 'Swap Request Failed', message, isError: true });
    } finally {
      setLoading(false);
    }
  };

  const handleFinalClose = (refreshNeeded: boolean) => {
    setResultModal(null);
    onClose(refreshNeeded);
  };

  return (
    <>
      <div className="fixed inset-0 bg-sky-950/35 flex justify-center items-end sm:items-center z-50 p-3 sm:p-4 backdrop-blur-sm">
        <div
          className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-orange-200"
          role="dialog"
          aria-modal="true"
        >
          <div className="h-2 bg-gradient-to-r from-orange-500 via-amber-400 to-teal-500" />
          <div className="p-5 sm:p-6">
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 mb-5 flex items-center">
              <span className="p-2 rounded-xl bg-orange-100 text-orange-600 mr-3 shrink-0">
                <ArrowPathIcon className="h-5 w-5 sm:h-6 sm:w-6" />
              </span>
              Initiate Slot Swap
            </h3>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="bg-gradient-to-r from-sky-50 to-cyan-50 p-4 rounded-xl border border-sky-200 min-w-0">
                <h4 className="text-xs font-bold uppercase tracking-wider text-sky-700 mb-1">
                  Slot You Want
                </h4>
                <p className="font-bold text-slate-900 text-base sm:text-lg truncate">{desiredSlot.title}</p>
                <div className="text-sm text-slate-600 mt-1 flex flex-wrap items-center gap-2">
                  <span>
                    {formatDate(desiredSlot.startTime)} — {formatDate(desiredSlot.endTime)}
                  </span>
                  <span className="inline-block px-2 py-0.5 rounded-full bg-white text-sky-700 font-semibold border border-sky-200 text-xs">
                    From {ownerName}
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="offerSlot" className="block text-sm font-bold text-slate-800 mb-2">
                  Select Your Slot to Offer in Exchange
                </label>
                <select
                  id="offerSlot"
                  required
                  value={selectedOfferSlotId || ''}
                  onChange={(e) => setSelectedOfferSlotId(e.target.value)}
                  className="block w-full px-3.5 py-3 bg-amber-50/50 border border-amber-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 text-base"
                >
                  <option value="" disabled>
                    -- Choose Your Swappable Slot --
                  </option>
                  {mySwappableSlots.map((slot) => (
                    <option key={slot._id} value={slot._id}>
                      {slot.title} ({formatDate(slot.startTime)})
                    </option>
                  ))}
                </select>
              </div>

              {selectedOfferSlot && (
                <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200 flex items-center justify-between gap-3 min-w-0">
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-1">
                      Your Offered Slot
                    </h4>
                    <p className="font-bold text-slate-900 truncate">{selectedOfferSlot.title}</p>
                    <p className="text-xs sm:text-sm text-slate-600">
                      {formatDate(selectedOfferSlot.startTime)} — {formatDate(selectedOfferSlot.endTime)}
                    </p>
                  </div>
                  <StatusBadge status={selectedOfferSlot.status} />
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
                <StyledButton
                  onClick={() => onClose()}
                  type="button"
                  className="w-full sm:w-auto bg-slate-100 text-slate-700 hover:bg-slate-200 shadow-none"
                  disabled={loading}
                >
                  Cancel
                </StyledButton>
                <StyledButton
                  type="submit"
                  disabled={loading || !selectedOfferSlotId}
                  className="w-full sm:w-auto bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white"
                >
                  {loading ? <LoadingSpinner /> : 'Send Swap Offer'}
                </StyledButton>
              </div>
            </form>
          </div>
        </div>
      </div>

      {resultModal && (
        <MessageModal
          title={resultModal.title}
          message={resultModal.message}
          onClose={() => handleFinalClose(!resultModal.isError)}
          isError={resultModal.isError}
        />
      )}
    </>
  );
};

export default SwapOfferModal;

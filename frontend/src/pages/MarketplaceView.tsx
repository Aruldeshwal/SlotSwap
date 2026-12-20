import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import type { Event, User } from '../types/models';
import { LoadingSpinner, StyledButton, MessageModal, StatusBadge } from '../components/Utils';
import { formatDate } from '../utils/date';
import SwapOfferModal from '../components/SwapOfferModal';
import { ShoppingCartIcon, ArrowPathIcon, ClockIcon } from '@heroicons/react/24/solid';

const MarketplaceView: React.FC = () => {
  const { api, user, refetchData, mySwappableSlots } = useAuth();
  const [availableSlots, setAvailableSlots] = useState<Event[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorModal, setErrorModal] = useState<{ title: string; message: string } | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<Event | null>(null);

  const fetchMarketplaceSlots = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/swappable-slots');
      const filteredSlots = response.data.filter((event: Event) => {
        const owner = event.owner as User | null;
        return owner && owner._id !== user?._id && event.status === 'SWAPPABLE';
      });
      setAvailableSlots(filteredSlots);
    } catch (err) {
      console.error('Failed to fetch marketplace slots:', err);
      setErrorModal({ title: 'Marketplace Error', message: 'Could not retrieve available slots from the server.' });
    } finally {
      setLoading(false);
    }
  }, [api, user?._id]);

  useEffect(() => {
    fetchMarketplaceSlots();
  }, [fetchMarketplaceSlots, refetchData]);

  const handleSwapOffer = (slot: Event) => {
    if (mySwappableSlots.length === 0) {
      setErrorModal({
        title: 'Cannot Initiate Swap',
        message: 'You must designate at least one of your own calendar slots as "Swappable" before you can offer a trade.',
      });
      return;
    }
    setSelectedSlot(slot);
  };

  const handleOfferModalClose = (refreshNeeded: boolean = false) => {
    setSelectedSlot(null);
    if (refreshNeeded) {
      fetchMarketplaceSlots();
    }
  };

  if (loading && availableSlots.length === 0) {
    return (
      <div className="p-12 text-orange-500">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="bg-gradient-to-r from-orange-50 via-amber-50 to-teal-50 rounded-3xl p-4 sm:p-6 mb-6 sm:mb-8 border border-orange-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center shadow-md shrink-0">
            <ShoppingCartIcon className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>
          <div className="min-w-0">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Slot Exchange Marketplace</h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Browse open slots from peers and propose an instant swap.
            </p>
          </div>
        </div>
        <div className="bg-white px-4 py-2.5 rounded-2xl border border-emerald-200 shadow-sm flex sm:block items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 sm:block">
            Your Tradeable Slots
          </span>
          <span className="text-xl sm:text-2xl font-extrabold text-emerald-600">{mySwappableSlots.length}</span>
        </div>
      </div>

      {availableSlots.length === 0 && !loading ? (
        <div className="text-center p-8 sm:p-12 bg-white/90 border-2 border-dashed border-orange-300 rounded-3xl mt-4">
          <div className="h-14 w-14 rounded-2xl bg-orange-100 text-orange-500 flex items-center justify-center mx-auto mb-4">
            <ArrowPathIcon className="h-8 w-8" />
          </div>
          <p className="text-slate-800 font-bold text-lg">No swappable slots available right now</p>
          <p className="text-slate-500 text-sm mt-1">
            Check back soon or mark more of your own slots as Swappable in your Calendar.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {availableSlots.map((event) => {
            const ownerName = (event.owner as User)?.name ?? 'Unknown';
            const initial = ownerName.charAt(0).toUpperCase();

            return (
              <div
                key={event._id}
                className="bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-200 overflow-hidden border border-orange-200/80 flex flex-col justify-between min-w-0"
              >
                <div className="min-w-0">
                  <div className="h-2 w-full bg-gradient-to-r from-orange-400 via-amber-400 to-teal-400" />
                  <div className="p-4 sm:p-5">
                    <div className="flex justify-between items-start gap-2 mb-3">
                      <h3 className="text-base sm:text-lg font-extrabold text-slate-900 truncate min-w-0">
                        {event.title}
                      </h3>
                      <StatusBadge status={event.status} />
                    </div>

                    <div className="bg-amber-50/70 border border-amber-200/70 rounded-xl p-3 text-xs font-semibold text-slate-700 flex items-start gap-2 mb-4">
                      <ClockIcon className="h-4 w-4 text-orange-500 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p>{formatDate(event.startTime)}</p>
                        <p className="text-slate-500 mt-0.5">to {formatDate(event.endTime)}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 text-sm text-slate-700 min-w-0">
                      <span className="h-8 w-8 rounded-full bg-gradient-to-br from-teal-500 to-sky-500 text-white font-bold text-xs flex items-center justify-center shrink-0">
                        {initial}
                      </span>
                      <div className="min-w-0">
                        <span className="text-xs text-slate-500 block leading-none">Offered by</span>
                        <span className="font-bold text-slate-900 truncate block">{ownerName}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-3 border-t border-slate-100 flex justify-end">
                  <StyledButton
                    onClick={() => handleSwapOffer(event)}
                    className="w-full justify-center bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-sm py-2.5 px-4 flex items-center"
                    disabled={loading}
                  >
                    <ArrowPathIcon className="h-4 w-4 mr-1.5" />
                    Offer Swap
                  </StyledButton>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedSlot && <SwapOfferModal desiredSlot={selectedSlot} onClose={handleOfferModalClose} />}

      {errorModal && (
        <MessageModal
          title={errorModal.title}
          message={errorModal.message}
          onClose={() => setErrorModal(null)}
          isError={true}
        />
      )}
    </div>
  );
};

export default MarketplaceView;

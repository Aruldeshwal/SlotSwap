// frontend/src/pages/MarketplaceView.tsx

import React, { useState, useEffect, useCallback } from 'react';

import { useAuth } from '../context/AuthContext';
import type { Event, User } from '../types/models';
import { LoadingSpinner, StyledButton, MessageModal, getStatusBadge, formatDate } from '../components/Utils';
import SwapOfferModal from '../components/SwapOfferModal'; 
import { ShoppingCartIcon, ArrowPathIcon, UserIcon } from '@heroicons/react/24/solid';

const MarketplaceView: React.FC = () => {
    const { api, user, refetchData, mySwappableSlots } = useAuth();
    const [availableSlots, setAvailableSlots] = useState<Event[]>([]);
    const [loading, setLoading] = useState(false);
    const [errorModal, setErrorModal] = useState<{ title: string, message: string } | null>(null);
    const [selectedSlot, setSelectedSlot] = useState<Event | null>(null);

    const fetchMarketplaceSlots = useCallback(async () => {
        setLoading(true);
        try {
            // Fetch all events that are SWAPPABLE and not owned by the current user
            const response = await api.get('/swappable-slots');
            // The backend should filter this, but we filter on the frontend for safety/redundancy
            const filteredSlots = response.data.filter((event: Event) => {
                const owner = event.owner as User;

                // 1. Must check that the owner object exists (i.e., is not null/undefined)
                // 2. Must ensure the slot is SWAPPABLE
                // 3. Must ensure the slot does not belong to the current user
                return (
                    owner && 
                    owner._id !== user?._id && 
                    event.status === 'SWAPPABLE'
                );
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
        // Refetch marketplace data whenever the global counter changes
        fetchMarketplaceSlots();
    }, [fetchMarketplaceSlots, refetchData]); 
    
    const handleSwapOffer = (slot: Event) => {
        // Check if the user has any swappable slots to offer
        if (mySwappableSlots.length === 0) {
            setErrorModal({ 
                title: 'Cannot Initiate Swap', 
                message: 'You must designate at least one of your own calendar slots as "Swappable" before you can offer a trade.' 
            });
            return;
        }
        setSelectedSlot(slot);
    }
    
    // Close modal and trigger a general data refresh
    const handleOfferModalClose = (refreshNeeded: boolean = false) => {
        setSelectedSlot(null);
        if (refreshNeeded) {
             fetchMarketplaceSlots();
        }
    }


    if (loading && availableSlots.length === 0) return <LoadingSpinner />;

    return (
        <div className="p-4 sm:p-8">
            <div className="flex justify-between items-center mb-8 border-b pb-4">
                <h1 className="text-3xl font-extrabold text-gray-900 flex items-center">
                    <ShoppingCartIcon className="h-7 w-7 text-indigo-700 mr-2" />
                    Slot Exchange Marketplace
                </h1>
                <span className="text-sm font-medium text-gray-500">
                    Your Swappable Slots: <span className="text-indigo-600 font-bold">{mySwappableSlots.length}</span>
                </span>
            </div>
            
            {availableSlots.length === 0 && !loading ? (
                <div className="text-center p-12 bg-gray-50 border border-gray-200 rounded-xl mt-8">
                    <ArrowPathIcon className="h-10 w-10 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-600 font-medium">There are currently **no** available slots listed for swap by other users.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {availableSlots.map(event => (
                        <div key={event._id} className="bg-white p-5 rounded-xl shadow-lg border-l-4 border-purple-500">
                            <div className="flex justify-between items-start mb-2">
                                <h2 className="text-xl font-bold text-gray-900 truncate">{event.title}</h2>
                                {getStatusBadge(event.status)}
                            </div>
                            <p className="text-sm text-gray-600 font-mono mb-2">
                                {formatDate(event.startTime)} to {formatDate(event.endTime)}
                            </p>
                            
                            <div className='flex items-center text-sm text-gray-500 mb-4'>
                                <UserIcon className='h-4 w-4 mr-1' />
                                <span className='font-medium'>
                                    Owner: {(event.owner as User).name}
                                </span>
                            </div>

                            <div className="mt-4 border-t pt-4 flex justify-end">
                                <StyledButton 
                                    onClick={() => handleSwapOffer(event)}
                                    className="bg-purple-600 hover:bg-purple-700 text-white text-sm py-2 px-3 flex items-center"
                                    disabled={loading}
                                >
                                    <ArrowPathIcon className='h-4 w-4 mr-1' />
                                    Offer Swap
                                </StyledButton>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Swap Offer Modal */}
            {selectedSlot && (
                <SwapOfferModal
                    desiredSlot={selectedSlot}
                    onClose={handleOfferModalClose}
                />
            )}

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
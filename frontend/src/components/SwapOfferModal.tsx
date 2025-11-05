// frontend/src/components/SwapOfferModal.tsx

import React, { useState, useMemo } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import type { Event, User } from '../types/models';
import { StyledButton, LoadingSpinner, MessageModal, getStatusBadge, formatDate } from './Utils';
import { ArrowPathIcon } from '@heroicons/react/24/solid';

interface SwapOfferModalProps {
  desiredSlot: Event; // The slot the user wants to acquire
  onClose: (refreshNeeded?: boolean) => void;
}

const SwapOfferModal: React.FC<SwapOfferModalProps> = ({ desiredSlot, onClose }) => {
  const { api, mySwappableSlots } = useAuth();
  const [selectedOfferSlotId, setSelectedOfferSlotId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resultModal, setResultModal] = useState<{ title: string, message: string, isError: boolean } | null>(null);

  // Find the selected offer slot object for display
  const selectedOfferSlot = useMemo(() => {
    return mySwappableSlots.find(slot => slot._id === selectedOfferSlotId);
  }, [selectedOfferSlotId, mySwappableSlots]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOfferSlotId) {
      setResultModal({ title: 'Selection Required', message: 'You must specify which of your swappable slots you are offering.', isError: true });
      return;
    }
    
    setLoading(true);
    
    const payload = {
      mySlotId: selectedOfferSlotId,
      theirSlotId: desiredSlot._id,
    };

    try {
      await api.post('/swap-request', payload);
      setResultModal({ 
          title: 'Swap Request Sent', 
          message: 'Your swap request has been successfully dispatched to the other user for review.', 
          isError: false 
      });
    } catch (err) {
      const message = axios.isAxiosError(err) && err.response ? 
        (err.response.data.message || 'The swap request failed due to a server error or conflict.') : 
        'A network error occurred while submitting the request.';
      setResultModal({ title: 'Swap Request Failed', message, isError: true });
    } finally {
      setLoading(false);
    }
  };
  
  // Handle closing of the entire modal flow
  const handleFinalClose = (refreshNeeded: boolean) => {
      setResultModal(null);
      onClose(refreshNeeded);
  }

  // Render the modal
  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50 p-4">
        <div className="bg-white p-6 rounded-xl shadow-2xl max-w-2xl w-full">
          <h3 className="text-2xl font-bold text-purple-700 mb-5 border-b pb-3 flex items-center">
            <ArrowPathIcon className='h-6 w-6 mr-2' /> Initiate Slot Swap
          </h3>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className='bg-indigo-50 p-4 rounded-lg'>
                <h4 className='text-lg font-semibold text-indigo-800 mb-2'>Slot You Desire:</h4>
                <p className='font-bold'>{desiredSlot.title}</p>
                <p className='text-sm text-gray-600'>
                    {formatDate(desiredSlot.startTime)} - {formatDate(desiredSlot.endTime)} 
                    <span className='ml-3 text-indigo-600'> (From {(desiredSlot.owner as Event['owner'] & User).name})</span>
                </p>
            </div>
            
            <div>
              <label htmlFor="offerSlot" className="block text-lg font-semibold text-gray-800 mb-2">
                Select Your Slot to Offer in Exchange:
              </label>
              <select
                id="offerSlot"
                required
                value={selectedOfferSlotId || ''}
                onChange={(e) => setSelectedOfferSlotId(e.target.value)}
                className="mt-1 block w-full px-3 py-3 border border-gray-300 rounded-lg shadow-sm focus:ring-purple-500 focus:border-purple-500 text-base"
              >
                <option value="" disabled>-- Choose Your Swappable Slot --</option>
                {mySwappableSlots.map(slot => (
                  <option key={slot._id} value={slot._id}>
                    {slot.title} ({formatDate(slot.startTime)})
                  </option>
                ))}
              </select>
            </div>
            
            {selectedOfferSlot && (
                <div className='bg-green-50 p-4 rounded-lg border border-green-200'>
                    <h4 className='text-lg font-semibold text-green-800'>Your Offered Slot:</h4>
                    <p className='font-bold'>{selectedOfferSlot.title}</p>
                    <p className='text-sm text-gray-600'>
                        {formatDate(selectedOfferSlot.startTime)} - {formatDate(selectedOfferSlot.endTime)} 
                    </p>
                    {getStatusBadge(selectedOfferSlot.status)}
                </div>
            )}


            <div className="flex justify-end space-x-3 pt-2">
              <StyledButton onClick={() => onClose()} type="button" className="bg-gray-300 text-gray-800 hover:bg-gray-400" disabled={loading}>
                Cancel
              </StyledButton>
              <StyledButton 
                type="submit" 
                disabled={loading || !selectedOfferSlotId}
                className="bg-purple-600 text-white hover:bg-purple-700 disabled:opacity-50"
              >
                {loading ? <LoadingSpinner /> : 'Submit Swap Request'}
              </StyledButton>
            </div>
          </form>
        </div>
      </div>
      
      {/* Result Modal - Handles Success or Error after API call */}
      {resultModal && (
        <MessageModal 
          title={resultModal.title} 
          message={resultModal.message} 
          onClose={() => handleFinalClose(!resultModal.isError)} // Only refresh data on success
          isError={resultModal.isError}
        />
      )}
    </>
  );
};

export default SwapOfferModal;
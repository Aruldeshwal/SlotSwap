// frontend/src/components/RequestCard.tsx

import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import type { SwapRequest, User } from '../types/models';
import { StyledButton, LoadingSpinner, getStatusBadge, formatDate, MessageModal } from './Utils';
import { CheckIcon, XMarkIcon } from '@heroicons/react/24/solid';

interface RequestCardProps {
    request: SwapRequest;
    isIncoming: boolean; // True if the logged-in user is the recipient
}

const RequestCard: React.FC<RequestCardProps> = ({ request, isIncoming }) => {
    const { api, setRefetchData } = useAuth();
    const [loading, setLoading] = useState(false);
    const [errorModal, setErrorModal] = useState<{ title: string, message: string } | null>(null);
    
    // Determine which slots and users to display based on whether it's incoming or outgoing
    const primarySlot = isIncoming ? request.desiredSlot : request.offeredSlot; // My slot involved
    const secondarySlot = isIncoming ? request.offeredSlot : request.desiredSlot; // Their slot involved
    const counterParty = isIncoming ? (request.requester as User).name : (request.recipient as User).name;

    // Handler for Accept or Reject action
    const handleResponse = async (accepted: boolean) => {
        if (!window.confirm(`Are you certain you wish to ${accepted ? 'ACCEPT' : 'REJECT'} this swap? This action updates both calendars.`)) return;

        setLoading(true);
        try {
            // POST /api/swap-response/:requestId
            await api.post(`/swap-response/${request._id}`, { accepted });
            
            // Success: Trigger global refresh to update calendar, marketplace, and notification views
            setRefetchData(prev => prev + 1); 
        } catch (err) {
            const message = axios.isAxiosError(err) && err.response ? 
                (err.response.data.message || 'Swap response failed. Transaction aborted.') : 
                'A network error occurred during the transaction process.';
            setErrorModal({ title: "Transaction Aborted", message });
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <div className="bg-white p-5 rounded-xl shadow-lg border-l-4 border-purple-500 transition hover:shadow-xl">
                <div className="flex justify-between items-center mb-3 border-b pb-2">
                    <h3 className="text-xl font-bold text-gray-800">
                        {isIncoming ? 'Incoming Offer' : 'Outgoing Request'}
                    </h3>
                    {getStatusBadge(request.status)}
                </div>
                
                <p className="text-sm text-gray-600 mb-3 font-medium">
                    {isIncoming ? 
                        `Offered by: ${counterParty}` :
                        `Awaiting response from: ${counterParty}`}
                </p>

                <div className='grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm'>
                    <div className='bg-gray-50 p-3 rounded-lg border'>
                        <p className='font-semibold text-gray-700'>My Slot (Involved):</p>
                        <p className='truncate font-medium'>{primarySlot.title}</p>
                        <p className='text-xs text-gray-500'>{formatDate(primarySlot.startTime)}</p>
                    </div>
                    <div className='bg-indigo-50 p-3 rounded-lg border border-indigo-200'>
                        <p className='font-semibold text-indigo-700'>Counterparty Slot:</p>
                        <p className='truncate font-medium'>{secondarySlot.title}</p>
                        <p className='text-xs text-gray-500'>{formatDate(secondarySlot.startTime)}</p>
                    </div>
                </div>

                {/* Action buttons appear only for PENDING INCOMING requests */}
                {isIncoming && request.status === 'PENDING' && (
                    <div className="mt-4 pt-4 border-t flex justify-end space-x-2">
                        <StyledButton 
                            onClick={() => handleResponse(true)}
                            className="bg-green-600 hover:bg-green-700 text-white text-sm py-1 px-3 flex items-center"
                            disabled={loading}
                        >
                            {loading ? <LoadingSpinner /> : <><CheckIcon className='h-4 w-4 mr-1' /> Accept</>}
                        </StyledButton>
                        <StyledButton 
                            onClick={() => handleResponse(false)}
                            className="bg-red-600 hover:bg-red-700 text-white text-sm py-1 px-3 flex items-center"
                            disabled={loading}
                        >
                            <XMarkIcon className='h-4 w-4 mr-1' /> Reject
                        </StyledButton>
                    </div>
                )}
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
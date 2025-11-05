// frontend/src/pages/NotificationsView.tsx

import React, { useState, useEffect, useCallback } from 'react';

import { useAuth } from '../context/AuthContext';
import type { SwapRequest } from '../types/models';
import { LoadingSpinner, MessageModal } from '../components/Utils';
import RequestCard from '../components/RequestCard';
import { BellIcon } from '@heroicons/react/24/solid';

const NotificationsView: React.FC = () => {
    const { api, refetchData } = useAuth();
    const [incomingRequests, setIncomingRequests] = useState<SwapRequest[]>([]);
    const [outgoingRequests, setOutgoingRequests] = useState<SwapRequest[]>([]);
    const [loading, setLoading] = useState(false);
    const [errorModal, setErrorModal] = useState<{ title: string, message: string } | null>(null);

    const fetchRequests = useCallback(async () => {
        setLoading(true);
        try {
            // Fetch Incoming Requests (I am the recipient)
            const incomingRes = await api.get('/swap-requests/incoming');
            
            // Fetch Outgoing Requests (I am the requester)
            const outgoingRes = await api.get('/swap-requests/outgoing');
            
            setIncomingRequests(incomingRes.data);
            setOutgoingRequests(outgoingRes.data);
        } catch (err) {
            console.error('Failed to fetch swap requests:', err);
            setErrorModal({ title: 'Fetch Error', message: 'Could not retrieve swap request data from the server.' });
        } finally {
            setLoading(false);
        }
    }, [api]);

    // Refetch data whenever the global counter changes (after a swap action)
    useEffect(() => {
        fetchRequests();
    }, [fetchRequests, refetchData]); 
    
    // Separate requests by status for cleaner display
    const pendingIncoming = incomingRequests.filter(r => r.status === 'PENDING');
    const allOutgoing = outgoingRequests.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); // Sort by most recent

    if (loading && incomingRequests.length === 0 && outgoingRequests.length === 0) return <LoadingSpinner />;

    return (
        <div className="p-4 sm:p-8">
            <h1 className="text-3xl font-extrabold text-gray-900 mb-6 flex items-center border-b pb-4">
                <BellIcon className="h-7 w-7 mr-3 text-red-500 animate-pulse" />
                Swap Requests & Negotiation Hub
            </h1>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* INCOMING REQUESTS */}
                <div>
                    <h2 className="text-2xl font-bold text-gray-700 mb-4">
                        Incoming Swap Offers ({pendingIncoming.length} Pending)
                    </h2>
                    <div className="space-y-4">
                        {pendingIncoming.length > 0 ? (
                            pendingIncoming.map(req => <RequestCard key={req._id} request={req} isIncoming={true} />)
                        ) : (
                            <p className="p-4 bg-green-50 text-green-700 border border-green-200 rounded-lg font-medium">
                                All **imminent** swap offers have been addressed.
                            </p>
                        )}
                    </div>
                </div>

                {/* OUTGOING REQUESTS */}
                <div>
                    <h2 className="text-2xl font-bold text-gray-700 mb-4">
                        Outgoing Swap History ({allOutgoing.filter(r => r.status === 'PENDING').length} Pending)
                    </h2>
                    <div className="space-y-4">
                        {allOutgoing.length > 0 ? (
                            allOutgoing.map(req => <RequestCard key={req._id} request={req} isIncoming={false} />)
                        ) : (
                            <p className="p-4 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg font-medium">
                                No **outstanding** requests have been dispatched.
                            </p>
                        )}
                    </div>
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
        </div>
    );
};

export default NotificationsView;
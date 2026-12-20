import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import type { SwapRequest } from '../types/models';
import { LoadingSpinner, MessageModal } from '../components/Utils';
import RequestCard from '../components/RequestCard';
import { BellIcon, InboxArrowDownIcon, PaperAirplaneIcon } from '@heroicons/react/24/solid';

const NotificationsView: React.FC = () => {
  const { api, refetchData } = useAuth();
  const [incomingRequests, setIncomingRequests] = useState<SwapRequest[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<SwapRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorModal, setErrorModal] = useState<{ title: string; message: string } | null>(null);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const [incomingRes, outgoingRes] = await Promise.all([
        api.get('/swap-requests/incoming'),
        api.get('/swap-requests/outgoing'),
      ]);
      setIncomingRequests(incomingRes.data);
      setOutgoingRequests(outgoingRes.data);
    } catch (err) {
      console.error('Failed to fetch swap requests:', err);
      setErrorModal({ title: 'Fetch Error', message: 'Could not retrieve swap request data from the server.' });
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests, refetchData]);

  const pendingIncoming = incomingRequests.filter((r) => r.status === 'PENDING');
  const allOutgoing = [...outgoingRequests].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const pendingOutgoingCount = allOutgoing.filter((r) => r.status === 'PENDING').length;

  if (loading && incomingRequests.length === 0 && outgoingRequests.length === 0) {
    return (
      <div className="p-12 text-rose-500">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="bg-gradient-to-r from-rose-50 via-orange-50 to-amber-50 rounded-3xl p-4 sm:p-6 mb-6 sm:mb-8 border border-rose-200/80 shadow-sm flex items-center gap-3 sm:gap-4">
        <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-2xl bg-gradient-to-br from-rose-500 to-orange-500 text-white flex items-center justify-center shadow-md shrink-0">
          <BellIcon className="h-5 w-5 sm:h-6 sm:w-6" />
        </div>
        <div className="min-w-0">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Swap Requests &amp; Activity</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Review incoming swap offers or track and cancel your outgoing requests.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2 min-w-0">
              <span className="p-1.5 rounded-lg bg-orange-100 text-orange-600 shrink-0">
                <InboxArrowDownIcon className="h-5 w-5" />
              </span>
              <span className="truncate">Incoming Offers</span>
            </h3>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-orange-100 text-orange-800 border border-orange-200 whitespace-nowrap shrink-0">
              {pendingIncoming.length} Pending
            </span>
          </div>
          <div className="space-y-4">
            {pendingIncoming.length > 0 ? (
              pendingIncoming.map((req) => <RequestCard key={req._id} request={req} isIncoming={true} />)
            ) : (
              <div className="p-5 sm:p-6 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl font-semibold text-sm">
                You are all caught up — no pending incoming swap offers right now.
              </div>
            )}
          </div>
        </div>

        <div className="min-w-0">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2 min-w-0">
              <span className="p-1.5 rounded-lg bg-sky-100 text-sky-600 shrink-0">
                <PaperAirplaneIcon className="h-5 w-5" />
              </span>
              <span className="truncate">Outgoing Requests</span>
            </h3>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-sky-100 text-sky-800 border border-sky-200 whitespace-nowrap shrink-0">
              {pendingOutgoingCount} Pending
            </span>
          </div>
          <div className="space-y-4">
            {allOutgoing.length > 0 ? (
              allOutgoing.map((req) => <RequestCard key={req._id} request={req} isIncoming={false} />)
            ) : (
              <div className="p-5 sm:p-6 bg-sky-50 text-sky-800 border border-sky-200 rounded-2xl font-semibold text-sm">
                No outgoing swap requests sent yet. Visit the Marketplace to offer a trade!
              </div>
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

import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import type { Event } from '../types/models';
import { LoadingSpinner, StyledButton, MessageModal, StatusBadge } from '../components/Utils';
import { formatDate } from '../utils/date';
import EventForm from '../components/EventForm';
import { CalendarIcon, PlusIcon, TrashIcon, ClockIcon, PencilSquareIcon } from '@heroicons/react/24/solid';

const MyCalendarView: React.FC = () => {
  const { api, refetchData, fetchMySwappableSlots } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorModal, setErrorModal] = useState<{ title: string; message: string } | null>(null);
  const [modal, setModal] = useState<'create' | 'update' | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/events');
      setEvents(response.data);
      fetchMySwappableSlots();
    } catch (err) {
      console.error('Failed to fetch calendar events:', err);
      setErrorModal({ title: 'Fetch Error', message: 'Could not retrieve calendar events from the server.' });
    } finally {
      setLoading(false);
    }
  }, [api, fetchMySwappableSlots]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents, refetchData]);

  const handleStatusChange = async (event: Event, newStatus: 'SWAPPABLE' | 'BUSY') => {
    if (event.status === 'SWAP_PENDING') {
      setErrorModal({
        title: 'Status Lock',
        message: 'This slot is currently locked in a PENDING swap transaction and cannot be modified.',
      });
      return;
    }

    setLoading(true);
    try {
      await api.put(`/events/${event._id}`, { status: newStatus });
      setEvents((prev) => prev.map((e) => (e._id === event._id ? { ...e, status: newStatus } : e)));
      fetchMySwappableSlots();
    } catch (err) {
      const message =
        axios.isAxiosError(err) && err.response
          ? err.response.data.message || 'Failed to update status.'
          : 'Server error.';
      setErrorModal({ title: 'Status Update Failed', message });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (event: Event) => {
    if (event.status === 'SWAP_PENDING') {
      setErrorModal({
        title: 'Deletion Blocked',
        message: 'You cannot delete a slot currently involved in a pending swap transaction.',
      });
      return;
    }

    if (!window.confirm('Are you sure you want to delete this event? This action is irreversible.')) return;

    setLoading(true);
    try {
      await api.delete(`/events/${event._id}`);
      setEvents((prev) => prev.filter((e) => e._id !== event._id));
      fetchMySwappableSlots();
    } catch (err) {
      const message =
        axios.isAxiosError(err) && err.response
          ? err.response.data.message || 'Deletion failed.'
          : 'Deletion failed due to a server error.';
      setErrorModal({ title: 'Deletion Failed', message });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (event: Event) => {
    if (event.status === 'SWAP_PENDING') {
      setErrorModal({
        title: 'Edit Blocked',
        message: 'You cannot edit a slot currently involved in a pending swap transaction.',
      });
      return;
    }
    setSelectedEvent(event);
    setModal('update');
  };

  if (loading && events.length === 0) {
    return (
      <div className="p-12 text-teal-600">
        <LoadingSpinner />
      </div>
    );
  }

  const sortedEvents = [...events].sort(
    (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
  );

  const swappableCount = events.filter((e) => e.status === 'SWAPPABLE').length;
  const busyCount = events.filter((e) => e.status === 'BUSY').length;
  const pendingCount = events.filter((e) => e.status === 'SWAP_PENDING').length;

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="bg-white/90 backdrop-blur-sm rounded-3xl p-4 sm:p-6 mb-6 sm:mb-8 border border-sky-200 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Your Personal Calendar</h2>
          <p className="text-sm text-slate-600 mt-1">
            Mark busy slots as <span className="font-bold text-emerald-600">Swappable</span> to trade them in the marketplace.
          </p>
          <div className="flex flex-wrap gap-2 mt-3">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              {swappableCount} Swappable
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-sky-100 text-sky-800 border border-sky-200">
              {busyCount} Busy
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
              {pendingCount} Pending Swap
            </span>
          </div>
        </div>
        <StyledButton
          onClick={() => setModal('create')}
          className="w-full md:w-auto bg-gradient-to-r from-teal-500 to-sky-500 hover:from-teal-600 hover:to-sky-600 text-white flex items-center justify-center px-5 py-3"
        >
          <PlusIcon className="h-5 w-5 mr-2" />
          New Slot
        </StyledButton>
      </div>

      {sortedEvents.length === 0 && !loading ? (
        <div className="text-center p-8 sm:p-12 bg-white/90 border-2 border-dashed border-sky-300 rounded-3xl mt-4">
          <div className="h-14 w-14 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center mx-auto mb-4">
            <CalendarIcon className="h-8 w-8" />
          </div>
          <p className="text-slate-800 font-bold text-lg">Your calendar is currently empty</p>
          <p className="text-slate-500 text-sm mt-1">Create your first time slot to start swapping with teammates.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {sortedEvents.map((event) => {
            const topBarClass =
              event.status === 'SWAPPABLE'
                ? 'bg-gradient-to-r from-emerald-400 to-teal-500'
                : event.status === 'BUSY'
                  ? 'bg-gradient-to-r from-sky-400 to-cyan-500'
                  : 'bg-gradient-to-r from-amber-400 to-orange-500';

            const borderClass =
              event.status === 'SWAPPABLE'
                ? 'border-emerald-200'
                : event.status === 'BUSY'
                  ? 'border-sky-200'
                  : 'border-amber-200';

            return (
              <div
                key={event._id}
                className={`bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-200 overflow-hidden border ${borderClass} flex flex-col justify-between min-w-0`}
              >
                <div className="min-w-0">
                  <div className={`h-2 w-full ${topBarClass}`} />
                  <div className="p-4 sm:p-5">
                    <div className="flex justify-between items-start gap-2 mb-3">
                      <h3 className="text-base sm:text-lg font-extrabold text-slate-900 truncate min-w-0">
                        {event.title}
                      </h3>
                      <StatusBadge status={event.status} />
                    </div>
                    <div className="bg-sky-50/80 border border-sky-100 rounded-xl p-3 text-xs font-semibold text-slate-700 flex items-start gap-2">
                      <ClockIcon className="h-4 w-4 text-sky-500 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p>{formatDate(event.startTime)}</p>
                        <p className="text-slate-500 mt-0.5">to {formatDate(event.endTime)}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-3 border-t border-slate-100 flex flex-wrap gap-2 justify-end">
                  {event.status === 'BUSY' && (
                    <StyledButton
                      onClick={() => handleStatusChange(event, 'SWAPPABLE')}
                      className="flex-1 sm:flex-initial justify-center bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white text-xs sm:text-sm py-2 px-3 flex items-center"
                      disabled={loading}
                    >
                      Make Swappable
                    </StyledButton>
                  )}
                  {event.status === 'SWAPPABLE' && (
                    <StyledButton
                      onClick={() => handleStatusChange(event, 'BUSY')}
                      className="flex-1 sm:flex-initial justify-center bg-gradient-to-r from-sky-500 to-cyan-600 hover:from-sky-600 hover:to-cyan-700 text-white text-xs sm:text-sm py-2 px-3 flex items-center"
                      disabled={loading}
                    >
                      Set Busy
                    </StyledButton>
                  )}
                  {(event.status === 'BUSY' || event.status === 'SWAPPABLE') && (
                    <div className="flex gap-2">
                      <StyledButton
                        onClick={() => handleEdit(event)}
                        aria-label={`Edit ${event.title}`}
                        className="bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs sm:text-sm py-2 px-3 shadow-none flex items-center"
                        disabled={loading}
                      >
                        <PencilSquareIcon className="h-4 w-4 mr-1" />
                        Edit
                      </StyledButton>
                      <StyledButton
                        onClick={() => handleDelete(event)}
                        aria-label={`Delete ${event.title}`}
                        className="min-w-[44px] flex items-center justify-center bg-rose-50 hover:bg-rose-500 text-rose-600 hover:text-white border border-rose-200 hover:border-rose-500 text-xs py-2 px-3 shadow-none"
                        disabled={loading}
                      >
                        <TrashIcon className="h-4 w-4" />
                      </StyledButton>
                    </div>
                  )}
                  {event.status === 'SWAP_PENDING' && (
                    <span className="w-full sm:w-auto text-center text-xs font-bold px-3 py-2 text-amber-800 bg-amber-100 border border-amber-200 rounded-xl">
                      Locked in Pending Swap
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {(modal === 'create' || modal === 'update') && (
        <EventForm initialEvent={modal === 'update' ? selectedEvent : null} onClose={() => setModal(null)} />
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

export default MyCalendarView;

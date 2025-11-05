// frontend/src/pages/MyCalendarView.tsx

import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import type { Event } from '../types/models';
import { LoadingSpinner, StyledButton, MessageModal, getStatusBadge, formatDate } from '../components/Utils';
import EventForm from '../components/EventForm';
import { CalendarIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/solid';

const MyCalendarView: React.FC = () => {
    const { api, refetchData, fetchMySwappableSlots } = useAuth();
    const [events, setEvents] = useState<Event[]>([]);
    const [loading, setLoading] = useState(false);
    const [errorModal, setErrorModal] = useState<{ title: string, message: string } | null>(null);
    const [modal, setModal] = useState<'create' | 'update' | null>(null);
    const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);

    const fetchEvents = useCallback(async () => {
        setLoading(true);
        try {
            const response = await api.get('/events');
            setEvents(response.data);
            fetchMySwappableSlots(); // Keep swappable list updated
        } catch (err) {
            console.error('Failed to fetch calendar events:', err);
            // Display a non-critical error for the user
            setErrorModal({ title: 'Fetch Error', message: 'Could not retrieve calendar events from the server.' });
        } finally {
            setLoading(false);
        }
    }, [api, fetchMySwappableSlots]);

    // Fetch data whenever the global refetch counter changes
    useEffect(() => {
        fetchEvents();
    }, [fetchEvents, refetchData]); 

    // Action to make slot SWAPPABLE/BUSY
    const handleStatusChange = async (event: Event, newStatus: 'SWAPPABLE' | 'BUSY') => {
        if (event.status === 'SWAP_PENDING') {
             setErrorModal({ title: 'Status Lock', message: 'This slot is currently locked in a PENDING swap transaction and cannot be modified.' });
             return;
        }

        setLoading(true);
        try {
            await api.put(`/events/${event._id}`, { status: newStatus });
            // Optimistically update the UI until the next refetch
            setEvents(prev => prev.map(e => e._id === event._id ? { ...e, status: newStatus } : e));
            fetchMySwappableSlots(); // Update swappable list immediately
        } catch (err) {
            const message = axios.isAxiosError(err) && err.response ? 
                (err.response.data.message || `Failed to update status.`) : 
                'Server error.';
            setErrorModal({ title: 'Status Update Failed', message });
        } finally {
            setLoading(false);
        }
    };
    
    // Action to delete a slot
    const handleDelete = async (event: Event) => {
        if (event.status === 'SWAP_PENDING') {
            setErrorModal({ title: 'Deletion Blocked', message: 'You cannot delete a slot currently involved in a pending swap transaction.' });
            return;
        }

        if (!window.confirm('Are you certain you wish to **eradicate** this event? This action is irreversible.')) return;
        
        setLoading(true);
        try {
            await api.delete(`/events/${event._id}`);
            setEvents(prev => prev.filter(e => e._id !== event._id)); // Optimistic UI update
            fetchMySwappableSlots(); 
        } catch (err) {
            const message = axios.isAxiosError(err) && err.response ? 
                (err.response.data.message || 'Deletion failed.') : 
                'Deletion failed due to a server error.';
            setErrorModal({ title: 'Deletion Failed', message });
        } finally {
            setLoading(false);
        }
    }

    const handleEdit = (event: Event) => {
        if (event.status === 'SWAP_PENDING') {
            setErrorModal({ title: 'Edit Blocked', message: 'You cannot edit a slot currently involved in a pending swap transaction.' });
            return;
        }
        setSelectedEvent(event);
        setModal('update');
    }

    if (loading && events.length === 0) return <LoadingSpinner />;

    const sortedEvents = events.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    
    return (
        <div className="p-4 sm:p-8">
            <div className="flex justify-between items-center mb-8 border-b pb-4">
                <h1 className="text-3xl font-extrabold text-gray-900">Your Personal Calendar Slots</h1>
                <StyledButton onClick={() => setModal('create')} className="flex items-center">
                    <PlusIcon className="h-5 w-5 mr-2" />
                    New Slot
                </StyledButton>
            </div>
            
            {sortedEvents.length === 0 && !loading ? (
                <div className="text-center p-12 bg-gray-50 border border-gray-200 rounded-xl mt-8">
                    <CalendarIcon className="h-10 w-10 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-600 font-medium">Your calendar is presently **vacant**. Create a new slot to begin.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {sortedEvents.map(event => (
                        <div key={event._id} className={`bg-white p-5 rounded-xl shadow-lg border-l-4 ${event.status === 'BUSY' ? 'border-gray-500' : event.status === 'SWAPPABLE' ? 'border-green-500' : 'border-yellow-500'}`}>
                            <div className="flex justify-between items-start mb-2">
                                <h2 className="text-xl font-bold text-gray-900 truncate">{event.title}</h2>
                                {getStatusBadge(event.status)}
                            </div>
                            <p className="text-sm text-gray-600 font-mono mb-4">
                                {formatDate(event.startTime)} to {formatDate(event.endTime)}
                            </p>
                            
                            <div className="mt-4 border-t pt-4 flex flex-wrap gap-2 justify-end">
                                {event.status === 'BUSY' && (
                                    <StyledButton 
                                        onClick={() => handleStatusChange(event, 'SWAPPABLE')}
                                        className="bg-green-600 hover:bg-green-700 text-white text-sm py-1 px-2"
                                        disabled={loading}
                                    >
                                        Make Swappable
                                    </StyledButton>
                                )}
                                {event.status === 'SWAPPABLE' && (
                                    <StyledButton 
                                        onClick={() => handleStatusChange(event, 'BUSY')}
                                        className="bg-red-600 hover:bg-red-700 text-white text-sm py-1 px-2"
                                        disabled={loading}
                                    >
                                        Set Busy
                                    </StyledButton>
                                )}
                                {/* Edit/Delete only if not pending a swap */}
                                {(event.status === 'BUSY' || event.status === 'SWAPPABLE') && (
                                    <>
                                        <StyledButton 
                                            onClick={() => handleEdit(event)}
                                            className="bg-gray-200 hover:bg-gray-300 text-gray-800 text-sm py-1 px-2"
                                            disabled={loading}
                                        >
                                            Edit
                                        </StyledButton>
                                        <StyledButton 
                                            onClick={() => handleDelete(event)}
                                            className="bg-gray-200 hover:bg-red-400 text-gray-800 hover:text-white text-sm py-1 px-2"
                                            disabled={loading}
                                        >
                                            <TrashIcon className='h-4 w-4' />
                                        </StyledButton>
                                    </>
                                )}
                                {event.status === 'SWAP_PENDING' && (
                                    <span className="text-sm font-medium px-2 py-1 text-yellow-700 bg-yellow-100 rounded-lg">Locked</span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {(modal === 'create' || modal === 'update') && (
                <EventForm 
                    initialEvent={modal === 'update' ? selectedEvent : null}
                    onClose={() => setModal(null)} 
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

export default MyCalendarView;
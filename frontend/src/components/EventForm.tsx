// frontend/src/components/EventForm.tsx

import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import type { Event } from '../types/models';
import { LoadingSpinner } from './Utils';
import { StyledButton, MessageModal } from './Utils';

interface EventFormProps {
  initialEvent?: Event | null; // Null for Create, Event for Update
  onClose: () => void;
}

const EventForm: React.FC<EventFormProps> = ({ initialEvent, onClose }) => {
  const { api, setRefetchData } = useAuth();
  const [title, setTitle] = useState(initialEvent?.title || '');
  // Format ISO date for datetime-local input: "2024-11-05T10:00"
  const [startTime, setStartTime] = useState(initialEvent ? new Date(initialEvent.startTime).toISOString().slice(0, 16) : '');
  const [endTime, setEndTime] = useState(initialEvent ? new Date(initialEvent.endTime).toISOString().slice(0, 16) : '');
  const [formLoading, setFormLoading] = useState(false);
  const [errorModal, setErrorModal] = useState<{ title: string, message: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    
    const payload = { title, startTime, endTime };
    
    try {
      if (initialEvent) {
        // Update existing event
        await api.put(`/events/${initialEvent._id}`, payload);
      } else {
        // Create new event
        await api.post('/events', payload);
      }
      
      // Trigger a global refetch in the context to update all views
      setRefetchData(prev => prev + 1); 
      onClose();
    } catch (err) {
      const message = axios.isAxiosError(err) && err.response ? 
        (err.response.data.message || 'Failed to save event due to a server error.') : 
        'A network error occurred while submitting the event.';
      setErrorModal({ title: 'Event Transaction Error', message });
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50 p-4">
        <div className="bg-white p-6 rounded-xl shadow-2xl max-w-lg w-full">
          <h3 className="text-xl font-bold text-indigo-700 mb-4 border-b pb-2">
            {initialEvent ? 'Edit Event' : 'Create New Event'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700">Title</label>
              <input
                id="title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm"
              />
            </div>
            <div className='flex space-x-4'>
              <div className='flex-1'>
                <label htmlFor="startTime" className="block text-sm font-medium text-gray-700">Start Time</label>
                <input
                  id="startTime"
                  type="datetime-local"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm"
                />
              </div>
              <div className='flex-1'>
                <label htmlFor="endTime" className="block text-sm font-medium text-gray-700">End Time</label>
                <input
                  id="endTime"
                  type="datetime-local"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-2">
              <StyledButton onClick={onClose} type="button" className="bg-gray-300 text-gray-800 hover:bg-gray-400" disabled={formLoading}>
                Cancel
              </StyledButton>
              <StyledButton 
                type="submit" 
                disabled={formLoading}
                className="bg-indigo-600 text-white disabled:opacity-50"
              >
                {formLoading ? <LoadingSpinner /> : (initialEvent ? 'Update Event' : 'Create Event')}
              </StyledButton>
            </div>
          </form>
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

export default EventForm;
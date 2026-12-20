import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import type { Event } from '../types/models';
import { LoadingSpinner, StyledButton, MessageModal } from './Utils';
import { toLocalDateTimeInput } from '../utils/date';
import { CalendarDaysIcon } from '@heroicons/react/24/solid';

interface EventFormProps {
  initialEvent?: Event | null;
  onClose: () => void;
}

const EventForm: React.FC<EventFormProps> = ({ initialEvent, onClose }) => {
  const { api, setRefetchData } = useAuth();
  const [title, setTitle] = useState(initialEvent?.title || '');
  const [startTime, setStartTime] = useState(
    initialEvent ? toLocalDateTimeInput(initialEvent.startTime) : ''
  );
  const [endTime, setEndTime] = useState(
    initialEvent ? toLocalDateTimeInput(initialEvent.endTime) : ''
  );
  const [formLoading, setFormLoading] = useState(false);
  const [errorModal, setErrorModal] = useState<{ title: string; message: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsedStart = new Date(startTime);
    const parsedEnd = new Date(endTime);
    if (Number.isNaN(parsedStart.getTime()) || Number.isNaN(parsedEnd.getTime())) {
      setErrorModal({ title: 'Invalid Dates', message: 'Please provide valid start and end times.' });
      return;
    }
    if (parsedEnd <= parsedStart) {
      setErrorModal({ title: 'Invalid Time Range', message: 'End time must be after start time.' });
      return;
    }

    setFormLoading(true);
    const payload = {
      title: title.trim(),
      startTime: parsedStart.toISOString(),
      endTime: parsedEnd.toISOString(),
    };

    try {
      if (initialEvent) {
        await api.put(`/events/${initialEvent._id}`, payload);
      } else {
        await api.post('/events', payload);
      }

      setRefetchData((prev) => prev + 1);
      onClose();
    } catch (err) {
      const message =
        axios.isAxiosError(err) && err.response
          ? err.response.data.message || 'Failed to save event due to a server error.'
          : 'A network error occurred while submitting the event.';
      setErrorModal({ title: 'Event Transaction Error', message });
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-sky-950/35 flex justify-center items-end sm:items-center z-50 p-3 sm:p-4 backdrop-blur-sm">
        <div
          className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-sky-200"
          role="dialog"
          aria-modal="true"
        >
          <div className="h-2 bg-gradient-to-r from-teal-500 via-sky-500 to-amber-400" />
          <div className="p-5 sm:p-6">
            <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 mb-5 flex items-center">
              <span className="p-2 rounded-xl bg-teal-100 text-teal-600 mr-3 shrink-0">
                <CalendarDaysIcon className="h-5 w-5" />
              </span>
              {initialEvent ? 'Edit Calendar Slot' : 'Create New Calendar Slot'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="title" className="block text-sm font-semibold text-slate-700 mb-1">
                  Event Title
                </label>
                <input
                  id="title"
                  type="text"
                  required
                  placeholder="e.g., Morning Shift or Design Review"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="block w-full px-3.5 py-2.5 text-base bg-sky-50/60 border border-sky-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="startTime" className="block text-sm font-semibold text-slate-700 mb-1">
                    Start Time
                  </label>
                  <input
                    id="startTime"
                    type="datetime-local"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="block w-full px-3.5 py-2.5 text-base bg-sky-50/60 border border-sky-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                  />
                </div>
                <div>
                  <label htmlFor="endTime" className="block text-sm font-semibold text-slate-700 mb-1">
                    End Time
                  </label>
                  <input
                    id="endTime"
                    type="datetime-local"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="block w-full px-3.5 py-2.5 text-base bg-sky-50/60 border border-sky-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-3">
                <StyledButton
                  onClick={onClose}
                  type="button"
                  className="w-full sm:w-auto bg-slate-100 text-slate-700 hover:bg-slate-200 shadow-none"
                  disabled={formLoading}
                >
                  Cancel
                </StyledButton>
                <StyledButton
                  type="submit"
                  disabled={formLoading}
                  className="w-full sm:w-auto bg-gradient-to-r from-teal-500 to-sky-600 hover:from-teal-600 hover:to-sky-700 text-white"
                >
                  {formLoading ? <LoadingSpinner /> : initialEvent ? 'Save Changes' : 'Create Slot'}
                </StyledButton>
              </div>
            </form>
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
    </>
  );
};

export default EventForm;

export const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

/**
 * Formats an ISO/Date string into a local `YYYY-MM-DDTHH:mm` string suitable for
 * `<input type="datetime-local">`, preserving the user's local timezone.
 */
export const toLocalDateTimeInput = (dateString: string): string => {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
};

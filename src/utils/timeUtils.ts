
/**
 * Format milliseconds to MM:SS format
 */
export const formatTimeMMSS = (ms: number): string => {
  if (ms <= 0) return "00:00";
  
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

/**
 * Format milliseconds to HH:MM:SS format
 */
export const formatTimeHHMMSS = (ms: number): string => {
  if (ms <= 0) return "00:00:00";
  
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

/**
 * Convert minutes to milliseconds
 */
export const minutesToMs = (minutes: number): number => {
  return minutes * 60 * 1000;
};

/**
 * Get formatted time remaining from end timestamp
 */
export const getTimeRemaining = (endTime: number | null): string => {
  if (!endTime) return "00:00";
  
  const now = Date.now();
  const timeLeft = Math.max(0, endTime - now);
  
  return formatTimeMMSS(timeLeft);
};

/**
 * Format elapsed time since start
 */
export const getElapsedTime = (startTime: number | null, pausedAt: number | null, totalPausedTime: number = 0): string => {
  if (!startTime) return "00:00:00";
  
  const now = pausedAt || Date.now();
  const elapsedMs = now - startTime - totalPausedTime;
  
  return formatTimeHHMMSS(elapsedMs);
};

/**
 * Formats a timestamp to a readable time string (HH:MM AM/PM)
 */
export const formatTimestamp = (timestamp: number | null): string => {
  if (!timestamp) return "--:--";
  
  const date = new Date(timestamp);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

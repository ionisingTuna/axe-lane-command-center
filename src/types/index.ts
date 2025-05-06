
export type LaneStatus = 'available' | 'occupied' | 'ending';

export interface Group {
  id: string;
  name: string;
  participantCount?: number;
  eventType?: string;
  teamLead?: string;
  notes?: string;
}

export interface LaneSession {
  id: string;
  groupId: string | null;
  startTime: number | null; // Unix timestamp
  endTime: number | null; // Unix timestamp
  duration: number; // in minutes
  status: LaneStatus;
  notes?: string;
  pausedAt?: number | null; // Unix timestamp when paused
  totalPausedTime?: number; // in milliseconds
}

export interface Lane {
  id: string;
  name: string;
  session: LaneSession | null;
}

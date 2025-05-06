
import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { v4 as uuidv4 } from "uuid";
import { Lane, Group, LaneStatus } from "@/types";
import { toast } from "sonner";

interface LaneContextType {
  lanes: Lane[];
  groups: Group[];
  addLane: (name: string) => void;
  removeLane: (id: string) => void;
  addGroup: (group: Omit<Group, "id">) => void;
  removeGroup: (id: string) => void;
  startSession: (laneId: string, groupId: string, duration: number) => void;
  endSession: (laneId: string) => void;
  extendSession: (laneId: string, additionalMinutes: number) => void;
  pauseSession: (laneId: string) => void;
  resumeSession: (laneId: string) => void;
  getStatusCounts: () => { available: number; occupied: number; ending: number; total: number };
}

const LaneContext = createContext<LaneContextType | undefined>(undefined);

interface LaneProviderProps {
  children: ReactNode;
}

export const LaneProvider = ({ children }: LaneProviderProps) => {
  const [lanes, setLanes] = useState<Lane[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);

  // Initialize with some default lanes
  useEffect(() => {
    const initialLanes = [
      { id: uuidv4(), name: "Lane 1", session: null },
      { id: uuidv4(), name: "Lane 2", session: null },
      { id: uuidv4(), name: "Lane 3", session: null },
      { id: uuidv4(), name: "Lane 4", session: null },
      { id: uuidv4(), name: "Lane 5", session: null },
      { id: uuidv4(), name: "Lane 6", session: null },
    ];
    
    setLanes(initialLanes);
    
    // Add some example groups
    setGroups([
      { id: uuidv4(), name: "Team Alpha", participantCount: 5, eventType: "Birthday" },
      { id: uuidv4(), name: "Axe Masters", participantCount: 3, eventType: "Corporate" },
      { id: uuidv4(), name: "Quick Throwers", participantCount: 4, eventType: "Casual" },
    ]);
  }, []);

  // Timer effect to update lane statuses
  useEffect(() => {
    const interval = setInterval(() => {
      setLanes((currentLanes) => {
        return currentLanes.map((lane) => {
          if (!lane.session || lane.session.endTime === null || lane.session.startTime === null) {
            return lane;
          }
          
          // Calculate remaining time
          const now = Date.now();
          const endTime = lane.session.endTime;
          const timeLeft = endTime - now;
          
          // If session has ended
          if (timeLeft <= 0) {
            toast(`Session ended for ${lane.name}`, {
              description: "The lane is now available",
            });
            return {
              ...lane,
              session: null
            };
          }
          
          // If session is ending soon (5 minutes left)
          const fiveMinutesInMs = 5 * 60 * 1000;
          const status: LaneStatus = timeLeft <= fiveMinutesInMs ? 'ending' : 'occupied';
          
          if (status === 'ending' && lane.session.status === 'occupied') {
            toast(`Session ending soon for ${lane.name}`, {
              description: "Only 5 minutes left",
            });
          }
          
          return {
            ...lane,
            session: {
              ...lane.session,
              status
            }
          };
        });
      });
    }, 1000);
    
    return () => clearInterval(interval);
  }, []);

  const addLane = (name: string) => {
    const newLane: Lane = {
      id: uuidv4(),
      name,
      session: null
    };
    
    setLanes([...lanes, newLane]);
    toast(`Lane ${name} added`);
  };

  const removeLane = (id: string) => {
    setLanes(lanes.filter((lane) => lane.id !== id));
    toast("Lane removed");
  };

  const addGroup = (groupData: Omit<Group, "id">) => {
    const newGroup: Group = {
      id: uuidv4(),
      ...groupData
    };
    
    setGroups([...groups, newGroup]);
    toast(`Group ${groupData.name} added`);
  };

  const removeGroup = (id: string) => {
    // End any sessions associated with this group
    setLanes(lanes.map(lane => {
      if (lane.session && lane.session.groupId === id) {
        return { ...lane, session: null };
      }
      return lane;
    }));
    
    setGroups(groups.filter((group) => group.id !== id));
    toast("Group removed");
  };

  const startSession = (laneId: string, groupId: string, duration: number) => {
    const now = Date.now();
    const endTime = now + duration * 60 * 1000; // Convert minutes to ms
    
    setLanes(lanes.map((lane) => {
      if (lane.id === laneId) {
        const newSession = {
          id: uuidv4(),
          groupId,
          startTime: now,
          endTime,
          duration,
          status: 'occupied' as LaneStatus,
          pausedAt: null,
          totalPausedTime: 0
        };
        
        return { ...lane, session: newSession };
      }
      return lane;
    }));
    
    const laneName = lanes.find(lane => lane.id === laneId)?.name;
    const groupName = groups.find(group => group.id === groupId)?.name;
    
    toast(`Session started`, {
      description: `${groupName} assigned to ${laneName} for ${duration} minutes`
    });
  };

  const endSession = (laneId: string) => {
    setLanes(lanes.map((lane) => {
      if (lane.id === laneId) {
        return { ...lane, session: null };
      }
      return lane;
    }));
    
    toast("Session ended", {
      description: `${lanes.find(lane => lane.id === laneId)?.name} is now available`
    });
  };

  const extendSession = (laneId: string, additionalMinutes: number) => {
    setLanes(lanes.map((lane) => {
      if (lane.id === laneId && lane.session) {
        const endTime = lane.session.endTime || Date.now();
        const newEndTime = endTime + additionalMinutes * 60 * 1000;
        const newDuration = lane.session.duration + additionalMinutes;
        
        return {
          ...lane,
          session: {
            ...lane.session,
            endTime: newEndTime,
            duration: newDuration,
            status: 'occupied' as LaneStatus, // Reset to occupied even if it was 'ending'
          }
        };
      }
      return lane;
    }));
    
    toast(`Session extended`, {
      description: `${additionalMinutes} minutes added to ${lanes.find(lane => lane.id === laneId)?.name}`
    });
  };

  const pauseSession = (laneId: string) => {
    setLanes(lanes.map((lane) => {
      if (lane.id === laneId && lane.session && !lane.session.pausedAt) {
        return {
          ...lane,
          session: {
            ...lane.session,
            pausedAt: Date.now()
          }
        };
      }
      return lane;
    }));
    
    toast("Session paused", {
      description: `${lanes.find(lane => lane.id === laneId)?.name} session paused`
    });
  };

  const resumeSession = (laneId: string) => {
    setLanes(lanes.map((lane) => {
      if (lane.id === laneId && lane.session && lane.session.pausedAt) {
        const pauseDuration = Date.now() - lane.session.pausedAt;
        const newEndTime = (lane.session.endTime || 0) + pauseDuration;
        const newTotalPausedTime = (lane.session.totalPausedTime || 0) + pauseDuration;
        
        return {
          ...lane,
          session: {
            ...lane.session,
            pausedAt: null,
            endTime: newEndTime,
            totalPausedTime: newTotalPausedTime
          }
        };
      }
      return lane;
    }));
    
    toast("Session resumed", {
      description: `${lanes.find(lane => lane.id === laneId)?.name} session restarted`
    });
  };

  const getStatusCounts = () => {
    let available = 0;
    let occupied = 0;
    let ending = 0;
    
    lanes.forEach(lane => {
      if (!lane.session) {
        available++;
      } else if (lane.session.status === 'occupied') {
        occupied++;
      } else if (lane.session.status === 'ending') {
        ending++;
      }
    });
    
    return {
      available,
      occupied,
      ending,
      total: lanes.length
    };
  };

  return (
    <LaneContext.Provider
      value={{
        lanes,
        groups,
        addLane,
        removeLane,
        addGroup,
        removeGroup,
        startSession,
        endSession,
        extendSession,
        pauseSession,
        resumeSession,
        getStatusCounts
      }}
    >
      {children}
    </LaneContext.Provider>
  );
};

export const useLanes = () => {
  const context = useContext(LaneContext);
  if (context === undefined) {
    throw new Error("useLanes must be used within a LaneProvider");
  }
  return context;
};

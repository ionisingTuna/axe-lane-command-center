
import { useState, useEffect } from "react";
import { useLanes } from "@/context/LaneContext";
import { formatTimestamp, getTimeRemaining, getElapsedTime } from "@/utils/timeUtils";
import { Lane, Group } from "@/types";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Pause, Play, Timer, Check, Clock, Plus, X, FileEdit } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface LaneCardProps {
  lane: Lane;
}

const LaneCard = ({ lane }: LaneCardProps) => {
  const { groups, startSession, endSession, extendSession, pauseSession, resumeSession, updateSessionNotes } = useLanes();
  
  const [selectedGroup, setSelectedGroup] = useState<string | undefined>(undefined);
  const [duration, setDuration] = useState<number>(60); // Default 60 minutes
  const [notes, setNotes] = useState<string>("");
  const [showNotes, setShowNotes] = useState(false);
  
  // For time display updates
  const [, setTick] = useState(0);
  
  // Update time displays every second
  useEffect(() => {
    const interval = setInterval(() => {
      setTick(t => t + 1);
    }, 1000);
    
    return () => clearInterval(interval);
  }, []);
  
  const session = lane.session;
  const group = session?.groupId 
    ? groups.find(g => g.id === session.groupId)
    : undefined;
  
  const statusClass = !session ? 'available' : session.status;
  const isPaused = session?.pausedAt !== null && session?.pausedAt !== undefined;
  
  const sessionId = session?.id;
  const savedNotes = session?.notes;
  useEffect(() => {
    setNotes(savedNotes ?? "");
    setShowNotes(false);
  }, [sessionId, savedNotes]);
  
  const handleStart = () => {
    if (selectedGroup && duration) {
      startSession(lane.id, selectedGroup, duration, notes);
      setSelectedGroup(undefined);
      setNotes("");
    }
  };
  
  const handleExtend = (minutes: number) => {
    extendSession(lane.id, minutes);
  };
  
  const handleTogglePause = () => {
    if (!session) return;
    
    if (isPaused) {
      resumeSession(lane.id);
    } else {
      pauseSession(lane.id);
    }
  };

  const handleNotesUpdate = () => {
    if (session) {
      updateSessionNotes(lane.id, notes);
      setShowNotes(false);
    }
  };

  return (
    <div className={`lane-card ${statusClass} flex h-full flex-col rounded-xl border border-border bg-card p-4 shadow-sm`}>
      <div className="mb-3 flex items-start justify-between gap-2">
        <h3 className="text-lg font-black tracking-tight">{lane.name}</h3>
        <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-bold ${
          isPaused ? 'bg-muted text-muted-foreground' :
          statusClass === 'available' ? 'bg-[#d1ead9] text-[#174b35]' :
          statusClass === 'ending' ? 'bg-[#ffebac] text-[#634409]' : 'bg-[#f8d4c1] text-[#7d311d]'
        }`}>
          {isPaused ? 'Paused' : statusClass === 'available' ? 'Available' : statusClass === 'ending' ? 'Ending soon' : 'In use'}
        </span>
      </div>
      
      {!session ? (
        // Available lane
        <div className="flex-grow flex flex-col">
          <p className="text-muted-foreground mb-4">Available for booking</p>
          
          <div className="mt-auto">
            <Dialog>
              <DialogTrigger asChild>
                <Button className="w-full" variant="outline">
                  <Plus className="mr-2" size={16} />
                  Start New Session
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Start New Session for {lane.name}</DialogTitle>
                </DialogHeader>
                
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Select Group</label>
                    <Select 
                      onValueChange={setSelectedGroup}
                      value={selectedGroup}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choose a group" />
                      </SelectTrigger>
                      <SelectContent>
                        {groups.map(group => (
                          <SelectItem key={group.id} value={group.id}>
                            {group.name} ({group.participantCount || "?"} people)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Session Duration</label>
                    <div className="flex space-x-2">
                      {[30, 60, 90, 120].map(mins => (
                        <Button
                          key={mins}
                          variant={duration === mins ? "default" : "outline"} 
                          onClick={() => setDuration(mins)}
                          size="sm"
                        >
                          {mins} min
                        </Button>
                      ))}
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Session Notes</label>
                    <Textarea 
                      placeholder="Add any notes about this session..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>
                  
                  <Button 
                    className="w-full mt-4" 
                    onClick={handleStart}
                    disabled={!selectedGroup || !duration}
                  >
                    <Clock className="mr-2" size={16} />
                    Start Session
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      ) : (
        // Lane with active session
        <div className="flex-grow flex flex-col">
          {/* Group info */}
          <div className="mb-4">
            <p className="font-medium">{group?.name || "Unknown Group"}</p>
            <p className="text-sm text-muted-foreground">
              {group?.participantCount && `${group.participantCount} participants`}
              {group?.eventType && ` • ${group.eventType}`}
            </p>
          </div>
          
          {/* Session timing */}
          <div className="grid grid-cols-2 gap-2 mb-6">
            <div>
              <p className="text-xs text-muted-foreground">START</p>
              <p>{formatTimestamp(session.startTime)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">END</p>
              <p>{formatTimestamp(session.endTime)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">ELAPSED</p>
              <p>{getElapsedTime(session.startTime, session.pausedAt, session.totalPausedTime)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">REMAINING</p>
              <p className={session.status === 'ending' ? 'font-bold text-[#745308]' : ''}>
                {isPaused ? "PAUSED" : getTimeRemaining(session.endTime)}
              </p>
            </div>
          </div>
          
          {/* Notes section */}
          {showNotes ? (
            <div className="mb-4">
              <Textarea 
                className="mb-2"
                placeholder="Session notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <div className="flex justify-end space-x-2">
                <Button size="sm" variant="ghost" onClick={() => setShowNotes(false)}>
                  Cancel
                </Button>
                <Button size="sm" onClick={handleNotesUpdate}>
                  Save Notes
                </Button>
              </div>
            </div>
          ) : (
            <div className="mb-4 flex justify-between items-center">
              <div className="text-sm text-muted-foreground truncate max-w-[80%]">
                {session.notes ? session.notes : "No notes"}
              </div>
              <Button 
                size="sm" 
                variant="ghost"
                onClick={() => setShowNotes(true)}
              >
                <FileEdit size={14} />
              </Button>
            </div>
          )}
          
          {/* Controls */}
          <div className="mt-auto grid grid-cols-2 gap-2">
            <Button 
              variant="outline" 
              onClick={handleTogglePause}
            >
              {isPaused ? (
                <>
                  <Play size={16} className="mr-1" />
                  Resume
                </>
              ) : (
                <>
                  <Pause size={16} className="mr-1" />
                  Pause
                </>
              )}
            </Button>
            
            <Button 
              variant="outline"
              className="bg-[#f8d4c1] text-[#7d311d] hover:bg-[#f4c5ad]"
              onClick={() => endSession(lane.id)}
            >
              <X size={16} className="mr-1" />
              End
            </Button>
            
            <Button
              variant="outline"
              className="bg-[#d1ead9] text-[#174b35] hover:bg-[#bddec9]"
              onClick={() => handleExtend(15)}
            >
              <Plus size={16} className="mr-1" />
              15min
            </Button>
            
            <Button
              variant="outline"
              className="bg-[#d1ead9] text-[#174b35] hover:bg-[#bddec9]"
              onClick={() => handleExtend(30)}
            >
              <Plus size={16} className="mr-1" />
              30min
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LaneCard;

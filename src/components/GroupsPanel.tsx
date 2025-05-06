
import { useState } from "react";
import { useLanes } from "@/context/LaneContext";
import { Group } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { X, Plus, User, Users } from "lucide-react";
import { Label } from "@/components/ui/label";

const GroupsPanel = () => {
  const { groups, addGroup, removeGroup } = useLanes();
  
  const [isCreating, setIsCreating] = useState(false);
  const [newGroup, setNewGroup] = useState<Partial<Group>>({
    name: "",
    participantCount: undefined,
    eventType: undefined,
    teamLead: undefined,
  });
  
  const handleAddGroup = () => {
    if (newGroup.name) {
      addGroup({
        name: newGroup.name,
        participantCount: newGroup.participantCount,
        eventType: newGroup.eventType,
        teamLead: newGroup.teamLead,
      });
      
      setNewGroup({
        name: "",
        participantCount: undefined,
        eventType: undefined,
        teamLead: undefined,
      });
      
      setIsCreating(false);
    }
  };
  
  const eventTypes = ["Birthday", "Corporate", "Walk-in", "Competition", "Team Building", "Private Event"];

  return (
    <div className="bg-card rounded-lg shadow-md p-4 mb-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold">Groups</h2>
        
        <Dialog open={isCreating} onOpenChange={setIsCreating}>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline">
              <Plus size={16} className="mr-1" />
              Add Group
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Group</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="group-name">Group Name</Label>
                <Input
                  id="group-name"
                  placeholder="Team name..."
                  value={newGroup.name}
                  onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="participant-count">Number of Participants</Label>
                <Input
                  id="participant-count"
                  type="number"
                  placeholder="Number of people..."
                  value={newGroup.participantCount || ""}
                  onChange={(e) => setNewGroup({ ...newGroup, participantCount: parseInt(e.target.value) || undefined })}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="event-type">Event Type</Label>
                <Select
                  value={newGroup.eventType}
                  onValueChange={(value) => setNewGroup({ ...newGroup, eventType: value })}
                >
                  <SelectTrigger id="event-type">
                    <SelectValue placeholder="Select event type..." />
                  </SelectTrigger>
                  <SelectContent>
                    {eventTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="team-lead">Team Lead</Label>
                <Input
                  id="team-lead"
                  placeholder="Team lead name..."
                  value={newGroup.teamLead || ""}
                  onChange={(e) => setNewGroup({ ...newGroup, teamLead: e.target.value })}
                />
              </div>
              
              <Button 
                className="w-full mt-4" 
                onClick={handleAddGroup}
                disabled={!newGroup.name}
              >
                Add Group
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      
      <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
        {groups.length === 0 ? (
          <p className="text-muted-foreground text-center py-6">No groups added yet</p>
        ) : (
          groups.map((group) => (
            <div 
              key={group.id}
              className="flex items-center justify-between bg-muted p-3 rounded-md"
            >
              <div className="flex items-center">
                <Users size={16} className="mr-2 text-muted-foreground" />
                <div>
                  <p className="font-medium">{group.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {group.participantCount && `${group.participantCount} people`}
                    {group.eventType && ` • ${group.eventType}`}
                  </p>
                </div>
              </div>
              
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => removeGroup(group.id)}
              >
                <X size={16} />
              </Button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default GroupsPanel;

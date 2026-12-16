
import { useState, useEffect } from "react";
import { useLanes } from "@/context/LaneContext";
import { Group } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { X, Plus, User, Users, Search, Filter } from "lucide-react";
import { Label } from "@/components/ui/label";

const GroupsPanel = () => {
  const { groups, addGroup, removeGroup, filterGroups } = useLanes();
  
  const [isCreating, setIsCreating] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredGroups, setFilteredGroups] = useState<Group[]>(groups);
  const [newGroup, setNewGroup] = useState<Partial<Group>>({
    name: "",
    participantCount: undefined,
    eventType: undefined,
    teamLead: undefined,
    notes: "",
  });
  
  // Update filtered groups when search term changes or groups change
  useEffect(() => {
    setFilteredGroups(filterGroups(searchTerm));
  }, [searchTerm, groups, filterGroups]);

  const handleAddGroup = () => {
    if (newGroup.name) {
      addGroup({
        name: newGroup.name,
        participantCount: newGroup.participantCount,
        eventType: newGroup.eventType,
        teamLead: newGroup.teamLead,
        notes: newGroup.notes,
      });
      
      setNewGroup({
        name: "",
        participantCount: undefined,
        eventType: undefined,
        teamLead: undefined,
        notes: "",
      });
      
      setIsCreating(false);
    }
  };
  
  const eventTypes = ["Birthday", "Corporate", "Walk-in", "Competition", "Team Building", "Private Event"];

  return (
    <div className="mb-6 rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-black tracking-tight">Groups</h2>
        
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

              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Input
                  id="notes"
                  placeholder="Additional notes..."
                  value={newGroup.notes || ""}
                  onChange={(e) => setNewGroup({ ...newGroup, notes: e.target.value })}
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

      <div className="mb-4 relative">
        <Search size={16} className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search groups..."
          className="pl-8"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      
      <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
        {filteredGroups.length === 0 ? (
          <p className="text-muted-foreground text-center py-6">
            {searchTerm ? "No groups match your search" : "No groups added yet"}
          </p>
        ) : (
          filteredGroups.map((group) => (
            <div 
              key={group.id}
              className="flex items-center justify-between bg-muted p-3 rounded-md"
            >
              <div className="flex items-center overflow-hidden">
                <Users size={16} className="mr-2 text-muted-foreground flex-shrink-0" />
                <div className="overflow-hidden">
                  <p className="font-medium truncate">{group.name}</p>
                  <div className="flex flex-wrap text-xs text-muted-foreground">
                    {group.participantCount && (
                      <span className="mr-2">{group.participantCount} people</span>
                    )}
                    {group.eventType && <span className="mr-2">{group.eventType}</span>}
                    {group.teamLead && (
                      <span className="flex items-center">
                        <User size={12} className="mr-1" />
                        {group.teamLead}
                      </span>
                    )}
                  </div>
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

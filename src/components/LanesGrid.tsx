
import { useState } from "react";
import { useLanes } from "@/context/LaneContext";
import LaneCard from "./LaneCard";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Search } from "lucide-react";

const LanesGrid = () => {
  const { lanes } = useLanes();
  const [filter, setFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState<string>("");

  // Filter lanes based on status and search term
  const filteredLanes = lanes.filter((lane) => {
    // Status filter
    if (filter === "available" && lane.session !== null) return false;
    if (filter === "occupied" && (lane.session === null || lane.session.status !== 'occupied')) return false;
    if (filter === "ending" && (lane.session === null || lane.session.status !== 'ending')) return false;
    
    // Search filter (by lane name)
    if (searchTerm && !lane.name.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    
    return true;
  });

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-center mb-4 gap-2">
        <div className="flex space-x-2 w-full sm:w-auto">
          <Button 
            variant={filter === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter("all")}
          >
            All Lanes
          </Button>
          <Button 
            variant={filter === "available" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter("available")}
            className={filter === "available" ? "bg-green-600" : ""}
          >
            Available
          </Button>
          <Button 
            variant={filter === "occupied" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter("occupied")}
            className={filter === "occupied" ? "bg-red-600" : ""}
          >
            In Use
          </Button>
          <Button 
            variant={filter === "ending" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter("ending")}
            className={filter === "ending" ? "bg-yellow-600" : ""}
          >
            Ending
          </Button>
        </div>
        
        <div className="relative w-full sm:w-64">
          <Search size={16} className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search lanes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8"
          />
        </div>
      </div>

      {filteredLanes.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          No lanes match your criteria
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredLanes.map((lane) => (
            <LaneCard key={lane.id} lane={lane} />
          ))}
        </div>
      )}
    </div>
  );
};

export default LanesGrid;

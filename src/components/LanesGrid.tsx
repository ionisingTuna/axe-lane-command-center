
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
    <section aria-labelledby="lanes-title">
      <h2 id="lanes-title" className="mb-3 text-2xl font-black tracking-tight">Lanes</h2>
      <div className="mb-4 flex flex-col items-start justify-between gap-2 xl:flex-row">
        <div className="flex flex-wrap gap-1.5 max-[420px]:grid max-[420px]:w-full max-[420px]:grid-cols-2">
          <Button 
            variant={filter === "all" ? "default" : "outline"}
            size="sm"
            aria-pressed={filter === "all"}
            onClick={() => setFilter("all")}
          >
            All Lanes
          </Button>
          <Button 
            variant={filter === "available" ? "default" : "outline"}
            size="sm"
            aria-pressed={filter === "available"}
            onClick={() => setFilter("available")}
            className={filter === "available" ? "bg-[#d1ead9] text-[#174b35] hover:bg-[#d1ead9]" : ""}
          >
            Available
          </Button>
          <Button 
            variant={filter === "occupied" ? "default" : "outline"}
            size="sm"
            aria-pressed={filter === "occupied"}
            onClick={() => setFilter("occupied")}
            className={filter === "occupied" ? "bg-[#f8d4c1] text-[#7d311d] hover:bg-[#f8d4c1]" : ""}
          >
            In Use
          </Button>
          <Button 
            variant={filter === "ending" ? "default" : "outline"}
            size="sm"
            aria-pressed={filter === "ending"}
            onClick={() => setFilter("ending")}
            className={filter === "ending" ? "bg-[#ffebac] text-[#634409] hover:bg-[#ffebac]" : ""}
          >
            Ending soon
          </Button>
        </div>
        
        <div className="relative w-full sm:w-56">
          <Search size={16} className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search lanes"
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredLanes.map((lane) => (
            <LaneCard key={lane.id} lane={lane} />
          ))}
        </div>
      )}
    </section>
  );
};

export default LanesGrid;

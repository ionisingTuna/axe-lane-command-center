
import { useLanes } from "@/context/LaneContext";
import LaneCard from "./LaneCard";

const LanesGrid = () => {
  const { lanes } = useLanes();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {lanes.map((lane) => (
        <LaneCard key={lane.id} lane={lane} />
      ))}
    </div>
  );
};

export default LanesGrid;

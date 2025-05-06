
import { useState, useEffect } from "react";
import { useLanes } from "@/context/LaneContext";
import {
  ArrowDownCircle,
  Clock,
  LayoutGrid,
  AlertCircle,
} from "lucide-react";

const DashboardHeader = () => {
  const { getStatusCounts, lanes } = useLanes();
  const counts = getStatusCounts();
  
  const [currentTime, setCurrentTime] = useState(new Date());
  
  // Update the clock every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    
    return () => {
      clearInterval(timer);
    };
  }, []);

  const occupancyRate = counts.total > 0 
    ? Math.round(((counts.occupied + counts.ending) / counts.total) * 100) 
    : 0;

  return (
    <header className="mb-6">
      <div className="p-4 bg-card rounded-lg shadow-md mb-4">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold">Axe Lane Command Center</h1>
          <div className="text-lg flex items-center">
            <Clock className="mr-2" size={20} />
            <span>
              {currentTime.toLocaleDateString()} -{" "}
              {currentTime.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit"
              })}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Lanes"
            value={counts.total}
            icon={<LayoutGrid size={24} />}
            color="bg-muted"
            subtitle={`${lanes.length} lanes configured`}
          />
          <StatCard
            title="Available"
            value={counts.available}
            icon={<ArrowDownCircle size={24} />}
            color="bg-green-900/30"
            textColor="text-green-500"
            subtitle="Ready for booking"
          />
          <StatCard
            title="In Use"
            value={counts.occupied}
            icon={<Clock size={24} />}
            color="bg-red-900/30"
            textColor="text-red-500"
            subtitle="Active sessions"
          />
          <StatCard
            title="Ending Soon"
            value={counts.ending}
            icon={<AlertCircle size={24} />}
            color="bg-yellow-900/30"
            textColor="text-yellow-500"
            subtitle="Less than 5 min left"
          />
        </div>
      </div>
      
      {/* Occupancy rate bar */}
      <div className="p-4 bg-card rounded-lg shadow-md">
        <div className="flex justify-between items-center mb-2">
          <h2 className="text-sm font-medium">Current Occupancy</h2>
          <span className="text-sm font-bold">{occupancyRate}%</span>
        </div>
        <div className="w-full bg-muted rounded-full h-2.5 mb-1">
          <div 
            className={`h-2.5 rounded-full ${
              occupancyRate > 80 ? 'bg-red-500' : 
              occupancyRate > 50 ? 'bg-yellow-500' : 
              'bg-green-500'
            }`}
            style={{ width: `${occupancyRate}%` }}
          ></div>
        </div>
        <div className="text-xs text-muted-foreground">
          {counts.occupied + counts.ending} of {counts.total} lanes in use
        </div>
      </div>
    </header>
  );
};

interface StatCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: string;
  textColor?: string;
  subtitle?: string;
}

const StatCard = ({ title, value, icon, color, textColor, subtitle }: StatCardProps) => {
  return (
    <div className={`${color} p-4 rounded-lg flex items-center`}>
      <div className="mr-4">{icon}</div>
      <div>
        <p className="text-sm opacity-80">{title}</p>
        <p className={`text-3xl font-bold ${textColor || ""}`}>{value}</p>
        {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
      </div>
    </div>
  );
};

export default DashboardHeader;

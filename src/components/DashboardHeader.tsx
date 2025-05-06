
import { useLanes } from "@/context/LaneContext";
import {
  ArrowDownCircle,
  Clock,
  LayoutGrid,
  AlertCircle,
} from "lucide-react";

const DashboardHeader = () => {
  const { getStatusCounts } = useLanes();
  const counts = getStatusCounts();

  return (
    <header className="p-4 mb-6 bg-card rounded-lg shadow-md">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Axe Lane Command Center</h1>
        <div className="text-lg flex items-center">
          <Clock className="mr-1" size={20} />
          <span>
            {new Date().toLocaleDateString()} -{" "}
            {new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <StatCard
          title="Total Lanes"
          value={counts.total}
          icon={<LayoutGrid size={24} />}
          color="bg-muted"
        />
        <StatCard
          title="Available"
          value={counts.available}
          icon={<ArrowDownCircle size={24} />}
          color="bg-green-900/30"
          textColor="text-lane-available"
        />
        <StatCard
          title="In Use"
          value={counts.occupied}
          icon={<Clock size={24} />}
          color="bg-red-900/30"
          textColor="text-lane-occupied"
        />
        <StatCard
          title="Ending Soon"
          value={counts.ending}
          icon={<AlertCircle size={24} />}
          color="bg-yellow-900/30"
          textColor="text-lane-ending"
        />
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
}

const StatCard = ({ title, value, icon, color, textColor }: StatCardProps) => {
  return (
    <div className={`${color} p-4 rounded-lg flex items-center`}>
      <div className="mr-4">{icon}</div>
      <div>
        <p className="text-sm opacity-80">{title}</p>
        <p className={`text-3xl font-bold ${textColor || ""}`}>{value}</p>
      </div>
    </div>
  );
};

export default DashboardHeader;

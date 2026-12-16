
import { LaneProvider } from "@/context/LaneContext";
import DashboardHeader from "@/components/DashboardHeader";
import LanesGrid from "@/components/LanesGrid";
import GroupsPanel from "@/components/GroupsPanel";

const Index = () => {
  return (
    <LaneProvider>
      <div className="min-h-screen bg-background p-3 sm:p-5 lg:p-6">
        <div className="max-w-7xl mx-auto">
          <DashboardHeader />
          
          <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="min-w-0 lg:col-span-2">
              <LanesGrid />
            </div>
            
            <div className="min-w-0">
              <GroupsPanel />
            </div>
          </div>
        </div>
      </div>
    </LaneProvider>
  );
};

export default Index;


import { LaneProvider } from "@/context/LaneContext";
import DashboardHeader from "@/components/DashboardHeader";
import LanesGrid from "@/components/LanesGrid";
import GroupsPanel from "@/components/GroupsPanel";

const Index = () => {
  return (
    <LaneProvider>
      <div className="min-h-screen bg-background p-4 md:p-6">
        <div className="max-w-7xl mx-auto">
          <DashboardHeader />
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2">
              <LanesGrid />
            </div>
            
            <div>
              <GroupsPanel />
            </div>
          </div>
        </div>
      </div>
    </LaneProvider>
  );
};

export default Index;

import { Sidebar } from "@/components/Sidebar";
import { ChatPanel } from "@/components/ChatPanel";

const Index = () => {
  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <div className="w-[400px] flex-shrink-0">
        <Sidebar />
      </div>
      <ChatPanel />
    </div>
  );
};

export default Index;

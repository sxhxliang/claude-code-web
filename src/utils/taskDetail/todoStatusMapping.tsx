import { CheckCircle, Clock, Circle } from "lucide-react";

export const getTodoStatusIcon = (status: string) => {
  switch (status) {
    case 'completed':
      return <CheckCircle size={16} className="text-green-500 flex-shrink-0" />;
    case 'in_progress':
      return <Clock size={16} className="text-blue-500 flex-shrink-0" />;
    case 'pending':
    default:
      return <Circle size={16} className="text-muted-foreground flex-shrink-0" />;
  }
};

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { VotingCycle } from "@shared/schema";

export default function Header() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: cycle } = useQuery<VotingCycle>({
    queryKey: ["/api/voting/cycle"],
  });

  // Check if user is logged in
  const { data: user } = useQuery<{ username: string }>({
    queryKey: ["/api/user"],
    retry: false,
  });

  // Fetch site configuration for dynamic header content
  const { data: systemSettings = [] } = useQuery({
    queryKey: ["/api/site-config"],
    queryFn: async () => {
      const response = await fetch('/api/site-config');
      if (!response.ok) return [];
      return response.json();
    },
    staleTime: 300000, // Cache for 5 minutes
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/logout", {});
    },
    onSuccess: () => {
      queryClient.clear();
      toast({
        title: "Logged out",
        description: "You have been successfully logged out.",
      });
      setLocation("/");
    },
    onError: () => {
      // Clear cache anyway on logout error
      queryClient.clear();
      setLocation("/");
    },
  });

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const getDaysLeft = () => {
    if (!cycle?.endDate) return "0";
    const now = new Date();
    const endDate = new Date(cycle.endDate);
    const diffTime = endDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays).toString();
  };

  // Get customizable header content from system settings
  const topRightName = systemSettings.find((s: any) => s.key === 'top_right_name')?.value || 'Vendor Awards';
  const topRightDetails = systemSettings.find((s: any) => s.key === 'top_right_details')?.value || 'Community Choice Awards 2024';

  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <i className="fas fa-vote-yea text-white text-xl"></i>
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">{topRightName}</h1>
              <p className="text-sm text-gray-500">{topRightDetails}</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
              <i className="fas fa-clock mr-1"></i>
              {getDaysLeft()} days left
            </span>
            {user ? (
              <div className="flex items-center space-x-3">
                <span className="text-sm text-yellow-400">
                  Welcome, {user?.username || 'User'}!
                </span>
                <button 
                  onClick={handleLogout}
                  className="bg-yellow-600 text-black px-4 py-2 rounded-lg hover:bg-yellow-500 transition-colors font-medium"
                >
                  <i className="fas fa-sign-out-alt mr-2"></i>
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <button 
                  onClick={() => setLocation("/login")}
                  className="text-blue-600 hover:text-blue-700 px-3 py-2 text-sm font-medium"
                >
                  Sign In
                </button>
                <button 
                  onClick={() => setLocation("/register")}
                  className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
                >
                  <i className="fas fa-user-plus mr-2"></i>
                  Create Account
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

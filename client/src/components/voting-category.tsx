import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import type { Category, Vendor } from "@shared/schema";

export interface VotingCategoryProps {
  category: Category;
  hasVoted: boolean;
}

export default function VotingCategory({ category, hasVoted }: VotingCategoryProps) {
  const [selectedVendor, setSelectedVendor] = useState<number | null>(null);
  const [isExpanded, setIsExpanded] = useState(hasVoted || category.id <= 2); // Auto-expand first 2 categories
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  // Check if user is authenticated
  const { data: user } = useQuery({
    queryKey: ["/api/user"],
    retry: false,
  });
  const isAuthenticated = !!user;

  const { data: vendors = [] } = useQuery<Vendor[]>({
    queryKey: ["/api/vendors"],
  });

  const voteMutation = useMutation({
    mutationFn: async (vendorId: number) => {
      const response = await apiRequest("POST", "/api/votes", {
        vendorId,
        categoryId: category.id,
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Vote Cast!",
        description: `Your vote for ${category.name} has been recorded.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/voting/progress"] });
      queryClient.invalidateQueries({ queryKey: ["/api/leaderboard"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to cast vote",
        variant: "destructive",
      });
    },
  });

  const handleVote = () => {
    if (!isAuthenticated) {
      toast({
        title: "Login Required",
        description: "Please log in to cast your vote",
        variant: "destructive",
      });
      setLocation("/login");
      return;
    }
    
    if (selectedVendor) {
      voteMutation.mutate(selectedVendor);
    }
  };

  const getCategoryIcon = (color: string) => {
    const colorMap: Record<string, string> = {
      blue: "bg-blue-900/20 text-blue-400",
      yellow: "bg-yellow-900/20 text-yellow-400",
      purple: "bg-purple-900/20 text-purple-400",
      orange: "bg-orange-900/20 text-orange-400",
      green: "bg-green-900/20 text-green-400",
      indigo: "bg-indigo-900/20 text-indigo-400",
    };
    return colorMap[color] || "bg-muted text-muted-foreground";
  };

  if (!isExpanded) {
    return (
      <div className="bg-card rounded-xl shadow-sm border border-border p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${getCategoryIcon(category.color)}`}>
              <i className={category.icon}></i>
            </div>
            <div>
              <h4 className="font-medium text-card-foreground">{category.name}</h4>
              <p className="text-xs text-muted-foreground">{category.description}</p>
            </div>
          </div>
          <Button
            onClick={() => setIsExpanded(true)}
            variant="ghost"
            className="text-primary hover:text-primary/80"
          >
            Vote Now <i className="fas fa-chevron-right ml-1"></i>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-xl shadow-sm border border-border p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${getCategoryIcon(category.color)}`}>
            <i className={`${category.icon} text-xl`}></i>
          </div>
          <div>
            <h4 className="text-lg font-semibold text-card-foreground">{category.name}</h4>
            <p className="text-sm text-muted-foreground">{category.description}</p>
          </div>
        </div>
        {hasVoted && (
          <span className="bg-primary/20 text-primary px-2 py-1 rounded-full text-xs font-medium">
            <i className="fas fa-check mr-1"></i>
            Voted
          </span>
        )}
      </div>

      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground mb-2">
          Select a vendor for {category.name}:
        </label>
        <Select
          value={selectedVendor?.toString() || ""}
          onValueChange={(value) => setSelectedVendor(parseInt(value))}
          disabled={hasVoted}
        >
          <SelectTrigger className="w-full bg-card border-border text-card-foreground">
            <SelectValue placeholder="Choose a vendor..." />
          </SelectTrigger>
          <SelectContent className="bg-card border-border">
            {vendors.map((vendor) => (
              <SelectItem 
                key={vendor.id} 
                value={vendor.id.toString()}
                className="text-card-foreground hover:bg-yellow-900/20 focus:bg-yellow-900/20"
              >
                <div className="flex items-center space-x-3">
                  <img
                    src={vendor.imageUrl}
                    alt={vendor.name}
                    className="w-8 h-8 object-cover rounded"
                  />
                  <div>
                    <div className="font-medium">{vendor.name}</div>
                    <div className="text-sm text-muted-foreground">{vendor.description}</div>
                  </div>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!hasVoted && (
        <div className="flex justify-end">
          <Button
            onClick={handleVote}
            disabled={!selectedVendor || voteMutation.isPending}
            className="bg-primary hover:bg-primary/90"
          >
            {voteMutation.isPending ? "Casting Vote..." : 
             !isAuthenticated ? "Login to Vote" :
             "Cast Vote"}
          </Button>
        </div>
      )}
    </div>
  );
}

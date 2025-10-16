import { useQuery } from "@tanstack/react-query";
import VotingCategory, { type VotingCategoryProps } from "./voting-category";
import { Progress } from "@/components/ui/progress";
import type { Category, VotingProgress } from "@shared/schema";

export default function VotingSection() {
  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const { data: progress } = useQuery<VotingProgress>({
    queryKey: ["/api/voting/progress"],
    refetchInterval: 1000, // Refresh every second for real-time updates
  });

  return (
    <div>
      {/* Progress Indicator */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-semibold text-foreground">Voting Progress</h3>
          <span className="text-sm text-muted-foreground">
            {progress?.completed || 0} of {progress?.total || 6} categories completed
          </span>
        </div>
        <Progress 
          value={progress?.percentage || 0} 
          className="w-full h-2 bg-muted"
        />
      </div>

      {/* Voting Categories */}
      <div className="space-y-8">
        {categories.map((category) => (
          <VotingCategory
            key={category.id}
            category={category}
            hasVoted={progress?.votedCategories.includes(category.id) || false}
          />
        ))}
      </div>
    </div>
  );
}

import { useQuery } from "@tanstack/react-query";
import type { Category, VendorWithVotes } from "@shared/schema";

export default function ResultsSection() {
  const { data: stats } = useQuery({
    queryKey: ["/api/stats"],
  });

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const { data: leaderboard = [] } = useQuery<VendorWithVotes[]>({
    queryKey: ["/api/leaderboard"],
  });

  const { data: categoryVoteData = [] } = useQuery<Array<{
    categoryId: number;
    categoryName: string;
    voteCount: number;
  }>>({
    queryKey: ["/api/category-votes"],
  });

  const topVendors = leaderboard.slice(0, 3);

  // Use real category vote data
  const totalVotes = categoryVoteData.reduce((sum, category) => sum + category.voteCount, 0);
  const categoryVotes = categoryVoteData.map(category => ({
    name: category.categoryName,
    votes: category.voteCount,
    percentage: totalVotes > 0 ? Math.round((category.voteCount / totalVotes) * 100) : 0
  })).sort((a, b) => b.votes - a.votes);

  return (
    <div>
      <div className="mb-6">
        <h3 className="text-2xl font-bold text-foreground mb-4">Voting Results & Analytics</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-card rounded-lg p-6 border border-border">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-yellow-900/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-vote-yea text-yellow-400"></i>
              </div>
              <div className="ml-3">
                <p className="text-sm text-muted-foreground">Total Votes</p>
                <p className="text-xl font-bold text-foreground">
                  {(stats as any)?.totalVotes?.toLocaleString() || "0"}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-card rounded-lg p-6 border border-border">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-yellow-900/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-users text-yellow-400"></i>
              </div>
              <div className="ml-3">
                <p className="text-sm text-muted-foreground">Participants</p>
                <p className="text-xl font-bold text-foreground">
                  {(stats as any)?.totalParticipants?.toLocaleString() || "0"}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-card rounded-lg p-6 border border-border">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-yellow-900/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-store text-yellow-400"></i>
              </div>
              <div className="ml-3">
                <p className="text-sm text-muted-foreground">Vendors</p>
                <p className="text-xl font-bold text-foreground">
                  {(stats as any)?.totalVendors || "0"}
                </p>
              </div>
            </div>
          </div>
          

        </div>
      </div>

      {/* Charts and Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Vote Distribution Chart */}
        <div className="bg-card rounded-xl shadow-sm border border-border p-6">
          <h4 className="text-lg font-semibold text-foreground mb-4">Votes by Category</h4>
          <div className="space-y-4">
            {categoryVotes.map((category, index) => {
              const colors = [
                "bg-yellow-500",
                "bg-yellow-400",
                "bg-yellow-600",
                "bg-yellow-300",
                "bg-yellow-700",
                "bg-yellow-200"
              ];
              
              return (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">{category.name}</span>
                  <div className="flex items-center space-x-2">
                    <div className="w-32 bg-muted rounded-full h-2">
                      <div 
                        className={`${colors[index]} h-2 rounded-full`} 
                        style={{ width: `${category.percentage}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium text-foreground w-16 text-right">
                      {category.votes.toLocaleString()}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Performers */}
        <div className="bg-card rounded-xl shadow-sm border border-border p-6">
          <h4 className="text-lg font-semibold text-foreground mb-4">Monthly Leaders</h4>
          <div className="space-y-4">
            {topVendors.map((vendor, index) => {
              const colors = [
                "bg-yellow-500",
                "bg-yellow-400", 
                "bg-yellow-300"
              ];
              
              return (
                <div key={vendor.id} className={`flex items-center space-x-3 p-3 ${index === 0 ? 'bg-yellow-900/20' : 'bg-yellow-900/10'} rounded-lg border border-border`}>
                  <div className={`w-8 h-8 ${colors[index]} rounded-full flex items-center justify-center`}>
                    {index === 0 ? (
                      <i className="fas fa-crown text-black text-sm"></i>
                    ) : (
                      <span className="text-black text-sm font-bold">{index + 1}</span>
                    )}
                  </div>
                  <img
                    src={vendor.imageUrl}
                    alt={`${vendor.name} leader`}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                  <div className="flex-1">
                    <h5 className="font-medium text-foreground">{vendor.name}</h5>
                    <p className="text-sm text-muted-foreground">
                      {index === 0 ? "Overall Winner" : index === 1 ? "Runner-up" : "Third place"} - {vendor.averageScore} avg score
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

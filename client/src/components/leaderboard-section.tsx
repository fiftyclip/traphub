import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import VendorCard from "./vendor-card";
import type { VendorWithVotes, Category, CategoryResults } from "@shared/schema";

export default function LeaderboardSection() {
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);

  const { data: leaderboard = [] } = useQuery<VendorWithVotes[]>({
    queryKey: ["/api/leaderboard"],
    refetchInterval: 5000, // Refresh every 5 seconds for real-time updates
  });

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const { data: categoryResults } = useQuery<CategoryResults>({
    queryKey: [`/api/categories/${selectedCategory}/results`],
    enabled: !!selectedCategory,
  });

  const topVendors = leaderboard.slice(0, 3);
  const overallWinner = topVendors[0];

  return (
    <div>
      {/* Current Winners */}
      <div className="mb-8">
        <h3 className="text-2xl font-bold text-foreground mb-6">Current Category Leaders</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Customer Service Winner */}
          {topVendors[0] && (
            <div className="bg-black rounded-xl p-6 border-2 border-yellow-500">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <i className="fas fa-crown text-yellow-500 text-xl"></i>
                  <span className="font-semibold text-yellow-400">Top Performer</span>
                </div>
                <span className="bg-yellow-500 text-white px-2 py-1 rounded text-xs font-bold">#1</span>
              </div>
              <img
                src={topVendors[0].imageUrl}
                alt={`${topVendors[0].name} winner`}
                className="w-full h-32 object-cover rounded-lg mb-4"
              />
              <h4 className="font-bold text-foreground text-lg">{topVendors[0].name}</h4>
              <div className="flex items-center justify-between mt-2">
                <div className="flex items-center">
                  <span className="text-sm text-muted-foreground">Avg Score:</span>
                  <span className="text-lg font-bold text-yellow-400 ml-1">
                    {topVendors[0].averageScore}
                  </span>
                </div>
                <span className="text-sm font-medium text-muted-foreground">
                  {topVendors[0].totalVotes} votes
                </span>
              </div>
            </div>
          )}

          {/* Speed Winner */}
          {topVendors[1] && (
            <div className="bg-black rounded-xl p-6 border-2 border-yellow-400">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <i className="fas fa-crown text-yellow-400 text-xl"></i>
                  <span className="font-semibold text-yellow-400">Runner Up</span>
                </div>
                <span className="bg-yellow-400 text-black px-2 py-1 rounded text-xs font-bold">#2</span>
              </div>
              <img
                src={topVendors[1].imageUrl}
                alt={`${topVendors[1].name} second place`}
                className="w-full h-32 object-cover rounded-lg mb-4"
              />
              <h4 className="font-bold text-foreground text-lg">{topVendors[1].name}</h4>
              <div className="flex items-center justify-between mt-2">
                <div className="flex items-center">
                  <span className="text-sm text-muted-foreground">Avg Score:</span>
                  <span className="text-lg font-bold text-yellow-400 ml-1">
                    {topVendors[1].averageScore}
                  </span>
                </div>
                <span className="text-sm font-medium text-muted-foreground">
                  {topVendors[1].totalVotes} votes
                </span>
              </div>
            </div>
          )}

          {/* Overall Leader */}
          {overallWinner && (
            <div className="bg-black rounded-xl p-6 border-2 border-yellow-300">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <i className="fas fa-trophy text-yellow-400 text-xl"></i>
                  <span className="font-semibold text-yellow-400">Overall Leader</span>
                </div>
                <span className="bg-yellow-400 text-black px-2 py-1 rounded text-xs font-bold">🏆</span>
              </div>
              <img
                src={overallWinner.imageUrl}
                alt={`${overallWinner.name} overall winner`}
                className="w-full h-32 object-cover rounded-lg mb-4"
              />
              <h4 className="font-bold text-foreground text-lg">{overallWinner.name}</h4>
              <div className="flex items-center justify-between mt-2">
                <div className="flex items-center">
                  <span className="text-sm text-muted-foreground">Avg Score:</span>
                  <span className="text-lg font-bold text-yellow-400 ml-1">
                    {overallWinner.averageScore}
                  </span>
                </div>
                <span className="text-sm font-medium text-muted-foreground">
                  {overallWinner.totalVotes} votes
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Category Rankings */}
      <div className="bg-black rounded-xl shadow-sm border border-border p-6">
        <h3 className="text-xl font-bold text-foreground mb-6">Full Category Rankings</h3>
        
        {/* Category Selector */}
        <div className="flex flex-wrap gap-2 mb-6">
          <Button
            onClick={() => setSelectedCategory(null)}
            variant={selectedCategory === null ? "default" : "outline"}
            size="sm"
            className={selectedCategory === null ? "bg-yellow-500 text-black" : ""}
          >
            Overall
          </Button>
          {categories.map((category) => (
            <Button
              key={category.id}
              onClick={() => setSelectedCategory(category.id)}
              variant={selectedCategory === category.id ? "default" : "outline"}
              size="sm"
              className={selectedCategory === category.id ? "bg-yellow-500 text-black" : ""}
            >
              {category.name}
            </Button>
          ))}
        </div>

        {/* Rankings List */}
        <div className="space-y-3">
          {selectedCategory === null ? (
            // Overall rankings
            leaderboard.map((vendor, index) => (
              <div key={vendor.id} className="flex items-center justify-between p-4 bg-black border border-border rounded-lg hover:bg-yellow-900/10 transition-colors">
                <div className="flex items-center space-x-4">
                  <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                    index === 0 ? "bg-yellow-500" : "bg-yellow-900/20"
                  }`}>
                    <span className={`text-sm font-bold ${
                      index === 0 ? "text-black" : "text-yellow-400"
                    }`}>
                      {index + 1}
                    </span>
                  </div>
                  <img
                    src={vendor.imageUrl}
                    alt={`${vendor.name} ranking`}
                    className="w-12 h-12 rounded-lg object-cover"
                  />
                  <div>
                    <h5 className="font-medium text-foreground">{vendor.name}</h5>
                    <div className="flex items-center">
                      <span className="text-xs text-muted-foreground">
                        Avg Score: {vendor.averageScore}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium text-foreground">{vendor.totalVotes} votes</div>
                  <div className="w-24 bg-muted rounded-full h-2 mt-1">
                    <div 
                      className="bg-yellow-500 h-2 rounded-full" 
                      style={{ width: `${Math.min(100, (vendor.totalVotes / Math.max(...leaderboard.map(v => v.totalVotes))) * 100)}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            ))
          ) : categoryResults?.vendors ? (
            // Category-specific rankings
            categoryResults.vendors.map((result) => (
              <div key={result.vendor.id} className="flex items-center justify-between p-4 bg-black border border-border rounded-lg hover:bg-yellow-900/10 transition-colors">
                <div className="flex items-center space-x-4">
                  <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                    result.rank === 1 ? "bg-yellow-500" : "bg-yellow-900/20"
                  }`}>
                    <span className={`text-sm font-bold ${
                      result.rank === 1 ? "text-black" : "text-yellow-400"
                    }`}>
                      {result.rank}
                    </span>
                  </div>
                  <img
                    src={result.vendor.imageUrl}
                    alt={`${result.vendor.name} category ranking`}
                    className="w-12 h-12 rounded-lg object-cover"
                  />
                  <div>
                    <h5 className="font-medium text-foreground">{result.vendor.name}</h5>
                    <div className="flex items-center">
                      <span className="text-xs text-muted-foreground">
                        {result.percentage}% of votes
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium text-foreground">{result.votes} votes</div>
                  <div className="w-24 bg-muted rounded-full h-2 mt-1">
                    <div 
                      className="bg-yellow-500 h-2 rounded-full" 
                      style={{ width: `${result.percentage}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No results available for this category yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

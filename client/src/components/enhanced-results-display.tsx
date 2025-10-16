import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trophy, Medal, Award, TrendingUp, BarChart3, Download, Eye, Users, Vote } from "lucide-react";

interface Vendor {
  id: number;
  name: string;
  description: string;
  imageUrl?: string;
}

interface VendorWithVotes extends Vendor {
  totalVotes: number;
  averageScore: number;
  categoryScores: Record<string, number>;
  rank: number;
}

interface CategoryResults {
  categoryId: number;
  categoryName: string;
  vendors: Array<{
    vendor: Vendor;
    votes: number;
    percentage: number;
    rank: number;
  }>;
}

export default function EnhancedResultsDisplay() {
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState<"votes" | "percentage" | "name">("votes");

  // Get leaderboard data
  const { data: leaderboard, isLoading: leaderboardLoading } = useQuery({
    queryKey: ["/api/leaderboard"],
    refetchInterval: 30000,
  });

  // Get categories
  const { data: categories } = useQuery({
    queryKey: ["/api/categories"],
  });

  // Get category-specific results
  const { data: categoryResults } = useQuery({
    queryKey: ["/api/categories", selectedCategory, "results"],
    queryFn: async () => {
      if (!selectedCategory) return null;
      const response = await fetch(`/api/categories/${selectedCategory}/results`);
      if (!response.ok) throw new Error('Failed to fetch category results');
      return response.json();
    },
    enabled: !!selectedCategory,
  });

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="h-5 w-5 text-yellow-500" />;
      case 2:
        return <Medal className="h-5 w-5 text-gray-400" />;
      case 3:
        return <Award className="h-5 w-5 text-amber-600" />;
      default:
        return <span className="text-lg font-bold text-muted-foreground">#{rank}</span>;
    }
  };

  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1:
        return "from-yellow-400 to-yellow-600";
      case 2:
        return "from-gray-300 to-gray-500";
      case 3:
        return "from-amber-400 to-amber-600";
      default:
        return "from-gray-100 to-gray-200";
    }
  };

  const VendorResultCard = ({ vendor, isLeaderboard = false }: { vendor: VendorWithVotes | any, isLeaderboard?: boolean }) => (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className={`relative overflow-hidden ${vendor.rank <= 3 ? 'ring-2' : ''} ${
        vendor.rank === 1 ? 'ring-yellow-500' :
        vendor.rank === 2 ? 'ring-gray-400' :
        vendor.rank === 3 ? 'ring-amber-500' : ''
      }`}>
        {/* Rank Badge */}
        <div className="absolute top-2 left-2 z-10">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring" }}
            className={`p-2 rounded-full bg-gradient-to-br ${getRankColor(vendor.rank)} shadow-lg`}
          >
            {getRankIcon(vendor.rank)}
          </motion.div>
        </div>

        {/* Winner Crown for #1 */}
        {vendor.rank === 1 && (
          <motion.div
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5, type: "spring" }}
            className="absolute top-0 right-4 text-yellow-500"
          >
            <Trophy className="h-8 w-8" />
          </motion.div>
        )}

        <CardHeader className="pt-12">
          <div className="flex items-center gap-4">
            {vendor.imageUrl && (
              <motion.div
                whileHover={{ scale: 1.1 }}
                className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0"
              >
                <img
                  src={vendor.imageUrl}
                  alt={vendor.name}
                  className="w-full h-full object-cover"
                />
              </motion.div>
            )}
            <div className="flex-1">
              <CardTitle className="flex items-center gap-2">
                {vendor.name}
                {vendor.rank <= 3 && (
                  <Badge variant="default" className={
                    vendor.rank === 1 ? "bg-yellow-500" :
                    vendor.rank === 2 ? "bg-gray-500" :
                    "bg-amber-500"
                  }>
                    {vendor.rank === 1 ? "Winner" : `#${vendor.rank}`}
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>{vendor.description}</CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="space-y-4">
            {/* Vote Statistics */}
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{vendor.totalVotes || vendor.votes || 0}</div>
                <div className="text-sm text-muted-foreground">Total Votes</div>
              </div>
              <div className="text-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div className="text-2xl font-bold text-green-600">
                  {vendor.averageScore?.toFixed(1) || vendor.percentage?.toFixed(1) || "0"}%
                </div>
                <div className="text-sm text-muted-foreground">
                  {isLeaderboard ? "Avg Score" : "Vote Share"}
                </div>
              </div>
            </div>

            {/* Category Breakdown (for leaderboard) */}
            {isLeaderboard && vendor.categoryScores && (
              <div className="space-y-2">
                <h4 className="font-medium text-sm">Category Performance</h4>
                {Object.entries(vendor.categoryScores).map(([category, score]) => (
                  <div key={category} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span>{category}</span>
                      <span>{(score as number).toFixed(1)}%</span>
                    </div>
                    <Progress value={score as number} className="h-2" />
                  </div>
                ))}
              </div>
            )}

            {/* Progress Bar for vote share */}
            {!isLeaderboard && vendor.percentage && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Vote Share</span>
                  <span>{vendor.percentage.toFixed(1)}%</span>
                </div>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: "100%" }}
                  transition={{ delay: 0.3, duration: 0.8 }}
                >
                  <Progress value={vendor.percentage} className="h-3" />
                </motion.div>
              </div>
            )}

            {/* Trend Indicator */}
            {vendor.rank <= 5 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="flex items-center justify-center gap-2 text-green-600"
              >
                <TrendingUp className="h-4 w-4" />
                <span className="text-sm font-medium">Top Performer</span>
              </motion.div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );

  if (leaderboardLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <BarChart3 className="h-8 w-8 text-blue-500" />
        </motion.div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
          Voting Results
        </h2>
        <div className="flex gap-2">
          <Select value={viewMode} onValueChange={(value: "grid" | "list") => setViewMode(value)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="grid">Grid</SelectItem>
              <SelectItem value="list">List</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      <Tabs defaultValue="leaderboard" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="leaderboard">Overall Leaderboard</TabsTrigger>
          <TabsTrigger value="category">By Category</TabsTrigger>
        </TabsList>

        <TabsContent value="leaderboard" className="space-y-6">
          {/* Overall Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
                    <Vote className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold">
                      {(leaderboard as any[])?.reduce((sum: number, v: any) => sum + v.totalVotes, 0) || 0}
                    </div>
                    <div className="text-sm text-muted-foreground">Total Votes Cast</div>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-green-100 dark:bg-green-900 rounded-lg">
                    <Users className="h-6 w-6 text-green-600" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold">{(leaderboard as any[])?.length || 0}</div>
                    <div className="text-sm text-muted-foreground">Vendors Competing</div>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-yellow-100 dark:bg-yellow-900 rounded-lg">
                    <Trophy className="h-6 w-6 text-yellow-600" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold">{(leaderboard as any[])?.[0]?.name || "TBD"}</div>
                    <div className="text-sm text-muted-foreground">Current Leader</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Leaderboard Grid */}
          <motion.div
            layout
            className={`grid gap-6 ${
              viewMode === "grid" 
                ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
                : "grid-cols-1"
            }`}
          >
            <AnimatePresence>
              {(leaderboard as any[])?.map((vendor: any, index: number) => (
                <VendorResultCard
                  key={vendor.id}
                  vendor={vendor}
                  isLeaderboard={true}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        </TabsContent>

        <TabsContent value="category" className="space-y-6">
          <div className="flex gap-4 items-center">
            <Select 
              value={selectedCategory?.toString() || ""} 
              onValueChange={(value) => setSelectedCategory(parseInt(value))}
            >
              <SelectTrigger className="w-64">
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {(categories as any[])?.map((category: any) => (
                  <SelectItem key={category.id} value={category.id.toString()}>
                    <div className="flex items-center gap-2">
                      <i className={category.icon} />
                      {category.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            {selectedCategory && (
              <Button variant="outline" size="sm">
                <Eye className="h-4 w-4 mr-2" />
                View Details
              </Button>
            )}
          </div>

          {categoryResults && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-4"
            >
              <Card>
                <CardHeader>
                  <CardTitle>{categoryResults.categoryName} Results</CardTitle>
                  <CardDescription>
                    Detailed results for the {categoryResults.categoryName} category
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className={`grid gap-4 ${
                    viewMode === "grid" 
                      ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
                      : "grid-cols-1"
                  }`}>
                    {categoryResults.vendors?.map((vendorResult: any) => (
                      <VendorResultCard
                        key={vendorResult.vendor.id}
                        vendor={{
                          ...vendorResult.vendor,
                          votes: vendorResult.votes,
                          percentage: vendorResult.percentage,
                          rank: vendorResult.rank
                        }}
                        isLeaderboard={false}
                      />
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
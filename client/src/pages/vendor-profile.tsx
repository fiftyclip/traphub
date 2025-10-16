import { useQuery } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Star, Users, Trophy, Shield, Zap, Heart, MessageSquare, ExternalLink, Globe } from "lucide-react";
import type { Vendor, VendorWithVotes, VendorLink } from "@shared/schema";

export default function VendorProfile() {
  const [match, params] = useRoute("/vendor/:id");
  const vendorId = match ? parseInt(params!.id) : null;
  
  console.log(`[VENDOR PROFILE PAGE] Route match:`, match);
  console.log(`[VENDOR PROFILE PAGE] Params:`, params);
  console.log(`[VENDOR PROFILE PAGE] Vendor ID:`, vendorId);

  const { data: vendors = [] } = useQuery<Vendor[]>({
    queryKey: ["/api/vendors"],
  });

  const { data: leaderboard = [] } = useQuery<VendorWithVotes[]>({
    queryKey: ["/api/leaderboard"],
  });

  const { data: vendorLinks = [] } = useQuery<VendorLink[]>({
    queryKey: [`/api/vendors/${vendorId}/links`],
    enabled: !!vendorId,
  });

  const vendor = vendors.find(v => v.id === vendorId);
  const vendorStats = leaderboard.find(v => v.id === vendorId);

  if (!vendor) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">Vendor Not Found</h1>
          <Link href="/" className="text-yellow-500 hover:text-yellow-400">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const getRankBadge = () => {
    if (!vendorStats?.rank) return null;
    
    if (vendorStats.rank === 1) {
      return { text: "🏆 #1 Leader", color: "bg-yellow-500 text-black", icon: Trophy };
    }
    if (vendorStats.rank === 2) {
      return { text: "🥈 #2 Runner-up", color: "bg-gray-400 text-black", icon: Trophy };
    }
    if (vendorStats.rank === 3) {
      return { text: "🥉 #3 Third Place", color: "bg-amber-600 text-white", icon: Trophy };
    }
    if (vendorStats.rank <= 10) {
      return { text: `#${vendorStats.rank} Top 10`, color: "bg-yellow-600 text-white", icon: Star };
    }
    return { text: `Rank #${vendorStats.rank}`, color: "bg-gray-600 text-white", icon: Users };
  };

  const rankBadge = getRankBadge();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-card">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <Link href="/" className="inline-flex items-center text-yellow-500 hover:text-yellow-400 mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Vendors
          </Link>
        </div>
      </div>

      {/* Facebook-style Profile Layout */}
      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Cover Photo Area with Profile Info */}
        <Card className="mb-6 overflow-hidden bg-gradient-to-r from-yellow-900/20 to-yellow-800/20 border-border">
          <CardContent className="p-0">
            {/* Top Section - Facebook Style Layout */}
            <div className="relative p-8 pb-4">
              <div className="flex items-start justify-between">
                {/* Left Side - Vendor Name and Info */}
                <div className="flex-1">
                  <div className="flex items-center mb-4">
                    <h1 className="text-4xl font-bold text-foreground mr-4">
                      {vendor.name}
                    </h1>
                    {rankBadge && (
                      <Badge className={`${rankBadge.color} text-sm px-3 py-1`}>
                        <rankBadge.icon className="h-4 w-4 mr-1" />
                        {rankBadge.text}
                      </Badge>
                    )}
                  </div>
                  
                  {/* Stats Row */}
                  {vendorStats && (
                    <div className="flex items-center space-x-6 text-muted-foreground">
                      <div className="flex items-center">
                        <Star className="h-4 w-4 mr-1 text-yellow-400" />
                        <span className="font-medium">{vendorStats.averageScore.toFixed(1)}</span>
                        <span className="ml-1">average score</span>
                      </div>
                      <div className="flex items-center">
                        <Users className="h-4 w-4 mr-1" />
                        <span className="font-medium">{vendorStats.totalVotes}</span>
                        <span className="ml-1">votes</span>
                      </div>
                      {vendorStats.rank && (
                        <div className="flex items-center">
                          <Trophy className="h-4 w-4 mr-1" />
                          <span className="font-medium">Rank #{vendorStats.rank}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Right Side - Profile Photo (Facebook Style) */}
                <div className="ml-6">
                  <div className="w-32 h-32 rounded-xl overflow-hidden border-4 border-background shadow-lg">
                    <img
                      src={vendor.imageUrl}
                      alt={`${vendor.name} profile`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Description Section - Facebook Style */}
        <Card className="mb-6 bg-card border-border">
          <CardContent className="p-6">
            <h2 className="text-xl font-semibold text-foreground mb-4 flex items-center">
              <MessageSquare className="h-5 w-5 mr-2 text-yellow-500" />
              About {vendor.name}
            </h2>
            <div className="prose prose-invert max-w-none">
              <p className="text-foreground leading-relaxed text-base whitespace-pre-wrap">
                {vendor.description}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Links Section */}
        {vendorLinks.length > 0 && (
          <Card className="mb-6 bg-card border-border">
            <CardContent className="p-6">
              <h2 className="text-xl font-semibold text-foreground mb-4 flex items-center">
                <ExternalLink className="h-5 w-5 mr-2 text-yellow-500" />
                Links
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {vendorLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center p-4 bg-black/50 rounded-lg border border-border hover:border-yellow-500 transition-colors group"
                  >
                    <div className="flex items-center flex-1">
                      {link.icon ? (
                        <i className={`${link.icon} text-yellow-500 mr-3 text-lg`}></i>
                      ) : (
                        <Globe className="h-5 w-5 text-yellow-500 mr-3" />
                      )}
                      <div className="flex-1">
                        <div className="font-medium text-foreground group-hover:text-yellow-400 transition-colors">
                          {link.title}
                        </div>
                        {link.description && (
                          <div className="text-sm text-muted-foreground">
                            {link.description}
                          </div>
                        )}
                      </div>
                      <ExternalLink className="h-4 w-4 text-muted-foreground group-hover:text-yellow-500 ml-2" />
                    </div>
                  </a>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Performance Stats */}
        {vendorStats && vendorStats.categoryScores && (
          <Card className="mb-6 bg-card border-border">
            <CardContent className="p-6">
              <h2 className="text-xl font-semibold text-foreground mb-4 flex items-center">
                <Trophy className="h-5 w-5 mr-2 text-yellow-500" />
                Performance Breakdown
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {Object.entries(vendorStats.categoryScores).map(([category, score]) => {
                  const getIconForCategory = (cat: string) => {
                    switch (cat.toLowerCase()) {
                      case 'customer service':
                        return Heart;
                      case 'product quality':
                        return Star;
                      case 'speed':
                        return Zap;
                      case 'opsec':
                      case 'security':
                        return Shield;
                      default:
                        return Star;
                    }
                  };
                  
                  const CategoryIcon = getIconForCategory(category);
                  const getScoreColor = (score: number) => {
                    if (score >= 4.5) return 'text-green-400';
                    if (score >= 4.0) return 'text-yellow-400';
                    if (score >= 3.5) return 'text-orange-400';
                    return 'text-red-400';
                  };

                  return (
                    <div key={category} className="text-center p-4 bg-black/50 rounded-lg border border-border">
                      <CategoryIcon className={`h-8 w-8 mx-auto mb-2 ${getScoreColor(score)}`} />
                      <div className={`text-2xl font-bold mb-1 ${getScoreColor(score)}`}>
                        {score.toFixed(1)}
                      </div>
                      <div className="text-sm text-muted-foreground font-medium">
                        {category}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        <div className="flex justify-center">
          <Link href="/">
            <Button variant="outline" className="px-8 py-2">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to All Vendors
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
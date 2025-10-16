import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import VendorCard from "./vendor-card";
import type { Vendor, VendorWithVotes } from "@shared/schema";

export default function VendorsSection() {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("name");

  const { data: vendors = [] } = useQuery<Vendor[]>({
    queryKey: ["/api/vendors"],
  });

  const { data: leaderboard = [] } = useQuery<VendorWithVotes[]>({
    queryKey: ["/api/leaderboard"],
  });

  // Combine vendor data with stats
  const vendorsWithStats = vendors.map(vendor => {
    const stats = leaderboard.find(v => v.id === vendor.id);
    return {
      ...vendor,
      stats: stats ? {
        rating: stats.averageScore,
        votes: stats.totalVotes,
        rank: stats.rank,
        qualityScore: stats.categoryScores["Product Quality"] || 0,
        speedScore: stats.categoryScores["Speed"] || 0,
        securityScore: stats.categoryScores["OpSec"] || 0,
        serviceScore: stats.categoryScores["Customer Service"] || 0,
      } : undefined
    };
  });

  // Filter and sort vendors
  const filteredVendors = vendorsWithStats
    .filter(vendor =>
      vendor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      vendor.description.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      switch (sortBy) {
        case "rating":
          return (b.stats?.rating || 0) - (a.stats?.rating || 0);
        case "votes":
          return (b.stats?.votes || 0) - (a.stats?.votes || 0);
        case "name":
        default:
          return a.name.localeCompare(b.name);
      }
    });

  const getVendorBadge = (vendor: typeof vendorsWithStats[0]) => {
    if (!vendor.stats) return null;
    
    if (vendor.stats.rank === 1) {
      return { text: "Leader", color: "bg-yellow-500 text-black", icon: "fas fa-trophy" };
    }
    if (vendor.stats.rating >= 4.5) {
      return { text: "Top Rated", color: "bg-yellow-400 text-black", icon: "fas fa-star" };
    }
    if (vendor.stats.speedScore >= 4.0) {
      return { text: "Fast", color: "bg-yellow-300 text-black", icon: "fas fa-bolt" };
    }
    if (vendor.stats.qualityScore >= 4.0) {
      return { text: "Quality", color: "bg-yellow-600 text-black", icon: "fas fa-leaf" };
    }
    return null;
  };

  return (
    <div>
      <div className="mb-6">
        <h3 className="text-2xl font-bold text-foreground mb-4">All Participating Vendors</h3>
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <Input
              type="text"
              placeholder="Search vendors..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full"
            />
          </div>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Sort by..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="name">Name</SelectItem>
              <SelectItem value="rating">Top Rated</SelectItem>
              <SelectItem value="votes">Most Votes</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredVendors.map((vendor) => {
          const badge = getVendorBadge(vendor);
          
          return (
            <div key={vendor.id} className="bg-card rounded-xl shadow-sm border border-border overflow-hidden hover:shadow-md transition-shadow">
              <img
                src={vendor.imageUrl}
                alt={`${vendor.name} profile`}
                className="w-full h-48 object-cover"
              />
              <div className="p-6">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-lg font-semibold text-foreground">{vendor.name}</h4>
                  {badge && (
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${badge.color}`}>
                      <i className={`${badge.icon} mr-1`}></i>
                      {badge.text}
                    </span>
                  )}
                </div>
                
                {vendor.stats && (
                  <div className="flex items-center mb-3">
                    <div className="flex text-yellow-400">
                      {[...Array(5)].map((_, i) => (
                        <i
                          key={i}
                          className={`${
                            i < Math.floor(vendor.stats!.rating)
                              ? "fas fa-star"
                              : "far fa-star"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-sm text-muted-foreground ml-2">
                      {vendor.stats.rating.toFixed(1)} ({vendor.stats.votes} reviews)
                    </span>
                  </div>
                )}
                
                <p className="text-sm text-muted-foreground mb-4">{vendor.description}</p>
                
                {vendor.stats && (
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <div className="text-center p-2 bg-yellow-900/20 rounded border border-border">
                      <div className="text-lg font-bold text-yellow-400">
                        {vendor.stats.qualityScore.toFixed(1)}
                      </div>
                      <div className="text-xs text-muted-foreground">Quality</div>
                    </div>
                    <div className="text-center p-2 bg-yellow-900/20 rounded border border-border">
                      <div className="text-lg font-bold text-yellow-400">
                        {vendor.stats.speedScore.toFixed(1)}
                      </div>
                      <div className="text-xs text-muted-foreground">Speed</div>
                    </div>
                    <div className="text-center p-2 bg-yellow-900/20 rounded border border-border">
                      <div className="text-lg font-bold text-yellow-400">
                        {vendor.stats.securityScore.toFixed(1)}
                      </div>
                      <div className="text-xs text-muted-foreground">OpSec</div>
                    </div>
                    <div className="text-center p-2 bg-yellow-900/20 rounded border border-border">
                      <div className="text-lg font-bold text-yellow-400">
                        {vendor.stats.serviceScore.toFixed(1)}
                      </div>
                      <div className="text-xs text-muted-foreground">Service</div>
                    </div>
                  </div>
                )}
                
                <Link href={`/vendor/${vendor.id}`}>
                  <Button 
                    className="w-full bg-yellow-500 text-black hover:bg-yellow-400"
                    onClick={() => {
                      console.log(`[VENDOR PROFILE] Clicked View Profile for vendor ID: ${vendor.id}, Name: ${vendor.name}`);
                      console.log(`[VENDOR PROFILE] Navigating to: /vendor/${vendor.id}`);
                    }}
                  >
                    View Profile
                  </Button>
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {filteredVendors.length === 0 && (
        <div className="text-center py-12">
          <i className="fas fa-search text-4xl text-gray-300 mb-4"></i>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No vendors found</h3>
          <p className="text-gray-500">Try adjusting your search terms or filters.</p>
        </div>
      )}
    </div>
  );
}

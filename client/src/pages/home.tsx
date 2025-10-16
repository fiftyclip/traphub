import { useState } from "react";
import Header from "@/components/header";
import Hero from "@/components/hero";
import VotingSection from "@/components/voting-section";
import LeaderboardSection from "@/components/leaderboard-section";
import VendorsSection from "@/components/vendors-section";
import ResultsSection from "@/components/results-section";

type TabType = "vote" | "leaderboard" | "vendors" | "results";

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabType>("vote");

  const tabs = [
    { id: "vote" as const, label: "Vote Now", icon: "fas fa-vote-yea" },
    { id: "leaderboard" as const, label: "Leaderboard", icon: "fas fa-trophy" },
    { id: "vendors" as const, label: "All Vendors", icon: "fas fa-store" },
    { id: "results" as const, label: "Results", icon: "fas fa-chart-bar" },
  ];

  return (
    <div className="bg-background min-h-screen text-foreground">
      <Header />
      <Hero />
      
      {/* Navigation Tabs */}
      <div className="bg-card border-b border-border sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground"
                }`}
              >
                <i className={`${tab.icon} mr-2`}></i>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Tab Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === "vote" && <VotingSection />}
        {activeTab === "leaderboard" && <LeaderboardSection />}
        {activeTab === "vendors" && <VendorsSection />}
        {activeTab === "results" && <ResultsSection />}
      </main>
    </div>
  );
}
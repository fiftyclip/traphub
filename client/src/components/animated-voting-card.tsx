import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Check, Sparkles, Trophy, Star } from "lucide-react";

interface AnimatedVotingCardProps {
  vendor: {
    id: number;
    name: string;
    description: string;
    imageUrl?: string;
  };
  category: {
    id: number;
    name: string;
    icon: string;
    color: string;
  };
  onVote: (vendorId: number, categoryId: number) => void;
  hasVoted?: boolean;
  voteCount?: number;
  totalVotes?: number;
  isLoading?: boolean;
}

export default function AnimatedVotingCard({
  vendor,
  category,
  onVote,
  hasVoted = false,
  voteCount = 0,
  totalVotes = 0,
  isLoading = false
}: AnimatedVotingCardProps) {
  const [isVoting, setIsVoting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const percentage = totalVotes > 0 ? (voteCount / totalVotes) * 100 : 0;

  const handleVote = async () => {
    if (hasVoted || isLoading) return;
    
    setIsVoting(true);
    
    // Simulate vote animation
    setTimeout(() => {
      onVote(vendor.id, category.id);
      setIsVoting(false);
      setShowSuccess(true);
      
      // Hide success animation after 2 seconds
      setTimeout(() => setShowSuccess(false), 2000);
    }, 800);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      whileHover={{ scale: hasVoted ? 1 : 1.02 }}
      transition={{ duration: 0.3 }}
    >
      <Card className={`relative overflow-hidden transition-all duration-300 ${
        hasVoted ? 'ring-2 ring-green-500 bg-green-50 dark:bg-green-950' : 
        'hover:shadow-lg'
      }`}>
        {/* Background Animation */}
        <AnimatePresence>
          {isVoting && (
            <motion.div
              className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-purple-500/20"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
          )}
        </AnimatePresence>

        {/* Success Sparkles */}
        <AnimatePresence>
          {showSuccess && (
            <motion.div
              className="absolute inset-0 pointer-events-none"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {[...Array(8)].map((_, i) => (
                <motion.div
                  key={i}
                  className="absolute"
                  initial={{
                    opacity: 0,
                    scale: 0,
                    x: "50%",
                    y: "50%",
                  }}
                  animate={{
                    opacity: [0, 1, 0],
                    scale: [0, 1, 0],
                    x: `${50 + (Math.random() - 0.5) * 100}%`,
                    y: `${50 + (Math.random() - 0.5) * 100}%`,
                  }}
                  transition={{
                    duration: 1.5,
                    delay: i * 0.1,
                  }}
                >
                  <Sparkles className="h-6 w-6 text-yellow-500" />
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <CardHeader className="relative">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <CardTitle className="flex items-center gap-2">
                {vendor.name}
                {hasVoted && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  >
                    <Badge variant="default" className="bg-green-500">
                      <Check className="h-3 w-3 mr-1" />
                      Voted
                    </Badge>
                  </motion.div>
                )}
              </CardTitle>
              <CardDescription className="mt-2">
                {vendor.description}
              </CardDescription>
            </div>
            
            {vendor.imageUrl && (
              <motion.div
                className="ml-4 w-16 h-16 rounded-lg overflow-hidden"
                whileHover={{ scale: 1.1 }}
              >
                <img
                  src={vendor.imageUrl}
                  alt={vendor.name}
                  className="w-full h-full object-cover"
                />
              </motion.div>
            )}
          </div>
        </CardHeader>

        <CardContent>
          <div className="space-y-4">
            {/* Category Badge */}
            <Badge 
              variant="outline" 
              className={`bg-${category.color}-100 text-${category.color}-800 dark:bg-${category.color}-900 dark:text-${category.color}-200`}
            >
              <i className={`${category.icon} mr-2`} />
              {category.name}
            </Badge>

            {/* Vote Progress */}
            {totalVotes > 0 && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Votes received</span>
                  <span>{voteCount} ({percentage.toFixed(1)}%)</span>
                </div>
                <Progress value={percentage} className="h-2" />
              </div>
            )}

            {/* Vote Button */}
            <motion.div whileHover={{ scale: hasVoted ? 1 : 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button
                onClick={handleVote}
                disabled={hasVoted || isLoading || isVoting}
                className={`w-full relative overflow-hidden ${
                  hasVoted ? 'bg-green-500 hover:bg-green-500' : ''
                }`}
                variant={hasVoted ? "default" : "outline"}
              >
                <AnimatePresence mode="wait">
                  {isVoting ? (
                    <motion.div
                      key="voting"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex items-center gap-2"
                    >
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      >
                        <Star className="h-4 w-4" />
                      </motion.div>
                      Casting Vote...
                    </motion.div>
                  ) : hasVoted ? (
                    <motion.div
                      key="voted"
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="flex items-center gap-2"
                    >
                      <Check className="h-4 w-4" />
                      Vote Cast
                    </motion.div>
                  ) : (
                    <motion.div
                      key="vote"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex items-center gap-2"
                    >
                      <Trophy className="h-4 w-4" />
                      Vote for {vendor.name}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Button shine effect */}
                {!hasVoted && !isVoting && (
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                    initial={{ x: "-100%" }}
                    whileHover={{ x: "100%" }}
                    transition={{ duration: 0.6 }}
                  />
                )}
              </Button>
            </motion.div>

            {/* Ranking Badge (if applicable) */}
            {percentage > 50 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex justify-center"
              >
                <Badge variant="default" className="bg-yellow-500 text-yellow-900">
                  <Trophy className="h-3 w-3 mr-1" />
                  Leading in {category.name}
                </Badge>
              </motion.div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
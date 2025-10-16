import { cn } from "@/lib/utils";
import type { Vendor } from "@shared/schema";

interface VendorCardProps {
  vendor: Vendor;
  isSelected?: boolean;
  onSelect?: () => void;
  disabled?: boolean;
  showStats?: boolean;
  stats?: {
    rating?: number;
    votes?: number;
    rank?: number;
  };
}

export default function VendorCard({ 
  vendor, 
  isSelected, 
  onSelect, 
  disabled, 
  showStats,
  stats 
}: VendorCardProps) {
  return (
    <div
      className={cn(
        "border rounded-lg p-4 transition-all cursor-pointer bg-card",
        isSelected && !disabled
          ? "border-yellow-500 shadow-md bg-yellow-900/20"
          : "border-gray-600 hover:border-yellow-400 hover:shadow-md",
        disabled && "opacity-60 cursor-not-allowed"
      )}
      onClick={!disabled ? onSelect : undefined}
    >
      <img
        src={vendor.imageUrl}
        alt={`${vendor.name} storefront`}
        className="w-full h-24 object-cover rounded-lg mb-3"
      />
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <h5 className="font-medium text-foreground">{vendor.name}</h5>
          {showStats && stats && (
            <div className="flex items-center mt-1">
              {stats.rating && (
                <div className="flex items-center">
                  <div className="flex text-yellow-400">
                    {[...Array(5)].map((_, i) => (
                      <i
                        key={i}
                        className={`${
                          i < Math.floor(stats.rating!)
                            ? "fas fa-star"
                            : "far fa-star"
                        } text-xs`}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-muted-foreground ml-1">
                    {stats.rating.toFixed(1)}
                  </span>
                </div>
              )}
              {stats.votes && (
                <span className="text-xs text-muted-foreground ml-2">
                  {stats.votes} votes
                </span>
              )}
            </div>
          )}
        </div>
        {onSelect && (
          <div
            className={cn(
              "w-6 h-6 border-2 rounded-full flex items-center justify-center",
              isSelected
                ? "border-cannabis-500 bg-cannabis-500"
                : "border-gray-300"
            )}
          >
            {isSelected && <i className="fas fa-check text-white text-xs"></i>}
          </div>
        )}
      </div>
    </div>
  );
}

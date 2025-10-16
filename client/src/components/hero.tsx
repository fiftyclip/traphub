import { useQuery } from "@tanstack/react-query";

export default function Hero() {
  const categories = [
    { icon: "fas fa-headset", name: "Customer Service" },
    { icon: "fas fa-bolt", name: "Speed" },
    { icon: "fas fa-shield-alt", name: "OpSec" },
    { icon: "fas fa-box", name: "Shipping" },
    { icon: "fas fa-star", name: "Quality" },
    { icon: "fas fa-layer-group", name: "Variety" },
  ];

  // Fetch site configuration for dynamic content
  const { data: systemSettings = [] } = useQuery({
    queryKey: ["/api/site-config"],
    queryFn: async () => {
      const response = await fetch('/api/site-config');
      if (!response.ok) return [];
      return response.json();
    },
    staleTime: 300000, // Cache for 5 minutes
  });

  // Get site name and description from system settings
  const siteName = systemSettings.find((s: any) => s.key === 'site_name')?.value || 'Community Choice Awards';
  const siteDescription = systemSettings.find((s: any) => s.key === 'site_description')?.value || 'Vote for your favorite vendors across multiple categories and help us celebrate excellence in our community.';

  return (
    <section className="bg-gradient-to-r from-cannabis-600 to-cannabis-700 text-white py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-4xl sm:text-5xl font-bold mb-4">
          {siteName}
        </h2>
        <p className="text-xl text-cannabis-100 mb-8 max-w-3xl mx-auto">
          {siteDescription}
        </p>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mt-12">
          {categories.map((category, index) => (
            <div
              key={index}
              className="bg-white/10 backdrop-blur rounded-lg p-4 text-center"
            >
              <i className={`${category.icon} text-2xl mb-2`}></i>
              <p className="text-sm font-medium">{category.name}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

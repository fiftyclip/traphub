import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import Admin2FA from "@/components/admin-2fa";
import { useLocation } from "wouter";
import EnhancedUserActivityTable from "@/components/enhanced-user-activity-table";
import CategoryEditor from "@/components/category-editor";

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [is2FAVerified, setIs2FAVerified] = useState(false);
  const [, setLocation] = useLocation();
  const [adminRole, setAdminRole] = useState<string>("");
  
  // Admin user modal states
  const [isCreateAdminModalOpen, setIsCreateAdminModalOpen] = useState(false);
  const [isDeleteAdminModalOpen, setIsDeleteAdminModalOpen] = useState(false);
  const [newAdminData, setNewAdminData] = useState({
    username: '',
    password: '',
    role: 'admin',
    twoFactorSecret: ''
  });
  const [selectedAdminToDelete, setSelectedAdminToDelete] = useState('');

  // Site customization modal states
  const [isSiteCustomizationModalOpen, setIsSiteCustomizationModalOpen] = useState(false);
  const [siteCustomizationData, setSiteCustomizationData] = useState({
    topRightName: '',
    topRightDetails: '',
    mainTitleName: '',
    mainTitleDetails: ''
  });

  // Check admin role permissions
  const isRegularAdmin = adminRole === 'admin';
  const isSuperAdmin = adminRole === 'super_admin';
  const canManageUsers = isSuperAdmin;
  const canBlockSessions = isRegularAdmin || isSuperAdmin;
  const canSetVotingPeriods = isRegularAdmin || isSuperAdmin;
  const canPauseVoting = isRegularAdmin || isSuperAdmin;

  const { data: dashboardStats, isLoading } = useQuery({
    queryKey: ["/api/admin/dashboard"],
    queryFn: async () => {
      const response = await fetch('/api/admin/dashboard', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('admin_token')}`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch dashboard stats');
      const data = await response.json();
      // Set admin role from the response
      if (data.adminUser) {
        setAdminRole(data.adminUser.role);
      }
      return data;
    },
    refetchInterval: 60000, // Reduced for better performance
    staleTime: 30000, // Cache data for 30 seconds
  });

  const queryClient = useQueryClient();

  // Admin users query - only load if 2FA is verified and user has permissions
  const { data: adminUsers = [] } = useQuery({
    queryKey: ["/api/admin/users"],
    queryFn: async () => {
      const response = await fetch('/api/admin/users', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('admin_token')}`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch admin users');
      return response.json();
    },
    enabled: is2FAVerified && canManageUsers,
  });

  // System settings query for site customization
  const { data: systemSettings = [] } = useQuery({
    queryKey: ["/api/admin/system-settings"],
    queryFn: async () => {
      const response = await fetch('/api/admin/system-settings', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('admin_token')}`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch system settings');
      return response.json();
    },
    enabled: is2FAVerified && isSuperAdmin,
  });

  // Handle create admin user
  const handleCreateAdmin = async () => {
    try {
      const response = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
        },
        body: JSON.stringify(newAdminData)
      });

      if (response.ok) {
        toast({ title: "Success", description: "Admin user created successfully" });
        queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
        setIsCreateAdminModalOpen(false);
        setNewAdminData({ username: '', password: '', role: 'admin', twoFactorSecret: '' });
      } else {
        const error = await response.json();
        toast({ title: "Error", description: error.message || "Failed to create admin user", variant: "destructive" });
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to create admin user", variant: "destructive" });
    }
  };

  // Handle delete admin user
  const handleDeleteAdmin = async () => {
    if (!selectedAdminToDelete) return;
    
    try {
      const response = await fetch(`/api/admin/users/${selectedAdminToDelete}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
        }
      });

      if (response.ok) {
        toast({ title: "Success", description: "Admin user deleted successfully" });
        queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
        setIsDeleteAdminModalOpen(false);
        setSelectedAdminToDelete('');
      } else {
        const error = await response.json();
        toast({ title: "Error", description: error.message || "Failed to delete admin user", variant: "destructive" });
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete admin user", variant: "destructive" });
    }
  };

  // Handle comprehensive site customization update
  const handleUpdateSiteCustomization = async () => {
    try {
      const updates = [
        { key: 'top_right_name', value: siteCustomizationData.topRightName, description: 'Top right header name' },
        { key: 'top_right_details', value: siteCustomizationData.topRightDetails, description: 'Top right header details' },
        { key: 'site_name', value: siteCustomizationData.mainTitleName, description: 'Main title name' },
        { key: 'site_description', value: siteCustomizationData.mainTitleDetails, description: 'Main title description' }
      ];

      // Update all settings
      for (const setting of updates) {
        if (setting.value.trim()) {
          await fetch('/api/admin/system-settings', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
            },
            body: JSON.stringify(setting)
          });
        }
      }

      toast({ title: "Success", description: "Site customization updated successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/system-settings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/site-config"] });
      setIsSiteCustomizationModalOpen(false);
      setSiteCustomizationData({
        topRightName: '',
        topRightDetails: '',
        mainTitleName: '',
        mainTitleDetails: ''
      });
    } catch (error) {
      toast({ title: "Error", description: "Failed to update site customization", variant: "destructive" });
    }
  };

  // Vendor management mutations
  const createVendorMutation = useMutation({
    mutationFn: async (vendorData: { name: string; description: string; imageUrl: string }) => {
      const response = await apiRequest("POST", "/api/admin/vendors", vendorData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vendors"] });
      toast({ title: "Success", description: "Vendor created successfully" });
    },
    onError: (error: any) => {
      console.error("Create vendor error:", error);
      toast({ title: "Error", description: "Failed to create vendor", variant: "destructive" });
    },
  });

  const updateVendorMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      const response = await apiRequest("PUT", `/api/admin/vendors/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vendors"] });
      toast({ title: "Success", description: "Vendor updated successfully" });
    },
    onError: (error: any) => {
      console.error("Update vendor error:", error);
      toast({ title: "Error", description: "Failed to update vendor", variant: "destructive" });
    },
  });

  const deleteVendorMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest("DELETE", `/api/admin/vendors/${id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vendors"] });
      toast({ title: "Success", description: "Vendor deleted successfully" });
    },
    onError: (error: any) => {
      console.error("Delete vendor error:", error);
      toast({ title: "Error", description: "Failed to delete vendor", variant: "destructive" });
    },
  });

  // Get vendors data - only load when needed for super admin
  const { data: vendors, isLoading: vendorsLoading } = useQuery({
    queryKey: ["/api/vendors"],
    refetchInterval: 120000, // Reduced frequency for static data
    staleTime: 60000,
    enabled: is2FAVerified && isSuperAdmin,
  });

  // Get categories data - only load when needed for super admin
  const { data: categories, isLoading: categoriesLoading } = useQuery({
    queryKey: ["/api/categories"],
    refetchInterval: 120000, // Reduced frequency for static data
    staleTime: 60000,
    enabled: is2FAVerified && isSuperAdmin,
  });

  // Get users data
  const { data: users, isLoading: usersLoading } = useQuery({
    queryKey: ["/api/admin/users"],
    queryFn: async () => {
      const response = await fetch('/api/admin/users', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('admin_token')}`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch users');
      return response.json();
    },
    refetchInterval: 90000, // Reduced frequency for user data
    staleTime: 45000,
    enabled: is2FAVerified,
  });

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_2fa_verified');
    logout();
    setLocation('/login');
  };

  // Check for admin token first, then user role
  const adminToken = localStorage.getItem('admin_token');
  if (!adminToken && (!user || (user.role !== "admin" && (user as any).type !== "admin"))) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-6">
            <p className="text-destructive text-center">Access denied. Admin privileges required.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!is2FAVerified) {
    return <Admin2FA onVerified={() => setIs2FAVerified(true)} username={dashboardStats?.adminUser?.username || 'admin'} />;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-lg font-medium text-foreground">Loading Admin Dashboard</p>
          <p className="text-sm text-muted-foreground mt-2">Preparing your workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card shadow-sm border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-yellow-500 rounded-lg flex items-center justify-center">
                <i className="fas fa-shield-alt text-black"></i>
              </div>
              <div>
                <h1 className="text-lg font-semibold text-foreground">Admin Panel</h1>
                <p className="text-xs text-muted-foreground hidden sm:block">Vendor Voting Platform</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-foreground">{dashboardStats?.adminUser?.username || user?.username || 'Admin'}</p>
                <p className="text-xs text-muted-foreground capitalize">
                  {adminRole || user?.role} {adminRole && (
                    <span className={`ml-1 px-2 py-0.5 rounded text-xs ${
                      isSuperAdmin ? 'bg-purple-900/20 text-purple-400' : 'bg-blue-900/20 text-blue-400'
                    }`}>
                      {isSuperAdmin ? 'Super Admin' : 'Admin'}
                    </span>
                  )}
                </p>
              </div>
              <Button onClick={handleLogout} variant="outline" size="sm" className="bg-yellow-500 text-black hover:bg-yellow-400 border-yellow-500">
                <i className="fas fa-sign-out-alt mr-2"></i>
                <span className="hidden sm:inline">Logout</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className={`grid w-full ${isSuperAdmin ? 'grid-cols-7' : 'grid-cols-5'}`}>
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="tracking">User Tracking</TabsTrigger>  
            {isSuperAdmin && <TabsTrigger value="categories">Categories</TabsTrigger>}
            {isSuperAdmin && <TabsTrigger value="vendors">Vendors</TabsTrigger>}
            <TabsTrigger value="users">Users</TabsTrigger>
            {isSuperAdmin && <TabsTrigger value="security">Security</TabsTrigger>}
            <TabsTrigger value="voting-system">Voting System</TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-6">
            <div>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-foreground">Dashboard Overview</h2>
                {isSuperAdmin && (
                  <Dialog open={isSiteCustomizationModalOpen} onOpenChange={setIsSiteCustomizationModalOpen}>
                    <DialogTrigger asChild>
                      <Button 
                        onClick={() => {
                          const currentTopRightName = systemSettings.find((s: any) => s.key === 'top_right_name')?.value || '';
                          const currentTopRightDetails = systemSettings.find((s: any) => s.key === 'top_right_details')?.value || '';
                          const currentSiteName = systemSettings.find((s: any) => s.key === 'site_name')?.value || '';
                          const currentSiteDescription = systemSettings.find((s: any) => s.key === 'site_description')?.value || '';
                          setSiteCustomizationData({
                            topRightName: currentTopRightName,
                            topRightDetails: currentTopRightDetails,
                            mainTitleName: currentSiteName,
                            mainTitleDetails: currentSiteDescription
                          });
                        }}
                        className="bg-purple-900/20 text-purple-400 border-purple-400 hover:bg-purple-900/30"
                      >
                        <i className="fas fa-palette mr-2"></i>
                        Customize Site
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[600px] bg-black border-border">
                      <DialogHeader>
                        <DialogTitle className="text-foreground">Site Customization</DialogTitle>
                        <DialogDescription className="text-muted-foreground">
                          Customize the appearance and content of your voting platform.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-6 py-4">
                        {/* Header Section */}
                        <div className="space-y-4">
                          <h4 className="text-lg font-medium text-foreground border-b border-border pb-2">
                            <i className="fas fa-header mr-2 text-blue-400"></i>
                            Top Header Section
                          </h4>
                          <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="top-right-name" className="text-right text-foreground">
                              Name
                            </Label>
                            <Input
                              id="top-right-name"
                              value={siteCustomizationData.topRightName}
                              onChange={(e) => setSiteCustomizationData(prev => ({ ...prev, topRightName: e.target.value }))}
                              className="col-span-3 bg-gray-900 border-border text-foreground"
                              placeholder="e.g., Cannabis Awards 2024"
                            />
                          </div>
                          <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="top-right-details" className="text-right text-foreground">
                              Details
                            </Label>
                            <Input
                              id="top-right-details"
                              value={siteCustomizationData.topRightDetails}
                              onChange={(e) => setSiteCustomizationData(prev => ({ ...prev, topRightDetails: e.target.value }))}
                              className="col-span-3 bg-gray-900 border-border text-foreground"
                              placeholder="e.g., Annual Community Voting"
                            />
                          </div>
                        </div>

                        {/* Main Title Section */}
                        <div className="space-y-4">
                          <h4 className="text-lg font-medium text-foreground border-b border-border pb-2">
                            <i className="fas fa-star mr-2 text-yellow-400"></i>
                            Main Hero Section
                          </h4>
                          <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="main-title-name" className="text-right text-foreground">
                              Title
                            </Label>
                            <Input
                              id="main-title-name"
                              value={siteCustomizationData.mainTitleName}
                              onChange={(e) => setSiteCustomizationData(prev => ({ ...prev, mainTitleName: e.target.value }))}
                              className="col-span-3 bg-gray-900 border-border text-foreground"
                              placeholder="e.g., Community Choice Awards"
                            />
                          </div>
                          <div className="grid grid-cols-4 items-start gap-4">
                            <Label htmlFor="main-title-details" className="text-right text-foreground mt-2">
                              Description
                            </Label>
                            <Textarea
                              id="main-title-details"
                              value={siteCustomizationData.mainTitleDetails}
                              onChange={(e) => setSiteCustomizationData(prev => ({ ...prev, mainTitleDetails: e.target.value }))}
                              className="col-span-3 bg-gray-900 border-border text-foreground min-h-[80px]"
                              placeholder="e.g., Vote for your favorite vendors across multiple categories and help us celebrate excellence in our community."
                            />
                          </div>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={() => setIsSiteCustomizationModalOpen(false)}
                          className="border-border text-foreground hover:bg-gray-800"
                        >
                          Cancel
                        </Button>
                        <Button 
                          type="button" 
                          onClick={handleUpdateSiteCustomization}
                          className="bg-purple-900/20 text-purple-400 border-purple-400 hover:bg-purple-900/30"
                        >
                          <i className="fas fa-save mr-2"></i>
                          Save Changes
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                )}
              </div>
              
              {/* Site Customization Preview Card */}
              {isSuperAdmin && (
                <Card className="bg-black border-border mb-6">
                  <CardHeader>
                    <CardTitle className="text-xl text-foreground flex items-center">
                      <i className="fas fa-palette mr-2 text-purple-400"></i>
                      Site Customization
                    </CardTitle>
                    <CardDescription>Preview and modify your site's appearance</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <h4 className="text-sm font-medium text-foreground">Top Header</h4>
                        <div className="bg-gray-900 p-3 rounded border border-border">
                          <p className="text-sm font-medium text-foreground">
                            {systemSettings.find((s: any) => s.key === 'top_right_name')?.value || 'Vendor Awards'}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {systemSettings.find((s: any) => s.key === 'top_right_details')?.value || 'Community Choice Awards 2024'}
                          </p>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <h4 className="text-sm font-medium text-foreground">Main Hero</h4>
                        <div className="bg-gray-900 p-3 rounded border border-border">
                          <p className="text-sm font-medium text-foreground">
                            {systemSettings.find((s: any) => s.key === 'site_name')?.value || 'Community Choice Awards'}
                          </p>
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {systemSettings.find((s: any) => s.key === 'site_description')?.value || 'Vote for your favorite vendors across multiple categories and help us celebrate excellence in our community.'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <Card className="bg-black border-border">
                  <CardContent className="p-4">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-yellow-900/20 rounded-lg flex items-center justify-center">
                        <i className="fas fa-vote-yea text-yellow-400"></i>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm text-muted-foreground">Total Votes</p>
                        <p className="text-2xl font-bold text-foreground">
                          {dashboardStats?.totalVotes?.toLocaleString() || "0"}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-black border-border">
                  <CardContent className="p-4">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-yellow-900/20 rounded-lg flex items-center justify-center">
                        <i className="fas fa-users text-yellow-400"></i>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm text-muted-foreground">Participants</p>
                        <p className="text-2xl font-bold text-foreground">
                          {dashboardStats?.totalParticipants?.toLocaleString() || "0"}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-black border-border">
                  <CardContent className="p-4">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-yellow-900/20 rounded-lg flex items-center justify-center">
                        <i className="fas fa-store text-yellow-400"></i>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm text-muted-foreground">Vendors</p>
                        <p className="text-2xl font-bold text-foreground">
                          {dashboardStats?.totalVendors || "0"}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-black border-border">
                  <CardContent className="p-4">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-yellow-900/20 rounded-lg flex items-center justify-center">
                        <i className="fas fa-ban text-yellow-400"></i>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm text-muted-foreground">Blocked Sessions</p>
                        <p className="text-2xl font-bold text-foreground">
                          {dashboardStats?.blockedSessions || "0"}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* User Tracking Tab - THIS IS THE FIX */}
          <TabsContent value="tracking" className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-6">User Tracking & Session Monitoring</h2>
              <EnhancedUserActivityTable />
            </div>
          </TabsContent>

          {/* Categories Tab - Super Admin Only */}
          {isSuperAdmin && (
            <TabsContent value="categories" className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-6">Category Management</h2>
                <CategoryEditor />
              </div>
            </TabsContent>
          )}

          {/* Vendors Tab - Super Admin Only */}
          {isSuperAdmin && (
            <TabsContent value="vendors" className="space-y-6">
            <div>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-foreground">Vendor Management</h2>
                <Button 
                  onClick={() => {
                    const name = prompt("Vendor Name:");
                    const description = prompt("Vendor Description:");
                    const imageUrl = prompt("Image URL:");
                    if (name && description && imageUrl) {
                      createVendorMutation.mutate({ name, description, imageUrl });
                    }
                  }}
                  className="bg-yellow-500 text-black hover:bg-yellow-400"
                >
                  <i className="fas fa-plus mr-2"></i>
                  Add Vendor
                </Button>
              </div>

              {vendorsLoading ? (
                <div className="flex justify-center items-center py-12">
                  <div className="text-center">
                    <i className="fas fa-spinner fa-spin text-4xl text-yellow-400 mb-4"></i>
                    <p className="text-muted-foreground">Loading vendors...</p>
                  </div>
                </div>
              ) : vendors && (vendors as any[]).length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {(vendors as any[]).map((vendor: any) => (
                    <Card key={vendor.id} className="bg-black border-border">
                      <CardContent className="p-6">
                        <div className="flex items-center space-x-4 mb-4">
                          <img 
                            src={vendor.imageUrl} 
                            alt={vendor.name}
                            className="w-16 h-16 rounded-lg object-cover"
                          />
                          <div className="flex-1">
                            <h3 className="text-lg font-semibold text-foreground">{vendor.name}</h3>
                            <p className="text-sm text-muted-foreground">ID: {vendor.id}</p>
                          </div>
                        </div>
                        
                        <p className="text-sm text-muted-foreground mb-4 line-clamp-3">
                          {vendor.description}
                        </p>
                        
                        <div className="flex flex-wrap gap-2">
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => {
                              const name = prompt("Update Name:", vendor.name);
                              const description = prompt("Update Description:", vendor.description);
                              const imageUrl = prompt("Update Image URL:", vendor.imageUrl);
                              if (name && description && imageUrl) {
                                updateVendorMutation.mutate({ 
                                  id: vendor.id, 
                                  data: { name, description, imageUrl }
                                });
                              }
                            }}
                            className="bg-yellow-900/20 text-yellow-400 border-yellow-400 hover:bg-yellow-900/30"
                          >
                            <i className="fas fa-edit mr-1"></i>
                            Edit
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => {
                              const title = prompt("Link Title:");
                              const url = prompt("Link URL:");
                              const description = prompt("Link Description (optional):");
                              const icon = prompt("Icon class (e.g., fas fa-globe):");
                              if (title && url) {
                                // Create vendor link
                                fetch(`/api/admin/vendors/${vendor.id}/links`, {
                                  method: 'POST',
                                  headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
                                  },
                                  body: JSON.stringify({
                                    title,
                                    url,
                                    description: description || '',
                                    icon: icon || 'fas fa-link',
                                    displayOrder: 0
                                  })
                                }).then(response => {
                                  if (response.ok) {
                                    toast({ title: "Success", description: "Link added successfully" });
                                  } else {
                                    toast({ title: "Error", description: "Failed to add link", variant: "destructive" });
                                  }
                                });
                              }
                            }}
                            className="bg-blue-900/20 text-blue-400 border-blue-400 hover:bg-blue-900/30"
                          >
                            <i className="fas fa-link mr-1"></i>
                            Add Link
                          </Button>
                          <Button 
                            size="sm" 
                            variant="destructive"
                            onClick={() => {
                              if (confirm(`Delete vendor "${vendor.name}"?`)) {
                                deleteVendorMutation.mutate(vendor.id);
                              }
                            }}
                          >
                            <i className="fas fa-trash mr-1"></i>
                            Delete
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card className="bg-black border-border">
                  <CardContent className="p-6">
                    <p className="text-muted-foreground text-center">No vendors found.</p>
                  </CardContent>
                </Card>
              )}
            </div>
            </TabsContent>
          )}

          {/* Users Tab */}
          <TabsContent value="users" className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-6">User Management</h2>
              
              {usersLoading ? (
                <div className="flex justify-center items-center py-12">
                  <div className="text-center">
                    <i className="fas fa-spinner fa-spin text-4xl text-yellow-400 mb-4"></i>
                    <p className="text-muted-foreground">Loading users...</p>
                  </div>
                </div>
              ) : users && (users as any[]).length > 0 ? (
                <Card className="bg-black border-border">
                  <CardContent className="p-6">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-border">
                            <th className="text-left p-3 text-muted-foreground">User ID</th>
                            <th className="text-left p-3 text-muted-foreground">Username</th>
                            <th className="text-left p-3 text-muted-foreground">Email</th>
                            <th className="text-left p-3 text-muted-foreground">Created</th>
                            <th className="text-left p-3 text-muted-foreground">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(users as any[]).map((user: any) => (
                            <tr key={user.id} className="border-b border-border/50 hover:bg-gray-900/50">
                              <td className="p-3 text-foreground font-mono text-sm">{user.id}</td>
                              <td className="p-3 text-foreground">{user.username || 'N/A'}</td>
                              <td className="p-3 text-foreground">{user.email || 'No email'}</td>
                              <td className="p-3 text-foreground">{new Date(user.createdAt).toLocaleDateString()}</td>
                              <td className="p-3">
                                <Badge variant={user.isActive ? "default" : "destructive"}>
                                  {user.isActive ? "Active" : "Inactive"}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card className="bg-black border-border">
                  <CardContent className="p-6">
                    <p className="text-muted-foreground text-center">No users found.</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* Security Tab - Super Admin Only */}
          {isSuperAdmin && (
            <TabsContent value="security" className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-6">Security Management</h2>
              
              {/* Admin User Management */}
              <Card className="bg-black border-border mb-6">
                <CardHeader>
                  <CardTitle className="text-xl text-foreground">Admin User Management</CardTitle>
                  <CardDescription>Create and manage admin accounts and permissions</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-4">
                    {/* Create Admin User Modal */}
                    <Dialog open={isCreateAdminModalOpen} onOpenChange={setIsCreateAdminModalOpen}>
                      <DialogTrigger asChild>
                        <Button className="bg-green-900/20 text-green-400 border-green-400 hover:bg-green-900/30">
                          <i className="fas fa-user-plus mr-2"></i>
                          Create Admin User
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[425px] bg-black border-border">
                        <DialogHeader>
                          <DialogTitle className="text-foreground">Create New Admin User</DialogTitle>
                          <DialogDescription className="text-muted-foreground">
                            Add a new administrator to the system with full access privileges.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                          <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="username" className="text-right text-foreground">
                              Username
                            </Label>
                            <Input
                              id="username"
                              value={newAdminData.username}
                              onChange={(e) => setNewAdminData({...newAdminData, username: e.target.value})}
                              className="col-span-3 bg-gray-900 border-border text-foreground"
                              placeholder="Enter username"
                            />
                          </div>


                          <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="password" className="text-right text-foreground">
                              Password
                            </Label>
                            <Input
                              id="password"
                              type="password"
                              value={newAdminData.password}
                              onChange={(e) => setNewAdminData({...newAdminData, password: e.target.value})}
                              className="col-span-3 bg-gray-900 border-border text-foreground"
                              placeholder="Enter secure password"
                            />
                          </div>
                          <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="role" className="text-right text-foreground">
                              Role
                            </Label>
                            <Select value={newAdminData.role} onValueChange={(value) => setNewAdminData({...newAdminData, role: value})}>
                              <SelectTrigger className="col-span-3 bg-gray-900 border-border text-foreground">
                                <SelectValue placeholder="Select role" />
                              </SelectTrigger>
                              <SelectContent className="bg-gray-900 border-border">
                                <SelectItem value="admin">Admin</SelectItem>
                                <SelectItem value="super_admin">Super Admin</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="twoFactorSecret" className="text-right text-foreground">
                              2FA Code
                            </Label>
                            <Input
                              id="twoFactorSecret"
                              value={newAdminData.twoFactorSecret}
                              onChange={(e) => setNewAdminData({...newAdminData, twoFactorSecret: e.target.value})}
                              className="col-span-3 bg-gray-900 border-border text-foreground"
                              placeholder="Enter custom 2FA code"
                              maxLength={10}
                            />
                          </div>
                        </div>
                        <DialogFooter>
                          <Button 
                            type="button" 
                            variant="outline" 
                            onClick={() => setIsCreateAdminModalOpen(false)}
                            className="border-border text-foreground hover:bg-gray-800"
                          >
                            Cancel
                          </Button>
                          <Button 
                            type="button" 
                            onClick={handleCreateAdmin}
                            className="bg-green-900/20 text-green-400 border-green-400 hover:bg-green-900/30"
                            disabled={!newAdminData.username || !newAdminData.password || !newAdminData.twoFactorSecret}
                          >
                            Create Admin User
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                    
                    {/* Delete Admin User Modal */}
                    <Dialog open={isDeleteAdminModalOpen} onOpenChange={setIsDeleteAdminModalOpen}>
                      <DialogTrigger asChild>
                        <Button variant="destructive">
                          <i className="fas fa-user-times mr-2"></i>
                          Delete Admin User
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[425px] bg-black border-border">
                        <DialogHeader>
                          <DialogTitle className="text-foreground">Delete Admin User</DialogTitle>
                          <DialogDescription className="text-muted-foreground">
                            Select an administrator to remove from the system. This action cannot be undone.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                          <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="admin-select" className="text-right text-foreground">
                              Admin User
                            </Label>
                            <Select value={selectedAdminToDelete} onValueChange={setSelectedAdminToDelete}>
                              <SelectTrigger className="col-span-3 bg-gray-900 border-border text-foreground">
                                <SelectValue placeholder="Select admin user to delete" />
                              </SelectTrigger>
                              <SelectContent className="bg-gray-900 border-border">
                                {adminUsers.filter((admin: any) => admin.role === 'admin' || admin.role === 'super_admin').map((admin: any) => (
                                  <SelectItem key={admin.username} value={admin.username}>
                                    {admin.username} {admin.email ? `(${admin.email})` : ''}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          {selectedAdminToDelete && (
                            <div className="bg-red-900/20 border border-red-400 rounded-lg p-3">
                              <p className="text-red-400 text-sm">
                                <i className="fas fa-exclamation-triangle mr-2"></i>
                                Warning: This will permanently delete the admin user "{selectedAdminToDelete}". This action cannot be undone.
                              </p>
                            </div>
                          )}
                        </div>
                        <DialogFooter>
                          <Button 
                            type="button" 
                            variant="outline" 
                            onClick={() => {
                              setIsDeleteAdminModalOpen(false);
                              setSelectedAdminToDelete('');
                            }}
                            className="border-border text-foreground hover:bg-gray-800"
                          >
                            Cancel
                          </Button>
                          <Button 
                            type="button" 
                            onClick={handleDeleteAdmin}
                            variant="destructive"
                            disabled={!selectedAdminToDelete}
                          >
                            Delete Admin User
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardContent>
              </Card>

              {/* Voting Control */}
              <Card className="bg-black border-border">
                <CardHeader>
                  <CardTitle className="text-xl text-foreground">Voting Control</CardTitle>
                  <CardDescription>Emergency voting controls and security measures</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-4">
                    <Button
                      onClick={() => {
                        if (confirm("Pause all voting across the platform?")) {
                          fetch('/api/admin/pause-voting', {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                              'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
                            },
                            body: JSON.stringify({ paused: true })
                          }).then(response => {
                            if (response.ok) {
                              toast({ title: "Success", description: "Voting paused successfully" });
                            } else {
                              toast({ title: "Error", description: "Failed to pause voting", variant: "destructive" });
                            }
                          });
                        }
                      }}
                      variant="destructive"
                    >
                      <i className="fas fa-pause mr-2"></i>
                      Pause All Voting
                    </Button>
                    
                    <Button
                      onClick={() => {
                        fetch('/api/admin/pause-voting', {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
                          },
                          body: JSON.stringify({ paused: false })
                        }).then(response => {
                          if (response.ok) {
                            toast({ title: "Success", description: "Voting resumed successfully" });
                          } else {
                            toast({ title: "Error", description: "Failed to resume voting", variant: "destructive" });
                          }
                        });
                      }}
                      className="bg-green-900/20 text-green-400 border-green-400 hover:bg-green-900/30"
                    >
                      <i className="fas fa-play mr-2"></i>
                      Resume Voting
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
            </TabsContent>
          )}

          {/* Voting System Tab */}
          <TabsContent value="voting-system" className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-6">Voting System Management</h2>
              
              {/* Custom Voting Period */}
              <Card className="bg-black border-border mb-6">
                <CardHeader>
                  <CardTitle className="text-xl text-foreground">Custom Voting Period</CardTitle>
                  <CardDescription>Set voting period in days from today</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Button
                    onClick={() => {
                      const days = prompt("Number of days for voting period:");
                      if (days && !isNaN(Number(days)) && Number(days) > 0) {
                        const startDate = new Date();
                        const endDate = new Date();
                        endDate.setDate(startDate.getDate() + Number(days));
                        
                        fetch('/api/admin/voting-cycles', {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
                          },
                          body: JSON.stringify({
                            name: `${days}-Day Voting Period`,
                            startDate: startDate.toISOString(),
                            endDate: endDate.toISOString(),
                            isActive: true
                          })
                        }).then(response => {
                          if (response.ok) {
                            toast({ title: "Success", description: `${days}-day voting period created successfully` });
                          } else {
                            toast({ title: "Error", description: "Failed to create voting period", variant: "destructive" });
                          }
                        });
                      } else {
                        toast({ title: "Error", description: "Please enter a valid number of days", variant: "destructive" });
                      }
                    }}
                    className="bg-blue-900/20 text-blue-400 border-blue-400 hover:bg-blue-900/30"
                  >
                    <i className="fas fa-calendar-plus mr-2"></i>
                    Set Custom Voting Period
                  </Button>
                </CardContent>
              </Card>

              {/* Vote Management */}
              <Card className="bg-black border-border">
                <CardHeader>
                  <CardTitle className="text-xl text-foreground">Vote Management</CardTitle>
                  <CardDescription>Reset votes and manage voting data</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-4">
                    <Button
                      onClick={() => {
                        if (confirm("Reset ALL votes? This action cannot be undone!")) {
                          fetch('/api/admin/reset-votes', {
                            method: 'POST',
                            headers: {
                              'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
                            }
                          }).then(response => {
                            if (response.ok) {
                              toast({ title: "Success", description: "All votes reset successfully" });
                              queryClient.invalidateQueries({ queryKey: ["/api/admin/dashboard"] });
                              queryClient.invalidateQueries({ queryKey: ["/api/leaderboard"] });
                            } else {
                              toast({ title: "Error", description: "Failed to reset votes", variant: "destructive" });
                            }
                          });
                        }
                      }}
                      variant="destructive"
                    >
                      <i className="fas fa-trash-alt mr-2"></i>
                      Reset All Votes
                    </Button>
                    
                    <Button
                      onClick={() => {
                        const categoryName = prompt("Category name to reset votes for:");
                        if (categoryName && confirm(`Reset votes for category "${categoryName}"?`)) {
                          // First find the category ID
                          const category = (categories as any[])?.find(cat => cat.name.toLowerCase() === categoryName.toLowerCase());
                          if (category) {
                            fetch(`/api/admin/categories/${category.id}/reset-votes`, {
                              method: 'POST',
                              headers: {
                                'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
                              }
                            }).then(response => {
                              if (response.ok) {
                                toast({ title: "Success", description: `Votes reset for ${categoryName}` });
                                queryClient.invalidateQueries({ queryKey: ["/api/admin/dashboard"] });
                              } else {
                                toast({ title: "Error", description: "Failed to reset category votes", variant: "destructive" });
                              }
                            });
                          } else {
                            toast({ title: "Error", description: "Category not found", variant: "destructive" });
                          }
                        }
                      }}
                      className="bg-orange-900/20 text-orange-400 border-orange-400 hover:bg-orange-900/30"
                    >
                      <i className="fas fa-undo mr-2"></i>
                      Reset Category Votes
                    </Button>

                    <Button
                      onClick={() => {
                        if (confirm("Reset voting period to 30 days and reset all votes? This action cannot be undone!")) {
                          // First reset all votes
                          fetch('/api/admin/reset-votes', {
                            method: 'POST',
                            headers: {
                              'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
                            }
                          }).then(response => {
                            if (response.ok) {
                              // Then create new 30-day voting period
                              const startDate = new Date();
                              const endDate = new Date();
                              endDate.setDate(startDate.getDate() + 30);
                              
                              return fetch('/api/admin/voting-cycles', {
                                method: 'POST',
                                headers: {
                                  'Content-Type': 'application/json',
                                  'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
                                },
                                body: JSON.stringify({
                                  name: "30-Day Voting Period",
                                  startDate: startDate.toISOString(),
                                  endDate: endDate.toISOString(),
                                  isActive: true
                                })
                              });
                            } else {
                              throw new Error('Failed to reset votes');
                            }
                          }).then(response => {
                            if (response.ok) {
                              toast({ title: "Success", description: "Voting period reset to 30 days and all votes cleared" });
                              queryClient.invalidateQueries({ queryKey: ["/api/admin/dashboard"] });
                              queryClient.invalidateQueries({ queryKey: ["/api/leaderboard"] });
                            } else {
                              toast({ title: "Error", description: "Failed to create new voting period", variant: "destructive" });
                            }
                          }).catch(error => {
                            toast({ title: "Error", description: "Failed to reset voting period", variant: "destructive" });
                          });
                        }
                      }}
                      className="bg-purple-900/20 text-purple-400 border-purple-400 hover:bg-purple-900/30"
                    >
                      <i className="fas fa-refresh mr-2"></i>
                      Reset Voting Period
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>


        </Tabs>
      </div>
    </div>
  );
}
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { 
  Eye, 
  Users, 
  Vote, 
  Settings, 
  UserCheck, 
  Play, 
  Pause, 
  RefreshCw, 
  Download,
  Trash2,
  Plus,
  Shield,
  Activity,
  BarChart3,
  Calendar,
  AlertCircle,
  CheckCircle,
  UserX,
  Database
} from "lucide-react";

interface UserActivityDetail {
  user: any;
  votingHistory: any[];
  sessions: any[];
  totalVotes: number;
  lastActivity: string;
}

interface SessionDetail {
  session: any;
  votes: any[];
  accountCount: number;
}

export default function EnhancedAdminDashboard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [votingPaused, setVotingPaused] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // Get admin dashboard stats
  const { data: dashboardStats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/admin/dashboard"],
    queryFn: async () => {
      const response = await fetch('/api/admin/dashboard', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('admin_token')}` },
      });
      if (!response.ok) throw new Error('Failed to fetch dashboard stats');
      return response.json();
    },
    refetchInterval: 30000,
  });

  // Get all users for tracking
  const { data: users, isLoading: usersLoading } = useQuery({
    queryKey: ["/api/admin/users"],
    queryFn: async () => {
      const response = await fetch('/api/admin/users', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('admin_token')}` },
      });
      if (!response.ok) throw new Error('Failed to fetch users');
      return response.json();
    },
    refetchInterval: 10000,
  });

  // Get user sessions
  const { data: sessions, isLoading: sessionsLoading } = useQuery({
    queryKey: ["/api/admin/sessions"],
    queryFn: async () => {
      const response = await fetch('/api/admin/sessions', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('admin_token')}` },
      });
      if (!response.ok) throw new Error('Failed to fetch sessions');
      return response.json();
    },
    refetchInterval: 10000,
  });

  // Get voting cycles
  const { data: votingCycles, isLoading: cyclesLoading } = useQuery({
    queryKey: ["/api/admin/voting-cycles"],
    queryFn: async () => {
      const response = await fetch('/api/admin/voting-cycles', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('admin_token')}` },
      });
      if (!response.ok) throw new Error('Failed to fetch voting cycles');
      return response.json();
    },
  });

  // Get voting status
  const { data: votingStatus } = useQuery({
    queryKey: ["/api/voting/status"],
    refetchInterval: 5000,
  });

  // Get user activity details
  const { data: userActivityDetail, isLoading: activityLoading } = useQuery({
    queryKey: ["/api/admin/user-activity-details", selectedUserId],
    queryFn: async () => {
      const response = await fetch(`/api/admin/user-activity-details/${selectedUserId}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('admin_token')}` },
      });
      if (!response.ok) throw new Error('Failed to fetch user activity details');
      return response.json();
    },
    enabled: !!selectedUserId,
  });

  // Get session details
  const { data: sessionDetail } = useQuery({
    queryKey: ["/api/admin/session-details", selectedSessionId],
    queryFn: async () => {
      const response = await fetch(`/api/admin/session-details/${selectedSessionId}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('admin_token')}` },
      });
      if (!response.ok) throw new Error('Failed to fetch session details');
      return response.json();
    },
    enabled: !!selectedSessionId,
  });

  // Pause/Resume voting mutation
  const pauseVotingMutation = useMutation({
    mutationFn: async (paused: boolean) => {
      const response = await fetch('/api/admin/pause-voting', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('admin_token')}`,
        },
        body: JSON.stringify({ paused }),
      });
      if (!response.ok) throw new Error('Failed to update voting status');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/voting/status"] });
      toast({
        title: "Success",
        description: `Voting ${votingPaused ? 'paused' : 'resumed'} successfully`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update voting status",
        variant: "destructive",
      });
    },
  });

  // Reset votes mutation
  const resetVotesMutation = useMutation({
    mutationFn: async (categoryId?: number) => {
      const response = await fetch('/api/admin/reset-votes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('admin_token')}`,
        },
        body: JSON.stringify({ categoryId }),
      });
      if (!response.ok) throw new Error('Failed to reset votes');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/dashboard"] });
      toast({
        title: "Success",
        description: "Votes reset successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to reset votes",
        variant: "destructive",
      });
    },
  });

  // Block session mutation
  const blockSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const response = await fetch(`/api/admin/sessions/${sessionId}/block`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('admin_token')}` },
      });
      if (!response.ok) throw new Error('Failed to block session');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/sessions"] });
      toast({
        title: "Success",
        description: "Session blocked successfully",
      });
    },
  });

  const filteredUsers = users?.filter((user: any) =>
    user.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const filteredSessions = sessions?.filter((session: any) =>
    session.sessionId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    session.ipAddress?.includes(searchTerm)
  ) || [];

  if (statsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Enhanced Admin Dashboard
          </h1>
          <div className="flex items-center space-x-4">
            <Badge variant={(votingStatus as any)?.votingEnabled ? "default" : "destructive"}>
              {(votingStatus as any)?.votingEnabled ? "Voting Active" : "Voting Paused"}
            </Badge>
            <Button
              onClick={() => {
                setVotingPaused(!votingPaused);
                pauseVotingMutation.mutate(!votingPaused);
              }}
              variant={votingPaused ? "default" : "destructive"}
              size="sm"
            >
              {votingPaused ? <Play className="h-4 w-4 mr-2" /> : <Pause className="h-4 w-4 mr-2" />}
              {votingPaused ? "Resume Voting" : "Pause Voting"}
            </Button>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="users">User Activity</TabsTrigger>
            <TabsTrigger value="sessions">Sessions</TabsTrigger>
            <TabsTrigger value="voting">Voting Control</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Votes</CardTitle>
                  <Vote className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{dashboardStats?.totalVotes || 0}</div>
                  <p className="text-xs text-muted-foreground">Across all categories</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Users</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{dashboardStats?.totalParticipants || 0}</div>
                  <p className="text-xs text-muted-foreground">Unique participants</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Vendors</CardTitle>
                  <Database className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{dashboardStats?.totalVendors || 0}</div>
                  <p className="text-xs text-muted-foreground">Total vendors</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Blocked Sessions</CardTitle>
                  <UserX className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{dashboardStats?.blockedSessions || 0}</div>
                  <p className="text-xs text-muted-foreground">Security measures</p>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Voting Activity</CardTitle>
                <CardDescription>Latest votes cast in the system</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {dashboardStats?.recentVotes?.slice(0, 10).map((vote: any) => (
                    <div key={vote.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div>
                        <p className="font-medium">Vote #{vote.id}</p>
                        <p className="text-sm text-muted-foreground">
                          Category: {vote.categoryId} | Vendor: {vote.vendorId}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm">{new Date(vote.createdAt).toLocaleString()}</p>
                        <Badge variant="outline">{vote.ipAddress}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Enhanced User Activity Tab */}
          <TabsContent value="users" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>User Activity Monitor</CardTitle>
                <CardDescription>Track user behavior and voting patterns</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mb-4">
                  <Input
                    placeholder="Search users by username or email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="max-w-sm"
                  />
                </div>
                
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Last Activity</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((user: any) => (
                      <TableRow key={user.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{user.username}</p>
                            {user.email && (
                              <p className="text-sm text-muted-foreground">{user.email}</p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={user.type === 'admin' ? 'default' : 'outline'}>
                            {user.type}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={user.isActive ? 'default' : 'destructive'}>
                            {user.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : 'Never'}
                        </TableCell>
                        <TableCell>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedUserId(user.id)}
                              >
                                <Eye className="h-4 w-4 mr-2" />
                                Details
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl">
                              <DialogHeader>
                                <DialogTitle>User Activity Details: {user.username}</DialogTitle>
                              </DialogHeader>
                              {userActivityDetail && (
                                <div className="space-y-4">
                                  <div className="grid grid-cols-2 gap-4">
                                    <Card>
                                      <CardHeader>
                                        <CardTitle className="text-lg">Voting Summary</CardTitle>
                                      </CardHeader>
                                      <CardContent>
                                        <p>Total Votes: {userActivityDetail.totalVotes}</p>
                                        <p>Sessions: {userActivityDetail.sessions?.length || 0}</p>
                                        <p>Last Activity: {userActivityDetail.lastActivity ? new Date(userActivityDetail.lastActivity).toLocaleString() : 'None'}</p>
                                      </CardContent>
                                    </Card>
                                    <Card>
                                      <CardHeader>
                                        <CardTitle className="text-lg">Recent Votes</CardTitle>
                                      </CardHeader>
                                      <CardContent>
                                        <div className="space-y-2 max-h-40 overflow-y-auto">
                                          {userActivityDetail.votingHistory?.slice(0, 5).map((vote: any) => (
                                            <div key={vote.id} className="text-sm">
                                              Category {vote.categoryId} → Vendor {vote.vendorId}
                                              <br />
                                              <span className="text-muted-foreground">
                                                {new Date(vote.createdAt).toLocaleString()}
                                              </span>
                                            </div>
                                          ))}
                                        </div>
                                      </CardContent>
                                    </Card>
                                  </div>
                                </div>
                              )}
                            </DialogContent>
                          </Dialog>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Sessions Tab */}
          <TabsContent value="sessions" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Session Management</CardTitle>
                <CardDescription>Monitor and manage user sessions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mb-4">
                  <Input
                    placeholder="Search sessions by ID or IP address..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="max-w-sm"
                  />
                </div>
                
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Session ID</TableHead>
                      <TableHead>IP Address</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredSessions.map((session: any) => (
                      <TableRow key={session.sessionId}>
                        <TableCell className="font-mono text-sm">
                          {session.sessionId.slice(0, 16)}...
                        </TableCell>
                        <TableCell>{session.ipAddress}</TableCell>
                        <TableCell>
                          {session.userId ? `User ${session.userId}` : 'Anonymous'}
                        </TableCell>
                        <TableCell>
                          <Badge variant={session.isBlocked ? 'destructive' : 'default'}>
                            {session.isBlocked ? 'Blocked' : 'Active'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {new Date(session.createdAt).toLocaleString()}
                        </TableCell>
                        <TableCell className="space-x-2">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedSessionId(session.sessionId)}
                              >
                                <Eye className="h-4 w-4 mr-2" />
                                Details
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Session Details</DialogTitle>
                              </DialogHeader>
                              {sessionDetail && (
                                <div className="space-y-4">
                                  <div>
                                    <Label>Session ID</Label>
                                    <p className="font-mono text-sm">{sessionDetail.session.sessionId}</p>
                                  </div>
                                  <div>
                                    <Label>IP Address</Label>
                                    <p>{sessionDetail.session.ipAddress}</p>
                                  </div>
                                  <div>
                                    <Label>Accounts from this IP</Label>
                                    <p>{sessionDetail.accountCount}</p>
                                  </div>
                                  <div>
                                    <Label>Votes Cast</Label>
                                    <p>{sessionDetail.votes.length}</p>
                                  </div>
                                </div>
                              )}
                            </DialogContent>
                          </Dialog>
                          
                          {!session.isBlocked && (
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => blockSessionMutation.mutate(session.sessionId)}
                            >
                              <UserX className="h-4 w-4 mr-2" />
                              Block
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Voting Control Tab */}
          <TabsContent value="voting" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Voting Controls</CardTitle>
                  <CardDescription>Manage voting periods and reset data</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="voting-status">Voting Status</Label>
                    <Switch
                      id="voting-status"
                      checked={!votingPaused}
                      onCheckedChange={(checked) => {
                        setVotingPaused(!checked);
                        pauseVotingMutation.mutate(!checked);
                      }}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Button
                      variant="destructive"
                      onClick={() => resetVotesMutation.mutate(undefined)}
                      className="w-full"
                    >
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Reset All Votes
                    </Button>
                    
                    <Button variant="outline" className="w-full">
                      <Download className="h-4 w-4 mr-2" />
                      Export Vote Data
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Voting Cycles</CardTitle>
                  <CardDescription>Manage voting periods</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {votingCycles?.map((cycle: any) => (
                      <div key={cycle.id} className="p-3 border rounded-lg">
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="font-medium">{cycle.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {new Date(cycle.startDate).toLocaleDateString()} - {new Date(cycle.endDate).toLocaleDateString()}
                            </p>
                          </div>
                          <Badge variant={cycle.isActive ? 'default' : 'outline'}>
                            {cycle.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>
                      </div>
                    ))}
                    
                    <Button variant="outline" className="w-full">
                      <Plus className="h-4 w-4 mr-2" />
                      Create New Cycle
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Voting Analytics</CardTitle>
                <CardDescription>Detailed insights into voting patterns</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="text-center">
                    <p className="text-2xl font-bold">{dashboardStats?.totalVotes || 0}</p>
                    <p className="text-sm text-muted-foreground">Total Votes</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold">{dashboardStats?.totalParticipants || 0}</p>
                    <p className="text-sm text-muted-foreground">Participants</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold">
                      {dashboardStats?.totalVotes && dashboardStats?.totalCategories 
                        ? Math.round((dashboardStats.totalVotes / (dashboardStats.totalParticipants * dashboardStats.totalCategories)) * 100)
                        : 0}%
                    </p>
                    <p className="text-sm text-muted-foreground">Completion Rate</p>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <h4 className="font-medium">Participation by Category</h4>
                  {/* Category participation would be rendered here with charts */}
                  <p className="text-muted-foreground">Category analytics will be displayed here</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>System Settings</CardTitle>
                <CardDescription>Configure platform behavior</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="max-votes">Max Votes per User</Label>
                    <Input id="max-votes" type="number" defaultValue="6" />
                  </div>
                  <div>
                    <Label htmlFor="vote-cooldown">Vote Cooldown (minutes)</Label>
                    <Input id="vote-cooldown" type="number" defaultValue="0" />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="announcement">System Announcement</Label>
                  <Textarea 
                    id="announcement" 
                    placeholder="Enter system-wide announcement..."
                    rows={3}
                  />
                </div>
                
                <Button>
                  <Settings className="h-4 w-4 mr-2" />
                  Save Settings
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
import { useQuery } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface UserActivityTableProps {
  onUserSelect?: (userId: number) => void;
}

export default function EnhancedUserActivityTable({ onUserSelect }: UserActivityTableProps) {
  // Query user sessions directly instead of user tracking
  const { data: userSessions = [], isLoading } = useQuery({
    queryKey: ['/api/admin/user-sessions'],
    refetchInterval: 5000,
  });

  const { data: users = [] } = useQuery({
    queryKey: ['/api/admin/users'],
    refetchInterval: 10000,
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>User Activity Monitor</CardTitle>
          <CardDescription>Real-time user session tracking</CardDescription>
        </CardHeader>
        <CardContent>
          <p>Loading user activity...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>User Activity Monitor</CardTitle>
        <CardDescription>Real-time user session tracking with enhanced details</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Session ID</TableHead>
              <TableHead>User</TableHead>
              <TableHead>IP Address</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Last Activity</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(userSessions as any[]).map((session: any) => (
              <TableRow key={session.id || session.sessionId}>
                <TableCell className="font-mono text-xs">
                  {session.sessionId ? session.sessionId.substring(0, 8) + '...' : 'N/A'}
                </TableCell>
                <TableCell>
                  {session.userId ? (
                    session.username || (users as any[]).find((u: any) => u.id === session.userId)?.username || 'Unknown User'
                  ) : (
                    'Anonymous'
                  )}
                </TableCell>
                <TableCell>{session.ipAddress || 'N/A'}</TableCell>
                <TableCell>
                  <Badge variant={session.isBlocked ? "destructive" : "default"}>
                    {session.isBlocked ? 'Blocked' : 'Active'}
                  </Badge>
                </TableCell>
                <TableCell>
                  {session.lastActivityAt ? new Date(session.lastActivityAt).toLocaleString() : 'N/A'}
                </TableCell>
                <TableCell>
                  {session.userId && onUserSelect && (
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => onUserSelect(session.userId)}
                    >
                      View Details
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
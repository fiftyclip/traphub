import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface Admin2FAProps {
  onVerified: () => void;
  username?: string;
}

export default function Admin2FA({ onVerified, username }: Admin2FAProps) {
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const { toast } = useToast();

  const verify2FAMutation = useMutation({
    mutationFn: async (code: string) => {
      const response = await fetch("/api/admin/verify-2fa", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem('admin_token')}`,
        },
        body: JSON.stringify({ code, username }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || "2FA verification failed");
      }
      
      return data;
    },
    onSuccess: () => {
      toast({
        title: "2FA Verified",
        description: "Access granted to admin panel.",
      });
      onVerified();
    },
    onError: (error: any) => {
      toast({
        title: "2FA Failed",
        description: error.message || "Invalid 2FA code",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!twoFactorCode) {
      toast({
        title: "Error",
        description: "Please enter the 2FA code",
        variant: "destructive",
      });
      return;
    }

    verify2FAMutation.mutate(twoFactorCode);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-card border-border">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-card-foreground">
            Two-Factor Authentication
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Enter the 2FA code to access the admin panel
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="twoFactorCode" className="text-card-foreground">
                2FA Code
              </Label>
              <Input
                id="twoFactorCode"
                type="password"
                value={twoFactorCode}
                onChange={(e) => setTwoFactorCode(e.target.value)}
                placeholder="Enter 2FA code"
                className="bg-input border-border text-card-foreground"
                required
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Button
                type="submit"
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                disabled={verify2FAMutation.isPending}
              >
                {verify2FAMutation.isPending ? "Verifying..." : "Verify 2FA"}
              </Button>
              
              <Button
                type="button"
                onClick={() => {
                  localStorage.removeItem('admin_token');
                  window.location.href = '/login';
                }}
                variant="outline"
                className="w-full border-border text-card-foreground hover:bg-muted"
                disabled={verify2FAMutation.isPending}
              >
                Back to Login
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
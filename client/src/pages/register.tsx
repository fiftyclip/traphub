import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";

export default function Register() {
  const [, setLocation] = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const { toast } = useToast();

  // Fetch captcha
  const { data: captchaData, refetch: refreshCaptcha } = useQuery<{question: string, token: string}>({
    queryKey: ["/api/captcha"],
    refetchOnWindowFocus: false,
  });

  const registerMutation = useMutation({
    mutationFn: async (data: { username: string; password: string; confirmPassword: string; captchaAnswer: string; captchaToken: string }) => {
      const response = await apiRequest("POST", "/api/register", data);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Account Created!",
        description: "Your account has been created successfully. You can now log in.",
      });
      setLocation("/login");
    },
    onError: (error: any) => {
      toast({
        title: "Registration Failed",
        description: error.message || "Failed to create account",
        variant: "destructive",
      });
      refreshCaptcha();
      setCaptchaAnswer("");
    },
  });

  const validatePassword = (password: string) => {
    const requirements = {
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /\d/.test(password),
      special: /[@$!%*?&]/.test(password)
    };
    
    return requirements;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!username || !password || !confirmPassword || !captchaAnswer) {
      toast({
        title: "Error",
        description: "Please fill in all fields",
        variant: "destructive",
      });
      return;
    }

    if (password !== confirmPassword) {
      toast({
        title: "Error",
        description: "Passwords do not match",
        variant: "destructive",
      });
      return;
    }

    const passwordCheck = validatePassword(password);
    if (!Object.values(passwordCheck).every(Boolean)) {
      toast({
        title: "Weak Password",
        description: "Password must contain at least 8 characters with 1 uppercase, 1 lowercase, 1 number, and 1 special character",
        variant: "destructive",
      });
      return;
    }

    if (!captchaData?.token) {
      toast({
        title: "Error", 
        description: "Please refresh the captcha",
        variant: "destructive",
      });
      return;
    }

    registerMutation.mutate({
      username,
      password,
      confirmPassword,
      captchaAnswer,
      captchaToken: captchaData.token,
    });
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-card border-border">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-card-foreground">Create Account</CardTitle>
          <CardDescription className="text-muted-foreground">
            Join the Community Choice Awards
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username" className="text-card-foreground">Username</Label>
              <Input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                className="bg-input border-border text-card-foreground"
                required
                minLength={3}
                maxLength={20}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-card-foreground">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="bg-input border-border text-card-foreground"
                required
                minLength={8}
              />
              {password && (
                <div className="space-y-1 text-xs">
                  <p className="text-muted-foreground font-medium">Password Requirements:</p>
                  <div className="grid grid-cols-2 gap-1">
                    <div className={`flex items-center ${validatePassword(password).length ? 'text-green-600' : 'text-red-500'}`}>
                      <i className={`fas fa-${validatePassword(password).length ? 'check' : 'times'} mr-1`}></i>
                      8+ characters
                    </div>
                    <div className={`flex items-center ${validatePassword(password).uppercase ? 'text-green-600' : 'text-red-500'}`}>
                      <i className={`fas fa-${validatePassword(password).uppercase ? 'check' : 'times'} mr-1`}></i>
                      Uppercase letter
                    </div>
                    <div className={`flex items-center ${validatePassword(password).lowercase ? 'text-green-600' : 'text-red-500'}`}>
                      <i className={`fas fa-${validatePassword(password).lowercase ? 'check' : 'times'} mr-1`}></i>
                      Lowercase letter
                    </div>
                    <div className={`flex items-center ${validatePassword(password).number ? 'text-green-600' : 'text-red-500'}`}>
                      <i className={`fas fa-${validatePassword(password).number ? 'check' : 'times'} mr-1`}></i>
                      Number
                    </div>
                    <div className={`flex items-center ${validatePassword(password).special ? 'text-green-600' : 'text-red-500'}`}>
                      <i className={`fas fa-${validatePassword(password).special ? 'check' : 'times'} mr-1`}></i>
                      Special character
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-card-foreground">Confirm Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm your password"
                className="bg-input border-border text-card-foreground"
                required
                minLength={8}
              />
              {confirmPassword && (
                <div className={`text-xs flex items-center ${password === confirmPassword ? 'text-green-600' : 'text-red-500'}`}>
                  <i className={`fas fa-${password === confirmPassword ? 'check' : 'times'} mr-1`}></i>
                  {password === confirmPassword ? 'Passwords match' : 'Passwords do not match'}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="captcha" className="text-card-foreground">Security Check</Label>
              <div className="flex items-center space-x-2">
                <div className="bg-muted p-3 rounded border border-border text-center flex-1">
                  <p className="text-card-foreground font-medium">
                    {captchaData?.question || "Loading..."}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => refreshCaptcha()}
                  className="border-border text-card-foreground hover:bg-muted"
                >
                  <i className="fas fa-refresh"></i>
                </Button>
              </div>
              <Input
                id="captcha"
                type="number"
                value={captchaAnswer}
                onChange={(e) => setCaptchaAnswer(e.target.value)}
                placeholder="Enter the answer"
                className="bg-input border-border text-card-foreground"
                required
              />
            </div>

            <Button
              type="submit"
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
              disabled={registerMutation.isPending}
            >
              {registerMutation.isPending ? "Creating Account..." : "Create Account"}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-muted-foreground text-sm">
              Already have an account?{" "}
              <button
                onClick={() => setLocation("/login")}
                className="text-primary hover:underline"
              >
                Sign in here
              </button>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
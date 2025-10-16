import { useState, useEffect } from "react";
import { apiRequest } from "@/lib/queryClient";

interface AdminUser {
  id: number;
  username: string;
  email: string;
  role: string;
}

interface AuthState {
  user: AdminUser | null;
  token: string | null;
  isLoading: boolean;
}

export function useAuth() {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    token: localStorage.getItem('admin_token'),
    isLoading: true,
  });

  useEffect(() => {
    // Validate existing token on mount
    const token = localStorage.getItem('admin_token');
    if (token) {
      validateToken(token);
    } else {
      setAuthState(prev => ({ ...prev, isLoading: false }));
    }
  }, []);

  const validateToken = async (token: string) => {
    try {
      const response = await fetch('/api/admin/dashboard', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        // Token is valid, keep user logged in
        setAuthState(prev => ({ ...prev, isLoading: false }));
      } else {
        // Token is invalid, log out
        logout();
      }
    } catch (error) {
      logout();
    }
  };

  const login = async (username: string, password: string) => {
    try {
      const response = await apiRequest('POST', '/api/login', {
        username,
        password,
      });
      const data = await response.json();
      
      if (response.ok) {
        const tokenKey = data.user.type === 'admin' ? 'admin_token' : 'user_token';
        localStorage.setItem(tokenKey, data.token);
        setAuthState({
          user: data.user,
          token: data.token,
          isLoading: false,
        });
        return { success: true, userType: data.user.type };
      } else {
        return { success: false, error: data.message };
      }
    } catch (error) {
      return { success: false, error: 'Login failed' };
    }
  };

  const logout = () => {
    localStorage.removeItem('admin_token');
    setAuthState({
      user: null,
      token: null,
      isLoading: false,
    });
  };

  return {
    ...authState,
    login,
    logout,
    isAuthenticated: !!authState.token,
  };
}
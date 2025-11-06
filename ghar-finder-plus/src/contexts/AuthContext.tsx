import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, User, AuthResponse } from '@/services/api';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  userRole: string | null;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: any }>;
  signUp: (
    email: string,
    password: string,
    confirmPassword: string,
    fullName: string,
    role: string,
    phone?: string
  ) => Promise<{ error?: any; message?: string }>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    // Check if user is already logged in
    const token = localStorage.getItem('auth_token');
    if (token) {
      loadUserData();
    } else {
      setIsLoading(false);
    }
  }, []);

  const loadUserData = async () => {
    try {
      const userData = await api.auth.getCurrentUser();
      setUser(userData);
      
      // Set user role from the first role in the array
      const normalizeRole = (role?: string | null): string | null => {
        if (!role) return null;
        const r = role.trim();
        const lower = r.toLowerCase();
        if (lower === 'admin') return 'Admin';
        if (lower === 'superadmin') return 'Admin';
        if (lower === 'tenant') return 'Tenant';
        if (lower === 'landlord' || lower === 'owner') return 'Landlord';
        if (lower === 'agent') return 'Agent';
        return r.charAt(0).toUpperCase() + r.slice(1).toLowerCase();
      };

      const primaryRoleNorm = normalizeRole(userData.roles?.[0] || null);
      setUserRole(primaryRoleNorm);
      setIsAdmin(primaryRoleNorm === 'Admin');
    } catch (error) {
      console.error('Failed to load user data:', error);
      // Clear invalid token
      localStorage.removeItem('auth_token');
      setUser(null);
      setUserRole(null);
      setIsAdmin(false);
    } finally {
      setIsLoading(false);
    }
  };

  const signIn = async (email: string, password: string): Promise<{ error?: any }> => {
    try {
      setIsLoading(true);
      const response: AuthResponse = await api.auth.login(email, password);
      
      if (response.success && response.token && response.user) {
        // Store token in localStorage
        localStorage.setItem('auth_token', response.token);
        
        // Set user data
        setUser(response.user);
        const normalizeRole = (role?: string | null): string | null => {
          if (!role) return null;
          const r = role.trim();
          const lower = r.toLowerCase();
          if (lower === 'admin') return 'Admin';
          if (lower === 'superadmin') return 'Admin';
          if (lower === 'tenant') return 'Tenant';
          if (lower === 'landlord' || lower === 'owner') return 'Landlord';
          if (lower === 'agent') return 'Agent';
          return r.charAt(0).toUpperCase() + r.slice(1).toLowerCase();
        };
        const primaryRoleNorm = normalizeRole(response.user.roles?.[0] || null);
        setUserRole(primaryRoleNorm);
        setIsAdmin(primaryRoleNorm === 'Admin');
        
        return {};
      } else {
        return { error: response.errorMessage || 'Login failed' };
      }
    } catch (error: any) {
      console.error('Sign in error:', error);
      return { error: error.message || 'An unexpected error occurred' };
    } finally {
      setIsLoading(false);
    }
  };

  const signUp = async (
    email: string,
    password: string,
    confirmPassword: string,
    fullName: string,
    role: string,
    phone?: string
  ): Promise<{ error?: any; message?: string }> => {
    try {
      setIsLoading(true);
      const response: AuthResponse = await api.auth.register(fullName, email, password, confirmPassword, role, phone);
      
      if (response.success && response.token && response.user) {
        // Store token in localStorage
        localStorage.setItem('auth_token', response.token);
        
        // Set user data
        setUser(response.user);
        const normalizeRole = (role?: string | null): string | null => {
          if (!role) return null;
          const r = role.trim();
          const lower = r.toLowerCase();
          if (lower === 'admin') return 'Admin';
          if (lower === 'superadmin') return 'Admin';
          if (lower === 'tenant') return 'Tenant';
          if (lower === 'landlord' || lower === 'owner') return 'Landlord';
          if (lower === 'agent') return 'Agent';
          return r.charAt(0).toUpperCase() + r.slice(1).toLowerCase();
        };
        const primaryRoleNorm = normalizeRole(response.user.roles?.[0] || null);
        setUserRole(primaryRoleNorm);
        setIsAdmin(primaryRoleNorm === 'Admin');
        
        return {};
      } else if (response.success && !response.token) {
        // Registration succeeded but email verification is required (no token provided)
        // Do not set user; return success message for UI toast
        return { message: response.errorMessage };
      } else {
        return { error: response.errorMessage || 'Registration failed' };
      }
    } catch (error: any) {
      console.error('Sign up error:', error);
      return { error: error.message || 'An unexpected error occurred' };
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = async (): Promise<void> => {
    try {
      // Remove token from localStorage
      localStorage.removeItem('auth_token');
      
      // Clear user data
      setUser(null);
      setUserRole(null);
      setIsAdmin(false);
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    userRole,
    isAdmin,
    signIn,
    signUp,
    signOut,
    refreshUser: loadUserData,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
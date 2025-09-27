import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase, signIn, signUp, signOut, getCurrentUser, getOperators } from '../api/supabase';
import { User as AppUser } from '../types';

interface AuthContextType {
  user: (User & { profile?: AppUser }) | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ data: any; error: any }>;
  signUp: (
    email: string, 
    password: string, 
    role: 'passenger' | 'driver' | 'operator' | 'admin',
    fullName?: string,
    phone?: string,
    operatorId?: string
  ) => Promise<{ data: any; error: any }>;
  signOut: () => Promise<{ error: any }>;
  getOperators: () => Promise<{ data: any; error: any }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const useAuthState = () => {
  const [user, setUser] = useState<(User & { profile?: AppUser }) | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get initial session
    const getInitialSession = async () => {
      try {
        const { user, error } = await getCurrentUser();
        if (error) {
          console.error('Error getting current user:', error);
        }
        setUser(user);
      } catch (error) {
        console.error('Error in getInitialSession:', error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    getInitialSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event, session?.user?.email);
        
        if (session?.user) {
          // User is authenticated, get their profile
          try {
            const { user: userWithProfile, error } = await getCurrentUser();
            setUser(userWithProfile);
          } catch (error) {
            console.error('Error getting user profile on auth change:', error);
            setUser(session.user);
          }
        } else {
          // User is not authenticated
          setUser(null);
        }
        setLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const handleSignIn = async (email: string, password: string) => {
    setLoading(true);
    try {
      const result = await signIn(email, password);
      return result;
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (
    email: string, 
    password: string, 
    role: 'passenger' | 'driver' | 'operator' | 'admin',
    fullName?: string,
    phone?: string,
    operatorId?: string
  ) => {
    setLoading(true);
    try {
      const result = await signUp(email, password, role, fullName, phone, operatorId);
      return result;
    } finally {
      setLoading(false);
    }
  };

  const handleGetOperators = async () => {
    try {
      const result = await getOperators();
      return result;
    } catch (error) {
      return { data: null, error };
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    try {
      const result = await signOut();
      return result;
    } finally {
      setLoading(false);
    }
  };

  return {
    user,
    loading,
    signIn: handleSignIn,
    signUp: handleSignUp,
    signOut: handleSignOut,
    getOperators: handleGetOperators,
  };
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const auth = useAuthState();

  return (
    <AuthContext.Provider value={auth}>
      {children}
    </AuthContext.Provider>
  );
};

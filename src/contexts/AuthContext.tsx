import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '@/types';
import {
  registerUser,
  loginUser,
  saveSession,
  clearSession,
  getSessionUser,
  seedDemoData,
  RegisterData,
} from '@/lib/db';

interface AuthContextType {
  currentUser: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: RegisterData) => Promise<User>;
  logout: () => void;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore session + seed demo data on mount
  useEffect(() => {
    const init = async () => {
      await seedDemoData();
      // getSessionUser is now async (fetch to backend)
      const user = await getSessionUser();
      if (user) setCurrentUser(user);
      setIsLoading(false);
    };
    init();
  }, []);

  const login = async (email: string, password: string): Promise<User> => {
    const user = await loginUser(email, password);
    setCurrentUser(user);
    saveSession(user.id);
    return user;
  };

  const register = async (data: RegisterData): Promise<User> => {
    const user = await registerUser(data);
    setCurrentUser(user);
    saveSession(user.id);
    return user;
  };

  const logout = () => {
    setCurrentUser(null);
    clearSession();
  };

  const updateUser = (user: User) => {
    setCurrentUser(user);
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAuthenticated: !!currentUser,
        isLoading,
        login,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

import React, { createContext, useState, useEffect, type ReactNode, useCallback } from 'react';
import type {
  User,
  LoginPayload,
  RegisterPayload,
  VerifyOtpPayload,
  UpdateProfilePayload,
  ApiResponse,
} from '../types/auth.types';
import { authService } from '../services/auth.service';
import { connectSocket, disconnectSocket } from '../services/socket.service';
import { getApiErrorMessage } from '../utils/apiError';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginPayload) => Promise<ApiResponse<User>>;
  register: (data: RegisterPayload) => Promise<ApiResponse<{ email: string }>>;
  verifyOtp: (data: VerifyOtpPayload) => Promise<ApiResponse<User>>;
  resendOtp: (email: string) => Promise<ApiResponse>;
  logout: () => Promise<void>;
  updateProfile: (data: UpdateProfilePayload) => Promise<ApiResponse<User>>;
  checkAuth: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Initial authentication check on app render
  const checkAuth = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await authService.getMe();
      if (res.success && res.user) {
        setUser(res.user);

        // if user already logged in, connect the socket with the token from localStorage
        const token = localStorage.getItem('token');
        if (token) {
          connectSocket(token);
        }
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 1. Login Handler
  const login = async (credentials: LoginPayload) => {
    try {
      const res = await authService.login(credentials);
      if (res.success && res.user) {
        setUser(res.user);

        // save token to localStorage and connect socket after successful login
        if (res.token) {
          localStorage.setItem('token', res.token);
          connectSocket(res.token);
        }
      }
      return res;
    } catch (err: unknown) {
      return {
        success: false,
        message: getApiErrorMessage(err, 'Login failed'),
      };
    }
  };

  // 2. Register Handler
  const register = async (data: RegisterPayload) => {
    try {
      return await authService.register(data);
    } catch (err: unknown) {
      return {
        success: false,
        message: getApiErrorMessage(err, 'Registration failed'),
      };
    }
  };

  // 3. Verify OTP Handler
  const verifyOtp = async (data: VerifyOtpPayload) => {
    try {
      const res = await authService.verifyOtp(data);
      if (res.success && res.user) {
        setUser(res.user);

        // After OTP verification, treat it like a login and connect the socket with the token
        if (res.token) {
          localStorage.setItem('token', res.token);
          connectSocket(res.token);
        }
      }
      return res;
    } catch (err: unknown) {
      return {
        success: false,
        message: getApiErrorMessage(err, 'Verification failed'),
      };
    }
  };

  // 4. Resend OTP Handler
  const resendOtp = async (email: string) => {
    try {
      return await authService.resendOtp(email);
    } catch (err: unknown) {
      return {
        success: false,
        message: getApiErrorMessage(err, 'Resending OTP failed'),
      };
    }
  };

  // 5. Update Profile Handler
  const updateProfile = async (data: UpdateProfilePayload) => {
    try {
      const res = await authService.updateProfile(data);
      if (res.success && res.user) {
        setUser(res.user);
      }
      return res;
    } catch (err: unknown) {
      return {
        success: false,
        message: getApiErrorMessage(err, 'Profile update failed'),
      };
    }
  };

  // 6. Logout Handler
  const logout = async () => {
    try {
      await authService.logout();
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setUser(null);
      localStorage.removeItem('token'); // clear token from localStorage
      disconnectSocket(); // Socket disconnect after logout
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    checkAuth();
  }, [checkAuth]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        verifyOtp,
        resendOtp,
        logout,
        updateProfile,
        checkAuth,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

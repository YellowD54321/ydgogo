import { createContext } from 'react';
import { UserInfo } from '@/types/apis/authApi.types';

export interface AuthContextType {
  user: UserInfo | null;
  token: string | null;
  isAuthenticated: boolean;
  /** 上一次登入因 token 過期或失效被自動登出，重新登入後清除 */
  sessionExpired: boolean;
  login: (token: string, user: UserInfo) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | null>(null);

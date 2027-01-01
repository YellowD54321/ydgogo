import { StrictMode, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { ThemeProvider } from '@mui/material/styles';
import { AuthProvider } from '@/contexts/AuthProvider';
import { useAuth } from '@/hooks/useAuth';
import { router } from '@/router';
import { theme } from '@/theme';
import { isUnauthorizedError } from '@/services/api/common/apiClient';
import '@/index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 401 代表登入已失效，重試也不會成功，直接交給登出流程
      retry: (failureCount, error) =>
        !isUnauthorizedError(error) && failureCount < 3,
    },
  },
});

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

function InnerApp() {
  const auth = useAuth();
  const wasAuthenticated = useRef(auth.isAuthenticated);

  // 登入狀態改變（例如 token 過期被登出）時重跑路由守衛，
  // 讓停在受保護頁面的使用者被導回 /login
  useEffect(() => {
    if (wasAuthenticated.current === auth.isAuthenticated) return;
    wasAuthenticated.current = auth.isAuthenticated;
    router.invalidate();
  }, [auth.isAuthenticated]);

  return <RouterProvider router={router} context={{ auth }} />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <GoogleOAuthProvider clientId={googleClientId}>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <InnerApp />
          </AuthProvider>
        </QueryClientProvider>
      </GoogleOAuthProvider>
    </ThemeProvider>
  </StrictMode>,
);

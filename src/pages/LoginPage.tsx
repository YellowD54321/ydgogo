import { GoogleLogin, CredentialResponse } from '@react-oauth/google';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { Alert, CircularProgress } from '@mui/material';
import { googleLoginOrRegister } from '@/services/api/authApi';
import { useAuth } from '@/hooks/useAuth';

export default function LoginPage() {
  const auth = useAuth();
  const router = useRouter();

  const loginMutation = useMutation({
    mutationFn: googleLoginOrRegister,
    onSuccess: (data) => {
      auth.login(data.token, data.user);
      router.navigate({ to: '/' });
    },
  });

  const handleGoogleSuccess = (response: CredentialResponse) => {
    if (response.credential) {
      loginMutation.mutate(response.credential);
    }
  };

  // min-h-full fills the <main> area under the header. min-h-screen would add
  // the header's height on top and make <main> scroll.
  return (
    <div className='flex flex-col gap-6 justify-center items-center min-h-full'>
      <h1 className='text-3xl font-bold'>Go Garret</h1>

      {auth.sessionExpired && !loginMutation.isPending && (
        <Alert severity='warning' className='max-w-xs'>
          Your session has expired. Please sign in again. Games not yet synced
          on this device are kept.
        </Alert>
      )}

      {loginMutation.isPending && <CircularProgress size={24} />}

      {loginMutation.isError && (
        <Alert severity='error' className='max-w-xs'>
          Sign-in failed. Please try again later.
        </Alert>
      )}

      {!loginMutation.isPending && (
        <GoogleLogin
          onSuccess={handleGoogleSuccess}
          onError={() => loginMutation.reset()}
        />
      )}
    </div>
  );
}

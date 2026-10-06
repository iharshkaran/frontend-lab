import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from "../hooks/useAuth";
import { connectSocket } from '../services/socket.service';

export const AuthSuccess = () => {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const handledCallback = useRef(false);


  useEffect(() => {
    if (handledCallback.current) return;
    handledCallback.current = true;

    const callbackParams = new URLSearchParams(window.location.hash.slice(1));
    const token = callbackParams.get('token');
    const userPayload = callbackParams.get('user');

    if (callbackParams.has('token') || callbackParams.has('user')) {
      window.history.replaceState(null, '', window.location.pathname);
    }

    if (token && userPayload) {
      try {
        const userData = JSON.parse(userPayload); // decodeURIComponent hata diya

        localStorage.setItem('token', token);

        connectSocket(token); // Connect to the socket with the new token

        if (setUser) {
          setUser(userData);
        }

        setTimeout(() => {
          window.location.href = '/';
        }, 100);

      } catch (err) {
        console.error('Failed to parse Google user payload:', err);
        navigate('/login?error=google_failed', { replace: true });
      }
    } else {
      navigate('/login', { replace: true });
    }
  }, [navigate, setUser]);

  return (
    <div className="min-h-screen w-full bg-zinc-950 text-white flex flex-col items-center justify-center gap-3">
      <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-xs text-zinc-400 font-medium">Logging in with Google...</p>
    </div>
  );
};

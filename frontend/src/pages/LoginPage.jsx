import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, CheckCircle2, Sparkles, AlertCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { useTheme } from '../hooks/useTheme.js';
import { LoadingState } from '../components/shared/LoadingState.jsx';
import { ThemeToggle } from '../components/shared/ThemeToggle.jsx';

export function LoginPage() {
  const { isAuthenticated, isLoading, signInWithGoogleToken } = useAuth();
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const googleButtonRef = useRef(null);
  const [authError, setAuthError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const from = location.state?.from?.pathname || '/dashboard';

  useEffect(() => {
    if (!clientId || isAuthenticated || isLoading) return;

    let cancelled = false;
    let pollTimer = null;

    function initGoogleButton() {
      if (cancelled || !window.google?.accounts?.id || !googleButtonRef.current) {
        return false;
      }

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          if (!response?.credential) {
            setAuthError('Google did not return a valid credential token.');
            return;
          }
          setAuthError('');
          setIsSubmitting(true);
          try {
            await signInWithGoogleToken(response.credential);
            navigate(from, { replace: true });
          } catch (err) {
            setAuthError(err.message || 'Google sign-in failed. Please try again.');
          } finally {
            setIsSubmitting(false);
          }
        },
      });

      googleButtonRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        theme: isDark ? 'filled_black' : 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        width: 320,
      });
      return true;
    }

    if (!initGoogleButton()) {
      pollTimer = setInterval(() => {
        if (initGoogleButton()) {
          clearInterval(pollTimer);
        }
      }, 250);
    }

    return () => {
      cancelled = true;
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [clientId, isAuthenticated, isLoading, isDark, signInWithGoogleToken, navigate, from]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
        <div className="w-full max-w-sm">
          <LoadingState message="Checking authentication status..." />
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  return (
    <div className="relative flex min-h-screen flex-col justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-50 via-slate-50 to-slate-100 px-4 py-12 transition-colors sm:px-6 lg:px-8 dark:from-blue-950/35 dark:via-slate-950 dark:to-slate-950">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>

      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/25">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Sign in to VendorFlow
          </h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            AI-powered procurement compliance and vendor onboarding workspace
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-8 shadow-xl shadow-slate-200/50 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95 dark:shadow-none">
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Procurement Team Access
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Sign in with your Google account to manage your private vendor onboarding records,
              supporting documents, and workflow audit trails.
            </p>

            {!clientId ? (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">VITE_GOOGLE_CLIENT_ID is not configured</p>
                  <p className="mt-0.5">
                    Add your Google Web OAuth Client ID to <code>frontend/.env</code> and restart
                    the frontend dev server.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center pt-2">
                <div ref={googleButtonRef} className="min-h-[44px]" />
                {isSubmitting ? (
                  <p className="mt-3 text-xs font-medium text-blue-600 dark:text-blue-400">
                    Verifying Google credentials...
                  </p>
                ) : null}
              </div>
            )}

            {authError ? (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{authError}</span>
              </div>
            ) : null}
          </div>

          <div className="mt-8 space-y-3 border-t border-slate-100 pt-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <div className="flex items-center gap-2.5">
              <Lock className="h-3.5 w-3.5 text-blue-500 dark:text-blue-400" />
              <span>Session stored securely in an HTTP-only signed cookie</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
              <span>Strict per-user data isolation across vendors and documents</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
              <span>Deterministic validation rules paired with Gemini compliance review</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

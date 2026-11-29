import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { fetchCurrentUser, googleSignIn, logoutUser } from '../api/auth.api.js';
import { AuthContext } from './authContextValue.js';

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadSession = useCallback(async () => {
    setIsLoading(true);
    try {
      const currentUser = await fetchCurrentUser();
      setUser(currentUser);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const signInWithGoogleToken = useCallback(
    async (idToken) => {
      const authenticatedUser = await googleSignIn(idToken);
      queryClient.clear();
      setUser(authenticatedUser);
      return authenticatedUser;
    },
    [queryClient],
  );

  const signOut = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      queryClient.clear();
      setUser(null);
    }
  }, [queryClient]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        signInWithGoogleToken,
        signOut,
        refreshSession: loadSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

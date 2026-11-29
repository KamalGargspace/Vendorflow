import { apiRequest } from './client.js';

export async function googleSignIn(idToken) {
  const res = await apiRequest('/auth/google', {
    method: 'POST',
    body: { idToken },
  });
  return res.data.user;
}

export async function fetchCurrentUser() {
  const res = await apiRequest('/auth/me');
  return res.data.user;
}

export async function logoutUser() {
  await apiRequest('/auth/logout', { method: 'POST' });
}

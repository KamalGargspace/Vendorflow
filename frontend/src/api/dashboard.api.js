import { apiRequest } from './client.js';

export async function fetchDashboardStats() {
  const res = await apiRequest('/dashboard/stats');
  return res.data;
}

export async function fetchDashboardActivity() {
  const res = await apiRequest('/dashboard/activity');
  return res.data.activity;
}

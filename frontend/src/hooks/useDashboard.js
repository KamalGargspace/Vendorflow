import { useQuery } from '@tanstack/react-query';
import { fetchDashboardActivity, fetchDashboardStats } from '../api/dashboard.api.js';

export function useDashboardStats() {
  return useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: fetchDashboardStats,
  });
}

export function useDashboardActivity() {
  return useQuery({
    queryKey: ['dashboard', 'activity'],
    queryFn: fetchDashboardActivity,
  });
}

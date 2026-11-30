import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ProtectedRoute } from './components/shared/ProtectedRoute.jsx';
import { AppLayout } from './components/layout/AppLayout.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { VendorsPage } from './pages/VendorsPage.jsx';
import { NewVendorPage } from './pages/NewVendorPage.jsx';
import { VendorDetailsPage } from './pages/VendorDetailsPage.jsx';
import { WorkflowRunsPage } from './pages/WorkflowRunsPage.jsx';
import { WorkflowRunDetailsPage } from './pages/WorkflowRunDetailsPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 15_000,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route element={<ProtectedRoute />}>
                <Route element={<AppLayout />}>
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/vendors" element={<VendorsPage />} />
                  <Route path="/vendors/new" element={<NewVendorPage />} />
                  <Route path="/vendors/:id" element={<VendorDetailsPage />} />
                  <Route path="/workflow-runs" element={<WorkflowRunsPage />} />
                  <Route path="/workflow-runs/:id" element={<WorkflowRunDetailsPage />} />
                </Route>
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

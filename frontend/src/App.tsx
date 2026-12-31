import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RequesterDashboard from './pages/RequesterDashboard';
import CreateTicketPage from './pages/CreateTicketPage';
import AgentDashboard from './pages/AgentDashboard';
import TicketDetailPage from './pages/TicketDetailPage';

function RootRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'AGENT' ? '/agent' : '/requester'} replace />;
}

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main className="main-content">{children}</main>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route path="/requester" element={
            <ProtectedRoute role="REQUESTER">
              <Layout><RequesterDashboard /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/requester/new" element={
            <ProtectedRoute role="REQUESTER">
              <Layout><CreateTicketPage /></Layout>
            </ProtectedRoute>
          } />

          <Route path="/agent" element={
            <ProtectedRoute role="AGENT">
              <Layout><AgentDashboard /></Layout>
            </ProtectedRoute>
          } />

          <Route path="/tickets/:id" element={
            <ProtectedRoute>
              <Layout><TicketDetailPage /></Layout>
            </ProtectedRoute>
          } />

          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

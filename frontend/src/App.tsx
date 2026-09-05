import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './services/firebase';
import Header from './components/Header';
import Landing from './pages/Landing';
import NewHandover from './pages/NewHandover';
import HandoverList from './pages/HandoverList';
import HandoverDetail from './pages/HandoverDetail';
import Login from './pages/Login';
import TemplateManager from './components/TemplateManager';

function RequireAuth({ children }: { children: JSX.Element }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="py-10 text-center">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function RequireAdmin({ children }: { children: JSX.Element }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="py-10 text-center">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  // In dev mode, allow admin access
  if (user.uid.startsWith('dev-')) return children;
  if (!user.uid) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-gray-50">
        <Header />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route
            path="/admin/templates"
            element={
              <RequireAdmin>
                <div className="container mx-auto max-w-6xl py-8 px-4">
                  <TemplateManager />
                </div>
              </RequireAdmin>
            }
          />
          <Route
            path="/new"
            element={
              <RequireAuth>
                <NewHandover />
              </RequireAuth>
            }
          />
          <Route
            path="/handovers"
            element={
              <RequireAuth>
                <HandoverList />
              </RequireAuth>
            }
          />
          <Route
            path="/handover/:id"
            element={
              <RequireAuth>
                <HandoverDetail />
              </RequireAuth>
            }
          />
        </Routes>
      </div>
    </AuthProvider>
  );
}

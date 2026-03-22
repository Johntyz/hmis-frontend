import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute, RoleRoute } from './routes/Guards';

import AppShell    from './components/ui/AppShell';
import LoginPage   from './pages/auth/Login';
import Dashboard   from './pages/dashboard/Dashboard';
import ProfilePage from './pages/Profile';
import Unauthorized from './pages/Unauthorized';
import PlaceholderPage from './pages/Placeholder';
import StaffPage from './pages/staff/staffPage';
import PatientsPage from './pages/patients/PatientsPage';

// ─── Module pages (placeholders until each is built) ─────────
// Replace these imports one by one as each module frontend is built
const AppointmentsPage  = () => <PlaceholderPage title="Appointments"       description="Schedule and manage clinic appointments."    icon="📅" />;
const ConsultationsPage = () => <PlaceholderPage title="Consultations"      description="Clinical consultation records."             icon="🩺" />;
const PrescriptionsPage = () => <PlaceholderPage title="Prescriptions"      description="Manage patient prescriptions."              icon="💊" />;
const MedicalRecordsPage= () => <PlaceholderPage title="Medical Records"    description="Full patient medical history."              icon="📋" />;
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              fontFamily: 'var(--font-body)',
              fontSize: '0.875rem',
              borderRadius: 'var(--radius-md)',
              boxShadow: 'var(--shadow-md)',
            },
            success: { iconTheme: { primary: 'var(--color-success)', secondary: '#fff' } },
            error:   { iconTheme: { primary: 'var(--color-error)',   secondary: '#fff' } },
          }}
        />

        <Routes>
          {/* ── Public ──────────────────────────────────────── */}
          <Route path="/login"        element={<LoginPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          {/* ── Protected shell ─────────────────────────────── */}
          <Route
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            {/* Default redirect */}
            <Route index element={<Navigate to="/dashboard" replace />} />

            {/* All roles */}
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile"   element={<ProfilePage />} />

            {/* Admin only */}
            <Route
              path="/staff"
              element={
                <RoleRoute roles={['admin']}>
                  <StaffPage />
                </RoleRoute>
              }
            />

            {/* Admin + Doctor + Receptionist */}
            <Route
              path="/patients"
              element={
                <RoleRoute roles={['admin', 'doctor', 'receptionist']}>
                  <PatientsPage />
                </RoleRoute>
              }
            />
            <Route
              path="/appointments"
              element={
                <RoleRoute roles={['admin', 'doctor', 'receptionist']}>
                  <AppointmentsPage />
                </RoleRoute>
              }
            />
            <Route
              path="/medical-records"
              element={
                <RoleRoute roles={['admin', 'doctor', 'receptionist']}>
                  <MedicalRecordsPage />
                </RoleRoute>
              }
            />

            {/* Admin + Doctor only */}
            <Route
              path="/consultations"
              element={
                <RoleRoute roles={['admin', 'doctor']}>
                  <ConsultationsPage />
                </RoleRoute>
              }
            />
            <Route
              path="/prescriptions"
              element={
                <RoleRoute roles={['admin', 'doctor']}>
                  <PrescriptionsPage />
                </RoleRoute>
              }
            />

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

// Named export for standalone use (Unauthorized outside AppShell)
function UnauthorizedPage() {
  return <Unauthorized />;
}

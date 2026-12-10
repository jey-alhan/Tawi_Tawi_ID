
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import PortalSelection from "./pages/auth/PortalSelection";
import NotFound from "./pages/NotFound";

// Shared Blockchain Records
import BlockchainRecords from "./pages/shared/BlockchainRecords";

// Super Admin
import AdminLogin from "./pages/admin/Login";
import AdminDashboard from "./pages/admin/Dashboard";
import AdminApplications from "./pages/admin/Applications";
import AdminUsers from "./pages/admin/Users";
import AdminBarangays from "./pages/admin/Barangays";
import AdminMonitoring from "./pages/admin/SystemMonitoring";
import AdminSettings from "./pages/admin/Settings";
import AdminLayout from "./layouts/AdminLayout";

// Barangay Officer
import BarangayLogin from "./pages/barangay/Login";
import BarangayDashboard from "./pages/barangay/Dashboard";
import BarangayResidents from "./pages/barangay/Residents";
import BarangayApplications from "./pages/barangay/Applications";
import BarangayLayout from "./layouts/BarangayLayout";

// Resident
import ResidentLogin from "./pages/resident/Login";
import ResidentRegister from "./pages/resident/Register";
import ResidentDashboard from "./pages/resident/Dashboard";
import ResidentProfile from "./pages/resident/Profile";
import ResidentApplication from "./pages/resident/Application";
import ResidentApplicationStatus from "./pages/resident/ApplicationStatus";
import ResidentDigitalID from "./pages/resident/DigitalID";
import ResidentSettings from "./pages/resident/Settings";
import ResidentLayout from "./layouts/ResidentLayout";

function Guard({ role, children }) {
  return (
    <ProtectedRoute allowedRoles={[role]}>
      {children}
    </ProtectedRoute>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to="/portals" replace />}
      />

      <Route
        path="/portals"
        element={<PortalSelection />}
      />

      {/* SUPER ADMIN LOGIN */}
      <Route
        path="/admin/login"
        element={<AdminLogin />}
      />

      {/* SUPER ADMIN PORTAL */}
      <Route
        path="/admin"
        element={
          <Guard role="super_admin">
            <AdminLayout />
          </Guard>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="applications" element={<AdminApplications />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="barangays" element={<AdminBarangays />} />

        <Route
          path="blockchain"
          element={<BlockchainRecords />}
        />

        <Route path="monitoring" element={<AdminMonitoring />} />
        <Route path="settings" element={<AdminSettings />} />
      </Route>

      {/* BARANGAY OFFICER LOGIN */}
      <Route
        path="/barangay/login"
        element={<BarangayLogin />}
      />

      {/* BARANGAY OFFICER PORTAL */}
      <Route
        path="/barangay"
        element={
          <Guard role="barangay_officer">
            <BarangayLayout />
          </Guard>
        }
      >
        <Route index element={<BarangayDashboard />} />
        <Route path="residents" element={<BarangayResidents />} />
        <Route path="applications" element={<BarangayApplications />} />

        <Route
          path="blockchain"
          element={<BlockchainRecords />}
        />
      </Route>

      {/* RESIDENT LOGIN */}
      <Route
        path="/resident/login"
        element={<ResidentLogin />}
      />

      {/* RESIDENT REGISTRATION */}
      <Route
        path="/resident/register"
        element={<ResidentRegister />}
      />

      {/* RESIDENT PORTAL */}
      <Route
        path="/resident"
        element={
          <Guard role="resident">
            <ResidentLayout />
          </Guard>
        }
      >
        <Route index element={<ResidentDashboard />} />
        <Route path="profile" element={<ResidentProfile />} />
        <Route path="application" element={<ResidentApplication />} />
        <Route
          path="application-status"
          element={<ResidentApplicationStatus />}
        />
        <Route path="id" element={<ResidentDigitalID />} />
        <Route path="settings" element={<ResidentSettings />} />
      </Route>

      {/* UNAUTHORIZED */}
      <Route
        path="/unauthorized"
        element={
          <main className="not-found">
            <h1>Access denied</h1>
            <p>
              Your account does not have permission
              to access this portal.
            </p>
            <a href="/portals">Choose your portal</a>
          </main>
        }
      />

      {/* UNKNOWN PAGE */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

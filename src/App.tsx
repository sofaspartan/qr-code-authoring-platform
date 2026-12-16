import {
  Download,
  FolderKanban,
  Package,
  Settings,
} from 'lucide-react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { AuthProvider } from '@/hooks/useAuth'
import { LoginPage } from '@/pages/auth/LoginPage'
import { RecoverPage } from '@/pages/auth/RecoverPage'
import { RecoveryCodesPage } from '@/pages/auth/RecoveryCodesPage'
import { RegisterPage } from '@/pages/auth/RegisterPage'
import { AnalyticsPage } from '@/pages/AnalyticsPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { LandingPage } from '@/pages/LandingPage'
import { PlaceholderPage } from '@/pages/PlaceholderPage'
import { CreateQRPage } from '@/pages/qr/CreateQRPage'
import { QRCodesPage } from '@/pages/qr/QRCodesPage'
import { QRDetailPage } from '@/pages/qr/QRDetailPage'
import { StyleTemplatesPage } from '@/pages/styles/StyleTemplatesPage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/recover" element={<RecoverPage />} />
          <Route path="/recovery-codes" element={<RecoveryCodesPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/app" element={<AppShell />}>
              <Route index element={<DashboardPage />} />
              <Route path="qr-codes" element={<QRCodesPage />} />
              <Route path="qr-codes/new" element={<CreateQRPage />} />
              <Route path="qr-codes/:id" element={<QRDetailPage />} />
              <Route path="styles" element={<StyleTemplatesPage />} />
              <Route
                path="folders"
                element={
                  <PlaceholderPage
                    title="Folders & Campaigns"
                    description="Organize codes into colored folders with campaign analytics."
                    phase="Phase 3"
                    icon={FolderKanban}
                  />
                }
              />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route
                path="assets"
                element={
                  <PlaceholderPage
                    title="Asset Library"
                    description="Upload and reuse logos, PDFs, images, and videos across codes."
                    phase="Phase 4"
                    icon={Package}
                  />
                }
              />
              <Route
                path="exports"
                element={
                  <PlaceholderPage
                    title="Exports"
                    description="Export history from QR detail pages. Saved preferences come next."
                    phase="Phase 2+"
                    icon={Download}
                  />
                }
              />
              <Route
                path="settings"
                element={
                  <PlaceholderPage
                    title="Settings"
                    description="Profile, security, preferences, and default QR styling."
                    phase="Phase 1+"
                    icon={Settings}
                  />
                }
              />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { AuthProvider } from '@/hooks/useAuth'
import { AssetsPage } from '@/pages/assets/AssetsPage'
import { LoginPage } from '@/pages/auth/LoginPage'
import { RecoverPage } from '@/pages/auth/RecoverPage'
import { RecoveryCodesPage } from '@/pages/auth/RecoveryCodesPage'
import { RegisterPage } from '@/pages/auth/RegisterPage'
import { AnalyticsPage } from '@/pages/AnalyticsPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { ExportsPage } from '@/pages/exports/ExportsPage'
import { FoldersPage } from '@/pages/folders/FoldersPage'
import { LandingPage } from '@/pages/LandingPage'
import { CreateQRPage } from '@/pages/qr/CreateQRPage'
import { QRCodesPage } from '@/pages/qr/QRCodesPage'
import { QRDetailPage } from '@/pages/qr/QRDetailPage'
import { SettingsPage } from '@/pages/settings/SettingsPage'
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
              <Route path="folders" element={<FoldersPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="assets" element={<AssetsPage />} />
              <Route path="exports" element={<ExportsPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

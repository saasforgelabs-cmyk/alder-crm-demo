import AppShell from './components/AppShell'
import UpgradeModal from './components/Billing'
import DealDrawer from './components/DealDrawer'
import { ToastProvider } from './components/Toast'
import { ErrorState, LogoMark, Spinner } from './components/ui'
import { AuthProvider, useAuth } from './lib/auth'
import { useRoute } from './lib/router'
import { PlanProvider } from './lib/plan'
import { DataProvider, useData } from './lib/store'
import AuthPage from './pages/Auth'
import BillingPage from './pages/Billing'
import CompaniesPage from './pages/Companies'
import ContactsPage from './pages/Contacts'
import DealsPage from './pages/Deals'
import OverviewPage from './pages/Overview'
import SettingsPage from './pages/Settings'

function Workspace() {
  const { path } = useRoute()
  const { status, error, reload } = useData()

  if (status === 'error' && error) {
    return (
      <AppShell>
        <ErrorState message={error} onRetry={reload} />
      </AppShell>
    )
  }

  return (
    <AppShell>
      {path === '/deals' ? (
        <DealsPage />
      ) : path === '/companies' ? (
        <CompaniesPage />
      ) : path === '/contacts' ? (
        <ContactsPage />
      ) : path === '/billing' ? (
        <BillingPage />
      ) : path === '/settings' ? (
        <SettingsPage />
      ) : (
        <OverviewPage />
      )}
      <DealDrawer />
      <UpgradeModal />
    </AppShell>
  )
}

function Gate() {
  const { ready, user } = useAuth()

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center gap-3 bg-paper text-sm text-muted" role="status">
        <LogoMark />
        <Spinner className="size-4" />
        <span className="sr-only">Loading Alder</span>
      </div>
    )
  }

  if (!user) return <AuthPage />

  return (
    <DataProvider key={user.id} userId={user.id}>
      <PlanProvider userId={user.id}>
        <Workspace />
      </PlanProvider>
    </DataProvider>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Gate />
      </AuthProvider>
    </ToastProvider>
  )
}

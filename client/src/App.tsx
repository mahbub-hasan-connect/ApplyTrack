import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import { Layout } from './components/Layout'
import { ApplicationDetailsPage } from './pages/ApplicationDetailsPage'
import { ApplicationFormPage } from './pages/ApplicationFormPage'
import { ApplicationsPage } from './pages/ApplicationsPage'
import { BoardPage } from './pages/BoardPage'
import { CalendarPage } from './pages/CalendarPage'
import { CvPage } from './pages/CvPage'
import { DashboardPage } from './pages/DashboardPage'
import { HomePage } from './pages/HomePage'
import { InsightsPage } from './pages/InsightsPage'
import { InterviewsPage } from './pages/InterviewsPage'
import { NotificationsPage } from './pages/NotificationsPage'
import { OffersPage } from './pages/OffersPage'
import { ProfilePage } from './pages/ProfilePage'
import { SettingsPage } from './pages/SettingsPage'
import { SignInPage } from './pages/SignInPage'
import { SignUpPage } from './pages/SignUpPage'

/**
 * Decides which screen to show. Without a session "/" is the public home page, and every other
 * address leads to sign in, which then returns to the page that was asked for.
 */
export default function App() {
  const { user, expired } = useAuth()
  const location = useLocation()

  if (!user) {
    const back = location.pathname === '/signin' ? location.state?.from : location.pathname + location.search
    return (
      <Routes>
        {/* When a session ends on the dashboard, sign in explains it, so the home page is skipped. */}
        {(!expired || location.state?.home) && <Route path="/" element={<HomePage />} />}
        <Route path="/signin" element={<SignInPage />} />
        <Route path="/signup" element={<SignUpPage />} />
        <Route path="*" element={<Navigate to="/signin" replace state={{ from: back }} />} />
      </Routes>
    )
  }

  return (
    <Routes>
      <Route path="/signin" element={<Navigate to={location.state?.from ?? '/'} replace />} />
      <Route path="/signup" element={<Navigate to="/" replace />} />
      <Route element={<Layout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/board" element={<BoardPage />} />
        <Route path="/applications" element={<ApplicationsPage />} />
        <Route path="/applications/new" element={<ApplicationFormPage />} />
        <Route path="/applications/:id" element={<ApplicationDetailsPage />} />
        <Route path="/applications/:id/edit" element={<ApplicationFormPage />} />
        <Route path="/interviews" element={<InterviewsPage />} />
        <Route path="/offers" element={<OffersPage />} />
        <Route path="/insights" element={<InsightsPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/cvs/:id" element={<CvPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

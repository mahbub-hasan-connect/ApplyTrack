import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import { Layout } from './components/Layout'
import { DashboardPage } from './pages/DashboardPage'
import { SignInPage } from './pages/SignInPage'
import { SignUpPage } from './pages/SignUpPage'

/**
 * Decides which screen to show. Without a session every address leads to sign in, which then
 * returns to the page that was asked for.
 */
export default function App() {
  const { user } = useAuth()
  const location = useLocation()

  if (!user) {
    const back = location.pathname === '/signin' ? location.state?.from : location.pathname + location.search
    return (
      <Routes>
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
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

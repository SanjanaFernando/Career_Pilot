import { MotionConfig } from 'motion/react'
import { ThemeProvider } from 'next-themes'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider } from './auth/AuthContext'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import { lazy, Suspense } from 'react'

// Code splitting: each page is downloaded only when first visited
const AuthPage = lazy(() => import('./pages/AuthPage'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Applications = lazy(() => import('./pages/Applications'))
const Prep = lazy(() => import('./pages/Prep'))
const Practice = lazy(() => import('./pages/Practice'))
const Profile = lazy(() => import('./pages/Profile'))

export default function App() {
  return (
    // reducedMotion="user": respects the OS "reduce motion" accessibility setting
    <MotionConfig reducedMotion="user">
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
        <TooltipProvider>
          <AuthProvider>
            <BrowserRouter>
              <Suspense fallback={null}>
              <Routes>
                <Route path="/login" element={<AuthPage mode="login" />} />
                <Route path="/register" element={<AuthPage mode="register" />} />
                <Route element={<ProtectedRoute />}>
                  <Route element={<Layout />}>
                    <Route index element={<Dashboard />} />
                    <Route path="applications" element={<Applications />} />
                    <Route path="prep" element={<Prep />} />
                    <Route path="practice" element={<Practice />} />
                    <Route path="profile" element={<Profile />} />
                  </Route>
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              </Suspense>
            </BrowserRouter>
          </AuthProvider>
          <Toaster position="bottom-right" richColors />
        </TooltipProvider>
      </ThemeProvider>
    </MotionConfig>
  )
}

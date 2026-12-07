import { GoogleOAuthProvider } from '@react-oauth/google'
import { Toaster } from 'sonner'
import ScrollToTop from './components/routing/ScrollToTop.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import AppRoutes from './router.jsx'

const googleClientId =
  import.meta.env.VITE_GOOGLE_CLIENT_ID || 'GOOGLE_CLIENT_ID_PLACEHOLDER'

function App() {
  return (
    <GoogleOAuthProvider clientId={googleClientId}>
      <AuthProvider>
        <ScrollToTop />
        <AppRoutes />
        <Toaster richColors position="top-right" />
      </AuthProvider>
    </GoogleOAuthProvider>
  )
}

export default App

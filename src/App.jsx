import { Toaster } from 'sonner'
import ScrollToTop from './components/routing/ScrollToTop.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import AppRoutes from './router.jsx'

function App() {
  return (
    <AuthProvider>
      <ScrollToTop />
      <AppRoutes />
      <Toaster richColors position="top-right" />
    </AuthProvider>
  )
}

export default App

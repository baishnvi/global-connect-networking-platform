import './App.css'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Navbar1 from './components/Navbar1'
import Navbar2 from './components/Navbar2'
import Footer from './components/Footer'
import ProtectedRoute, { FullPageLoader } from './components/ProtectedRoute'
import LandingPage1 from './pages/LandingPage1'
import LandingPage2 from './pages/LandingPage2'
import Feeds from './pages/Feeds'
import SignUp from './pages/SignUp'
import Login from './pages/Login'
import Profile from './pages/Profile'
import UserProfile from './pages/UserProfile'
import Search from './pages/Search'
import Saved from './pages/Saved'
import Resume from './pages/Resume'
import Messages from './pages/Messages'
import JobsPage from './pages/JobsPage'
import { useAuth } from "./context/auth"

function App() {
  const { isAuthenticated, initializing } = useAuth();
  const location = useLocation();

  if (initializing) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <FullPageLoader label="Loading Global Connect..." />
      </div>
    );
  }

  const isAuthPage = location.pathname === '/login' || location.pathname === '/signup';

  return (
    <div className="bg-gray-100 w-full min-h-screen flex flex-col">
      {isAuthenticated ? <Navbar2 /> : !isAuthPage && <Navbar1 />}

      <main className="flex-1">
        <Routes>
          <Route path="/" element={isAuthenticated ? <LandingPage2 /> : <LandingPage1 />} />
          <Route path="/login" element={isAuthenticated ? <Navigate to="/home" replace /> : <Login />} />
          <Route path="/signup" element={isAuthenticated ? <Navigate to="/home" replace /> : <SignUp />} />

          <Route path="/home" element={<ProtectedRoute><Feeds /></ProtectedRoute>} />
          <Route path="/feeds" element={<ProtectedRoute><Feeds /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/profile/:id" element={<ProtectedRoute><UserProfile /></ProtectedRoute>} />
          <Route path="/search" element={<ProtectedRoute><Search /></ProtectedRoute>} />
          <Route path="/saved" element={<ProtectedRoute><Saved /></ProtectedRoute>} />
          <Route path="/resume" element={<ProtectedRoute><Resume /></ProtectedRoute>} />
          <Route path="/jobs" element={<ProtectedRoute><JobsPage /></ProtectedRoute>} />
          <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to={isAuthenticated ? '/' : '/login'} replace />} />
        </Routes>
      </main>

      <Footer />
    </div>
  )
}

export default App

import React, { useState } from 'react'
import AuthPortal from './components/AuthPortal'
import CustomerDashboard from './components/CustomerDashboard'
import AdminDashboard from './components/AdminDashboard'

const SESSION_KEY = 'nexus_auth_session'

function getStoredUser() {
  try {
    // Clear legacy auto-persisted key so stale demo sessions (e.g. javauser1) never bypass login
    localStorage.removeItem('nexus_user')
    sessionStorage.removeItem('nexus_user')

    const saved = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY)
    const parsed = saved ? JSON.parse(saved) : null
    return parsed && parsed.username ? parsed : null
  } catch (e) {
    return null
  }
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => getStoredUser())

  // Default flow: Auth (Register -> Login) unless user is actively signed in
  const [currentView, setCurrentView] = useState(() => {
    const user = getStoredUser()
    if (!user) return 'auth'
    if (user?.role === 'ADMIN') return 'admin'
    return 'dashboard'
  })

  const handleLoginSuccess = (user) => {
    setCurrentUser(user)
    if (user?.role === 'ADMIN') {
      setCurrentView('admin')
    } else {
      setCurrentView('dashboard')
    }
  }

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      })
    } catch (err) {
      console.warn('Backend logout error:', err)
    } finally {
      localStorage.removeItem('nexus_user')
      sessionStorage.removeItem('nexus_user')
      localStorage.removeItem(SESSION_KEY)
      sessionStorage.removeItem(SESSION_KEY)
      setCurrentUser(null)
      setCurrentView('auth')
    }
  }

  return (
    <div className="nexus-app-container">
      {currentView === 'admin' && currentUser ? (
        <AdminDashboard
          user={currentUser}
          onLogout={handleLogout}
          onSwitchToStore={() => setCurrentView('dashboard')}
        />
      ) : currentView === 'dashboard' && currentUser ? (
        <CustomerDashboard 
          user={currentUser} 
          onLogout={handleLogout}
          onSwitchToAuth={() => setCurrentView('auth')}
          onSwitchToAdmin={() => setCurrentView('admin')}
        />
      ) : (
        <AuthPortal 
          currentUser={currentUser}
          onLoginSuccess={handleLoginSuccess}
          onLogout={handleLogout}
          onGoToDashboard={() => setCurrentView(currentUser?.role === 'ADMIN' ? 'admin' : 'dashboard')}
          onGoToAdmin={() => setCurrentView('admin')}
        />
      )}
    </div>
  )
}

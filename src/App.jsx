import { Route, Routes, Navigate } from 'react-router-dom'
import Dashboard from './Components/Dashboard'
import Login from './Components/Login'
import Signup from './Components/Signup'
import { authuser } from './Context/AuthContext'


function App() {
  const { user, loading } = authuser()

  const ProtectedRoute = ({ children }) => {
    if (loading) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-900 text-gray-200">
          Loading...
        </div>
      )
    }

    return user ? children : <Navigate to="/login" replace />
  }

  return(
    <div className="">

<Routes>
  <Route
    path="/"
    element={
      <ProtectedRoute>
        <Dashboard />
      </ProtectedRoute>
    }
  />
  <Route path="/login" element={<Login />} />
  <Route path="/signup" element={<Signup />} />
</Routes>   
     </div>
  )
}

export default App

import React, { useContext } from 'react'
import { Navigate } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import { LoadingSpinner } from './common'

interface ProtectedRouteProps {
  children: React.ReactNode
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const authContext = useContext(AuthContext)

  if (!authContext) {
    return <Navigate to="/login" replace />
  }

  const { isAuthenticated, isLoading } = authContext

  if (isLoading) {
    return <LoadingSpinner message="Verifying session..." />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

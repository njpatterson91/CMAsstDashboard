import React, { createContext, useState, useEffect, ReactNode } from 'react'
import { apiClient } from '../services/api'
import { AuthContextType, User } from '../types'

export const AuthContext = createContext<AuthContextType | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  // Load token from localStorage on mount
  useEffect(() => {
    const savedToken = localStorage.getItem('auth_token')
    if (savedToken) {
      setToken(savedToken)
      setIsAuthenticated(true)
    }
  }, [])

  const login = async (email: string, password: string) => {
    try {
      const response = await apiClient.login(email, password)

      const { access_token } = response.data
      setToken(access_token)
      setIsAuthenticated(true)

      // Store token in localStorage
      localStorage.setItem('auth_token', access_token)

      // Set user (in real app, decode JWT or fetch from /me endpoint)
      setUser({
        email,
        role: 'user', // TODO: Parse from JWT token
      })
    } catch (error) {
      throw new Error('Login failed')
    }
  }

  const logout = () => {
    setUser(null)
    setToken(null)
    setIsAuthenticated(false)
    localStorage.removeItem('auth_token')
  }

  const value: AuthContextType = {
    user,
    isAuthenticated,
    login,
    logout,
    token,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

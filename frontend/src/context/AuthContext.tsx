import React, { createContext, useState, useEffect, useCallback, ReactNode } from 'react'
import axios from 'axios'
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
  const [isLoading, setIsLoading] = useState(true)

  /** Fetch user profile (including enabled_features) and update state. */
  const fetchProfile = useCallback(async (bearerToken: string) => {
    try {
      const res = await apiClient.get<User>('/auth/me', {
        headers: { Authorization: `Bearer ${bearerToken}` },
      })
      setUser(res.data)
      setIsAuthenticated(true)
    } catch {
      // Token may be expired — clear auth state
      setUser(null)
      setToken(null)
      setIsAuthenticated(false)
      localStorage.removeItem('auth_token')
      localStorage.removeItem('refresh_token')
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Restore session on mount
  useEffect(() => {
    const savedToken = localStorage.getItem('auth_token')
    if (savedToken) {
      setToken(savedToken)
      fetchProfile(savedToken)
    } else {
      setIsLoading(false)
    }
  }, [fetchProfile])

  const login = async (email: string, password: string) => {
    try {
      const response = await apiClient.login(email, password)
      const { access_token, refresh_token } = response.data
      setToken(access_token)
      setIsAuthenticated(true)
      localStorage.setItem('auth_token', access_token)
      localStorage.setItem('refresh_token', refresh_token)
      await fetchProfile(access_token)
    } catch (err) {
      if (err instanceof Error && err.message.includes('Too many requests')) {
        throw new Error(err.message)
      }
      if (axios.isAxiosError(err)) {
        const status = err.response?.status
        const detail = (err.response?.data as Record<string, unknown>)?.detail
        if (status === 401) {
          throw new Error('Invalid email or password')
        }
        if (status === 422) {
          throw new Error('Please enter a valid email and password')
        }
        if (detail && typeof detail === 'string') {
          throw new Error(detail)
        }
      }
      throw new Error('Unable to connect. Please try again.')
    }
  }

  const logout = async () => {
    // Revoke tokens server-side (best-effort)
    const currentAccessToken = localStorage.getItem('auth_token')
    const currentRefreshToken = localStorage.getItem('refresh_token')
    try {
      await apiClient.post('/auth/logout', {
        access_token: currentAccessToken,
        refresh_token: currentRefreshToken,
      })
    } catch {
      // Logout should never block the client
    }

    setUser(null)
    setToken(null)
    setIsAuthenticated(false)
    localStorage.removeItem('auth_token')
    localStorage.removeItem('refresh_token')
  }

  const hasFeature = (featureKey: string): boolean => {
    if (!user) return false
    if (user.role === 'admin') return true
    return user.enabled_features?.includes(featureKey) ?? true
  }

  const value: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    login,
    logout,
    token,
    hasFeature,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

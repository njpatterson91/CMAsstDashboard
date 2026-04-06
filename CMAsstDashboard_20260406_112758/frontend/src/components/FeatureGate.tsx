import React, { useContext } from 'react'
import { AuthContext } from '../context/AuthContext'

interface FeatureGateProps {
  featureKey: string
  children: React.ReactNode
  /** Optional fallback to render when feature is disabled */
  fallback?: React.ReactNode
}

/**
 * Conditionally renders children only if the current user has access to the given feature.
 * Admins always have access to all features.
 */
export const FeatureGate: React.FC<FeatureGateProps> = ({ featureKey, children, fallback = null }) => {
  const authContext = useContext(AuthContext)
  const hasFeature = authContext?.hasFeature ?? (() => true)

  if (!hasFeature(featureKey)) {
    return <>{fallback}</>
  }

  return <>{children}</>
}

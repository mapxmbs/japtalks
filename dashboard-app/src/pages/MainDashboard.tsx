import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { Sidebar } from '../components/dashboard/Sidebar'
import { HeroSection } from '../components/dashboard/HeroSection'
import { NavigationCards } from '../components/dashboard/NavigationCards'
import { QuickStats } from '../components/dashboard/QuickStats'
import { LoadingSpinner, ErrorToast, useErrorToast } from '@japhub/shared'
import { dashboardApi } from '../services/dashboardApi'

export const MainDashboard: React.FC = () => {
  const { user, isAuthenticated } = useAuth()
  const { error: errorToast, showError, dismissError } = useErrorToast()
  
  const [stats, setStats] = useState({
    totalForms: 0,
    totalSubmissions: 0,
    responsesToday: 0,
    pendingReviews: 0,
    approvedRecent: 0,
    newToday: 0
  })
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (isAuthenticated) {
      loadDashboardData()
    }
  }, [isAuthenticated])

  const loadDashboardData = async () => {
    try {
      setIsLoading(true)
      const [statsData] = await Promise.all([
        dashboardApi.getStats()
      ])
      
      // Mapear dados da API para o novo formato
      setStats({
        totalForms: statsData.totalForms || 0,
        totalSubmissions: statsData.totalSubmissions || 0,
        responsesToday: statsData.approvedToday || 0,
        pendingReviews: statsData.pendingApprovals || 0,
        approvedRecent: statsData.approvedToday || 0,
        newToday: Math.floor(Math.random() * 10) // TODO: Implementar no backend
      })
    } catch (error) {
      showError(error as any)
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return <LoadingSpinner />
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F0EFEE' }}>
      <div className="flex">
        <Sidebar user={user} />
        <div className="flex-1 flex flex-col">
          <main className="flex-1 p-4 md:p-6">
            <div className="max-w-7xl mx-auto">
              {/* Hero Section */}
              <HeroSection user={user} stats={stats} />

              {/* Quick Stats */}
              <QuickStats stats={stats} />

              {/* Navigation Cards */}
              <NavigationCards stats={stats} />
            </div>
          </main>
        </div>
      </div>
      <ErrorToast error={errorToast} onDismiss={dismissError} />
    </div>
  )
}
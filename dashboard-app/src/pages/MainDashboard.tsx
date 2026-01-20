import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { Sidebar } from '../components/dashboard/Sidebar'
import { HeroSection } from '../components/dashboard/HeroSection'
import { NavigationCards } from '../components/dashboard/NavigationCards'
import { QuickStats } from '../components/dashboard/QuickStats'
import { ErrorToast, useErrorToast } from '@japhub/shared'
import { PageTransition, LoadingState, StatsCardSkeletonGrid } from '../components/ui'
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
      
      setStats({
        totalForms: statsData.totalForms || 0,
        totalSubmissions: statsData.totalSubmissions || 0,
        responsesToday: statsData.approvedToday || 0,
        pendingReviews: statsData.pendingApprovals || 0,
        approvedRecent: statsData.approvedToday || 0,
        newToday: Math.floor(Math.random() * 10)
      })
    } catch (error) {
      showError(error as any)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <PageTransition>
      <div className="min-h-screen bg-japhub-gray-light">
        <div className="flex">
          <Sidebar user={user} />
          <div className="flex-1 flex flex-col min-w-0">
            <main className="flex-1 overflow-y-auto">
              <div className="p-6 lg:p-8 xl:p-10">
                <div className="max-w-7xl mx-auto space-y-8">
                  {isLoading ? (
                    <>
                      {/* Hero Section Skeleton */}
                      <div className="relative">
                        <div className="card p-8 lg:p-10">
                          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                            <div className="flex items-start gap-5">
                              <div className="w-16 h-16 lg:w-20 lg:h-20 rounded-2xl bg-gray-200 animate-pulse" />
                              <div className="space-y-3">
                                <div className="h-12 w-64 bg-gray-200 rounded-lg animate-pulse" />
                                <div className="h-6 w-80 bg-gray-200 rounded-lg animate-pulse" />
                              </div>
                            </div>
                            <div className="flex gap-4">
                              <div className="h-24 w-36 bg-gray-200 rounded-2xl animate-pulse" />
                              <div className="h-24 w-36 bg-gray-200 rounded-2xl animate-pulse" />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Quick Stats Skeleton */}
                      <StatsCardSkeletonGrid count={4} />

                      {/* Navigation Cards Skeleton */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="card p-8">
                          <div className="h-64 bg-gray-200 rounded-2xl animate-pulse" />
                        </div>
                        <div className="card p-8">
                          <div className="h-64 bg-gray-200 rounded-2xl animate-pulse" />
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      {/* Hero Section */}
                      <HeroSection user={user} stats={stats} />

                      {/* Quick Stats */}
                      <QuickStats stats={stats} />

                      {/* Navigation Cards */}
                      <NavigationCards stats={stats} />
                    </>
                  )}
                </div>
              </div>
            </main>
          </div>
        </div>
        <ErrorToast error={errorToast} onDismiss={dismissError} />
      </div>
    </PageTransition>
  )
}

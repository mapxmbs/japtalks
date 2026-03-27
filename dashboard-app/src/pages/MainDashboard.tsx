import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { PageHeader } from '../components/layout/PageHeader'
import { NavigationCards } from '../components/dashboard/NavigationCards'
import { QuickStats } from '../components/dashboard/QuickStats'
import { ErrorToast, useErrorToast } from '@japhub/shared'
import { PageTransition, StatsCardSkeletonGrid } from '../components/ui'
import { DashboardLayout } from '../components/layout/DashboardLayout'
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
      const statsData = await dashboardApi.getStats() as any
      const overview = statsData?.overview ?? statsData
      setStats({
        totalForms: Number(statsData.totalForms ?? overview?.totalForms ?? 0),
        totalSubmissions: Number(statsData.totalSubmissions ?? overview?.totalSubmissions ?? 0),
        responsesToday: Number(statsData.responsesToday ?? statsData.approvedToday ?? overview?.approvedSubmissions ?? 0),
        pendingReviews: Number(statsData.pendingApprovals ?? overview?.pendingSubmissions ?? 0),
        approvedRecent: Number(statsData.approvedToday ?? overview?.approvedSubmissions ?? 0),
        newToday: Number(statsData.newToday ?? statsData.responsesToday ?? 0)
      })
    } catch (error) {
      showError(error as any)
    } finally {
      setIsLoading(false)
    }
  }

  const dashboardHeader = !isLoading ? (
    <PageHeader
      variant="screen"
      title="Dashboard"
      description="Centro de controle de formulários"
    />
  ) : undefined

  return (
    <PageTransition>
      <DashboardLayout user={user} fullHeight header={dashboardHeader}>
        <div className="flex flex-col justify-center" style={{ minHeight: 'calc(100vh - 14rem)' }}>
        <div className="space-y-8">
          {isLoading ? (
            <>
              {/* Hero Section Skeleton — padrão JAPForm */}
              <div className="flex flex-wrap items-center gap-5 mb-8">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-zinc-200 animate-pulse flex-shrink-0" />
                  <div className="space-y-2">
                    <div className="h-8 w-48 bg-zinc-200 rounded-lg animate-pulse" />
                    <div className="h-5 w-64 bg-zinc-200 rounded animate-pulse" />
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="h-20 w-[120px] bg-zinc-200 rounded-lg animate-pulse" />
                  <div className="h-20 w-[120px] bg-zinc-200 rounded-lg animate-pulse" />
                </div>
              </div>

              {/* Quick Stats Skeleton */}
              <StatsCardSkeletonGrid count={4} />

              {/* Navigation Cards Skeleton */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="card p-8">
                  <div className="h-64 bg-zinc-200 rounded-2xl animate-pulse" />
                </div>
                <div className="card p-8">
                  <div className="h-64 bg-zinc-200 rounded-2xl animate-pulse" />
                </div>
              </div>
            </>
          ) : (
            <>
              <QuickStats stats={stats} />
              <NavigationCards stats={stats} />
            </>
          )}
        </div>
        </div>
      </DashboardLayout>
      <ErrorToast error={errorToast} onDismiss={dismissError} />
    </PageTransition>
  )
}

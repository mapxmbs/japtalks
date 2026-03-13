import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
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

  return (
    <PageTransition>
      <DashboardLayout user={user} fullHeight>
        <div className="space-y-8">
          {isLoading ? (
                    <>
                      {/* Hero Section Skeleton — padrão JAPForm */}
                      <div className="flex flex-wrap items-center gap-5 mb-8">
                        <div className="flex items-center gap-4">
                          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gray-200 animate-pulse flex-shrink-0" />
                          <div className="space-y-2">
                            <div className="h-8 w-48 bg-gray-200 rounded-lg animate-pulse" />
                            <div className="h-5 w-64 bg-gray-200 rounded animate-pulse" />
                          </div>
                        </div>
                        <div className="flex gap-4">
                          <div className="h-20 w-[120px] bg-gray-200 rounded-lg animate-pulse" />
                          <div className="h-20 w-[120px] bg-gray-200 rounded-lg animate-pulse" />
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
                {/* Header padronizado: círculo + Olá + subtítulo */}
                <PageHeader
                  variant="welcome"
                  userName={user?.name ?? undefined}
                  description="Centro de controle de formulários"
                  action={
                    <div className="flex gap-4 flex-shrink-0">
                      <Link
                        to="/stats/forms"
                        className="bg-white rounded-xl px-5 py-4 shadow-sm border border-gray-200 min-w-[130px] transition-all duration-200 hover:shadow-md hover:border-japhub-gray-dark/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2"
                      >
                        <div className="text-2xl font-bold text-japhub-black tabular-nums">{stats.totalForms}</div>
                        <div className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">Formulários</div>
                      </Link>
                      <Link
                        to="/stats/responses"
                        className="bg-white rounded-xl px-5 py-4 shadow-sm border border-gray-200 min-w-[130px] transition-all duration-200 hover:shadow-md hover:border-japhub-gray-dark/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2"
                      >
                        <div className="text-2xl font-bold text-japhub-black tabular-nums">{stats.totalSubmissions}</div>
                        <div className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">Respostas</div>
                      </Link>
                    </div>
                  }
                />

                {/* Quick Stats */}
                <QuickStats stats={stats} />

                {/* Navigation Cards */}
                <NavigationCards stats={stats} />
                    </>
                  )}
        </div>
      </DashboardLayout>
      <ErrorToast error={errorToast} onDismiss={dismissError} />
    </PageTransition>
  )
}

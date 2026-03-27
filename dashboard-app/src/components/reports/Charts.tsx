import React, { useState, useEffect } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart
} from 'recharts'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
import { FormSubmission } from '../../types/form'
import { reportsApi } from '../../services/reportsApi'
import { ChartData, TimeSeriesData } from '../../types/dashboard'

interface ChartsProps {
  submissions: FormSubmission[]
}

export const Charts: React.FC<ChartsProps> = ({ submissions }) => {
  const [chartData, setChartData] = useState<ChartData[]>([])
  const [timeSeriesData, setTimeSeriesData] = useState<TimeSeriesData[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeChart, setActiveChart] = useState('status')

  const COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']

  useEffect(() => {
    const loadChartData = async () => {
      try {
        setIsLoading(true)
        const [statusData, departmentData, timeData] = await Promise.all([
          reportsApi.getChartData('submissions_by_status', {}),
          reportsApi.getChartData('submissions_by_department', {}),
          reportsApi.getTimeSeriesData('submissions_per_day', {})
        ])
        
        setChartData([
          ...statusData.map(item => ({ ...item, category: 'status' })),
          ...departmentData.map(item => ({ ...item, category: 'department' }))
        ])
        setTimeSeriesData(timeData)
      } catch (error) {
        console.error('Erro ao carregar dados dos gráficos:', error)
      } finally {
        setIsLoading(false)
      }
    }

    loadChartData()
  }, [])

  const statusData = chartData.filter(item => item.category === 'status')
  const departmentData = chartData.filter(item => item.category === 'department')

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
          <p className="font-medium text-japhub-text">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: {entry.value}
            </p>
          ))}
        </div>
      )
    }
    return null
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[...Array(4)].map((_, index) => (
          <div key={index} className="card p-6">
            <div className="animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
              <div className="h-64 bg-gray-200 rounded"></div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Controles */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-medium text-japhub-text">
          Análises e Gráficos
        </h2>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setActiveChart('status')}
            className={clsx(
              activeChart === 'status'
                ? DesignTokens.button.primary
                : DesignTokens.button.secondary,
              'text-sm px-3 py-1.5'
            )}
          >
            Por Status
          </button>
          <button
            onClick={() => setActiveChart('department')}
            className={clsx(
              activeChart === 'department'
                ? DesignTokens.button.primary
                : DesignTokens.button.secondary,
              'text-sm px-3 py-1.5'
            )}
          >
            Por Setor
          </button>
          <button
            onClick={() => setActiveChart('timeline')}
            className={clsx(
              activeChart === 'timeline'
                ? DesignTokens.button.primary
                : DesignTokens.button.secondary,
              'text-sm px-3 py-1.5'
            )}
          >
            Timeline
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico de Status */}
        {activeChart === 'status' && (
          <div className="card p-6">
            <h3 className="text-xl font-medium text-japhub-text mb-4">
              Submissões por Status
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Gráfico de Setores */}
        {activeChart === 'department' && (
          <div className="card p-6">
            <h3 className="text-xl font-medium text-japhub-text mb-4">
              Submissões por Setor
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={departmentData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Timeline */}
        {activeChart === 'timeline' && (
          <div className="card p-6 col-span-1 lg:col-span-2">
            <h3 className="text-xl font-medium text-japhub-text mb-4">
              Submissões ao Longo do Tempo
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={timeSeriesData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#3b82f6"
                  fill="#3b82f6"
                  fillOpacity={0.3}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Resumo Estatístico */}
        <div className="card p-6">
          <h3 className="text-xl font-medium text-japhub-text mb-4">
            Resumo Estatístico
          </h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-japhub-gray-medium">Total de Submissões</span>
              <span className="text-xl font-semibold text-japhub-text">
                {submissions.length}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-japhub-gray-medium">Aprovadas</span>
              <span className="text-xl font-semibold text-green-600">
                {submissions.filter(s => s.status === 'approved').length}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-japhub-gray-medium">Pendentes</span>
              <span className="text-xl font-semibold text-yellow-600">
                {submissions.filter(s => s.status === 'pending').length}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-japhub-gray-medium">Rejeitadas</span>
              <span className="text-xl font-semibold text-red-600">
                {submissions.filter(s => s.status === 'rejected').length}
              </span>
            </div>
            <div className="pt-4 border-t border-gray-200">
              <div className="flex justify-between items-center">
                <span className="text-sm text-japhub-gray-medium">Taxa de Aprovação</span>
                <span className="text-xl font-semibold text-primary-600">
                  {submissions.length > 0 
                    ? ((submissions.filter(s => s.status === 'approved').length / submissions.length) * 100).toFixed(1)
                    : 0}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

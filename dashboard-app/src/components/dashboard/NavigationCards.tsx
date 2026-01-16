import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Table, Inbox, ArrowRight, TrendingUp } from 'lucide-react'

interface NavigationCardsProps {
  stats: {
    totalForms: number
    totalSubmissions: number
    responsesToday: number
    pendingReviews: number
    approvedRecent: number
    newToday: number
  }
}

export const NavigationCards: React.FC<NavigationCardsProps> = ({ stats }) => {
  const navigate = useNavigate()

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Formulários Card */}
      <div 
        className="group relative overflow-hidden rounded-3xl bg-gray-50 border-2 border-gray-200 shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 cursor-pointer"
        onClick={() => navigate('/forms')}
      >
        <div className="relative p-8">
          {/* Header */}
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-accent-info flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                <Table className="w-8 h-8 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-1">
                  Formulários
                </h2>
                <p className="text-sm text-gray-600 font-medium">
                  Visualize e gerencie todas as respostas
                </p>
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-3 gap-3 mb-6">
            <div className="bg-white rounded-xl p-4 text-center border-2 border-gray-200 hover:border-gray-300 transition-colors">
              <div className="text-2xl font-bold text-gray-900 mb-1">{stats.totalForms}</div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Forms</div>
            </div>
            <div className="bg-white rounded-xl p-4 text-center border-2 border-gray-200 hover:border-gray-300 transition-colors">
              <div className="text-2xl font-bold text-gray-900 mb-1">{stats.totalSubmissions}</div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Total</div>
            </div>
            <div className="bg-white rounded-xl p-4 text-center border-2 border-gray-200 hover:border-gray-300 transition-colors">
              <div className="text-2xl font-bold text-gray-900 mb-1">{stats.responsesToday}</div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Hoje</div>
            </div>
          </div>

          {/* Action Button */}
          <button className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-accent-info text-white rounded-xl font-bold shadow-md hover:shadow-lg hover:scale-[1.02] transition-all duration-300 group/btn">
            <span>Ver Tabelas</span>
            <ArrowRight className="w-5 h-5 group-hover/btn:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>

      {/* Inbox Card */}
      <div 
        className="group relative overflow-hidden rounded-3xl bg-gray-50 border-2 border-gray-200 shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 cursor-pointer"
        onClick={() => navigate('/inbox')}
      >
        <div className="relative p-8">
          {/* Header */}
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-accent-success flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                <Inbox className="w-8 h-8 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-1">
                  Inbox
                </h2>
                <p className="text-sm text-gray-600 font-medium">
                  Revise submissões pendentes
                </p>
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-3 gap-3 mb-6">
            <div className="bg-white rounded-xl p-4 text-center border-2 border-gray-200 hover:border-gray-300 transition-colors">
              <div className="text-2xl font-bold text-gray-900 mb-1">{stats.pendingReviews}</div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Pend.</div>
            </div>
            <div className="bg-green-50 rounded-xl p-4 text-center border-2 border-green-200">
              <div className="text-2xl font-bold text-accent-success mb-1">{stats.approvedRecent}</div>
              <div className="text-[10px] font-bold text-green-700 uppercase tracking-wider">Aprov.</div>
            </div>
            <div className="bg-white rounded-xl p-4 text-center border-2 border-gray-200 hover:border-gray-300 transition-colors">
              <div className="text-2xl font-bold text-gray-900 mb-1">{stats.newToday}</div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Novas</div>
            </div>
          </div>

          {/* Action Button */}
          <button className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-accent-success text-white rounded-xl font-bold shadow-md hover:shadow-lg hover:scale-[1.02] transition-all duration-300 group/btn">
            <span>Ver Inbox</span>
            <ArrowRight className="w-5 h-5 group-hover/btn:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  )
}

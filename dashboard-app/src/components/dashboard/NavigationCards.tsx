import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Table, Inbox, ArrowRight } from 'lucide-react'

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
        className="overflow-hidden rounded-xl bg-japhub-white border border-gray-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
        onClick={() => navigate('/forms')}
      >
        <div className="p-6">
          <div className="flex items-center gap-4 mb-5">
            <div className="w-12 h-12 rounded-lg bg-japhub-gray-dark flex items-center justify-center flex-shrink-0">
              <Table className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-japhub-black">
                Formulários
              </h2>
              <p className="text-sm text-japhub-gray-medium">
                Visualize e gerencie todas as respostas
              </p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 mb-5">
            <div className="bg-japhub-gray-light rounded-lg p-3 text-center border border-gray-200">
              <div className="text-xl font-semibold text-japhub-black tabular-nums">{stats.totalForms}</div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-japhub-gray-medium">Forms</div>
            </div>
            <div className="bg-japhub-gray-light rounded-lg p-3 text-center border border-gray-200">
              <div className="text-xl font-semibold text-japhub-black tabular-nums">{stats.totalSubmissions}</div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-japhub-gray-medium">Total</div>
            </div>
            <div className="bg-japhub-gray-light rounded-lg p-3 text-center border border-gray-200">
              <div className="text-xl font-semibold text-japhub-black tabular-nums">{stats.responsesToday}</div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-japhub-gray-medium">Hoje</div>
            </div>
          </div>
          <button className="w-full flex items-center justify-center gap-2 py-3 bg-japhub-gray-dark text-white rounded-lg text-sm font-medium hover:bg-japhub-black transition-colors">
            <span>Ver Tabelas</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Inbox Card */}
      <div 
        className="overflow-hidden rounded-xl bg-japhub-white border border-gray-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
        onClick={() => navigate('/inbox')}
      >
        <div className="p-6">
          <div className="flex items-center gap-4 mb-5">
            <div className="w-12 h-12 rounded-lg bg-japhub-gray-dark flex items-center justify-center flex-shrink-0">
              <Inbox className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-japhub-black">
                Inbox
              </h2>
              <p className="text-sm text-japhub-gray-medium">
                Revise submissões pendentes
              </p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 mb-5">
            <div className="bg-japhub-gray-light rounded-lg p-3 text-center border border-gray-200">
              <div className="text-xl font-semibold text-japhub-black tabular-nums">{stats.pendingReviews}</div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-japhub-gray-medium">Pend.</div>
            </div>
            <div className="bg-japhub-gray-light rounded-lg p-3 text-center border border-gray-200">
              <div className="text-xl font-semibold text-japhub-gray-dark tabular-nums">{stats.approvedRecent}</div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-japhub-gray-medium">Aprov.</div>
            </div>
            <div className="bg-japhub-gray-light rounded-lg p-3 text-center border border-gray-200">
              <div className="text-xl font-semibold text-japhub-black tabular-nums">{stats.newToday}</div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-japhub-gray-medium">Novas</div>
            </div>
          </div>
          <button className="w-full flex items-center justify-center gap-2 py-3 bg-japhub-gray-dark text-white rounded-lg text-sm font-medium hover:bg-japhub-black transition-colors">
            <span>Ver Inbox</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

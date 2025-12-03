import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Table, Inbox } from 'lucide-react'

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

  const handleNavigateToForms = () => {
    navigate('/forms')
  }

  const handleNavigateToInbox = () => {
    navigate('/inbox')
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
      {/* Formulários Card */}
      <div 
        className="bg-white rounded-xl border-2 hover:shadow-xl transition-all duration-200 cursor-pointer group overflow-hidden"
        style={{ borderColor: '#827F7F30' }}
        onClick={handleNavigateToForms}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = '#2563EB'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = '#827F7F30'
        }}
      >
        <div className="p-6">
          {/* Icon and Title */}
          <div className="flex items-center gap-4 mb-4">
            <div 
              className="w-16 h-16 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform" 
              style={{ backgroundColor: '#2563EB' }}
            >
              <Table className="w-8 h-8 text-white" />
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-bold mb-1" style={{ color: '#000000' }}>
                Formulários
              </h2>
              <p className="text-sm" style={{ color: '#827F7F' }}>
                Visualize e gerencie todas as respostas
              </p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-2 mb-4">
            <div className="border rounded-xl p-3 text-center" style={{ backgroundColor: '#F0EFEE', borderColor: '#827F7F30' }}>
              <div className="text-xl font-bold" style={{ color: '#000000' }}>{stats.totalForms}</div>
              <div className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: '#827F7F' }}>Forms</div>
            </div>
            <div className="border rounded-xl p-3 text-center" style={{ backgroundColor: '#F0EFEE', borderColor: '#827F7F30' }}>
              <div className="text-xl font-bold" style={{ color: '#000000' }}>{stats.totalSubmissions}</div>
              <div className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: '#827F7F' }}>Total</div>
            </div>
            <div className="border rounded-xl p-3 text-center" style={{ backgroundColor: '#F0EFEE', borderColor: '#827F7F30' }}>
              <div className="text-xl font-bold" style={{ color: '#000000' }}>{stats.responsesToday}</div>
              <div className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: '#827F7F' }}>Hoje</div>
            </div>
          </div>

          {/* Action Button */}
          <button 
            className="w-full flex items-center justify-center gap-2 px-4 py-3 border-2 rounded-xl transition-all shadow-sm hover:shadow-md font-semibold"
            style={{ 
              backgroundColor: '#3E3F40',
              borderColor: '#3E3F40',
              color: '#FFFFFF'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#000000'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#3E3F40'
            }}
          >
            <Table className="w-5 h-5" />
            <span>Ver Tabelas</span>
          </button>
        </div>
      </div>

      {/* Inbox Card */}
      <div 
        className="bg-white rounded-xl border-2 hover:shadow-xl transition-all duration-200 cursor-pointer group overflow-hidden"
        style={{ borderColor: '#827F7F30' }}
        onClick={handleNavigateToInbox}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = '#059669'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = '#827F7F30'
        }}
      >
        <div className="p-6">
          {/* Icon and Title */}
          <div className="flex items-center gap-4 mb-4">
            <div 
              className="w-16 h-16 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform"
              style={{ backgroundColor: '#059669' }}
            >
              <Inbox className="w-8 h-8 text-white" />
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-bold mb-1" style={{ color: '#000000' }}>
                Inbox
              </h2>
              <p className="text-sm" style={{ color: '#827F7F' }}>
                Revise submissões pendentes
              </p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-2 mb-4">
            <div className="border rounded-xl p-3 text-center" style={{ backgroundColor: '#F0EFEE', borderColor: '#827F7F30' }}>
              <div className="text-xl font-bold" style={{ color: '#000000' }}>{stats.pendingReviews}</div>
              <div className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: '#827F7F' }}>Pend.</div>
            </div>
            <div className="bg-success-50 border border-success-200 rounded-xl p-3 text-center">
              <div className="text-xl font-bold text-success-600">{stats.approvedRecent}</div>
              <div className="text-[10px] font-semibold text-success-700 uppercase tracking-wide">Aprov.</div>
            </div>
            <div className="border rounded-xl p-3 text-center" style={{ backgroundColor: '#F0EFEE', borderColor: '#827F7F30' }}>
              <div className="text-xl font-bold" style={{ color: '#000000' }}>{stats.newToday}</div>
              <div className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: '#827F7F' }}>Novas</div>
            </div>
          </div>

          {/* Action Button */}
          <button 
            className="w-full flex items-center justify-center gap-2 px-4 py-3 border-2 rounded-xl transition-all shadow-sm hover:shadow-md font-semibold"
            style={{ 
              backgroundColor: '#3E3F40',
              borderColor: '#3E3F40',
              color: '#FFFFFF'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#000000'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#3E3F40'
            }}
          >
            <Inbox className="w-5 h-5" />
            <span>Ver Inbox</span>
          </button>
        </div>
      </div>
    </div>
  )
}

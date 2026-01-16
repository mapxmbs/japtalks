import React from 'react'
import { Link } from 'react-router-dom'
import { FileText, Calendar, User, ChevronRight } from 'lucide-react'
import { Form } from '../../types/form'

interface FormCardProps {
  form: Form
}

export const FormCard: React.FC<FormCardProps> = ({ form }) => {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR')
  }

  return (
    <div className="card-hover p-6 group">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-start gap-4 flex-1">
          {/* Ícone com cor do setor */}
          <div 
            className="w-12 h-12 rounded-xl flex items-center justify-center shadow-md flex-shrink-0 transition-transform group-hover:scale-110"
            style={{ backgroundColor: form.sector?.color || '#6366f1' }}
          >
            <FileText className="w-6 h-6 text-white" />
          </div>
          
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-bold text-neutral-900 mb-1 group-hover:text-primary-600 transition-colors">
              {form.title}
            </h3>
            {form.sector && (
              <div className="flex items-center gap-2 mb-2">
                <div 
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: form.sector.color }}
                />
                <span className="text-sm font-medium text-neutral-600">
                  {form.sector.name}
                </span>
              </div>
            )}
            {form.description && (
              <p className="text-sm text-neutral-600 line-clamp-2 mt-2">
                {form.description}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-neutral-100">
        <div className="flex items-center gap-4 text-xs text-neutral-500">
          <div className="flex items-center gap-1">
            <Calendar className="w-4 h-4" />
            <span>{formatDate(form.createdAt)}</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 bg-success-500 rounded-full animate-pulse" />
            <span>Ativo</span>
          </div>
          {form.createdBy && (
            <div className="flex items-center gap-1">
              <User className="w-4 h-4" />
              <span className="truncate max-w-[100px]">{form.createdBy.name}</span>
            </div>
          )}
        </div>

        <Link
          to={`/form/${form.id}`}
          className="btn-primary px-6 flex items-center gap-2"
        >
          Preencher
          <ChevronRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  )
}

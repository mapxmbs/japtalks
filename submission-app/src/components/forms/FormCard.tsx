import React from 'react'
import { Link } from 'react-router-dom'
import { FileText, Calendar, User } from 'lucide-react'
import { Form } from '../../types/form'

interface FormCardProps {
  form: Form
}

export const FormCard: React.FC<FormCardProps> = ({ form }) => {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR')
  }

  return (
    <div className="card p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
            <FileText className="w-5 h-5 text-primary-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              {form.title}
            </h3>
            {form.sector && (
              <div className="flex items-center space-x-2 mt-1">
                <div 
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: form.sector.color }}
                />
                <span className="text-sm font-medium" style={{ color: form.sector.color }}>
                  {form.sector.name}
                </span>
              </div>
            )}
          </div>
        </div>
        
        <div className="flex items-center space-x-1 text-sm text-gray-500">
          <Calendar className="w-4 h-4" />
          <span>{formatDate(form.createdAt)}</span>
        </div>
      </div>

      {form.description && (
        <p className="text-gray-600 text-sm mb-4 line-clamp-2">
          {form.description}
        </p>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4 text-sm text-gray-500">
          <div className="flex items-center space-x-1">
            <User className="w-4 h-4" />
            <span>{form.createdBy.name}</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-2 h-2 bg-success-500 rounded-full" />
            <span>Ativo</span>
          </div>
        </div>

        <Link
          to={`/form/${form.id}`}
          className="btn btn-primary"
        >
          Preencher
        </Link>
      </div>
    </div>
  )
}

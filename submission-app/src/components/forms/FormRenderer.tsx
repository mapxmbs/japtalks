import React, { useState } from 'react'
import { Form } from '../../types/form'
import { FormField } from './FormField'
import { Loader2 } from 'lucide-react'

interface FormRendererProps {
  form: Form
  onSubmit: (data: Record<string, any>) => void
  isSubmitting: boolean
}

export const FormRenderer: React.FC<FormRendererProps> = ({ 
  form, 
  onSubmit, 
  isSubmitting 
}) => {
  const [formData, setFormData] = useState<Record<string, any>>({})

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(formData)
  }

  return (
    <form onSubmit={handleFormSubmit} className="space-y-6">
      {form.formSchema.fields.map((field) => (
        <FormField
          key={field.id}
          field={field}
          formId={form.id}
          value={formData[field.id]}
          onChange={(value) => setFormData(prev => ({ ...prev, [field.id]: value }))}
        />
      ))}

      <div className="pt-6 border-t border-gray-200">
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="btn btn-primary px-8 py-3 text-base"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Enviando...
              </>
            ) : (
              form.formSchema.settings.submitButtonText || 'Enviar Formulário'
            )}
          </button>
        </div>
      </div>
    </form>
  )
}

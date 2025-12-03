import React from 'react'
import { useForm } from 'react-hook-form'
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
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch
  } = useForm()

  const handleFormSubmit = (data: Record<string, any>) => {
    onSubmit(data)
  }

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      {form.formSchema.fields.map((field) => (
        <FormField
          key={field.id}
          field={field}
          register={register}
          errors={errors}
          watch={watch}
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

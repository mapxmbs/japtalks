import { useState, useCallback } from 'react'
import { formApi } from '../services/formApi'
import { FormSubmission } from '../types/form'

interface UseFormSubmissionProps {
  formId: string
  userId: string
}

export const useFormSubmission = ({ formId, userId }: UseFormSubmissionProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submission, setSubmission] = useState<FormSubmission | null>(null)

  const submitForm = useCallback(async (formData: Record<string, any>) => {
    try {
      setIsSubmitting(true)
      setError(null)
      setIsSuccess(false)

      const result = await formApi.submitForm({ formId, submittedBy: userId, submissionData: formData })
      
      setSubmission(result)
      setIsSuccess(true)
      
      return result
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erro ao enviar formulário'
      setError(errorMessage)
      throw err
    } finally {
      setIsSubmitting(false)
    }
  }, [formId, userId])

  const reset = useCallback(() => {
    setIsSubmitting(false)
    setIsSuccess(false)
    setError(null)
    setSubmission(null)
  }, [])

  return {
    isSubmitting,
    isSuccess,
    error,
    submission,
    submitForm,
    reset
  }
}

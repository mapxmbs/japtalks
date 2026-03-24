/**
 * Componente de status reutilizável
 * Badges: Pending (paleta JAPHub), Approved (verde), Rejected (vermelho)
 * Ícones: Clock, CheckCircle, XCircle
 * Tooltip com informações adicionais
 */

import React from 'react'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
import { Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react'

export type SubmissionStatusType = 'pending' | 'approved' | 'rejected' | 'draft'

interface SubmissionStatusProps {
  status: SubmissionStatusType
  showIcon?: boolean
  showText?: boolean
  size?: 'sm' | 'md' | 'lg'
  variant?: 'badge' | 'pill' | 'dot'
  className?: string
  tooltip?: string
}

const statusConfig = {
  pending: {
    label: 'Pendente',
    color: 'gray',
    icon: Clock,
    bgColor: 'bg-japhub-gray-light',
    textColor: 'text-japhub-text',
    borderColor: 'border-gray-200',
    iconColor: 'text-japhub-text'
  },
  approved: {
    label: 'Aprovado',
    color: 'green',
    icon: CheckCircle,
    bgColor: 'bg-green-100',
    textColor: 'text-green-800',
    borderColor: 'border-green-200',
    iconColor: 'text-green-600'
  },
  rejected: {
    label: 'Rejeitado',
    color: 'red',
    icon: XCircle,
    bgColor: 'bg-red-100',
    textColor: 'text-red-800',
    borderColor: 'border-red-200',
    iconColor: 'text-red-600'
  },
  draft: {
    label: 'Rascunho',
    color: 'gray',
    icon: AlertCircle,
    bgColor: 'bg-gray-100',
    textColor: 'text-gray-700',
    borderColor: 'border-gray-200',
    iconColor: 'text-gray-500'
  }
}

const sizeConfig = {
  sm: {
    text: DesignTokens.typography.bodySmall,
    padding: 'px-2 py-1',
    icon: 'w-3 h-3',
    spacing: 'space-x-1',
  },
  md: {
    text: DesignTokens.typography.label,
    padding: 'px-3 py-1.5',
    icon: 'w-4 h-4',
    spacing: 'space-x-2',
  },
  lg: {
    text: DesignTokens.typography.body,
    padding: 'px-4 py-2',
    icon: 'w-5 h-5',
    spacing: 'space-x-2',
  },
}

export const SubmissionStatus: React.FC<SubmissionStatusProps> = ({
  status,
  showIcon = true,
  showText = true,
  size = 'md',
  variant = 'badge',
  className = '',
  tooltip
}) => {
  const config = statusConfig[status] ?? {
    label: 'Desconhecido',
    color: 'gray',
    icon: AlertCircle,
    bgColor: 'bg-gray-100',
    textColor: 'text-gray-800',
    borderColor: 'border-gray-200',
    iconColor: 'text-gray-600'
  }
  const sizeStyles = sizeConfig[size] ?? sizeConfig.md
  const Icon = config.icon

  const baseClasses = `
    inline-flex items-center font-medium transition-all duration-200
    ${sizeStyles.text} ${sizeStyles.padding} ${sizeStyles.spacing}
    ${config.bgColor} ${config.textColor} ${config.borderColor}
    ${className}
  `.trim()

  const variantClasses = {
    badge: `rounded-md border`,
    pill: `rounded-full border`,
    dot: `rounded-full border-0 ${sizeStyles.padding}`
  }

  const content = (
    <span className={`${baseClasses} ${variantClasses[variant] ?? variantClasses.badge}`}>
      {showIcon && (
        <Icon className={`${sizeStyles.icon} ${config.iconColor}`} />
      )}
      {showText && variant !== 'dot' && (
        <span>{config.label}</span>
      )}
    </span>
  )

  if (tooltip) {
    return (
      <div className="relative group">
        {content}
        <div
          className={clsx(
            DesignTokens.typography.bodySmall,
            'pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 transform whitespace-nowrap rounded bg-gray-900 px-2 py-1 text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100',
          )}
        >
          {tooltip}
          <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
        </div>
      </div>
    )
  }

  return content
}

// Componente específico para dot (apenas ícone)
export const SubmissionStatusDot: React.FC<Omit<SubmissionStatusProps, 'showText' | 'variant'>> = (props) => (
  <SubmissionStatus {...props} showText={false} variant="dot" />
)

// Componente específico para pill
export const SubmissionStatusPill: React.FC<Omit<SubmissionStatusProps, 'variant'>> = (props) => (
  <SubmissionStatus {...props} variant="pill" />
)

// Componente para status com informações adicionais
interface SubmissionStatusWithInfoProps extends SubmissionStatusProps {
  approvedBy?: string
  approvedAt?: string
  rejectedBy?: string
  rejectedAt?: string
  comments?: string
}

export const SubmissionStatusWithInfo: React.FC<SubmissionStatusWithInfoProps> = ({
  status,
  approvedBy,
  approvedAt,
  rejectedBy,
  rejectedAt,
  comments,
  ...props
}) => {
  const getTooltipText = () => {
    switch (status) {
      case 'approved':
        return `Aprovado${approvedBy ? ` por ${approvedBy}` : ''}${approvedAt ? ` em ${new Date(approvedAt).toLocaleDateString('pt-BR')}` : ''}`
      case 'rejected':
        return `Rejeitado${rejectedBy ? ` por ${rejectedBy}` : ''}${rejectedAt ? ` em ${new Date(rejectedAt).toLocaleDateString('pt-BR')}` : ''}${comments ? `\nMotivo: ${comments}` : ''}`
      case 'pending':
        return 'Aguardando aprovação'
      default:
        return ''
    }
  }

  return (
    <SubmissionStatus
      {...props}
      status={status}
      tooltip={getTooltipText()}
    />
  )
}

export default SubmissionStatus

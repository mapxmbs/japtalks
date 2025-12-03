// Validações comuns para formulários

export const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const phoneRegex = /^\(\d{2}\)\s\d{4,5}-\d{4}$/
export const cpfRegex = /^\d{3}\.\d{3}\.\d{3}-\d{2}$/
export const cnpjRegex = /^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/
export const cepRegex = /^\d{5}-\d{3}$/

export const validators = {
  email: (value: string) => {
    if (!value) return null
    return emailRegex.test(value) ? null : 'Email inválido'
  },

  phone: (value: string) => {
    if (!value) return null
    return phoneRegex.test(value) ? null : 'Telefone inválido (formato: (11) 99999-9999)'
  },

  cpf: (value: string) => {
    if (!value) return null
    return cpfRegex.test(value) ? null : 'CPF inválido (formato: 000.000.000-00)'
  },

  cnpj: (value: string) => {
    if (!value) return null
    return cnpjRegex.test(value) ? null : 'CNPJ inválido (formato: 00.000.000/0000-00)'
  },

  cep: (value: string) => {
    if (!value) return null
    return cepRegex.test(value) ? null : 'CEP inválido (formato: 00000-000)'
  },

  url: (value: string) => {
    if (!value) return null
    try {
      new URL(value)
      return null
    } catch {
      return 'URL inválida'
    }
  },

  minLength: (min: number) => (value: string) => {
    if (!value) return null
    return value.length >= min ? null : `Deve ter pelo menos ${min} caracteres`
  },

  maxLength: (max: number) => (value: string) => {
    if (!value) return null
    return value.length <= max ? null : `Deve ter no máximo ${max} caracteres`
  },

  required: (value: any) => {
    if (value === null || value === undefined || value === '') {
      return 'Este campo é obrigatório'
    }
    return null
  },

  number: (value: string) => {
    if (!value) return null
    return !isNaN(Number(value)) ? null : 'Deve ser um número válido'
  },

  positiveNumber: (value: string) => {
    if (!value) return null
    const num = Number(value)
    return !isNaN(num) && num > 0 ? null : 'Deve ser um número positivo'
  },

  date: (value: string) => {
    if (!value) return null
    const date = new Date(value)
    return !isNaN(date.getTime()) ? null : 'Data inválida'
  },

  futureDate: (value: string) => {
    if (!value) return null
    const date = new Date(value)
    const now = new Date()
    return date > now ? null : 'Data deve ser futura'
  },

  pastDate: (value: string) => {
    if (!value) return null
    const date = new Date(value)
    const now = new Date()
    return date < now ? null : 'Data deve ser passada'
  }
}

// Função para formatar CPF
export const formatCPF = (value: string) => {
  const numbers = value.replace(/\D/g, '')
  return numbers.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
}

// Função para formatar CNPJ
export const formatCNPJ = (value: string) => {
  const numbers = value.replace(/\D/g, '')
  return numbers.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5')
}

// Função para formatar telefone
export const formatPhone = (value: string) => {
  const numbers = value.replace(/\D/g, '')
  if (numbers.length <= 10) {
    return numbers.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3')
  } else {
    return numbers.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3')
  }
}

// Função para formatar CEP
export const formatCEP = (value: string) => {
  const numbers = value.replace(/\D/g, '')
  return numbers.replace(/(\d{5})(\d{3})/, '$1-$2')
}

// Função para validar CPF (algoritmo)
export const validateCPF = (cpf: string): boolean => {
  const numbers = cpf.replace(/\D/g, '')
  
  if (numbers.length !== 11) return false
  if (/^(\d)\1{10}$/.test(numbers)) return false

  let sum = 0
  for (let i = 0; i < 9; i++) {
    sum += parseInt(numbers[i]) * (10 - i)
  }
  let remainder = (sum * 10) % 11
  if (remainder === 10 || remainder === 11) remainder = 0
  if (remainder !== parseInt(numbers[9])) return false

  sum = 0
  for (let i = 0; i < 10; i++) {
    sum += parseInt(numbers[i]) * (11 - i)
  }
  remainder = (sum * 10) % 11
  if (remainder === 10 || remainder === 11) remainder = 0
  if (remainder !== parseInt(numbers[10])) return false

  return true
}

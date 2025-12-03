# 🛠️ Guia de Implementação WCAG - Correções Prioritárias

**Objetivo:** Atingir conformidade WCAG 2.1 Nível AA no Submission App

---

## 🔴 FASE 1: Implementações Críticas

### 1. Skip Links

**Arquivo:** `src/App.tsx` ou criar `src/components/layout/SkipLinks.tsx`

```tsx
// src/components/layout/SkipLinks.tsx
import React from 'react'

export const SkipLinks: React.FC = () => {
  return (
    <div className="skip-links">
      <a 
        href="#main-content" 
        className="skip-link"
      >
        Pular para conteúdo principal
      </a>
      <a 
        href="#navigation" 
        className="skip-link"
      >
        Pular para navegação
      </a>
    </div>
  )
}
```

**CSS para adicionar em `globals.css`:**

```css
/* Skip Links */
.skip-links {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 9999;
}

.skip-link {
  position: absolute;
  top: -40px;
  left: 0;
  background: #000;
  color: #fff;
  padding: 8px 16px;
  text-decoration: none;
  font-weight: 600;
  z-index: 100;
  border-radius: 0 0 4px 0;
}

.skip-link:focus {
  top: 0;
}
```

**Usar em `App.tsx`:**

```tsx
import { SkipLinks } from './components/layout/SkipLinks'

function App() {
  return (
    <ErrorBoundary>
      <SkipLinks />
      <AuthProvider>
        {/* resto do código */}
      </AuthProvider>
    </ErrorBoundary>
  )
}
```

---

### 2. ARIA Labels em Formulários

**Arquivo:** `src/components/forms/FormField.tsx`

**ANTES:**
```tsx
<input
  type={field.type}
  id={field.id}
  value={value || ''}
  onChange={handleChange}
  placeholder={field.placeholder}
  required={field.required}
  className="input w-full"
/>
```

**DEPOIS:**
```tsx
<input
  type={field.type}
  id={field.id}
  value={value || ''}
  onChange={handleChange}
  placeholder={field.placeholder}
  required={field.required}
  aria-required={field.required}
  aria-invalid={!!error}
  aria-describedby={error ? `${field.id}-error` : field.helpText ? `${field.id}-help` : undefined}
  className="input w-full"
/>

{/* Mensagem de erro com ID */}
{error && (
  <p 
    id={`${field.id}-error`}
    className="form-error"
    role="alert"
    aria-live="polite"
  >
    <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
    </svg>
    <span>{error}</span>
  </p>
)}

{/* Help text com ID */}
{field.helpText && (
  <p 
    id={`${field.id}-help`}
    className="form-help"
  >
    {field.helpText}
  </p>
)}
```

---

### 3. Live Regions para Feedback Dinâmico

**Criar:** `src/components/ui/LiveRegion.tsx`

```tsx
import React from 'react'

interface LiveRegionProps {
  message: string
  type?: 'polite' | 'assertive'
  role?: 'status' | 'alert'
  className?: string
}

export const LiveRegion: React.FC<LiveRegionProps> = ({
  message,
  type = 'polite',
  role = 'status',
  className = ''
}) => {
  if (!message) return null

  return (
    <div
      role={role}
      aria-live={type}
      aria-atomic="true"
      className={`sr-only ${className}`}
    >
      {message}
    </div>
  )
}

// Classe sr-only para adicionar no globals.css
```

**Adicionar no `globals.css`:**

```css
/* Screen Reader Only */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border-width: 0;
}

.sr-only-focusable:focus,
.sr-only-focusable:active {
  position: static;
  width: auto;
  height: auto;
  overflow: visible;
  clip: auto;
  white-space: normal;
}
```

**Usar em componentes com loading:**

```tsx
import { LiveRegion } from '../ui/LiveRegion'

export const FormRenderer: React.FC = () => {
  const [loading, setLoading] = useState(false)
  const [submitMessage, setSubmitMessage] = useState('')

  return (
    <>
      <LiveRegion 
        message={loading ? 'Carregando formulário...' : ''}
        type="polite"
        role="status"
      />
      
      <LiveRegion 
        message={submitMessage}
        type="assertive"
        role="alert"
      />
      
      {/* resto do componente */}
    </>
  )
}
```

---

### 4. Landmarks Semânticos

**Arquivo:** `src/pages/Home.tsx` e outras páginas

**ANTES:**
```tsx
<div className="min-h-screen bg-neutral-50">
  <Header />
  <div className="max-w-4xl mx-auto">
    {/* conteúdo */}
  </div>
</div>
```

**DEPOIS:**
```tsx
<div className="min-h-screen bg-neutral-50">
  <Header />
  
  <main id="main-content" role="main">
    <div className="max-w-4xl mx-auto">
      {/* conteúdo */}
    </div>
  </main>
</div>
```

**Atualizar Header.tsx:**

```tsx
<header 
  className="bg-white/95 backdrop-blur-md shadow-sm"
  role="banner"
>
  <nav 
    className="container mx-auto"
    role="navigation"
    aria-label="Principal"
  >
    {/* navegação */}
  </nav>
</header>
```

---

### 5. Modal com ARIA

**Arquivo:** `src/components/ui/Modal.tsx`

**Adicionar:**

```tsx
export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  showCloseButton = true
}) => {
  const modalRef = useRef<HTMLDivElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (isOpen) {
      // Salvar elemento com foco atual
      previousFocusRef.current = document.activeElement as HTMLElement
      
      // Focar no modal
      modalRef.current?.focus()
      
      // Prevenir scroll
      document.body.style.overflow = 'hidden'
    } else {
      // Restaurar foco
      previousFocusRef.current?.focus()
      
      // Restaurar scroll
      document.body.style.overflow = 'unset'
    }

    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  // Trap focus dentro do modal
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose()
    }

    if (e.key === 'Tab') {
      const focusableElements = modalRef.current?.querySelectorAll(
        'a[href], button:not([disabled]), textarea, input, select'
      )
      
      if (!focusableElements || focusableElements.length === 0) return

      const firstElement = focusableElements[0] as HTMLElement
      const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement

      if (e.shiftKey && document.activeElement === firstElement) {
        e.preventDefault()
        lastElement.focus()
      } else if (!e.shiftKey && document.activeElement === lastElement) {
        e.preventDefault()
        firstElement.focus()
      }
    }
  }

  if (!isOpen) return null

  return (
    <div 
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'modal-title' : undefined}
      aria-describedby="modal-content"
    >
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black bg-opacity-50"
        onClick={onClose}
        aria-hidden="true"
      />
      
      {/* Modal */}
      <div 
        ref={modalRef}
        className={`relative w-full ${sizeClasses[size]} bg-white rounded-lg shadow-xl`}
        onKeyDown={handleKeyDown}
        tabIndex={-1}
      >
        {/* Header */}
        {(title || showCloseButton) && (
          <div className="flex items-center justify-between p-6 border-b">
            {title && (
              <h2 
                id="modal-title"
                className="text-lg font-semibold"
              >
                {title}
              </h2>
            )}
            {showCloseButton && (
              <button
                onClick={onClose}
                className="p-2 hover:bg-neutral-100 rounded-lg"
                aria-label="Fechar modal"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        )}
        
        {/* Content */}
        <div id="modal-content" className="p-6">
          {children}
        </div>
      </div>
    </div>
  )
}
```

---

## 🟡 FASE 2: Implementações Importantes

### 6. Reduced Motion

**Adicionar no `globals.css`:**

```css
/* Reduced Motion Support */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

**Hook para detectar preferência:**

```tsx
// src/hooks/useReducedMotion.ts
import { useState, useEffect } from 'react'

export const useReducedMotion = () => {
  const [reducedMotion, setReducedMotion] = useState(() => {
    // Verificar preferência salva
    const saved = localStorage.getItem('reducedMotion')
    if (saved) return saved === 'true'
    
    // Verificar preferência do sistema
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  useEffect(() => {
    localStorage.setItem('reducedMotion', String(reducedMotion))
    
    if (reducedMotion) {
      document.documentElement.classList.add('reduce-motion')
    } else {
      document.documentElement.classList.remove('reduce-motion')
    }
  }, [reducedMotion])

  const toggleReducedMotion = () => setReducedMotion(prev => !prev)

  return { reducedMotion, toggleReducedMotion }
}
```

**Adicionar no AccessibilityMenu:**

```tsx
import { useReducedMotion } from '../../hooks/useReducedMotion'

export const AccessibilityMenu: React.FC = () => {
  const { highContrast, toggleHighContrast } = useHighContrast()
  const { reducedMotion, toggleReducedMotion } = useReducedMotion()

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {isOpen && (
        <div className="absolute bottom-16 right-0 bg-white rounded-xl shadow-2xl">
          <div className="space-y-3">
            {/* Alto Contraste */}
            <button onClick={toggleHighContrast}>...</button>

            {/* Movimento Reduzido */}
            <button
              onClick={toggleReducedMotion}
              className={`w-full flex items-center justify-between p-3 rounded-lg`}
              aria-pressed={reducedMotion}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-neutral-200">
                  <span className="text-xl">🎯</span>
                </div>
                <div className="text-left">
                  <p className="font-semibold text-sm">Reduzir Movimento</p>
                  <p className="text-xs opacity-75">Desativa animações</p>
                </div>
              </div>
              {reducedMotion && <Check className="w-5 h-5" />}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
```

---

### 7. Aumento de Fonte

**Hook:**

```tsx
// src/hooks/useFontSize.ts
import { useState, useEffect } from 'react'

type FontSize = 'normal' | 'large' | 'x-large'

export const useFontSize = () => {
  const [fontSize, setFontSize] = useState<FontSize>(() => {
    const saved = localStorage.getItem('fontSize') as FontSize
    return saved || 'normal'
  })

  useEffect(() => {
    localStorage.setItem('fontSize', fontSize)
    
    // Remover classes anteriores
    document.documentElement.classList.remove('font-large', 'font-x-large')
    
    // Adicionar nova classe
    if (fontSize !== 'normal') {
      document.documentElement.classList.add(`font-${fontSize}`)
    }
  }, [fontSize])

  const increaseFontSize = () => {
    if (fontSize === 'normal') setFontSize('large')
    else if (fontSize === 'large') setFontSize('x-large')
  }

  const decreaseFontSize = () => {
    if (fontSize === 'x-large') setFontSize('large')
    else if (fontSize === 'large') setFontSize('normal')
  }

  const resetFontSize = () => setFontSize('normal')

  return { 
    fontSize, 
    increaseFontSize, 
    decreaseFontSize, 
    resetFontSize 
  }
}
```

**CSS:**

```css
/* Font Size Control */
.font-large {
  font-size: 112.5%; /* 18px base */
}

.font-x-large {
  font-size: 125%; /* 20px base */
}

.font-large body,
.font-x-large body {
  line-height: 1.6;
}
```

**Adicionar no AccessibilityMenu:**

```tsx
const { fontSize, increaseFontSize, decreaseFontSize } = useFontSize()

// No menu:
<div className="flex items-center justify-between p-3">
  <div className="text-left">
    <p className="font-semibold text-sm">Tamanho da Fonte</p>
    <p className="text-xs opacity-75">Ajuste o tamanho do texto</p>
  </div>
  <div className="flex gap-2">
    <button
      onClick={decreaseFontSize}
      disabled={fontSize === 'normal'}
      className="w-8 h-8 rounded bg-neutral-200 hover:bg-neutral-300"
      aria-label="Diminuir fonte"
    >
      A-
    </button>
    <button
      onClick={increaseFontSize}
      disabled={fontSize === 'x-large'}
      className="w-8 h-8 rounded bg-neutral-200 hover:bg-neutral-300"
      aria-label="Aumentar fonte"
    >
      A+
    </button>
  </div>
</div>
```

---

### 8. Resumo de Erros no Formulário

**Criar:** `src/components/forms/FormErrors.tsx`

```tsx
import React, { useEffect, useRef } from 'react'
import { AlertCircle } from 'lucide-react'

interface FormErrorsProps {
  errors: Record<string, string>
  fieldLabels: Record<string, string>
}

export const FormErrors: React.FC<FormErrorsProps> = ({ errors, fieldLabels }) => {
  const errorKeys = Object.keys(errors)
  const errorSummaryRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Focar no resumo de erros quando aparecer
    if (errorKeys.length > 0) {
      errorSummaryRef.current?.focus()
    }
  }, [errorKeys.length])

  if (errorKeys.length === 0) return null

  return (
    <div
      ref={errorSummaryRef}
      role="alert"
      aria-labelledby="error-summary-title"
      aria-atomic="true"
      tabIndex={-1}
      className="bg-danger-50 border-l-4 border-danger-500 p-4 mb-6 rounded-lg"
    >
      <div className="flex items-start">
        <AlertCircle className="w-5 h-5 text-danger-600 mt-0.5 mr-3" aria-hidden="true" />
        <div className="flex-1">
          <h2 
            id="error-summary-title"
            className="text-sm font-semibold text-danger-900 mb-2"
          >
            {errorKeys.length === 1 
              ? 'Há 1 erro no formulário:' 
              : `Há ${errorKeys.length} erros no formulário:`
            }
          </h2>
          <ul className="space-y-1">
            {errorKeys.map(fieldId => (
              <li key={fieldId}>
                <a
                  href={`#${fieldId}`}
                  className="text-sm text-danger-700 hover:text-danger-900 underline focus:outline-none focus:ring-2 focus:ring-danger-500"
                  onClick={(e) => {
                    e.preventDefault()
                    document.getElementById(fieldId)?.focus()
                  }}
                >
                  {fieldLabels[fieldId] || fieldId}: {errors[fieldId]}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
```

**Usar em FormRenderer:**

```tsx
import { FormErrors } from './FormErrors'

export const FormRenderer: React.FC = () => {
  const [errors, setErrors] = useState<Record<string, string>>({})
  const fieldLabels = useMemo(() => {
    return form.fields.reduce((acc, field) => ({
      ...acc,
      [field.id]: field.label
    }), {})
  }, [form.fields])

  return (
    <form onSubmit={handleSubmit}>
      <FormErrors errors={errors} fieldLabels={fieldLabels} />
      
      {/* campos do formulário */}
    </form>
  )
}
```

---

## 🟢 FASE 3: Melhorias Desejáveis

### 9. Modo Escuro

**Hook:**

```tsx
// src/hooks/useDarkMode.ts
import { useState, useEffect } from 'react'

export const useDarkMode = () => {
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('darkMode')
    if (saved) return saved === 'true'
    
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  })

  useEffect(() => {
    localStorage.setItem('darkMode', String(darkMode))
    
    if (darkMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [darkMode])

  const toggleDarkMode = () => setDarkMode(prev => !prev)

  return { darkMode, toggleDarkMode }
}
```

**Configurar Tailwind (tailwind.config.js):**

```js
module.exports = {
  darkMode: 'class', // ou 'media'
  // resto da config...
}
```

**Adicionar estilos dark mode:**

```css
/* Dark Mode */
.dark body {
  @apply bg-neutral-900 text-neutral-100;
}

.dark .card {
  @apply bg-neutral-800 border-neutral-700;
}

.dark .input {
  @apply bg-neutral-800 border-neutral-700 text-neutral-100;
}

/* etc... */
```

---

### 10. Atalhos de Teclado

**Criar:** `src/hooks/useKeyboardShortcuts.ts`

```tsx
import { useEffect } from 'react'

interface Shortcut {
  key: string
  ctrl?: boolean
  shift?: boolean
  alt?: boolean
  callback: () => void
  description: string
}

export const useKeyboardShortcuts = (shortcuts: Shortcut[]) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      shortcuts.forEach(shortcut => {
        const ctrlMatch = shortcut.ctrl ? e.ctrlKey || e.metaKey : !e.ctrlKey && !e.metaKey
        const shiftMatch = shortcut.shift ? e.shiftKey : !e.shiftKey
        const altMatch = shortcut.alt ? e.altKey : !e.altKey

        if (
          e.key.toLowerCase() === shortcut.key.toLowerCase() &&
          ctrlMatch &&
          shiftMatch &&
          altMatch
        ) {
          e.preventDefault()
          shortcut.callback()
        }
      })
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [shortcuts])
}
```

**Exemplo de uso:**

```tsx
const shortcuts = [
  {
    key: 'k',
    ctrl: true,
    description: 'Abrir busca',
    callback: () => setSearchOpen(true)
  },
  {
    key: '/',
    description: 'Focar na busca',
    callback: () => searchInputRef.current?.focus()
  },
  {
    key: 'Escape',
    description: 'Fechar modal',
    callback: () => closeModal()
  }
]

useKeyboardShortcuts(shortcuts)
```

---

## ✅ Checklist de Implementação

### Fase 1 (Crítico)
- [ ] Skip links implementados
- [ ] ARIA labels em todos os campos
- [ ] aria-required, aria-invalid, aria-describedby
- [ ] Live regions para feedback
- [ ] Landmarks semânticos (header, nav, main, footer)
- [ ] Modal com aria-modal e focus trap
- [ ] Hierarquia de headings corrigida

### Fase 2 (Importante)
- [ ] Reduced motion support
- [ ] Hook e toggle para reduced motion
- [ ] Aumento de fonte implementado
- [ ] Controles A+ A- no menu
- [ ] Resumo de erros no topo do formulário
- [ ] Links para focar em campos com erro

### Fase 3 (Desejável)
- [ ] Dark mode implementado
- [ ] Toggle dark mode no menu
- [ ] Todos os componentes com estilos dark
- [ ] Atalhos de teclado customizados
- [ ] Modal de ajuda com atalhos

---

## 🧪 Testes Após Implementação

1. **Lighthouse Audit:**
   - Score de acessibilidade deve ser > 90

2. **axe DevTools:**
   - Zero erros críticos
   - Máximo 2-3 avisos

3. **Teste com leitor de tela:**
   - Navegação completa sem perder contexto
   - Todos os elementos interativos anunciados

4. **Teste de teclado:**
   - Tab/Shift+Tab funcional em toda aplicação
   - Skip links funcionam
   - Modais trapam foco corretamente

5. **Contraste:**
   - Todos os textos passam WCAG AA
   - Modo alto contraste passa WCAG AAA

---

**Estimativa de tempo:**
- Fase 1: 5-7 dias
- Fase 2: 5-7 dias
- Fase 3: 7-10 dias

**Total: 3-4 semanas para implementação completa**


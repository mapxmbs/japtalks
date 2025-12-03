# 🚪 Guia de Implementação - React Portal no JapHub

> **Data:** 10 de Outubro de 2025  
> **Status:** Guia de Referência  
> **Objetivo:** Documentar casos de uso e implementações futuras com React Portal

---

## 📋 Índice

1. [O que é React Portal](#o-que-é-react-portal)
2. [Quando Usar Portal](#quando-usar-portal)
3. [Casos de Uso no JapHub](#casos-de-uso-no-japhub)
4. [Exemplos de Implementação](#exemplos-de-implementação)
5. [Priorização](#priorização)
6. [Boas Práticas](#boas-práticas)

---

## 🎯 O que é React Portal

React Portal permite renderizar componentes **fora** da hierarquia DOM do componente pai, diretamente no `document.body` ou em outro container.

```typescript
import { createPortal } from 'react-dom'

// Renderiza no body, não dentro do componente pai
{createPortal(
  <div>Conteúdo do Portal</div>,
  document.body
)}
```

**Por que isso importa?**
- ✅ Escapa de `overflow: hidden` dos pais
- ✅ Ignora z-index dos containers
- ✅ Posicionamento livre na viewport
- ✅ Sem conflitos de CSS herdado

---

## 🤔 Quando Usar Portal

### ✅ USE Portal quando:

- 🔼 Elemento precisa ficar **acima** de tudo (z-index)
- 🚪 Precisa **escapar** de containers com overflow
- 📍 Requer posição **fixa** na viewport
- 🎯 Não deve herdar estilos dos pais
- 🌐 Deve sobrepor sidebar, header, etc.

### ❌ NÃO use Portal se:

- Elemento fica no fluxo normal da página
- Não há problemas de z-index
- Não precisa escapar overflow
- Simplicidade é mais importante
- Performance é crítica (Portal tem overhead mínimo)

---

## 🎨 Casos de Uso no JapHub

### **1. Modais e Diálogos** ⭐ Alta Prioridade

#### Onde já existe:
- `FormTablePage.tsx` - Modal de visualização de submissão
- `ColumnSettingsModal` - Configuração de colunas
- `ExportModal` - Exportação de dados

#### Melhorias possíveis:

```typescript
// Criar componente reutilizável
// File: dashboard-app/src/components/ui/Modal.tsx

import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
}

export function Modal({ isOpen, onClose, title, children, size = 'md' }: ModalProps) {
  if (!isOpen) return null

  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-2xl',
    lg: 'max-w-4xl',
    xl: 'max-w-6xl',
    full: 'max-w-7xl'
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className={`relative bg-white rounded-xl shadow-2xl ${sizeClasses[size]} w-full max-h-[90vh] overflow-hidden`}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">{title}</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>
        
        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(90vh-80px)]">
          {children}
        </div>
      </div>
    </div>,
    document.body
  )
}

// Uso:
<Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Detalhes da Submissão">
  <SubmissionDetails data={selectedSubmission} />
</Modal>
```

#### Onde implementar:
- ✅ Modal de visualização de submissões
- ✅ Modal de configuração de aprovação
- ✅ Modal de edição de formulário
- ✅ Modal de confirmação de exclusão
- ✅ Modal de histórico de alterações

---

### **2. Dropdowns e Context Menus** ⭐ Alta Prioridade

#### Onde já implementado:
- ✅ `AdvancedDataTable.tsx` - Dropdown de status (FEITO!)

#### Onde implementar:

```typescript
// File: dashboard-app/src/components/ui/ContextMenu.tsx

import { createPortal } from 'react-dom'
import { MoreVertical, Edit, Trash2, Download, Eye } from 'lucide-react'

interface ContextMenuProps {
  isOpen: boolean
  onClose: () => void
  position: { x: number; y: number }
  actions: Array<{
    label: string
    icon: React.ReactNode
    onClick: () => void
    variant?: 'default' | 'danger'
  }>
}

export function ContextMenu({ isOpen, onClose, position, actions }: ContextMenuProps) {
  if (!isOpen) return null

  return createPortal(
    <>
      {/* Backdrop invisível */}
      <div 
        className="fixed inset-0 z-40"
        onClick={onClose}
      />
      
      {/* Menu */}
      <div 
        className="fixed z-50 bg-white rounded-lg shadow-xl border border-gray-200 py-1 min-w-[200px]"
        style={{ top: position.y, left: position.x }}
      >
        {actions.map((action, index) => (
          <button
            key={index}
            onClick={() => {
              action.onClick()
              onClose()
            }}
            className={`
              w-full flex items-center gap-3 px-4 py-2 text-sm
              transition-colors
              ${action.variant === 'danger' 
                ? 'text-red-600 hover:bg-red-50' 
                : 'text-gray-700 hover:bg-gray-50'
              }
            `}
          >
            {action.icon}
            {action.label}
          </button>
        ))}
      </div>
    </>,
    document.body
  )
}

// Uso na tabela:
const [contextMenu, setContextMenu] = useState({ isOpen: false, x: 0, y: 0, row: null })

const handleRowContextMenu = (e: React.MouseEvent, row: any) => {
  e.preventDefault()
  setContextMenu({
    isOpen: true,
    x: e.clientX,
    y: e.clientY,
    row
  })
}

<tr onContextMenu={(e) => handleRowContextMenu(e, row)}>
  {/* células */}
</tr>

<ContextMenu
  isOpen={contextMenu.isOpen}
  onClose={() => setContextMenu({ ...contextMenu, isOpen: false })}
  position={{ x: contextMenu.x, y: contextMenu.y }}
  actions={[
    { label: 'Visualizar', icon: <Eye className="w-4 h-4" />, onClick: () => viewRow() },
    { label: 'Editar', icon: <Edit className="w-4 h-4" />, onClick: () => editRow() },
    { label: 'Excluir', icon: <Trash2 className="w-4 h-4" />, onClick: () => deleteRow(), variant: 'danger' }
  ]}
/>
```

#### Onde usar:
- ✅ Menu de ações nas linhas da tabela (botão direito)
- ✅ Dropdown de filtros avançados
- ✅ Menu "Mais opções" (MoreVertical)
- ✅ Seletor de colunas visíveis
- ✅ Menu de exportação rápida

---

### **3. Tooltips Ricos** ⭐ Média Prioridade

```typescript
// File: dashboard-app/src/components/ui/RichTooltip.tsx

import { createPortal } from 'react-dom'
import { useState, useRef, useEffect } from 'react'

interface RichTooltipProps {
  trigger: React.ReactNode
  content: React.ReactNode
  placement?: 'top' | 'bottom' | 'left' | 'right'
  maxWidth?: number
}

export function RichTooltip({ trigger, content, placement = 'top', maxWidth = 300 }: RichTooltipProps) {
  const [isVisible, setIsVisible] = useState(false)
  const [position, setPosition] = useState({ top: 0, left: 0 })
  const triggerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (isVisible && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      
      const positions = {
        top: { top: rect.top - 8, left: rect.left + rect.width / 2 },
        bottom: { top: rect.bottom + 8, left: rect.left + rect.width / 2 },
        left: { top: rect.top + rect.height / 2, left: rect.left - 8 },
        right: { top: rect.top + rect.height / 2, left: rect.right + 8 }
      }
      
      setPosition(positions[placement])
    }
  }, [isVisible, placement])

  return (
    <>
      <div
        ref={triggerRef}
        onMouseEnter={() => setIsVisible(true)}
        onMouseLeave={() => setIsVisible(false)}
      >
        {trigger}
      </div>

      {isVisible && createPortal(
        <div
          className="fixed z-[60] animate-in fade-in duration-200"
          style={{
            top: position.top,
            left: position.left,
            maxWidth,
            transform: placement === 'top' || placement === 'bottom' 
              ? 'translateX(-50%)' 
              : 'translateY(-50%)'
          }}
        >
          <div className="bg-gray-900 text-white text-sm rounded-lg shadow-xl px-3 py-2">
            {content}
          </div>
        </div>,
        document.body
      )}
    </>
  )
}

// Uso:
<RichTooltip
  trigger={
    <span className="truncate">{longText}</span>
  }
  content={
    <div>
      <p className="font-semibold mb-1">Texto completo:</p>
      <p>{longText}</p>
      <p className="text-xs text-gray-400 mt-2">Clique para editar</p>
    </div>
  }
  maxWidth={400}
/>
```

#### Onde usar:
- ✅ Preview de campos longos na tabela
- ✅ Explicação de permissões e regras
- ✅ Ajuda contextual no FormBuilder
- ✅ Info sobre status de aprovação
- ✅ Preview de anexos (nome, tamanho, data)

---

### **4. Notificações/Toasts** ⭐ Média Prioridade

> **Nota:** Você já usa `react-hot-toast` que provavelmente já usa Portal!

```typescript
// File: dashboard-app/src/components/ui/NotificationCenter.tsx

import { createPortal } from 'react-dom'
import { Bell, Check, X, AlertCircle } from 'lucide-react'

interface Notification {
  id: string
  type: 'success' | 'error' | 'info' | 'warning'
  title: string
  message: string
  timestamp: Date
  read: boolean
}

export function NotificationCenter() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isOpen, setIsOpen] = useState(false)

  return createPortal(
    <div className="fixed top-4 right-4 z-50 w-96">
      {/* Ícone de notificações */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-3 bg-white rounded-full shadow-lg border border-gray-200"
      >
        <Bell className="w-6 h-6 text-gray-700" />
        {notifications.filter(n => !n.read).length > 0 && (
          <span className="absolute top-0 right-0 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
            {notifications.filter(n => !n.read).length}
          </span>
        )}
      </button>

      {/* Painel de notificações */}
      {isOpen && (
        <div className="mt-2 bg-white rounded-xl shadow-2xl border border-gray-200 max-h-[600px] overflow-y-auto">
          <div className="p-4 border-b border-gray-200">
            <h3 className="font-semibold text-gray-900">Notificações</h3>
          </div>
          
          <div className="divide-y divide-gray-100">
            {notifications.map(notification => (
              <div key={notification.id} className="p-4 hover:bg-gray-50 cursor-pointer">
                {/* Conteúdo da notificação */}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>,
    document.body
  )
}
```

#### Onde usar:
- ✅ Centro de notificações no header
- ✅ Alertas de novas submissões
- ✅ Status de upload de arquivos
- ✅ Confirmações de ações
- ✅ Avisos de erro/sucesso

---

### **5. Image Lightbox/Preview** ⭐ Baixa Prioridade

```typescript
// File: dashboard-app/src/components/ui/ImageLightbox.tsx

import { createPortal } from 'react-dom'
import { X, Download, ZoomIn, ZoomOut } from 'lucide-react'
import { useState } from 'react'

interface ImageLightboxProps {
  isOpen: boolean
  onClose: () => void
  imageUrl: string
  title?: string
}

export function ImageLightbox({ isOpen, onClose, imageUrl, title }: ImageLightboxProps) {
  const [zoom, setZoom] = useState(1)

  if (!isOpen) return null

  return createPortal(
    <div className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/50 to-transparent">
        <div className="flex items-center justify-between text-white">
          <h3 className="text-lg font-medium">{title || 'Preview de Imagem'}</h3>
          <div className="flex items-center gap-2">
            <button onClick={() => setZoom(z => Math.max(0.5, z - 0.25))} className="p-2 hover:bg-white/10 rounded">
              <ZoomOut className="w-5 h-5" />
            </button>
            <button onClick={() => setZoom(z => Math.min(3, z + 0.25))} className="p-2 hover:bg-white/10 rounded">
              <ZoomIn className="w-5 h-5" />
            </button>
            <a href={imageUrl} download className="p-2 hover:bg-white/10 rounded">
              <Download className="w-5 h-5" />
            </a>
            <button onClick={onClose} className="p-2 hover:bg-white/10 rounded">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Imagem */}
      <img
        src={imageUrl}
        alt={title}
        className="max-w-[90vw] max-h-[90vh] object-contain transition-transform duration-200"
        style={{ transform: `scale(${zoom})` }}
      />
    </div>,
    document.body
  )
}

// Uso:
<ImageLightbox
  isOpen={showLightbox}
  onClose={() => setShowLightbox(false)}
  imageUrl={submission.attachments[0].url}
  title="Comprovante de Pagamento"
/>
```

#### Onde usar:
- ✅ Preview de imagens anexadas
- ✅ Galeria de comprovantes
- ✅ Visualização de documentos
- ✅ Avatar em tela cheia

---

### **6. Date Picker Personalizado** ⭐ Média Prioridade

```typescript
// File: dashboard-app/src/components/ui/DatePicker.tsx

import { createPortal } from 'react-dom'
import { Calendar } from 'lucide-react'
import { useState, useRef, useEffect } from 'react'

export function DatePicker({ value, onChange }: { value: Date | null; onChange: (date: Date) => void }) {
  const [isOpen, setIsOpen] = useState(false)
  const [position, setPosition] = useState({ top: 0, left: 0 })
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (isOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      setPosition({
        top: rect.bottom + 8,
        left: rect.left
      })
    }
  }, [isOpen])

  return (
    <>
      <button
        ref={triggerRef}
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
      >
        <Calendar className="w-4 h-4 text-gray-500" />
        <span className="text-sm">
          {value ? value.toLocaleDateString('pt-BR') : 'Selecionar data'}
        </span>
      </button>

      {isOpen && createPortal(
        <>
          <div 
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div
            className="fixed z-50 bg-white rounded-lg shadow-xl border border-gray-200 p-4"
            style={{ top: position.top, left: position.left }}
          >
            {/* Implementar calendário aqui ou usar biblioteca como react-day-picker */}
            <div className="text-center">
              <p className="text-sm text-gray-600">Calendário personalizado</p>
            </div>
          </div>
        </>,
        document.body
      )}
    </>
  )
}
```

#### Onde usar:
- ✅ Filtros de data na tabela
- ✅ Campos de data em formulários
- ✅ Seleção de range de datas
- ✅ Agendamento de aprovações

---

### **7. Autocomplete/Combobox** ⭐ Baixa Prioridade

```typescript
// File: dashboard-app/src/components/ui/Autocomplete.tsx

import { createPortal } from 'react-dom'
import { Search } from 'lucide-react'
import { useState, useRef, useEffect } from 'react'

interface AutocompleteProps {
  options: Array<{ value: string; label: string }>
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

export function Autocomplete({ options, value, onChange, placeholder }: AutocompleteProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [position, setPosition] = useState({ top: 0, left: 0, width: 0 })
  const inputRef = useRef<HTMLInputElement>(null)

  const filteredOptions = options.filter(opt =>
    opt.label.toLowerCase().includes(search.toLowerCase())
  )

  useEffect(() => {
    if (isOpen && inputRef.current) {
      const rect = inputRef.current.getBoundingClientRect()
      setPosition({
        top: rect.bottom + 4,
        left: rect.left,
        width: rect.width
      })
    }
  }, [isOpen])

  return (
    <>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          ref={inputRef}
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {isOpen && filteredOptions.length > 0 && createPortal(
        <>
          <div 
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div
            className="fixed z-50 bg-white rounded-lg shadow-xl border border-gray-200 max-h-60 overflow-y-auto"
            style={{ top: position.top, left: position.left, width: position.width }}
          >
            {filteredOptions.map(option => (
              <button
                key={option.value}
                onClick={() => {
                  onChange(option.value)
                  setSearch(option.label)
                  setIsOpen(false)
                }}
                className="w-full text-left px-4 py-2 hover:bg-gray-50 text-sm"
              >
                {option.label}
              </button>
            ))}
          </div>
        </>,
        document.body
      )}
    </>
  )
}
```

#### Onde usar:
- ✅ Busca de formulários
- ✅ Seleção de aprovadores
- ✅ Tags e categorias
- ✅ Busca de usuários
- ✅ Filtros inteligentes

---

### **8. Command Palette (Ctrl+K)** ⭐ Baixa Prioridade

```typescript
// File: dashboard-app/src/components/ui/CommandPalette.tsx

import { createPortal } from 'react-dom'
import { Search, FileText, Users, Settings, LogOut } from 'lucide-react'
import { useState, useEffect } from 'react'

export function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setIsOpen(true)
      }
      if (e.key === 'Escape') {
        setIsOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  if (!isOpen) return null

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[20vh]">
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => setIsOpen(false)}
      />
      
      <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl">
        {/* Input */}
        <div className="flex items-center gap-3 px-4 py-4 border-b border-gray-200">
          <Search className="w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar ações, formulários, submissões..."
            className="flex-1 outline-none text-lg"
            autoFocus
          />
          <kbd className="px-2 py-1 text-xs bg-gray-100 rounded border border-gray-300">ESC</kbd>
        </div>

        {/* Comandos */}
        <div className="max-h-96 overflow-y-auto p-2">
          <div className="text-xs font-semibold text-gray-500 px-3 py-2">Ações Rápidas</div>
          <button className="w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-50 rounded-lg">
            <FileText className="w-5 h-5 text-gray-400" />
            <span>Criar novo formulário</span>
          </button>
          {/* Mais comandos... */}
        </div>
      </div>
    </div>,
    document.body
  )
}
```

#### Onde usar:
- ✅ Navegação rápida global
- ✅ Atalhos de teclado
- ✅ Busca universal
- ✅ Ações rápidas

---

## 📊 Priorização de Implementação

### **🔴 Alta Prioridade** (Implementar primeiro)

1. **Modal reutilizável** → Padronizar todos os modais
2. **Context Menu** → Melhorar UX da tabela
3. **Dropdown genérico** → Reutilizar lógica do dropdown de status

### **🟡 Média Prioridade** (Implementar em seguida)

4. **Rich Tooltips** → Melhorar preview de dados
5. **Date Picker** → Filtros de data avançados
6. **Notificações** → Sistema de alertas

### **🟢 Baixa Prioridade** (Futuro/Nice to have)

7. **Image Lightbox** → Quando adicionar uploads
8. **Autocomplete** → Melhorias de busca
9. **Command Palette** → Power users

---

## ✅ Boas Práticas

### **1. Sempre use useEffect para posicionamento**

```typescript
useEffect(() => {
  if (isOpen && triggerRef.current) {
    const rect = triggerRef.current.getBoundingClientRect()
    setPosition({ top: rect.bottom + 8, left: rect.left })
  }
}, [isOpen])
```

### **2. Sempre adicione backdrop para fechar**

```typescript
<div 
  className="fixed inset-0 z-40"
  onClick={onClose}
/>
```

### **3. Use z-index correto**

- **Modais:** z-50
- **Dropdowns:** z-40 (backdrop) + z-50 (conteúdo)
- **Tooltips:** z-60
- **Lightbox:** z-100
- **Command Palette:** z-100

### **4. Sempre limpe event listeners**

```typescript
useEffect(() => {
  const handleClick = () => { /* ... */ }
  document.addEventListener('click', handleClick)
  return () => document.removeEventListener('click', handleClick)
}, [])
```

### **5. Use position: fixed no Portal**

```typescript
style={{ 
  position: 'fixed',  // Não absolute!
  top: position.top, 
  left: position.left 
}}
```

### **6. Considere scroll e resize**

```typescript
useEffect(() => {
  const handleScroll = () => updatePosition()
  const handleResize = () => updatePosition()
  
  window.addEventListener('scroll', handleScroll, true)
  window.addEventListener('resize', handleResize)
  
  return () => {
    window.removeEventListener('scroll', handleScroll, true)
    window.removeEventListener('resize', handleResize)
  }
}, [])
```

### **7. Acessibilidade**

```typescript
// Trap focus dentro do modal
// Adicionar aria-labels
// Suportar ESC para fechar
// Focar primeiro elemento ao abrir
```

---

## 🎯 Checklist de Implementação

### Para cada componente Portal:

- [ ] Cria arquivo em `dashboard-app/src/components/ui/`
- [ ] Usa `createPortal(element, document.body)`
- [ ] Adiciona backdrop clicável para fechar
- [ ] Calcula posição com `getBoundingClientRect()`
- [ ] Usa `position: fixed` e z-index adequado
- [ ] Adiciona tratamento de ESC para fechar
- [ ] Limpa event listeners no cleanup
- [ ] Testa com scroll da página
- [ ] Testa em telas pequenas
- [ ] Adiciona animações de entrada/saída
- [ ] Documenta props e uso
- [ ] Adiciona exemplo no Storybook (se houver)

---

## 📚 Referências

- [React Portal Docs](https://react.dev/reference/react-dom/createPortal)
- [Headless UI](https://headlessui.com/) - Exemplos de componentes acessíveis
- [Radix UI](https://www.radix-ui.com/) - Primitivos com Portal
- [Floating UI](https://floating-ui.com/) - Biblioteca para posicionamento

---

## 📝 Notas Finais

- **Performance:** Portal tem overhead mínimo, não se preocupe
- **SEO:** Portal não afeta SEO (renderiza no client)
- **SSR:** Portal só funciona no client, use verificação `typeof window !== 'undefined'`
- **Testing:** Use `screen.getByRole()` do Testing Library, funciona com Portal
- **DevTools:** Portal aparece na árvore do React DevTools normalmente

---

**Última atualização:** 10 de Outubro de 2025  
**Implementação já feita:** Dropdown de status em `AdvancedDataTable.tsx`  
**Próximas implementações:** Modal reutilizável + Context Menu


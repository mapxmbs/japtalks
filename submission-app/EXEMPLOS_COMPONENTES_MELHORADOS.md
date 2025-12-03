# 🎨 Exemplos de Componentes Melhorados

## 🎯 Guia Prático de Uso

Este documento apresenta exemplos práticos de como usar os novos componentes e sistema de cores.

---

## 1️⃣ Buttons (Botões)

### Variantes Básicas
```tsx
// Primary (Padrão)
<Button variant="primary">Enviar Formulário</Button>

// Secondary
<Button variant="secondary">Cancelar</Button>

// Success
<Button variant="success">Aprovar</Button>

// Danger
<Button variant="danger">Excluir</Button>

// Warning
<Button variant="warning">Atenção</Button>

// Info
<Button variant="info">Saiba Mais</Button>
```

### Variantes Outline
```tsx
// Outline básico
<Button variant="outline">Voltar</Button>

// Outline com cor primária
<Button variant="outline-primary">Ver Detalhes</Button>

// Ghost (sem borda)
<Button variant="ghost">Editar</Button>
```

### Variante Especial - Gradient
```tsx
// Botão com gradiente moderno
<Button variant="gradient" size="lg">
  🚀 Começar Agora
</Button>
```

### Tamanhos
```tsx
<Button size="sm">Pequeno</Button>
<Button size="md">Médio (padrão)</Button>
<Button size="lg">Grande</Button>
<Button size="xl">Extra Grande</Button>
```

### Com Ícones
```tsx
import { Send, Download, Trash2 } from 'lucide-react'

// Ícone à esquerda (padrão)
<Button icon={<Send />} variant="primary">
  Enviar
</Button>

// Ícone à direita
<Button icon={<Download />} iconPosition="right" variant="outline">
  Download
</Button>

// Apenas ícone
<Button variant="danger" size="sm">
  <Trash2 className="w-4 h-4" />
</Button>
```

### Estados Especiais
```tsx
// Loading
<Button isLoading>Processando...</Button>

// Disabled
<Button disabled>Indisponível</Button>

// Full Width
<Button fullWidth variant="gradient">
  Continuar
</Button>
```

---

## 2️⃣ Badges

### Variantes Básicas
```tsx
import { Badge } from '@/components/ui/Badge'

<Badge variant="primary">Novo</Badge>
<Badge variant="success">Ativo</Badge>
<Badge variant="warning">Pendente</Badge>
<Badge variant="danger">Rejeitado</Badge>
<Badge variant="info">Informação</Badge>
<Badge variant="neutral">Arquivado</Badge>
```

### Tamanhos
```tsx
<Badge size="sm">Pequeno</Badge>
<Badge size="md">Médio</Badge>
<Badge size="lg">Grande</Badge>
```

### Badge Sólido
```tsx
<Badge variant="primary" solid>
  Premium
</Badge>
```

### Badge com Ícone
```tsx
import { Check, AlertCircle } from 'lucide-react'

<Badge variant="success" icon={<Check />}>
  Aprovado
</Badge>

<Badge variant="danger" icon={<AlertCircle />}>
  Erro
</Badge>
```

### Badge Removível
```tsx
<Badge 
  variant="primary" 
  removable 
  onRemove={() => console.log('Removido')}
>
  Tag Removível
</Badge>
```

### BadgeDot (com indicador)
```tsx
import { BadgeDot } from '@/components/ui/Badge'

<BadgeDot variant="success" pulse>
  Online
</BadgeDot>

<BadgeDot variant="danger">
  Offline
</BadgeDot>
```

### BadgeCount (contador)
```tsx
import { BadgeCount } from '@/components/ui/Badge'

// Contador simples
<BadgeCount count={5} variant="danger" />

// Com máximo
<BadgeCount count={150} max={99} variant="primary" />
// Exibe: "99+"

// Ocultar quando zero
<BadgeCount count={0} showZero={false} />
```

### BadgeStatus (status do usuário)
```tsx
import { BadgeStatus } from '@/components/ui/Badge'

// Com texto
<BadgeStatus status="online" showText />
<BadgeStatus status="busy" showText />
<BadgeStatus status="away" showText />
<BadgeStatus status="offline" showText />

// Apenas indicador
<BadgeStatus status="online" showText={false} />
```

---

## 3️⃣ Cards

### Card Básico
```tsx
import { Card } from '@/components/ui/Card'

<Card>
  <h2>Título do Card</h2>
  <p>Conteúdo do card...</p>
</Card>
```

### Card Elevado
```tsx
<Card elevated>
  Card com shadow mais pronunciado
</Card>
```

### Card Interativo
```tsx
<Card 
  interactive 
  onClick={() => console.log('Clicado')}
>
  Card clicável com hover effects
</Card>
```

### Card com Gradiente
```tsx
<Card gradient>
  <h2 className="text-white">Card Premium</h2>
  <p className="text-white/90">Com gradiente de fundo</p>
</Card>
```

### Card Sem Borda
```tsx
<Card bordered={false}>
  Card sem borda
</Card>
```

### Tamanhos de Padding
```tsx
<Card padding="none">Sem padding</Card>
<Card padding="sm">Padding pequeno</Card>
<Card padding="md">Padding médio (padrão)</Card>
<Card padding="lg">Padding grande</Card>
<Card padding="xl">Padding extra grande</Card>
```

### Card Completo com Sub-componentes
```tsx
import { 
  Card, 
  CardHeader, 
  CardTitle, 
  CardDescription, 
  CardFooter 
} from '@/components/ui/Card'

<Card elevated>
  <CardHeader>
    <CardTitle>Título Principal</CardTitle>
    <CardDescription>
      Descrição complementar do card
    </CardDescription>
  </CardHeader>
  
  <div className="space-y-4">
    {/* Conteúdo principal */}
    <p>Conteúdo do card...</p>
  </div>
  
  <CardFooter>
    <Button variant="primary">Ação Principal</Button>
    <Button variant="outline">Cancelar</Button>
  </CardFooter>
</Card>
```

### CardStats (Estatísticas)
```tsx
import { CardStats } from '@/components/ui/Card'
import { Users, TrendingUp } from 'lucide-react'

<CardStats
  label="Total de Usuários"
  value="1,234"
  icon={<Users />}
  trend="up"
  trendValue="+12.5%"
/>

<CardStats
  label="Taxa de Conversão"
  value="89%"
  icon={<TrendingUp />}
  trend="down"
  trendValue="-3.2%"
/>
```

---

## 4️⃣ Classes Utilitárias

### Alerts
```tsx
<div className="alert-success">
  <p>✅ Formulário enviado com sucesso!</p>
</div>

<div className="alert-warning">
  <p>⚠️ Atenção: Verifique os campos obrigatórios</p>
</div>

<div className="alert-danger">
  <p>❌ Erro ao processar sua solicitação</p>
</div>

<div className="alert-info">
  <p>ℹ️ Seus dados estão sendo processados</p>
</div>
```

### Hover Effects
```tsx
// Lift effect
<div className="card hover-lift">
  Card que levanta no hover
</div>

// Scale effect
<button className="hover-scale">
  Botão que aumenta no hover
</button>

// Glow effect
<div className="card hover-glow">
  Card com efeito glow
</div>
```

### Glassmorphism
```tsx
// Glass light
<div className="glass p-6 rounded-xl">
  <h3>Efeito Glass</h3>
  <p>Fundo translúcido com blur</p>
</div>

// Glass dark
<div className="glass-dark p-6 rounded-xl text-white">
  <h3>Glass Dark</h3>
  <p>Versão escura do efeito</p>
</div>
```

### Text Gradients
```tsx
<h1 className="text-gradient-primary text-4xl font-bold">
  Título com Gradiente
</h1>

<h2 className="text-gradient-success text-3xl font-bold">
  Sucesso com Estilo
</h2>
```

### Focus States
```tsx
// Anel de foco padrão
<button className="focus-ring">
  Botão com foco acessível
</button>

// Anel de foco interno
<input className="focus-ring-inset" />
```

---

## 5️⃣ Inputs Melhorados

### Estados Visuais
```tsx
// Input padrão
<input className="input" placeholder="Digite algo..." />

// Input com sucesso
<input className="input-success" value="email@valido.com" />

// Input com erro
<input className="input-error" placeholder="Campo obrigatório" />

// Input com warning
<input className="input-warning" placeholder="Verificar formato" />
```

### Form Field Completo
```tsx
<div className="form-field">
  <label className="form-label">
    Email <span className="form-required">*</span>
  </label>
  <input 
    type="email" 
    className="input" 
    placeholder="seu@email.com"
  />
  <p className="form-help">
    Enviaremos um código de confirmação
  </p>
</div>

{/* Com erro */}
<div className="form-field">
  <label className="form-label">
    Senha <span className="form-required">*</span>
  </label>
  <input 
    type="password" 
    className="input-error"
  />
  <p className="form-error">
    ⚠️ A senha deve ter no mínimo 8 caracteres
  </p>
</div>
```

---

## 6️⃣ Menu de Acessibilidade

### Implementação
```tsx
import { AccessibilityMenu } from '@/components/ui/AccessibilityMenu'

function App() {
  return (
    <div>
      {/* Seu conteúdo */}
      
      {/* Menu flutuante de acessibilidade */}
      <AccessibilityMenu />
    </div>
  )
}
```

### Hook de Alto Contraste
```tsx
import { useHighContrast } from '@/hooks/useHighContrast'

function Settings() {
  const { highContrast, toggleHighContrast } = useHighContrast()
  
  return (
    <div>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={highContrast}
          onChange={toggleHighContrast}
        />
        Modo de Alto Contraste
      </label>
    </div>
  )
}
```

---

## 7️⃣ Exemplos de Layouts

### Hero Section
```tsx
<section className="bg-gradient-to-br from-primary-50 to-accent-50 py-20">
  <div className="container mx-auto px-4 text-center">
    <h1 className="text-gradient-primary text-5xl font-bold mb-6">
      Bem-vindo ao JAPHub
    </h1>
    <p className="text-xl text-neutral-600 mb-8 max-w-2xl mx-auto">
      Gerencie suas submissões de formulários com facilidade
    </p>
    <div className="flex gap-4 justify-center">
      <Button variant="gradient" size="xl">
        Começar Agora
      </Button>
      <Button variant="outline-primary" size="xl">
        Saiba Mais
      </Button>
    </div>
  </div>
</section>
```

### Card Grid de Estatísticas
```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
  <CardStats
    label="Total de Formulários"
    value="156"
    icon={<FileText />}
    trend="up"
    trendValue="+12%"
  />
  <CardStats
    label="Submissões Hoje"
    value="42"
    icon={<Send />}
    trend="up"
    trendValue="+8%"
  />
  <CardStats
    label="Taxa de Aprovação"
    value="94%"
    icon={<CheckCircle />}
    trend="neutral"
  />
  <CardStats
    label="Tempo Médio"
    value="3.5 min"
    icon={<Clock />}
    trend="down"
    trendValue="-15%"
  />
</div>
```

### Lista de Formulários
```tsx
<div className="space-y-4">
  {forms.map(form => (
    <Card key={form.id} interactive hover>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-lg font-bold text-neutral-900">
              {form.title}
            </h3>
            <BadgeDot variant="success" pulse>
              Ativo
            </BadgeDot>
          </div>
          <p className="text-neutral-600 mb-4">
            {form.description}
          </p>
          <div className="flex gap-2">
            <Badge variant="neutral" size="sm">
              {form.sector}
            </Badge>
            <Badge variant="info" size="sm">
              {form.fieldCount} campos
            </Badge>
          </div>
        </div>
        <Button variant="primary">
          Preencher
        </Button>
      </div>
    </Card>
  ))}
</div>
```

### Modal com Glassmorphism
```tsx
<div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
  <div className="glass max-w-md w-full rounded-2xl p-6 animate-scale-in">
    <CardHeader>
      <CardTitle>Confirmar Ação</CardTitle>
      <CardDescription>
        Esta ação não pode ser desfeita
      </CardDescription>
    </CardHeader>
    
    <div className="py-4">
      <p>Tem certeza que deseja continuar?</p>
    </div>
    
    <CardFooter>
      <Button variant="outline" fullWidth>
        Cancelar
      </Button>
      <Button variant="danger" fullWidth>
        Confirmar
      </Button>
    </CardFooter>
  </div>
</div>
```

---

## 🎨 Paleta de Cores Visual

### Primary (Indigo)
```
50  ████ #eef2ff
100 ████ #e0e7ff
200 ████ #c7d2fe
300 ████ #a5b4fc
400 ████ #818cf8
500 ████ #6366f1 ← Principal
600 ████ #4f46e5
700 ████ #4338ca
800 ████ #3730a3
900 ████ #312e81
```

### Success (Verde)
```
500 ████ #10b981 ← Principal
600 ████ #059669
```

### Warning (Âmbar)
```
500 ████ #f59e0b ← Principal
600 ████ #d97706
```

### Danger (Vermelho)
```
500 ████ #ef4444 ← Principal
600 ████ #dc2626
```

---

## 📱 Exemplos Mobile-Friendly

Todos os componentes são responsivos por padrão:

```tsx
// Botões responsivos
<Button 
  size="sm" 
  className="sm:size-md lg:size-lg"
>
  Responsivo
</Button>

// Cards responsivos
<Card padding="sm" className="sm:padding-md lg:padding-lg">
  Padding adaptativo
</Card>

// Grid responsivo
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
  {/* Cards */}
</div>
```

---

## 🚀 Dicas de Uso

1. **Use variantes semânticas**: `success`, `warning`, `danger` comunicam significado
2. **Combine gradientes com cautela**: Use em CTAs principais
3. **Alto contraste**: Sempre disponível para acessibilidade
4. **Focus visível**: Todos os componentes têm estados de foco
5. **Animações sutis**: Melhoram UX sem distrair

---

Explore e combine os componentes para criar interfaces modernas e acessíveis! 🎉



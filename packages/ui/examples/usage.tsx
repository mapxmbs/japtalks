/**
 * @japhub/ui - Example usage
 *
 * Usage in your app:
 * 1. Install: npm install @japhub/ui
 * 2. Add Tailwind preset in tailwind.config.js:
 *    module.exports = { presets: [require('@japhub/ui/tailwind.preset.js')], content: ['./src/**\/*.{js,ts,jsx,tsx}', './node_modules/@japhub/ui/dist/**\/*.js'] }
 * 3. Import components: import { Button, Card, Modal, ... } from '@japhub/ui';
 */

import React, { useState } from 'react';
import {
  Button,
  Card,
  Sidebar,
  Topbar,
  PageHeader,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Modal,
  MetricCard,
  MetricGrid,
  Badge,
  EmptyState,
  Spinner,
  Skeleton,
  Pagination,
  Footer,
} from '@japhub/ui';
import { Home, FileText, Settings, Wallet, AlertCircle } from 'lucide-react';

// ----- Button examples -----
export function ButtonExamples() {
  return (
    <div className="flex flex-wrap gap-4">
      <Button variant="primary">Primary</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="outline">Outline</Button>
      <Button variant="success">Success</Button>
      <Button variant="error">Error</Button>
      <Button variant="info">Info</Button>
      <Button size="sm">Small</Button>
      <Button size="lg">Large</Button>
      <Button isLoading>Loading</Button>
    </div>
  );
}

// ----- Card examples -----
export function CardExamples() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Card variant="outline" className="p-6">
        <h3 className="font-semibold text-japhub-black">Card outline</h3>
        <p className="mt-2 text-sm text-japhub-gray-medium">Content here.</p>
      </Card>
      <Card variant="elevated" className="p-6">
        <h3 className="font-semibold text-japhub-black">Card elevated</h3>
        <p className="mt-2 text-sm text-japhub-gray-medium">With shadow.</p>
      </Card>
      <Card variant="flat" className="p-6">
        <h3 className="font-semibold text-japhub-black">Card flat</h3>
        <p className="mt-2 text-sm text-japhub-gray-medium">No shadow.</p>
      </Card>
    </div>
  );
}

// ----- Sidebar + Topbar + PageHeader example -----
export function LayoutExample() {
  return (
    <div className="flex min-h-screen bg-japhub-gray-light text-japhub-black">
      <Sidebar
        width="md"
        header={
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-japhub-gray-dark px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-white">
              JAPFINANCE
            </span>
          </div>
        }
        footer={<div className="text-xs text-japhub-gray-medium">JAPHub v1.0</div>}
      >
        <nav className="space-y-1">
          <a
            href="#"
            className="flex items-center gap-3 rounded-lg border-2 border-japhub-gray-dark bg-japhub-gray-dark p-4 text-white"
          >
            <Home className="h-5 w-5" />
            <span className="font-semibold text-sm">Dashboard</span>
          </a>
          <a
            href="#"
            className="flex items-center gap-3 rounded-lg border-2 border-neutral-200 p-4 hover:border-japhub-gray-medium hover:bg-japhub-gray-light"
          >
            <FileText className="h-5 w-5" />
            <span className="font-semibold text-sm">Solicitações</span>
          </a>
          <a
            href="#"
            className="flex items-center gap-3 rounded-lg border-2 border-neutral-200 p-4 hover:border-japhub-gray-medium hover:bg-japhub-gray-light"
          >
            <Settings className="h-5 w-5" />
            <span className="font-semibold text-sm">Configurações</span>
          </a>
        </nav>
      </Sidebar>
      <div className="flex flex-1 flex-col min-w-0">
        <Topbar
          title="Panorama Financeiro"
          subtitle="Acompanhe indicadores e SLAs em tempo real."
          actions={
            <>
              <Button variant="outline" size="sm">Filtros</Button>
              <Button size="sm">Nova solicitação</Button>
            </>
          }
        />
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          <PageHeader
            title="Dashboard"
            description="Visão geral do período selecionado"
            icon={<Wallet className="h-6 w-6 sm:h-7 sm:w-7" />}
            actions={<Button>Atualizar</Button>}
          />
          <div className="mt-8">
            <MetricGrid columns={4}>
              <MetricCard
                title="Total solicitado"
                value="R$ 125.000,00"
                caption="Soma das solicitações"
                icon={Wallet}
                variant="info"
              />
              <MetricCard
                title="Alertas"
                value="3"
                caption="Vencidas ou próximas"
                icon={AlertCircle}
                variant="error"
              />
              <MetricCard title="Solicitações" value="42" icon={FileText} variant="neutral" />
              <MetricCard
                title="Concluídos"
                value="28"
                trend={{ value: '+12%', direction: 'up' }}
                icon={Wallet}
                variant="success"
              />
            </MetricGrid>
          </div>
          <Footer className="mt-12">
            <p className="text-sm text-japhub-gray-medium">Tradição que guia. Inovação que transforma.</p>
          </Footer>
        </main>
      </div>
    </div>
  );
}

// ----- Table + Pagination example -----
export function TableExample() {
  const [page, setPage] = useState(1);
  const totalPages = 5;
  const totalItems = 48;
  const pageSize = 10;

  return (
    <div className="space-y-4">
      <Card variant="outline" className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Descrição</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Valor</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>#001</TableCell>
              <TableCell>Fornecedor A</TableCell>
              <TableCell><Badge variant="success">Pago</Badge></TableCell>
              <TableCell className="text-right">R$ 1.250,00</TableCell>
            </TableRow>
            <TableRow>
              <TableCell>#002</TableCell>
              <TableCell>Fornecedor B</TableCell>
              <TableCell><Badge variant="warning">Pendente</Badge></TableCell>
              <TableCell className="text-right">R$ 3.400,00</TableCell>
            </TableRow>
            <TableRow>
              <TableCell>#003</TableCell>
              <TableCell>Fornecedor C</TableCell>
              <TableCell><Badge variant="neutral">Rascunho</Badge></TableCell>
              <TableCell className="text-right">R$ 890,00</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Card>
      <Pagination
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        totalItems={totalItems}
        pageSize={pageSize}
      />
    </div>
  );
}

// ----- Modal example -----
export function ModalExample() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>Abrir modal</Button>
      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title="Título do modal"
        description="Descrição opcional do conteúdo."
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={() => setOpen(false)}>Confirmar</Button>
          </>
        }
      >
        <p className="text-sm text-japhub-gray-medium">
          Conteúdo do modal. Formulários, listas ou qualquer conteúdo podem ser colocados aqui.
        </p>
      </Modal>
    </>
  );
}

// ----- EmptyState, Spinner, Skeleton -----
export function FeedbackExamples() {
  return (
    <div className="space-y-8">
      <div>
        <h3 className="mb-2 font-semibold text-japhub-black">EmptyState</h3>
        <EmptyState
          icon={FileText}
          title="Nenhum item encontrado"
          description="Você ainda não possui solicitações. Comece criando sua primeira solicitação."
          action={{ label: 'Criar solicitação', onClick: () => {} }}
        />
      </div>
      <div>
        <h3 className="mb-2 font-semibold text-japhub-black">Spinner</h3>
        <div className="flex gap-6">
          <Spinner size="sm" />
          <Spinner size="md" />
          <Spinner size="lg" />
          {/* With JAPHub logo: <Spinner size="md"><img src={logoUrl} alt="" className="h-10 w-10" /></Spinner> */}
        </div>
      </div>
      <div>
        <h3 className="mb-2 font-semibold text-japhub-black">Skeleton</h3>
        <div className="space-y-2">
          <Skeleton width="100%" height={24} />
          <Skeleton width="80%" height={24} />
          <Skeleton width="60%" height={24} />
          <Skeleton width="100%" height={80} className="rounded-xl" />
        </div>
      </div>
    </div>
  );
}

import type { Meta, StoryObj } from '@storybook/react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Button } from '../../components/forms/Button';
import { Wallet } from 'lucide-react';

const meta: Meta<typeof PageHeader> = {
  title: 'Layout/PageHeader',
  component: PageHeader,
  tags: ['autodocs'],
};

export default meta;

type Story = StoryObj<typeof PageHeader>;

export const Default: Story = {
  args: {
    title: 'Dashboard',
    description: 'Visão geral do período selecionado',
    icon: <Wallet className="h-6 w-6 sm:h-7 sm:w-7" />,
    actions: <Button>Atualizar</Button>,
  },
};

export const WithoutIcon: Story = {
  args: {
    title: 'Configurações',
    description: 'Gerencie as preferências do sistema',
    actions: <Button variant="secondary">Cancelar</Button>,
  },
};

export const Minimal: Story = {
  args: {
    title: 'Relatórios',
  },
};

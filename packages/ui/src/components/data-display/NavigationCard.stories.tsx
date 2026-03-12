import type { Meta, StoryObj } from '@storybook/react';
import { NavigationCard } from '../../components/data-display/NavigationCard';
import { Home, FileText } from 'lucide-react';

const meta: Meta<typeof NavigationCard> = {
  title: 'Data Display/NavigationCard',
  component: NavigationCard,
  tags: ['autodocs'],
};

export default meta;

type Story = StoryObj<typeof NavigationCard>;

export const Default: Story = {
  args: {
    label: 'Dashboard',
    description: 'Visão geral e métricas',
    icon: Home,
    onClick: () => {},
  },
};

export const Active: Story = {
  args: {
    label: 'Solicitações',
    description: 'Fluxo digitalizado',
    icon: FileText,
    active: true,
    onClick: () => {},
  },
};

export const AsLink: Story = {
  args: {
    label: 'Dashboard',
    description: 'Visão geral',
    icon: Home,
    href: '#',
  },
};

import type { Meta, StoryObj } from '@storybook/react';
import { EmptyState } from '../../components/feedback/EmptyState';
import { FileText } from 'lucide-react';

const meta: Meta<typeof EmptyState> = {
  title: 'Feedback/EmptyState',
  component: EmptyState,
  tags: ['autodocs'],
};

export default meta;

type Story = StoryObj<typeof EmptyState>;

export const Default: Story = {
  args: {
    icon: FileText,
    title: 'Nenhum item encontrado',
    description: 'Você ainda não possui solicitações. Comece criando sua primeira solicitação de pagamento.',
    action: {
      label: 'Criar solicitação',
      onClick: () => {},
    },
  },
};

export const WithoutAction: Story = {
  args: {
    icon: FileText,
    title: 'Nenhum resultado',
    description: 'Não há itens que correspondam aos filtros aplicados.',
  },
};

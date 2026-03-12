import type { Meta, StoryObj } from '@storybook/react';
import { MetricCard } from '../../components/data-display/MetricCard';
import { Wallet, AlertTriangle, TrendingUp } from 'lucide-react';

const meta: Meta<typeof MetricCard> = {
  title: 'Data Display/MetricCard',
  component: MetricCard,
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'select', options: ['neutral', 'success', 'error', 'warning', 'info'] },
  },
};

export default meta;

type Story = StoryObj<typeof MetricCard>;

export const Default: Story = {
  args: {
    title: 'Total solicitado',
    value: 'R$ 125.000,00',
    caption: 'Soma das solicitações',
    icon: Wallet,
    variant: 'info',
  },
};

export const Variants: Story = {
  render: () => (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <MetricCard
        title="Neutral"
        value="42"
        caption="Items"
        icon={Wallet}
        variant="neutral"
      />
      <MetricCard
        title="Success"
        value="R$ 50.000"
        caption="Pago"
        icon={TrendingUp}
        variant="success"
      />
      <MetricCard
        title="Error"
        value="3"
        caption="Alertas"
        icon={AlertTriangle}
        variant="error"
      />
      <MetricCard
        title="Info"
        value="28"
        caption="Concluídos"
        icon={Wallet}
        variant="info"
        trend={{ value: '+12%', direction: 'up' }}
      />
    </div>
  ),
};

export const WithTrend: Story = {
  args: {
    title: 'Aprovação',
    value: '94%',
    caption: 'Últimos 30 dias',
    icon: TrendingUp,
    variant: 'success',
    trend: { value: '+5%', direction: 'up' },
  },
};

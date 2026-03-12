import type { Meta, StoryObj } from '@storybook/react';
import { Card } from '../../components/data-display/Card';

const meta: Meta<typeof Card> = {
  title: 'Data Display/Card',
  component: Card,
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'select', options: ['elevated', 'outline', 'flat'] },
  },
};

export default meta;

type Story = StoryObj<typeof Card>;

export const Default: Story = {
  args: {
    children: (
      <div className="p-6">
        <h3 className="font-semibold text-japhub-black">Card title</h3>
        <p className="mt-2 text-sm text-japhub-gray-medium">Card content goes here.</p>
      </div>
    ),
    variant: 'outline',
  },
};

export const Variants: Story = {
  render: () => (
    <div className="grid gap-4 sm:grid-cols-3">
      <Card variant="outline" className="p-6">
        <h3 className="font-semibold text-japhub-black">Outline</h3>
        <p className="mt-2 text-sm text-japhub-gray-medium">Default border and shadow.</p>
      </Card>
      <Card variant="elevated" className="p-6">
        <h3 className="font-semibold text-japhub-black">Elevated</h3>
        <p className="mt-2 text-sm text-japhub-gray-medium">Stronger shadow.</p>
      </Card>
      <Card variant="flat" className="p-6">
        <h3 className="font-semibold text-japhub-black">Flat</h3>
        <p className="mt-2 text-sm text-japhub-gray-medium">No shadow.</p>
      </Card>
    </div>
  ),
};

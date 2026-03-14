import type { Meta, StoryObj } from '@storybook/react';
import { Spinner } from '../../components/feedback/Spinner';

const meta: Meta<typeof Spinner> = {
  title: 'Feedback/Spinner',
  component: Spinner,
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'select', options: ['sm', 'md', 'lg'] },
  },
};

export default meta;

type Story = StoryObj<typeof Spinner>;

export const Default: Story = {
  args: {
    size: 'md',
  },
};

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-8">
      <Spinner size="sm" />
      <Spinner size="md" />
      <Spinner size="lg" />
    </div>
  ),
};

export const WithLogo: Story = {
  args: {
    size: 'md',
    children: (
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-japhub-gray-dark text-white font-bold">
        J
      </div>
    ),
  },
};

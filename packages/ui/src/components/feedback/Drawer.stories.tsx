import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Drawer } from '../../components/feedback/Drawer';
import { Button } from '../../components/forms/Button';

const meta: Meta<typeof Drawer> = {
  title: 'Feedback/Drawer',
  component: Drawer,
  tags: ['autodocs'],
  argTypes: {
    side: { control: 'select', options: ['left', 'right'] },
    size: { control: 'select', options: ['sm', 'md', 'lg', 'xl'] },
  },
};

export default meta;

type Story = StoryObj<typeof Drawer>;

export const Default: Story = {
  render: function Render() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Abrir drawer</Button>
        <Drawer
          isOpen={open}
          onClose={() => setOpen(false)}
          title="Título do drawer"
          footer={<Button onClick={() => setOpen(false)}>Fechar</Button>}
        >
          <p className="text-sm text-japhub-gray-medium">Conteúdo do drawer.</p>
        </Drawer>
      </>
    );
  },
};

export const RightSide: Story = {
  args: { side: 'right' },
};

export const LeftSide: Story = {
  args: { side: 'left' },
};

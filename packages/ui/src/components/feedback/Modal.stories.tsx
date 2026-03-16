import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Modal } from '../../components/feedback/Modal';
import { Button } from '../../components/forms/Button';

const meta: Meta<typeof Modal> = {
  title: 'Feedback/Modal',
  component: Modal,
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'select', options: ['sm', 'md', 'lg', 'xl'] },
  },
};

export default meta;

type Story = StoryObj<typeof Modal>;

export const Default: Story = {
  render: function Render() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Abrir modal</Button>
        <Modal
          isOpen={open}
          onClose={() => setOpen(false)}
          title="Título do modal"
          description="Descrição opcional do conteúdo."
          footer={
            <>
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={() => setOpen(false)}>Confirmar</Button>
            </>
          }
        >
          <p className="text-sm text-japhub-gray-medium">
            Conteúdo do modal. Formulários ou qualquer conteúdo podem ser colocados aqui.
          </p>
        </Modal>
      </>
    );
  },
};

export const Sizes: Story = {
  render: function Render() {
    const [size, setSize] = useState<'sm' | 'md' | 'lg' | 'xl'>('md');
    const [open, setOpen] = useState(false);
    return (
      <>
        <div className="flex gap-2">
          {(['sm', 'md', 'lg', 'xl'] as const).map((s) => (
            <Button key={s} onClick={() => { setSize(s); setOpen(true); }}>
              {s}
            </Button>
          ))}
        </div>
        <Modal
          isOpen={open}
          onClose={() => setOpen(false)}
          title={`Modal ${size}`}
          size={size}
          footer={<Button onClick={() => setOpen(false)}>Fechar</Button>}
        >
          <p className="text-sm text-japhub-gray-medium">Tamanho: {size}</p>
        </Modal>
      </>
    );
  },
};

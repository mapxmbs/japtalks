import type { Meta, StoryObj } from '@storybook/react';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '../../components/data-display/Table';
import { Badge } from '../../components/data-display/Badge';
import { Card } from '../../components/data-display/Card';

const meta: Meta<typeof Table> = {
  title: 'Data Display/Table',
  component: Table,
  tags: ['autodocs'],
};

export default meta;

type Story = StoryObj<typeof Table>;

export const Default: Story = {
  render: () => (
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
            <TableCell>
              <Badge variant="success">Pago</Badge>
            </TableCell>
            <TableCell className="text-right">R$ 1.250,00</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>#002</TableCell>
            <TableCell>Fornecedor B</TableCell>
            <TableCell>
              <Badge variant="warning">Pendente</Badge>
            </TableCell>
            <TableCell className="text-right">R$ 3.400,00</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>#003</TableCell>
            <TableCell>Fornecedor C</TableCell>
            <TableCell>
              <Badge variant="neutral">Rascunho</Badge>
            </TableCell>
            <TableCell className="text-right">R$ 890,00</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </Card>
  ),
};

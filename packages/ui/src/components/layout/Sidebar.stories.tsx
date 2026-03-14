import type { Meta, StoryObj } from '@storybook/react';
import {
  Sidebar,
  SidebarHeader,
  SidebarNavigation,
  SidebarFooter,
} from './index';
import { SidebarItem, SidebarGroup } from '../navigation';
import { Home, FileText, Settings, Wallet } from 'lucide-react';

const meta: Meta<typeof Sidebar> = {
  title: 'Layout/Sidebar',
  component: Sidebar,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
  },
};

export default meta;

type Story = StoryObj<typeof Sidebar>;

export const Default: Story = {
  args: {
    header: (
      <SidebarHeader>
        <span className="rounded-lg bg-japhub-gray-dark px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-white">
          JAPFINANCE
        </span>
      </SidebarHeader>
    ),
    navigation: (
      <SidebarNavigation>
        <SidebarGroup label="Principal">
          <SidebarItem icon={Home} href="#" active>
            Dashboard
          </SidebarItem>
          <SidebarItem icon={FileText} href="#">
            Solicitações
          </SidebarItem>
        </SidebarGroup>
        <SidebarGroup label="Config">
          <SidebarItem icon={Settings} href="#">
            Configurações
          </SidebarItem>
        </SidebarGroup>
      </SidebarNavigation>
    ),
    footer: (
      <SidebarFooter>
        <div className="text-xs text-white/70">JAPHub v1.0</div>
      </SidebarFooter>
    ),
    variant: 'light',
  },
  render: (args) => (
    <div className="flex min-h-screen">
      <Sidebar {...args} />
      <main className="flex-1 p-8">
        <p className="text-japhub-gray-medium">Main content area</p>
      </main>
    </div>
  ),
};

export const DarkVariant: Story = {
  args: {
    header: (
      <SidebarHeader>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10">
            <Wallet className="h-5 w-5 text-white" />
          </div>
          <span className="font-display text-xl font-extrabold text-white tracking-tight">JAPHUB</span>
        </div>
      </SidebarHeader>
    ),
    navigation: (
      <SidebarNavigation>
        <SidebarItem icon={Home} href="#" active>
          Dashboard
        </SidebarItem>
        <SidebarItem icon={FileText} href="#">
          Solicitações
        </SidebarItem>
      </SidebarNavigation>
    ),
    variant: 'dark',
  },
  render: (args) => (
    <div className="flex min-h-screen bg-japhub-gray-light">
      <Sidebar {...args} />
      <main className="flex-1 p-8">
        <p className="text-japhub-gray-medium">Main content</p>
      </main>
    </div>
  ),
};

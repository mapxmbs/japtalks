import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string;
  change: string;
  icon: LucideIcon;
  color: 'blue' | 'green' | 'purple' | 'orange' | 'red';
}

export function StatCard({ title, value, change, icon: Icon }: StatCardProps) {
  const isPositive = change.startsWith('+');

  return (
    <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 duration-200 transition-all">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[14px] text-[#827F7F] mb-1">{title}</p>
          <p className="text-[24px] font-semibold text-black">{value}</p>
          <p className={`text-[14px] mt-2 ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
            {change} vs. mês anterior
          </p>
        </div>
        <div className="w-10 h-10 rounded-[12px] bg-black text-white flex items-center justify-center flex-shrink-0">
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

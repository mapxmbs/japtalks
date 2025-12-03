import { PaymentRequest } from '../../services/types';
import { formatCurrencyBRL } from '../../utils/transformers';
import { TableStatusBadge } from './TableStatusBadge';
import { TableTypeBadge } from './TableTypeBadge';
import { TableDueDatePill } from './TableDueDatePill';
import { FileText } from 'lucide-react';
import { TableHeaderCell } from './TableHeaderCell';
import { ColumnConfig } from '../../hooks/useTablePreferences';
import { Tooltip } from '../ui/Tooltip';

export const renderTableHeader = (
  column: ColumnConfig,
  sortBy?: string,
  sortOrder?: 'asc' | 'desc',
  onSort?: (column: string) => void,
  isLastColumn?: boolean
) => {
  const columnConfig: Record<string, { label: string; sortKey?: string; align?: 'left' | 'right' | 'center' }> = {
    id: { label: 'ID', sortKey: 'id' },
    requester: { label: 'Solicitante', sortKey: 'requester' },
    createdAt: { label: 'Data', sortKey: 'createdAt' },
    requestType: { label: 'Tipo', sortKey: 'requestType' },
    status: { label: 'Status', sortKey: 'status' },
    amount: { label: 'Valor', sortKey: 'amount', align: 'right' },
    dueDate: { label: 'Vencimento', sortKey: 'dueDate' },
    supplierName: { label: 'Fornecedor', sortKey: 'supplierName' },
    costCenter: { label: 'Centro de Custo', sortKey: 'costCenter' },
    attachments: { label: 'Anexos' },
    actions: { label: 'Ações', align: 'center' },
  };

  const config = columnConfig[column.id];
  if (!config) return null;

  // Determinar se é sticky e de qual lado
  const isStickyLeft = column.pinned && column.id !== 'actions';
  const isStickyRight = column.pinned && column.id === 'actions';
  
  // Adicionar borda direita em todas as colunas exceto na última
  // Colunas sticky já têm suas próprias bordas, então só adicionamos se não for sticky
  const borderRightClass = !isLastColumn && !isStickyLeft && !isStickyRight ? 'border-r border-neutral-300' : '';
  
  const stickyClasses = isStickyLeft 
    ? 'sticky left-0 bg-neutral-200 z-30' 
    : isStickyRight 
    ? 'sticky right-0 bg-neutral-200 z-30'
    : borderRightClass;

  const stickyStyle = isStickyLeft 
    ? { boxShadow: '2px 0 0 0 rgb(212 212 212)' } 
    : isStickyRight 
    ? { boxShadow: '-2px 0 0 0 rgb(212 212 212)' } 
    : {};
  
  if (column.id === 'attachments' || column.id === 'actions') {
    return (
      <th
        key={column.id}
        className={`px-3 py-1.5 text-sm font-semibold text-neutral-900 ${config.align === 'center' ? 'text-center' : 'text-left'} ${stickyClasses}`}
        style={stickyStyle}
      >
        <div className="flex items-center gap-2" style={{ justifyContent: config.align === 'center' ? 'center' : config.align === 'right' ? 'flex-end' : 'flex-start' }}>
          <span className="truncate font-semibold tracking-tight text-neutral-900">{config.label}</span>
        </div>
      </th>
    );
  }

  return (
    <TableHeaderCell
      key={column.id}
      label={config.label}
      sortKey={config.sortKey}
      sortBy={sortBy}
      sortOrder={sortOrder}
      onSort={onSort}
      align={config.align}
      className={stickyClasses}
      columnId={column.id}
      style={stickyStyle}
    />
  );
};

export const renderTableCell = (column: ColumnConfig, request: PaymentRequest, handlers: {
  onRowClick: (request: PaymentRequest) => void;
  onEdit: (request: PaymentRequest) => void;
  onCancel: (request: PaymentRequest) => void;
  onSelect?: (checked: boolean) => void;
  isSelected?: boolean;
  shortId: string;
  formatDate: (date: string) => string;
  getInitials: (name: string) => string;
  attachmentsCount: number;
  isLastColumn?: boolean;
  rowIndex?: number;
}) => {
  const { onRowClick, onEdit, onCancel, shortId, formatDate, getInitials, attachmentsCount, isLastColumn, isSelected, rowIndex } = handlers;
  const req = request;

  // Função auxiliar para determinar classes de borda
  const getBorderClasses = (isSticky: boolean) => {
    if (isSticky) return '';
    if (isLastColumn) return '';
    return 'border-r border-neutral-300';
  };

  // Função auxiliar para determinar background das células sticky
  const getStickyBackground = () => {
    // Usar backgrounds completamente opacos para garantir cobertura total
    if (isSelected) return 'bg-info-50';
    if (rowIndex !== undefined && rowIndex % 2 === 0) return 'bg-white';
    return 'bg-neutral-50';
  };

  switch (column.id) {
    case 'id':
      const isStickyId = column.pinned && column.id === 'id';
      const stickyIdClasses = isStickyId 
        ? `sticky left-0 ${getStickyBackground()} z-20` 
        : '';
      const stickyIdStyle = isStickyId 
        ? { boxShadow: '2px 0 0 0 rgb(212 212 212)' } 
        : {};
      const borderIdClass = getBorderClasses(isStickyId);
      return (
        <td key={column.id} className={`px-3 py-1 ${stickyIdClasses} ${borderIdClass}`} style={stickyIdStyle}>
          <Tooltip content={`Clique para copiar ID completo: ${req.id}`} position="top">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                navigator.clipboard.writeText(req.id);
              }}
              className="font-mono text-xs text-japhub-gray-medium hover:text-info-600 hover:font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-info-400 focus:ring-offset-2 rounded px-1.5 py-0.5 hover:bg-info-50"
              aria-label={`Copiar ID completo: ${req.id}`}
            >
              #{shortId}
            </button>
          </Tooltip>
        </td>
      );

    case 'requester':
      const requesterTooltip = req.requester
        ? `${req.requester.name || 'N/A'}${req.requester.email ? `\n${req.requester.email}` : ''}`
        : 'N/A';
      const isStickyRequester = column.pinned && column.id === 'requester';
      const stickyRequesterClasses = isStickyRequester 
        ? `sticky left-0 ${getStickyBackground()} z-20` 
        : '';
      const stickyRequesterStyle = isStickyRequester 
        ? { boxShadow: '2px 0 0 0 rgb(212 212 212)' } 
        : {};
      const borderRequesterClass = getBorderClasses(isStickyRequester);
      return (
        <td key={column.id} className={`px-3 py-1 ${stickyRequesterClasses} ${borderRequesterClass}`} style={stickyRequesterStyle}>
          <Tooltip content={<div className="whitespace-pre-line text-center">{requesterTooltip}</div>} position="top">
            <div className="flex items-center gap-1.5 min-w-[180px] max-w-[220px]">
              <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-info-500 to-info-600 text-[10px] font-semibold text-white shadow-sm ring-1 ring-info-100">
                {getInitials(req.requester?.name || 'N/A')}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-medium text-japhub-black leading-tight">
                  {req.requester?.name || 'N/A'}
                </div>
                {req.requester?.email && (
                  <div className="truncate text-[10px] text-japhub-gray-medium leading-tight">
                    {req.requester.email}
                  </div>
                )}
              </div>
            </div>
          </Tooltip>
        </td>
      );

    case 'createdAt':
      const isStickyDate = column.pinned && column.id === 'createdAt';
      const stickyDateClasses = isStickyDate 
        ? `sticky left-0 ${getStickyBackground()} z-20` 
        : '';
      const stickyDateStyle = isStickyDate 
        ? { boxShadow: '2px 0 0 0 rgb(212 212 212)' } 
        : {};
      const borderDateClass = getBorderClasses(isStickyDate);
      return (
        <td key={column.id} className={`px-3 py-1 ${stickyDateClasses} ${borderDateClass}`} style={stickyDateStyle}>
          <div className="text-xs text-japhub-gray-medium font-medium">{formatDate(req.createdAt)}</div>
        </td>
      );

    case 'requestType':
      const isStickyType = column.pinned && column.id === 'requestType';
      const stickyTypeClasses = isStickyType 
        ? `sticky left-0 ${getStickyBackground()} z-20` 
        : '';
      const stickyTypeStyle = isStickyType 
        ? { boxShadow: '2px 0 0 0 rgb(212 212 212)' } 
        : {};
      const borderTypeClass = getBorderClasses(isStickyType);
      return (
        <td key={column.id} className={`px-3 py-1 ${stickyTypeClasses} ${borderTypeClass}`} style={stickyTypeStyle}>
          <TableTypeBadge type={req.requestType} />
        </td>
      );

    case 'status':
      const isStickyStatus = column.pinned && column.id === 'status';
      const stickyStatusClasses = isStickyStatus 
        ? `sticky left-0 ${getStickyBackground()} z-20` 
        : '';
      const stickyStatusStyle = isStickyStatus 
        ? { boxShadow: '2px 0 0 0 rgb(212 212 212)' } 
        : {};
      const borderStatusClass = getBorderClasses(isStickyStatus);
      return (
        <td key={column.id} className={`px-3 py-1 ${stickyStatusClasses} ${borderStatusClass}`} style={stickyStatusStyle}>
          <TableStatusBadge status={req.status} />
        </td>
      );

    case 'amount':
      const isStickyAmount = column.pinned && column.id === 'amount';
      const stickyAmountClasses = isStickyAmount 
        ? `sticky left-0 ${getStickyBackground()} z-20` 
        : '';
      const stickyAmountStyle = isStickyAmount 
        ? { boxShadow: '2px 0 0 0 rgb(212 212 212)' } 
        : {};
      const borderAmountClass = getBorderClasses(isStickyAmount);
      return (
        <td key={column.id} className={`px-3 py-1 text-right ${stickyAmountClasses} ${borderAmountClass}`} style={stickyAmountStyle}>
          <div className="text-xs font-semibold text-japhub-black tracking-tight">
            {formatCurrencyBRL(req.amount ?? req.grossAmount)}
          </div>
        </td>
      );

    case 'dueDate':
      const isStickyDue = column.pinned && column.id === 'dueDate';
      const stickyDueClasses = isStickyDue 
        ? `sticky left-0 ${getStickyBackground()} z-20` 
        : '';
      const stickyDueStyle = isStickyDue 
        ? { boxShadow: '2px 0 0 0 rgb(212 212 212)' } 
        : {};
      const borderDueClass = getBorderClasses(isStickyDue);
      return (
        <td key={column.id} className={`px-3 py-1 ${stickyDueClasses} ${borderDueClass}`} style={stickyDueStyle}>
          <TableDueDatePill date={req.dueDate} />
        </td>
      );

    case 'supplierName':
      const supplierTooltip = req.supplierName
        ? `${req.supplierName}${req.supplierCnpj ? `\nCNPJ: ${req.supplierCnpj}` : ''}`
        : 'N/A';
      const isStickySupplier = column.pinned && column.id === 'supplierName';
      const stickySupplierClasses = isStickySupplier 
        ? `sticky left-0 ${getStickyBackground()} z-20` 
        : '';
      const stickySupplierStyle = isStickySupplier 
        ? { boxShadow: '2px 0 0 0 rgb(212 212 212)' } 
        : {};
      const borderSupplierClass = getBorderClasses(isStickySupplier);
      return (
        <td key={column.id} className={`px-3 py-1 ${stickySupplierClasses} ${borderSupplierClass}`} style={stickySupplierStyle}>
          <Tooltip content={<div className="whitespace-pre-line text-center">{supplierTooltip}</div>} position="top">
            <div className="text-xs text-japhub-black truncate min-w-[180px] max-w-[250px] font-medium">
              {req.supplierName || 'N/A'}
            </div>
          </Tooltip>
        </td>
      );

    case 'costCenter':
      const isStickyCostCenter = column.pinned && column.id === 'costCenter';
      const stickyCostCenterClasses = isStickyCostCenter 
        ? `sticky left-0 ${getStickyBackground()} z-20` 
        : '';
      const stickyCostCenterStyle = isStickyCostCenter 
        ? { boxShadow: '2px 0 0 0 rgb(212 212 212)' } 
        : {};
      const borderCostCenterClass = getBorderClasses(isStickyCostCenter);
      return (
        <td key={column.id} className={`px-3 py-1 ${stickyCostCenterClasses} ${borderCostCenterClass}`} style={stickyCostCenterStyle}>
          <div className="text-xs text-japhub-black truncate min-w-[180px] max-w-[250px] font-medium" title={req.costCenter || 'N/A'}>
            {req.costCenter || 'N/A'}
          </div>
        </td>
      );

    case 'attachments':
      const attachmentNames = req.attachments?.map((att) => att.originalName || att.filename || 'Arquivo sem nome').join('\n') || '';
      const attachmentsTooltip = attachmentsCount > 0 ? (
        <div className="whitespace-pre-line text-left max-w-xs">
          <div className="font-semibold mb-1">{attachmentsCount} arquivo{attachmentsCount > 1 ? 's' : ''}:</div>
          {attachmentNames}
          <div className="mt-2 text-xs text-japhub-gray-medium italic">
            Clique na linha para ver detalhes e visualizar os arquivos
          </div>
        </div>
      ) : (
        'Sem anexos'
      );
      const isStickyAttachments = column.pinned && column.id === 'attachments';
      const stickyAttachmentsClasses = isStickyAttachments 
        ? `sticky left-0 ${getStickyBackground()} z-20` 
        : '';
      const stickyAttachmentsStyle = isStickyAttachments 
        ? { boxShadow: '2px 0 0 0 rgb(212 212 212)' } 
        : {};
      const borderAttachmentsClass = getBorderClasses(isStickyAttachments);
      return (
        <td key={column.id} className={`px-3 py-1 ${stickyAttachmentsClasses} ${borderAttachmentsClass}`} style={stickyAttachmentsStyle}>
          <Tooltip content={attachmentsTooltip} position="top">
            {attachmentsCount > 0 ? (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-info-50 to-info-100 px-2.5 py-1 text-xs font-medium text-info-700 shadow-sm border border-info-200/50 hover:from-info-100 hover:to-info-200 transition-colors cursor-pointer">
                <FileText className="h-3.5 w-3.5" />
                {attachmentsCount} arquivo{attachmentsCount > 1 ? 's' : ''}
              </div>
            ) : (
              <span className="text-xs text-japhub-gray-medium">Sem anexos</span>
            )}
          </Tooltip>
        </td>
      );

    case 'actions':
      // Ações são renderizadas diretamente no TableRow, não aqui
      return null;

    default:
      return null;
  }
};


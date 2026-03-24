/**
 * Endpoints V2 da Tabela Japform
 * Prefixo: /api/v2/forms/:formId/table (dados, ACL, share links)
 *          /api/v2/table/share-links/resolve (resolver token)
 */

import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken } from '../middleware/auth';

// Client com delegates Tabela V2 (formTableAccess, formTableShareLink). Evita erro quando o Prisma
// é resolvido da raiz do monorepo e o client foi gerado sem esses modelos no tipo.
const db = prisma as any;
import {
  resolveTableRole,
  requireTableRole,
  generateShareToken,
  hashToken,
  TableAuthRequest,
} from '../middleware/tableAuth';
import { logger } from '../utils/logger';
import { NotificationService } from '../services/notificationService';
import { ModulePermissionService } from '../services/modulePermissionService';

const router = Router();

// ============================================================================
// Helper: mapa de tipo de campo do schema → tipo de coluna V2
// ============================================================================

function mapFieldType(fieldType: string): string {
  const MAP: Record<string, string> = {
    text: 'text',
    number: 'number',
    date: 'date',
    datetime: 'datetime',
    time: 'time',
    select: 'select',
    email: 'email',
    textarea: 'textarea',
    phone: 'phone',
    cpf: 'cpf',
    cnpj: 'cnpj',
    cep: 'cep',
    url: 'url',
    checkbox: 'checkbox',
    radio: 'radio',
    file: 'file',
    signature: 'signature',
    table: 'table',
    rating: 'rating',
    geolocation: 'geolocation',
    address: 'address',
    hidden: 'hidden',
    repeater: 'repeater',
  };
  return MAP[fieldType] || 'text';
}

// ============================================================================
// DATA ENDPOINTS
// ============================================================================

/**
 * GET /api/v2/forms/:formId/table/columns
 * Retorna colunas (schema + custom) no formato V2.
 * Requer: viewer
 */
router.get(
  '/forms/:formId/table/columns',
  authenticateToken,
  resolveTableRole,
  requireTableRole('viewer'),
  async (req: Request, res: Response) => {
    try {
      const formId = req.params['formId']!;

      const form = await prisma.form.findUnique({
        where: { id: formId },
        select: { formSchema: true },
      });

      if (!form) {
        return res.status(404).json({ success: false, message: 'Formulário não encontrado' });
      }

      const schema = form.formSchema as any;
      const requiresApproval =
        schema?.approvalWorkflow?.requiresApproval || schema?.requiresApproval || false;

      // Colunas de sistema
      const columns: any[] = [
        {
          id: '_id',
          label: 'ID',
          key: 'id',
          type: 'text',
          width: 100,
          pinned: true,
          visible: false,
          sortable: true,
          editable: false,
          isSystem: true,
          isCustom: false,
        },
        {
          id: '_submitter',
          label: 'Solicitante',
          key: 'submitter.name',
          type: 'text',
          width: 180,
          pinned: false,
          visible: true,
          sortable: true,
          editable: false,
          isSystem: true,
          isCustom: false,
        },
        {
          id: '_submittedAt',
          label: 'Data de Submissão',
          key: 'submittedAt',
          type: 'date',
          width: 160,
          pinned: false,
          visible: true,
          sortable: true,
          editable: false,
          isSystem: true,
          isCustom: false,
        },
      ];

      if (requiresApproval) {
        columns.push({
          id: '_status',
          label: 'Status de Aprovação',
          key: 'approvalStatus',
          type: 'status',
          width: 160,
          pinned: false,
          visible: true,
          sortable: true,
          editable: true,
          isSystem: true,
          isCustom: false,
          options: ['pending', 'approved', 'rejected'],
        });
      }

      // Colunas do schema do formulário
      if (schema?.fields && Array.isArray(schema.fields)) {
        for (const field of schema.fields) {
          const colDef: any = {
            id: field.id,
            label: field.label,
            key: field.id,
            type: mapFieldType(field.type),
            width: 200,
            pinned: false,
            visible: true,
            sortable: true,
            editable: field.type === 'repeater' ? false : true,
            isSystem: false,
            isCustom: false,
            options: field.options || undefined,
          };
          if (field.type === 'repeater' && field.properties?.subFields) {
            colDef.subFields = field.properties.subFields;
          }
          columns.push(colDef);
        }
      }

      // Colunas customizadas (armazenadas em formSchema.customColumns)
      if (schema?.customColumns && Array.isArray(schema.customColumns)) {
        for (const col of schema.customColumns) {
          columns.push({
            ...col,
            isSystem: false,
            isCustom: true,
          });
        }
      }

      // Aplicar configurações salvas (pinned, visible, width, label override)
      const savedConfig: Record<string, any> | undefined = schema?.columnConfig;
      if (savedConfig && typeof savedConfig === 'object') {
        for (const col of columns) {
          const cfg = savedConfig[col.id];
          if (!cfg) continue;
          if (cfg.pinned !== undefined) col.pinned = cfg.pinned;
          if (cfg.visible !== undefined) col.visible = cfg.visible;
          if (cfg.width !== undefined) col.width = cfg.width;
          if (cfg.labelOverride) col.label = cfg.labelOverride;
          if (cfg.colorConfig) col.colorConfig = cfg.colorConfig;
          if (cfg.defaultValue !== undefined) col.defaultValue = cfg.defaultValue;
        }
      }

      // Aplicar ordem salva se existir
      const savedOrder: string[] | undefined = schema?.columnOrder;
      if (savedOrder && Array.isArray(savedOrder) && savedOrder.length > 0) {
        const orderMap = new Map(savedOrder.map((id: string, idx: number) => [id, idx]));
        columns.sort((a: any, b: any) => {
          const ia = orderMap.get(a.id);
          const ib = orderMap.get(b.id);
          if (ia !== undefined && ib !== undefined) return ia - ib;
          if (ia !== undefined) return -1;
          if (ib !== undefined) return 1;
          return 0;
        });
      }

      return res.json({ success: true, data: columns });
    } catch (error: any) {
      logger.error('Erro ao buscar colunas V2:', { error: error?.message });
      return res.status(500).json({ success: false, message: 'Erro interno' });
    }
  }
);

/**
 * PATCH /api/v2/forms/:formId/table/columns/order
 * Salva a ordem das colunas no formSchema.columnOrder.
 * Body: { columnOrder: string[] }
 * Requer: editor
 */
router.patch(
  '/forms/:formId/table/columns/order',
  authenticateToken,
  resolveTableRole,
  requireTableRole('editor'),
  async (req: Request, res: Response) => {
    try {
      const formId = req.params['formId']!;
      const { columnOrder } = req.body;

      if (!Array.isArray(columnOrder)) {
        return res.status(400).json({ success: false, message: 'columnOrder deve ser um array de IDs' });
      }

      const form = await prisma.form.findUnique({
        where: { id: formId },
        select: { formSchema: true },
      });

      if (!form) {
        return res.status(404).json({ success: false, message: 'Formulário não encontrado' });
      }

      const schema = form.formSchema as any;
      schema.columnOrder = columnOrder;

      await prisma.form.update({
        where: { id: formId },
        data: { formSchema: schema },
      });

      return res.json({ success: true, data: { columnOrder } });
    } catch (error: any) {
      logger.error('Erro ao salvar ordem das colunas:', { error: error?.message });
      return res.status(500).json({ success: false, message: 'Erro interno' });
    }
  }
);

/**
 * PATCH /api/v2/forms/:formId/table/columns/config
 * Salva configuração de colunas (pinned, visible, width, labelOverride) no formSchema.columnConfig.
 * Body: { [columnId]: { pinned?, visible?, width?, labelOverride? } }
 * Merge: valores enviados são mesclados com config existente.
 * Requer: editor
 */
router.patch(
  '/forms/:formId/table/columns/config',
  authenticateToken,
  resolveTableRole,
  requireTableRole('editor'),
  async (req: Request, res: Response) => {
    try {
      const formId = req.params['formId']!;
      const updates = req.body;

      if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
        return res.status(400).json({ success: false, message: 'Body deve ser um objeto { columnId: { pinned?, visible?, width?, labelOverride? } }' });
      }

      const form = await prisma.form.findUnique({
        where: { id: formId },
        select: { formSchema: true },
      });

      if (!form) {
        return res.status(404).json({ success: false, message: 'Formulário não encontrado' });
      }

      const schema = form.formSchema as any;
      const existing: Record<string, any> = schema?.columnConfig || {};

      const ALLOWED_KEYS = ['pinned', 'visible', 'width', 'labelOverride', 'colorConfig', 'defaultValue'];
      for (const [colId, rawCfg] of Object.entries(updates)) {
        if (!rawCfg || typeof rawCfg !== 'object') continue;
        const cfg = rawCfg as Record<string, any>;
        if (!existing[colId]) existing[colId] = {};
        for (const key of ALLOWED_KEYS) {
          if (key in cfg) existing[colId][key] = cfg[key];
        }
      }

      schema.columnConfig = existing;

      await prisma.form.update({
        where: { id: formId },
        data: { formSchema: schema },
      });

      return res.json({ success: true, data: { columnConfig: existing } });
    } catch (error: any) {
      logger.error('Erro ao salvar config de colunas:', { error: error?.message });
      return res.status(500).json({ success: false, message: 'Erro interno' });
    }
  }
);

/**
 * GET /api/v2/forms/:formId/table/rows
 * Retorna submissões (linhas) formatadas para o grid V2.
 * Suporta cursor-based pagination via query params opcionais:
 *   ?limit=200&cursor=<uuid>&sort=colKey:asc&filter=<json>&search=<text>
 * Sem limit → retorna tudo (retrocompatível).
 * Requer: viewer
 */
router.get(
  '/forms/:formId/table/rows',
  authenticateToken,
  resolveTableRole,
  requireTableRole('viewer'),
  async (req: Request, res: Response) => {
    try {
      const formId = req.params['formId']!;
      const limitParam = req.query['limit'] ? parseInt(req.query['limit'] as string, 10) : 0;
      const limit = limitParam > 0 ? Math.min(limitParam, 500) : 0;
      const cursor = req.query['cursor'] as string | undefined;
      const sortParam = req.query['sort'] as string | undefined;
      const searchParam = req.query['search'] as string | undefined;
      const filterParam = req.query['filter'] as string | undefined;

      const form = await prisma.form.findUnique({
        where: { id: formId },
        select: { formSchema: true },
      });

      if (!form) {
        return res.status(404).json({ success: false, message: 'Formulário não encontrado' });
      }

      // Build Prisma where clause
      const where: any = { formId };

      // Server-side search in submission_data JSONB
      if (searchParam && searchParam.trim()) {
        where.OR = [
          { submissionData: { path: [], string_contains: searchParam.trim() } },
          { submitter: { name: { contains: searchParam.trim(), mode: 'insensitive' } } },
          { submitter: { email: { contains: searchParam.trim(), mode: 'insensitive' } } },
        ];
      }

      // Server-side filter
      if (filterParam) {
        try {
          const filters = JSON.parse(filterParam) as Array<{
            columnKey: string;
            operator: string;
            value: string;
            valueTo?: string;
          }>;
          const filterConditions: any[] = [];
          for (const f of filters) {
            if (f.columnKey === 'approvalStatus' || f.columnKey === 'status') {
              if (f.operator === 'equals') filterConditions.push({ status: f.value });
              else if (f.operator === 'contains') filterConditions.push({ status: { contains: f.value, mode: 'insensitive' } });
            } else if (f.columnKey.startsWith('submitter.')) {
              const field = f.columnKey.replace('submitter.', '');
              if (f.operator === 'contains') filterConditions.push({ submitter: { [field]: { contains: f.value, mode: 'insensitive' } } });
              else if (f.operator === 'equals') filterConditions.push({ submitter: { [field]: { equals: f.value, mode: 'insensitive' } } });
            }
          }
          if (filterConditions.length > 0) {
            where.AND = [...(where.AND || []), ...filterConditions];
          }
        } catch {
          // Invalid filter JSON — ignore silently
        }
      }

      // Build orderBy
      let orderBy: any = { createdAt: 'desc' };
      if (sortParam) {
        const sortParts = sortParam.split(',').map(s => s.trim()).filter(Boolean);
        if (sortParts.length > 0) {
          const sorts: any[] = [];
          for (const part of sortParts) {
            const [key, dir] = part.split(':');
            if (key === 'submittedAt' || key === 'createdAt') {
              sorts.push({ createdAt: dir === 'asc' ? 'asc' : 'desc' });
            } else if (key === 'approvalStatus' || key === 'status') {
              sorts.push({ status: dir === 'asc' ? 'asc' : 'desc' });
            } else if (key === 'submitter.name') {
              sorts.push({ submitter: { name: dir === 'asc' ? 'asc' : 'desc' } });
            }
          }
          if (sorts.length > 0) orderBy = sorts.length === 1 ? sorts[0] : sorts;
        }
      }

      // Cursor-based pagination
      const findArgs: any = {
        where,
        include: {
          submitter: { select: { id: true, name: true, email: true } },
        },
        orderBy,
      };

      if (limit > 0) {
        findArgs.take = limit + 1; // +1 to check hasMore
        if (cursor) {
          findArgs.cursor = { id: cursor };
          findArgs.skip = 1; // skip the cursor item itself
        }
      }

      const [submissions, totalCount] = await Promise.all([
        prisma.formSubmission.findMany(findArgs),
        limit > 0 ? prisma.formSubmission.count({ where: { formId } }) : Promise.resolve(0),
      ]);

      const hasMore = limit > 0 && submissions.length > limit;
      if (hasMore) submissions.pop();

      const schema = form.formSchema as any;
      const customColumnIds: string[] = (schema?.customColumns || []).map((c: any) => c.id);

      const rows = submissions.map((sub: any) => {
        const row: Record<string, any> = {
          id: sub.id,
          'submitter.name': sub.submitter?.name || 'N/A',
          'submitter.email': sub.submitter?.email || 'N/A',
          submittedAt: sub.createdAt.toISOString(),
          approvalStatus: sub.status,
        };

        const data = sub.submissionData as Record<string, any> | null;
        if (data) {
          for (const [k, v] of Object.entries(data)) {
            row[k] = v;
          }
        }

        for (const cid of customColumnIds) {
          if (!(cid in row)) row[cid] = '';
        }

        return row;
      });

      const response: any = { success: true, data: rows };

      if (limit > 0) {
        response.meta = {
          hasMore,
          nextCursor: hasMore && rows.length > 0 ? (rows[rows.length - 1] as Record<string, any>)['id'] ?? null : null,
          totalCount,
        };
      }

      return res.json(response);
    } catch (error: any) {
      logger.error('Erro ao buscar linhas V2:', { error: error?.message });
      return res.status(500).json({ success: false, message: 'Erro interno' });
    }
  }
);

/**
 * PATCH /api/v2/forms/:formId/table/rows/:rowId
 * Atualiza uma ou mais células de uma linha.
 * Body: { fields: { [key]: value } }
 * Requer: editor
 */
router.patch(
  '/forms/:formId/table/rows/:rowId',
  authenticateToken,
  resolveTableRole,
  requireTableRole('editor'),
  async (req: Request, res: Response) => {
    try {
      const formId = req.params['formId']!;
      const rowId = req.params['rowId']!;
      const { fields } = req.body;

      if (!fields || typeof fields !== 'object') {
        return res.status(400).json({ success: false, message: 'fields é obrigatório' });
      }

      const submission = await prisma.formSubmission.findFirst({
        where: { id: rowId, formId },
      });

      if (!submission) {
        return res.status(404).json({ success: false, message: 'Linha não encontrada' });
      }

      // Separar campos de sistema (approvalStatus) de submissionData
      const systemFields: Record<string, any> = {};
      const dataFields: Record<string, any> = {};

      for (const [key, value] of Object.entries(fields as Record<string, any>)) {
        if (key === 'approvalStatus') {
          systemFields['approvalStatus'] = value;
        } else {
          dataFields[key] = value;
        }
      }

      const updateData: any = {};

      const VALID_STATUSES = ['pending', 'approved', 'rejected', 'draft'];

      if (Object.keys(systemFields).length > 0) {
        if (systemFields['approvalStatus']) {
          if (!VALID_STATUSES.includes(systemFields['approvalStatus'])) {
            return res.status(400).json({
              success: false,
              message: `Status inválido. Valores permitidos: ${VALID_STATUSES.join(', ')}`,
            });
          }
          updateData.status = systemFields['approvalStatus'];
          if (systemFields['approvalStatus'] === 'approved') {
            updateData.isApproved = true;
            updateData.approvedAt = new Date();
            updateData.approvedBy = (req as TableAuthRequest).user?.id;
          } else if (systemFields['approvalStatus'] === 'rejected') {
            updateData.isApproved = false;
            updateData.rejectedAt = new Date();
            updateData.rejectedBy = (req as TableAuthRequest).user?.id;
          } else if (systemFields['approvalStatus'] === 'pending') {
            updateData.isApproved = false;
            updateData.approvedAt = null;
            updateData.approvedBy = null;
            updateData.rejectedAt = null;
            updateData.rejectedBy = null;
          }
        }
      }

      const currentData = (submission.submissionData as Record<string, any>) || {};

      if (Object.keys(dataFields).length > 0) {
        updateData.submissionData = { ...currentData, ...dataFields };
      }

      const updated = await prisma.formSubmission.update({
        where: { id: rowId },
        data: updateData,
      });

      // Registrar cada campo alterado no activityLog para histórico do inbox
      const editorId = (req as TableAuthRequest).user?.id || null;
      const editorName = (req as TableAuthRequest).user?.name || (req as TableAuthRequest).user?.email || 'Usuário';
      const changedDataFields = Object.keys(dataFields);
      const changedSystemFields = Object.keys(systemFields);
      const allChangedKeys = [...changedDataFields, ...changedSystemFields];

      if (allChangedKeys.length > 0) {
        await prisma.activityLog.createMany({
          data: allChangedKeys.map((key) => ({
            userId: editorId,
            action: 'field_edit',
            resourceType: 'submission',
            resourceId: rowId,
            details: {
              formId,
              field: key,
              oldValue: key === 'approvalStatus' ? submission.status : (currentData[key] ?? null),
              newValue: key === 'approvalStatus' ? systemFields[key] : dataFields[key],
              editorName,
            },
            ipAddress: req.ip || null,
            userAgent: req.get('User-Agent') || null,
          })),
          skipDuplicates: false,
        });
      }

      // Notificar submitter sobre mudança de status via tabela (aprovação/rejeição manual)
      const newStatus = systemFields['approvalStatus'];
      if ((newStatus === 'approved' || newStatus === 'rejected') && submission.submittedBy) {
        const editorNameForNotif = (req as TableAuthRequest).user?.name || (req as TableAuthRequest).user?.email || 'Usuário';
        (async () => {
          try {
            const { NotificationService } = await import('../services/notificationService');
            const form = await prisma.form.findUnique({ where: { id: formId }, select: { title: true } });
            const formTitle = form?.title || 'Formulário';
            await NotificationService.notifySubmitterOfDecision(
              submission.submittedBy!,
              editorNameForNotif,
              formTitle,
              rowId,
              newStatus === 'approved'
            );
          } catch (e: any) {
            logger.warn('Erro ao notificar submitter após edição de status via tabela (não crítico):', { error: e?.message });
          }
        })();
      }

      submissionStreamService.notify(formId, 'submission:updated', {
        id: updated.id,
        status: updated.status,
        submissionData: updated.submissionData,
        isApproved: updated.isApproved,
        updatedAt: updated.updatedAt?.toISOString?.() || new Date().toISOString(),
      });

      return res.json({ success: true, data: { id: updated.id } });
    } catch (error: any) {
      logger.error('Erro ao atualizar linha V2:', { error: error?.message });
      return res.status(500).json({ success: false, message: 'Erro interno' });
    }
  }
);

/**
 * POST /api/v2/forms/:formId/table/rows
 * Insere nova linha (submissão vazia).
 * Requer: editor
 */
router.post(
  '/forms/:formId/table/rows',
  authenticateToken,
  resolveTableRole,
  requireTableRole('editor'),
  async (req: Request, res: Response) => {
    try {
      const authReq = req as TableAuthRequest;
      const formId = req.params['formId']!;

      const form = await prisma.form.findUnique({
        where: { id: formId },
        select: { formSchema: true },
      });

      if (!form) {
        return res.status(404).json({ success: false, message: 'Formulário não encontrado' });
      }

      const schema = form.formSchema as any;
      const emptyData: Record<string, any> = {};

      // Preencher valores padrão baseados no schema
      if (schema?.fields && Array.isArray(schema.fields)) {
        for (const field of schema.fields) {
          switch (field.type) {
            case 'checkbox':
              emptyData[field.id] = false;
              break;
            case 'number':
              emptyData[field.id] = 0;
              break;
            default:
              emptyData[field.id] = '';
          }
        }
      }

      // Colunas customizadas
      if (schema?.customColumns && Array.isArray(schema.customColumns)) {
        for (const col of schema.customColumns) {
          emptyData[col.id] = '';
        }
      }

      const submission = await prisma.formSubmission.create({
        data: {
          formId,
          submittedBy: authReq.user!.id,
          submissionData: emptyData,
          originalSubmissionData: emptyData,
          status: 'pending',
          source: 'table',
        },
        include: {
          submitter: { select: { id: true, name: true, email: true } },
        },
      }) as any;

      const row = {
        id: submission.id,
        'submitter.name': submission.submitter?.name || 'N/A',
        'submitter.email': submission.submitter?.email || 'N/A',
        submittedAt: submission.createdAt.toISOString(),
        approvalStatus: submission.status,
        ...emptyData,
      };

      submissionStreamService.notify(formId, 'submission:new', {
        id: submission.id,
        status: submission.status,
        source: 'table',
        submittedBy: submission.submittedBy,
        submissionData: emptyData,
        createdAt: submission.createdAt.toISOString(),
      });

      return res.status(201).json({ success: true, data: row });
    } catch (error: any) {
      logger.error('Erro ao criar linha V2:', { error: error?.message });
      return res.status(500).json({ success: false, message: 'Erro interno' });
    }
  }
);

/**
 * GET /api/v2/forms/:formId/table/meta
 * Retorna metadados do form (título, descrição, requiresApproval) + role do usuário.
 * Requer: viewer
 */
router.get(
  '/forms/:formId/table/meta',
  authenticateToken,
  resolveTableRole,
  requireTableRole('viewer'),
  async (req: Request, res: Response) => {
    try {
      const authReq = req as TableAuthRequest;
      const formId = req.params['formId']!;

      const form = await prisma.form.findUnique({
        where: { id: formId },
        select: { id: true, title: true, description: true, formSchema: true, createdBy: true },
      });

      if (!form) {
        return res.status(404).json({ success: false, message: 'Formulário não encontrado' });
      }

      const schema = form.formSchema as any;
      const workflow = schema?.approvalWorkflow;
      const reqApproval = workflow?.requiresApproval || schema?.requiresApproval || false;
      const isApprover =
        form.createdBy === authReq.user!.id ||
        (Array.isArray(workflow?.approvers) && workflow.approvers.includes(authReq.user!.id));

      return res.json({
        success: true,
        data: {
          id: form.id,
          title: form.title,
          description: form.description,
          requiresApproval: reqApproval,
          isApprover,
          userRole: authReq.tableRole,
        },
      });
    } catch (error: any) {
      logger.error('Erro ao buscar meta V2:', { error: error?.message });
      return res.status(500).json({ success: false, message: 'Erro interno' });
    }
  }
);

// ============================================================================
// ACL ENDPOINTS
// ============================================================================

/**
 * GET /api/v2/forms/:formId/table/access
 * Lista usuários com acesso à tabela.
 * Requer: admin
 */
router.get(
  '/forms/:formId/table/access',
  authenticateToken,
  resolveTableRole,
  requireTableRole('admin'),
  async (req: Request, res: Response) => {
    try {
      const formId = req.params['formId']!;

      const entries = await db.formTableAccess.findMany({
        where: { formId },
        include: {
          user: { select: { id: true, name: true, email: true, picture: true } },
          creator: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
      }) as any[];

      const data = entries.map((e: any) => ({
        id: e.id,
        formId: e.formId,
        userId: e.userId,
        userName: e.user.name,
        userEmail: e.user.email,
        userPicture: e.user.picture,
        role: e.role,
        createdBy: e.creator.name,
        createdAt: e.createdAt.toISOString(),
        updatedAt: e.updatedAt.toISOString(),
      }));

      return res.json({ success: true, data });
    } catch (error: any) {
      logger.error('Erro ao listar ACL V2:', { error: error?.message });
      return res.status(500).json({ success: false, message: 'Erro interno' });
    }
  }
);

/**
 * POST /api/v2/forms/:formId/table/access
 * Concede acesso a um usuário por email.
 * Body: { email: string, role: 'viewer' | 'editor' | 'admin' }
 * Requer: admin
 */
router.post(
  '/forms/:formId/table/access',
  authenticateToken,
  resolveTableRole,
  requireTableRole('admin'),
  async (req: Request, res: Response) => {
    try {
      const authReq = req as TableAuthRequest;
      const formId = req.params['formId']!;
      const { email, role } = req.body;

      if (!email || !role) {
        return res.status(400).json({ success: false, message: 'email e role são obrigatórios' });
      }

      if (!['viewer', 'editor', 'admin'].includes(role)) {
        return res.status(400).json({ success: false, message: 'role inválido' });
      }

      let user = await prisma.user.findUnique({ where: { email } });

      if (!user) {
        const namePart = email.split('@')[0] || email;
        const formattedName = namePart
          .replace(/[._-]/g, ' ')
          .replace(/\b\w/g, (c: string) => c.toUpperCase());

        user = await prisma.user.create({
          data: {
            email,
            name: formattedName,
            passwordHash: 'pending-google-auth',
            role: 'user',
            isActive: true,
          },
        });
        logger.info('Usuário criado automaticamente ao compartilhar tabela', {
          userId: user.id, email, createdBy: authReq.user!.id,
        });

        ModulePermissionService.createDefaultModulePermissions(user.id).catch((err: any) => {
          logger.warn('Falha ao criar permissões padrão para usuário auto-criado (não crítico):', { error: err?.message });
        });

        prisma.appAccess.upsert({
          where: { userId_appName: { userId: user.id, appName: 'submission' } },
          update: { hasAccess: true },
          create: { userId: user.id, appName: 'submission', hasAccess: true },
        }).catch((err: any) => {
          logger.warn('Falha ao conceder acesso JAPForm para usuário auto-criado (não crítico):', { error: err?.message });
        });
      }

      const entry = await db.formTableAccess.upsert({
        where: { formId_userId: { formId, userId: user.id } },
        update: { role },
        create: {
          formId,
          userId: user.id,
          role,
          createdBy: authReq.user!.id,
        },
      });

      // Notificar o usuário (in-app + Slack DM)
      const form = await prisma.form.findUnique({ where: { id: formId }, select: { title: true } });
      const roleLabel: Record<string, string> = { viewer: 'Leitura', editor: 'Edição', admin: 'Admin' };
      const formTitle = form?.title || 'Formulário';
      const dashboardUrl = process.env['DASHBOARD_APP_URL'] || process.env['FRONTEND_URL'] || process.env['DASHBOARD_URL'] || 'https://dashboard-app-kappa-six.vercel.app';
      const tableUrl = `${dashboardUrl}/table/${formId}`;

      NotificationService.createNotification({
        userId: user.id,
        title: 'Acesso concedido a uma tabela',
        message: `Você recebeu acesso "${roleLabel[role] || role}" à tabela "${formTitle}".`,
        type: 'info',
        data: {
          resourceType: 'form_table',
          resourceId: formId,
          actionUrl: `/table/${formId}`,
        },
        slackAttachments: [
          {
            color: '#36a64f',
            text: `Você recebeu acesso *${roleLabel[role] || role}* à tabela *${formTitle}*`,
            actions: [
              { type: 'button', text: 'Abrir Tabela', url: tableUrl, style: 'primary' },
            ],
            footer: 'JAPForm',
          },
        ],
      }).catch((err: any) => {
        logger.warn('Falha ao notificar acesso à tabela (não crítico):', { error: err?.message });
      });

      return res.status(201).json({
        success: true,
        data: {
          id: entry.id,
          formId: entry.formId,
          userId: entry.userId,
          userName: user.name,
          userEmail: user.email,
          role: entry.role,
          createdAt: entry.createdAt.toISOString(),
          updatedAt: entry.updatedAt.toISOString(),
        },
      });
    } catch (error: any) {
      logger.error('Erro ao conceder acesso V2:', { error: error?.message });
      return res.status(500).json({ success: false, message: 'Erro interno' });
    }
  }
);

/**
 * PUT /api/v2/forms/:formId/table/access/:userId
 * Altera o role de um usuário.
 * Requer: admin
 */
router.put(
  '/forms/:formId/table/access/:userId',
  authenticateToken,
  resolveTableRole,
  requireTableRole('admin'),
  async (req: Request, res: Response) => {
    try {
      const formId = req.params['formId']!;
      const userId = req.params['userId']!;
      const { role } = req.body;

      if (!role || !['viewer', 'editor', 'admin'].includes(role)) {
        return res.status(400).json({ success: false, message: 'role inválido' });
      }

      const entry = await db.formTableAccess.update({
        where: { formId_userId: { formId, userId } },
        data: { role },
      });

      return res.json({ success: true, data: { id: entry.id, role: entry.role } });
    } catch (error: any) {
      if (error?.code === 'P2025') {
        return res.status(404).json({ success: false, message: 'Entrada não encontrada' });
      }
      logger.error('Erro ao atualizar ACL V2:', { error: error?.message });
      return res.status(500).json({ success: false, message: 'Erro interno' });
    }
  }
);

/**
 * DELETE /api/v2/forms/:formId/table/access/:userId
 * Remove acesso de um usuário.
 * Requer: admin
 */
router.delete(
  '/forms/:formId/table/access/:userId',
  authenticateToken,
  resolveTableRole,
  requireTableRole('admin'),
  async (req: Request, res: Response) => {
    try {
      const formId = req.params['formId']!;
      const userId = req.params['userId']!;

      await db.formTableAccess.delete({
        where: { formId_userId: { formId, userId } },
      });

      return res.json({ success: true, message: 'Acesso removido' });
    } catch (error: any) {
      if (error?.code === 'P2025') {
        return res.status(404).json({ success: false, message: 'Entrada não encontrada' });
      }
      logger.error('Erro ao remover ACL V2:', { error: error?.message });
      return res.status(500).json({ success: false, message: 'Erro interno' });
    }
  }
);

// ============================================================================
// SHARE LINK ENDPOINTS
// ============================================================================

/**
 * POST /api/v2/forms/:formId/table/share-links
 * Cria novo link de compartilhamento.
 * Body: { role: 'viewer' | 'editor', expiresAt?: string }
 * Requer: admin
 */
router.post(
  '/forms/:formId/table/share-links',
  authenticateToken,
  resolveTableRole,
  requireTableRole('admin'),
  async (req: Request, res: Response) => {
    try {
      const authReq = req as TableAuthRequest;
      const formId = req.params['formId']!;
      const { role = 'viewer', expiresAt } = req.body;

      if (!['viewer', 'editor', 'admin'].includes(role)) {
        return res.status(400).json({ success: false, message: 'role inválido' });
      }

      const token = generateShareToken();
      const tokenHash = hashToken(token);

      const link = await db.formTableShareLink.create({
        data: {
          formId,
          role,
          tokenHash,
          createdBy: authReq.user!.id,
          expiresAt: expiresAt ? new Date(expiresAt) : null,
        },
      });

      return res.status(201).json({
        success: true,
        data: {
          id: link.id,
          formId: link.formId,
          role: link.role,
          token, // retornado APENAS na criação
          expiresAt: link.expiresAt?.toISOString() || null,
          createdAt: link.createdAt.toISOString(),
        },
      });
    } catch (error: any) {
      logger.error('Erro ao criar share link V2:', { error: error?.message });
      return res.status(500).json({ success: false, message: 'Erro interno' });
    }
  }
);

/**
 * GET /api/v2/forms/:formId/table/share-links
 * Lista links (sem token).
 * Requer: admin
 */
router.get(
  '/forms/:formId/table/share-links',
  authenticateToken,
  resolveTableRole,
  requireTableRole('admin'),
  async (req: Request, res: Response) => {
    try {
      const formId = req.params['formId']!;

      const links = await db.formTableShareLink.findMany({
        where: { formId },
        include: {
          creator: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
      }) as any[];

      const data = links.map((l: any) => ({
        id: l.id,
        formId: l.formId,
        role: l.role,
        // token NÃO é armazenado em texto plano no DB (apenas tokenHash).
        // O token é retornado apenas uma vez na criação (POST). O frontend
        // deve guardar o token em estado local durante a sessão.
        createdByName: l.creator.name,
        expiresAt: l.expiresAt?.toISOString() || null,
        revokedAt: l.revokedAt?.toISOString() || null,
        createdAt: l.createdAt.toISOString(),
        isActive: !l.revokedAt && (!l.expiresAt || new Date(l.expiresAt) > new Date()),
      }));

      return res.json({ success: true, data });
    } catch (error: any) {
      logger.error('Erro ao listar share links V2:', { error: error?.message });
      return res.status(500).json({ success: false, message: 'Erro interno' });
    }
  }
);

/**
 * DELETE /api/v2/forms/:formId/table/share-links/:linkId
 * Revoga um link.
 * Requer: admin
 */
router.delete(
  '/forms/:formId/table/share-links/:linkId',
  authenticateToken,
  resolveTableRole,
  requireTableRole('admin'),
  async (req: Request, res: Response) => {
    try {
      const linkId = req.params['linkId']!;

      await db.formTableShareLink.update({
        where: { id: linkId },
        data: { revokedAt: new Date() },
      });

      return res.json({ success: true, message: 'Link revogado' });
    } catch (error: any) {
      if (error?.code === 'P2025') {
        return res.status(404).json({ success: false, message: 'Link não encontrado' });
      }
      logger.error('Erro ao revogar share link V2:', { error: error?.message });
      return res.status(500).json({ success: false, message: 'Erro interno' });
    }
  }
);

/**
 * POST /api/v2/table/share-links/resolve
 * Resolve um token de share link e retorna formId + role.
 * Body: { token: string }
 * Requer: autenticação (qualquer usuário logado)
 */
router.post(
  '/table/share-links/resolve',
  authenticateToken,
  async (req: Request, res: Response) => {
    try {
      const { token } = req.body;

      if (!token) {
        return res.status(400).json({ success: false, message: 'token é obrigatório' });
      }

      const tokenHash = hashToken(token);

      const link = await db.formTableShareLink.findFirst({
        where: {
          tokenHash,
          revokedAt: null,
        },
        include: {
          form: { select: { id: true, title: true } },
        },
      }) as any;

      if (!link) {
        return res.status(404).json({ success: false, message: 'Link não encontrado ou revogado' });
      }

      // Verificar expiração
      if (link.expiresAt && new Date(link.expiresAt) < new Date()) {
        return res.status(410).json({ success: false, message: 'Link expirado' });
      }

      return res.json({
        success: true,
        data: {
          formId: link.formId,
          formTitle: link.form.title,
          role: link.role,
          expiresAt: link.expiresAt?.toISOString() || null,
        },
      });
    } catch (error: any) {
      logger.error('Erro ao resolver share link V2:', { error: error?.message });
      return res.status(500).json({ success: false, message: 'Erro interno' });
    }
  }
);

// ============================================================================
// MY TABLES — lista tabelas do usuário autenticado (ACL + criadas por ele)
// ============================================================================

/**
 * GET /api/v2/my-tables
 * Retorna tabelas compartilhadas via ACL + tabelas criadas pelo usuário.
 * Inclui info de aprovação: requiresApproval, isApprover, pendingCount.
 * Requer: autenticação
 */
router.get(
  '/my-tables',
  authenticateToken,
  async (req: Request, res: Response) => {
    try {
      const authReq = req as TableAuthRequest;
      const userId = authReq.user!.id;

      const [sharedEntries, ownedForms] = await Promise.all([
        db.formTableAccess.findMany({
          where: { userId },
          include: {
            form: { select: { id: true, title: true, description: true, formSchema: true, createdBy: true, createdAt: true } },
          },
          orderBy: { createdAt: 'desc' },
        }) as Promise<any[]>,
        prisma.form.findMany({
          where: { createdBy: userId },
          select: { id: true, title: true, description: true, formSchema: true, createdBy: true, createdAt: true },
          orderBy: { createdAt: 'desc' },
        }),
      ]);

      const allFormIds = [
        ...sharedEntries.map((e: any) => e.formId),
        ...ownedForms.map((f: any) => f.id),
      ];
      const uniqueFormIds = [...new Set(allFormIds)];

      // Contar pendentes em uma única query
      const pendingCounts = await prisma.formSubmission.groupBy({
        by: ['formId'],
        where: { formId: { in: uniqueFormIds }, status: 'pending' },
        _count: { id: true },
      });
      const pendingMap = new Map(pendingCounts.map((p: any) => [p.formId, p._count.id]));

      function enrichEntry(form: any, role: string, grantedAt: any) {
        const schema = form?.formSchema as any;
        const workflow = schema?.approvalWorkflow;
        const reqApproval = workflow?.requiresApproval || schema?.requiresApproval || false;
        const isApprover =
          form?.createdBy === userId ||
          (Array.isArray(workflow?.approvers) && workflow.approvers.includes(userId));

        return {
          formId: form?.id || '',
          title: form?.title || 'Formulário',
          description: form?.description || null,
          role,
          grantedAt: grantedAt?.toISOString?.() || grantedAt,
          requiresApproval: reqApproval,
          isApprover,
          pendingCount: pendingMap.get(form?.id) || 0,
        };
      }

      const ownedIds = new Set(ownedForms.map((f: any) => f.id));

      const shared = sharedEntries
        .filter((e: any) => !ownedIds.has(e.formId))
        .map((e: any) => enrichEntry(e.form, e.role, e.createdAt));

      const owned = ownedForms.map((f: any) => enrichEntry(f, 'admin', f.createdAt));

      return res.json({ success: true, data: { shared, owned } });
    } catch (error: any) {
      logger.error('Erro ao listar my-tables:', { error: error?.message });
      return res.status(500).json({ success: false, message: 'Erro interno' });
    }
  }
);

// ============================================================================
// INBOX — submissões do form para quem tem acesso à tabela
// ============================================================================

/**
 * GET /api/v2/forms/:formId/inbox
 * Retorna submissões do form para visualização de inbox.
 * Quem tem acesso à tabela (viewer+) pode ver; apenas approvers podem aprovar.
 * Requer: viewer
 */
router.get(
  '/forms/:formId/inbox',
  authenticateToken,
  resolveTableRole,
  requireTableRole('viewer'),
  async (req: Request, res: Response) => {
    try {
      const authReq = req as TableAuthRequest;
      const formId = req.params['formId']!;
      const userId = authReq.user!.id;
      const { status, page = '1', pageSize = '50' } = req.query;

      const form = await prisma.form.findUnique({
        where: { id: formId },
        select: { id: true, title: true, formSchema: true, createdBy: true },
      });

      if (!form) {
        return res.status(404).json({ success: false, message: 'Formulário não encontrado' });
      }

      const schema = form.formSchema as any;
      const workflow = schema?.approvalWorkflow;
      const reqApproval = workflow?.requiresApproval || schema?.requiresApproval || false;
      const isApprover =
        form.createdBy === userId ||
        (Array.isArray(workflow?.approvers) && workflow.approvers.includes(userId));

      const where: any = {
        formId,
        status: { not: 'draft' },
        source: { not: 'table' },
      };
      if (status && status !== 'all') where.status = status as string;

      const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
      const limit = Math.min(100, parseInt(pageSize as string, 10) || 50);

      const [submissions, total] = await Promise.all([
        prisma.formSubmission.findMany({
          where,
          include: {
            submitter: { select: { id: true, name: true, email: true, picture: true } },
          },
          orderBy: { createdAt: 'desc' },
          skip: (pageNum - 1) * limit,
          take: limit + 1,
        }),
        prisma.formSubmission.count({ where }),
      ]);

      const hasNextPage = submissions.length > limit;
      const data = submissions.slice(0, limit).map((s: any) => ({
        id: s.id,
        formId: s.formId,
        submissionData: s.originalSubmissionData ?? s.submissionData,
        status: s.status,
        submittedAt: s.createdAt,
        submitter: s.submitter || { name: s.submittedBy, email: s.submittedBy },
        isApproved: s.isApproved,
        approvedBy: s.approvedBy,
        approvedAt: s.approvedAt,
        comments: s.comments,
        isNew: false,
      }));

      const formFields = Array.isArray(schema?.fields)
        ? schema.fields.map((f: any) => ({ id: f.id, label: f.label, type: f.type }))
        : [];

      return res.json({
        success: true,
        data: {
          formTitle: form.title,
          formFields,
          requiresApproval: reqApproval,
          isApprover,
          userRole: authReq.tableRole,
          submissions: data,
          total,
          hasNextPage,
          page: pageNum,
        },
      });
    } catch (error: any) {
      logger.error('Erro ao buscar inbox do form:', { error: error?.message });
      return res.status(500).json({ success: false, message: 'Erro interno' });
    }
  }
);

// ============================================================================
// SSE — stream de submissões em tempo real via Supabase Realtime
// ============================================================================

import { submissionStreamService } from '../services/submissionStreamService';
import jwt from 'jsonwebtoken';

/**
 * GET /api/v2/forms/:formId/stream
 * Abre conexão SSE para receber mudanças em tempo real (INSERT/UPDATE/DELETE).
 * Aceita token via query param ?token= (EventSource não suporta headers).
 * Verifica acesso ao formulário (viewer+).
 */
router.get(
  '/forms/:formId/stream',
  async (req: Request, res: Response): Promise<void> => {
    try {
      const formId = req.params['formId']!;
      const tokenFromQuery = req.query['token'] as string | undefined;
      const tokenFromHeader = req.headers.authorization?.replace('Bearer ', '');
      const token = tokenFromHeader || tokenFromQuery;

      logger.info('SSE /stream requisição:', {
        formId,
        hasQueryToken: !!tokenFromQuery,
        queryTokenLen: tokenFromQuery?.length,
        hasHeaderToken: !!tokenFromHeader,
        queryKeys: Object.keys(req.query),
        fullUrl: req.originalUrl?.substring(0, 120),
      });

      if (!token) {
        logger.warn('SSE /stream: token não fornecido');
        res.status(401).json({ success: false, message: 'Token não fornecido' });
        return;
      }

      const JWT_SECRET = process.env['JWT_SECRET'];
      if (!JWT_SECRET) {
        res.status(500).json({ success: false, message: 'Erro de configuração' });
        return;
      }

      let decoded: any;
      try {
        decoded = jwt.verify(token, JWT_SECRET);
      } catch (jwtErr: any) {
        const isExpired = jwtErr?.name === 'TokenExpiredError';
        logger.warn(`SSE /stream: jwt.verify falhou${isExpired ? ' (expirado)' : ''}`, { error: jwtErr?.message, tokenLen: token?.length });
        res.status(401).json({ success: false, message: isExpired ? 'Token expirado' : 'Token inválido', code: isExpired ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN' });
        return;
      }

      const userId = decoded.id || decoded.userId;
      const userRole = decoded.role;
      if (!userId) {
        res.status(401).json({ success: false, message: 'Token inválido' });
        return;
      }

      let hasAccess = false;

      if (userRole === 'admin') {
        hasAccess = true;
      } else {
        const [acl, form] = await Promise.all([
          db.formTableAccess.findUnique({
            where: { formId_userId: { formId, userId } },
          }),
          prisma.form.findUnique({
            where: { id: formId },
            select: { createdBy: true },
          }),
        ]);

        hasAccess = !!acl || form?.createdBy === userId;
      }

      if (!hasAccess) {
        res.status(403).json({ success: false, message: 'Sem acesso' });
        return;
      }

      submissionStreamService.addClient(userId, formId, res);
    } catch (error: any) {
      logger.error('Erro na rota SSE /stream:', { error: error?.message, formId: req.params['formId'] });
      if (!res.headersSent) {
        res.status(500).json({ success: false, message: 'Erro interno no stream' });
      }
    }
  }
);

export { router as tableV2Routes };

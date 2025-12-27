import { JAPFinanceService } from '../paymentRequestService';
import { prisma } from '../../../lib/prisma';
import { PaymentRequestStatus, PaymentScheduleStatus } from '@prisma/client';
import { Prisma } from '@prisma/client';

// Mock do Prisma
jest.mock('../../../lib/prisma', () => ({
  prisma: {
    $transaction: jest.fn(),
    paymentRequest: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    paymentSchedule: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    paymentInstallment: {
      findMany: jest.fn(),
      update: jest.fn(),
    },
    paymentStatusHistory: {
      create: jest.fn(),
    },
    costCenterBalance: {
      update: jest.fn(),
    },
    budgetTransaction: {
      create: jest.fn(),
    },
  },
}));

// Mock do logger
jest.mock('../../../utils/logger', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
}));

describe('JAPFinanceService - schedulePayment', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('deve criar schedules com status SCHEDULED (não PAID) quando há parcelas pendentes', async () => {
    const requestId = 'test-request-id';
    const responsibleId = 'user-123';
    const input = {
      paymentMethod: 'PIX' as const,
      status: PaymentScheduleStatus.SCHEDULED,
      installments: [
        { installmentId: 'inst-1', scheduledDate: new Date('2025-01-15'), amount: 1000 },
        { installmentId: 'inst-2', scheduledDate: new Date('2025-02-15'), amount: 1000 },
      ],
    };

    const mockRequest = {
      id: requestId,
      status: PaymentRequestStatus.AWAITING_SCHEDULING,
      installments: [
        { id: 'inst-1', installmentNumber: 1, amount: new Prisma.Decimal(1000), paidAt: null, isDownPayment: false },
        { id: 'inst-2', installmentNumber: 2, amount: new Prisma.Decimal(1000), paidAt: null, isDownPayment: false },
      ],
    };

    const mockSchedules = [
      {
        id: 'schedule-1',
        requestId,
        installmentId: 'inst-1',
        status: PaymentScheduleStatus.SCHEDULED,
        scheduledDate: new Date('2025-01-15'),
        installment: mockRequest.installments[0],
        responsible: null,
        attachments: [],
      },
      {
        id: 'schedule-2',
        requestId,
        installmentId: 'inst-2',
        status: PaymentScheduleStatus.SCHEDULED,
        scheduledDate: new Date('2025-02-15'),
        installment: mockRequest.installments[1],
        responsible: null,
        attachments: [],
      },
    ];

    const mockUpdatedRequest = {
      ...mockRequest,
      status: PaymentRequestStatus.SCHEDULED,
    };

    // Mock da transação
    (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
      const mockTx = {
        paymentRequest: {
          findUnique: jest.fn().mockResolvedValue(mockRequest),
          update: jest.fn().mockResolvedValue(mockUpdatedRequest),
        },
        paymentSchedule: {
          create: jest.fn()
            .mockResolvedValueOnce(mockSchedules[0])
            .mockResolvedValueOnce(mockSchedules[1]),
        },
        paymentInstallment: {
          update: jest.fn().mockResolvedValue({}),
        },
        paymentStatusHistory: {
          create: jest.fn().mockResolvedValue({}),
        },
      };
      return await callback(mockTx);
    });

    const result = await JAPFinanceService.schedulePayment(requestId, input, responsibleId);

    // Verificar que o status da request foi atualizado para SCHEDULED (não PAID)
    expect(result.request.status).toBe(PaymentRequestStatus.SCHEDULED);
    expect(result.request.status).not.toBe(PaymentRequestStatus.PAID);

    // Verificar que os schedules foram criados com status SCHEDULED
    const transactionCallback = (prisma.$transaction as jest.Mock).mock.calls[0][0];
    const mockTx = {
      paymentRequest: {
        findUnique: jest.fn().mockResolvedValue(mockRequest),
        update: jest.fn(),
      },
      paymentSchedule: {
        create: jest.fn()
          .mockResolvedValueOnce(mockSchedules[0])
          .mockResolvedValueOnce(mockSchedules[1]),
      },
      paymentInstallment: {
        update: jest.fn(),
      },
      paymentStatusHistory: {
        create: jest.fn(),
      },
    };
    
    await transactionCallback(mockTx);

    // Verificar que os schedules foram criados com status SCHEDULED
    expect(mockTx.paymentSchedule.create).toHaveBeenCalledTimes(2);
    const firstCall = mockTx.paymentSchedule.create.mock.calls[0][0];
    expect(firstCall.data.status).toBe(PaymentScheduleStatus.SCHEDULED);
    expect(firstCall.data.status).not.toBe(PaymentScheduleStatus.PAID);
  });

  it('deve lançar erro se todas as parcelas já foram pagas', async () => {
    const requestId = 'test-request-id';
    const responsibleId = 'user-123';
    const input = {
      paymentMethod: 'PIX' as const,
      status: PaymentScheduleStatus.SCHEDULED,
    };

    const mockRequest = {
      id: requestId,
      status: PaymentRequestStatus.AWAITING_SCHEDULING,
      installments: [
        { id: 'inst-1', installmentNumber: 1, amount: new Prisma.Decimal(1000), paidAt: new Date('2025-01-01'), isDownPayment: false },
        { id: 'inst-2', installmentNumber: 2, amount: new Prisma.Decimal(1000), paidAt: new Date('2025-01-02'), isDownPayment: false },
      ],
    };

    (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
      const mockTx = {
        paymentRequest: {
          findUnique: jest.fn().mockResolvedValue(mockRequest),
        },
      };
      return await callback(mockTx);
    });

    await expect(
      JAPFinanceService.schedulePayment(requestId, input, responsibleId)
    ).rejects.toThrow('Todas as parcelas desta solicitação já foram pagas');
  });

  it('deve usar isDownPayment para identificar entrada corretamente', async () => {
    const requestId = 'test-request-id';
    const responsibleId = 'user-123';
    const input = {
      paymentMethod: 'PIX' as const,
      status: PaymentScheduleStatus.SCHEDULED,
      installments: [
        { installmentId: 'inst-1', scheduledDate: new Date('2025-01-15'), amount: 1000 },
      ],
    };

    const mockRequest = {
      id: requestId,
      status: PaymentRequestStatus.AWAITING_SCHEDULING,
      installments: [
        { 
          id: 'inst-1', 
          installmentNumber: 1, 
          amount: new Prisma.Decimal(1000), 
          paidAt: null, 
          isDownPayment: true // ✅ Entrada
        },
      ],
    };

    const mockSchedule = {
      id: 'schedule-1',
      requestId,
      installmentId: 'inst-1',
      status: PaymentScheduleStatus.SCHEDULED,
      scheduledDate: new Date('2025-01-15'),
      installment: mockRequest.installments[0],
      responsible: null,
      attachments: [],
    };

    (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
      const mockTx = {
        paymentRequest: {
          findUnique: jest.fn().mockResolvedValue(mockRequest),
          update: jest.fn().mockResolvedValue({ ...mockRequest, status: PaymentRequestStatus.SCHEDULED }),
        },
        paymentSchedule: {
          create: jest.fn().mockResolvedValue(mockSchedule),
        },
        paymentInstallment: {
          update: jest.fn(),
        },
        paymentStatusHistory: {
          create: jest.fn(),
        },
      };
      return await callback(mockTx);
    });

    await JAPFinanceService.schedulePayment(requestId, input, responsibleId);

    // Verificar que o notes inclui "(Entrada)" quando isDownPayment é true
    const transactionCallback = (prisma.$transaction as jest.Mock).mock.calls[0][0];
    const mockTx = {
      paymentRequest: {
        findUnique: jest.fn().mockResolvedValue(mockRequest),
        update: jest.fn(),
      },
      paymentSchedule: {
        create: jest.fn().mockResolvedValue(mockSchedule),
      },
      paymentInstallment: {
        update: jest.fn(),
      },
      paymentStatusHistory: {
        create: jest.fn(),
      },
    };
    
    await transactionCallback(mockTx);

    const createCall = mockTx.paymentSchedule.create.mock.calls[0][0];
    expect(createCall.data.notes).toContain('Entrada');
  });
});

describe('JAPFinanceService - executePayment', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('deve atualizar apenas a parcela específica quando schedule está vinculado a uma parcela', async () => {
    const scheduleId = 'schedule-1';
    const userId = 'user-123';
    const input = {
      executedDate: new Date('2025-01-15'),
      status: PaymentScheduleStatus.PAID,
    };

    const mockInstallment = {
      id: 'inst-1',
      installmentNumber: 1,
      amount: new Prisma.Decimal(1000),
      paidAt: null,
      isDownPayment: false,
    };

    const mockSchedule = {
      id: scheduleId,
      installmentId: 'inst-1',
      installment: mockInstallment,
      status: PaymentScheduleStatus.SCHEDULED,
      request: {
        id: 'request-1',
        status: PaymentRequestStatus.SCHEDULED,
        budgetRequired: true,
        costCenterId: 'cost-center-1',
        costCenterRef: {
          balances: [{
            costCenterId: 'cost-center-1',
            budgetYear: 2025,
            budgetTotal: new Prisma.Decimal(10000),
            budgetCommitted: new Prisma.Decimal(2000),
            budgetSpent: new Prisma.Decimal(0),
            budgetAvailable: new Prisma.Decimal(8000),
          }],
        },
        installments: [
          mockInstallment,
          { id: 'inst-2', installmentNumber: 2, amount: new Prisma.Decimal(1000), paidAt: null, isDownPayment: false },
        ],
      },
    };

    const mockUpdatedSchedule = {
      ...mockSchedule,
      status: PaymentScheduleStatus.PAID,
      executedDate: input.executedDate,
    };

    // Mock do findUnique (fora da transação)
    (prisma.paymentSchedule.findUnique as jest.Mock).mockResolvedValue(mockSchedule);

    // Mock da transação
    (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
      const mockTx = {
        paymentSchedule: {
          update: jest.fn().mockResolvedValue(mockUpdatedSchedule),
        },
        paymentInstallment: {
          findMany: jest.fn().mockResolvedValue([
            { id: 'inst-2', paidAt: null }, // Ainda há uma parcela pendente
          ]),
          update: jest.fn().mockResolvedValue({
            ...mockInstallment,
            paidAt: input.executedDate,
            paidAmount: mockInstallment.amount,
          }),
        },
        costCenterBalance: {
          update: jest.fn().mockResolvedValue({}),
        },
        budgetTransaction: {
          create: jest.fn().mockResolvedValue({}),
        },
        paymentRequest: {
          update: jest.fn().mockResolvedValue({
            ...mockSchedule.request,
            status: PaymentRequestStatus.SCHEDULED,
          }),
        },
        paymentStatusHistory: {
          create: jest.fn().mockResolvedValue({}),
        },
      };
      return await callback(mockTx);
    });

    await JAPFinanceService.executePayment(scheduleId, input, userId);

    // Verificar que apenas a parcela específica foi atualizada
    const transactionCallback = (prisma.$transaction as jest.Mock).mock.calls[0][0];
    const mockTx = {
      paymentSchedule: {
        update: jest.fn().mockResolvedValue(mockUpdatedSchedule),
      },
      paymentInstallment: {
        findMany: jest.fn().mockResolvedValue([{ id: 'inst-2', paidAt: null }]),
        update: jest.fn().mockResolvedValue({}),
      },
      costCenterBalance: {
        update: jest.fn().mockResolvedValue({}),
      },
      budgetTransaction: {
        create: jest.fn().mockResolvedValue({}),
      },
      paymentRequest: {
        update: jest.fn().mockResolvedValue({
          ...mockSchedule.request,
          status: PaymentRequestStatus.SCHEDULED,
        }),
      },
      paymentStatusHistory: {
        create: jest.fn().mockResolvedValue({}),
      },
    };
    
    await transactionCallback(mockTx);

    // Verificar que apenas a parcela vinculada foi atualizada
    expect(mockTx.paymentInstallment.update).toHaveBeenCalledTimes(1);
    expect(mockTx.paymentInstallment.update).toHaveBeenCalledWith({
      where: { id: 'inst-1' },
      data: {
        paidAt: input.executedDate,
        paidAmount: mockInstallment.amount,
      },
    });

    // Verificar que o orçamento foi atualizado apenas com o valor da parcela
    expect(mockTx.costCenterBalance.update).toHaveBeenCalledTimes(1);
    const balanceUpdateCall = mockTx.costCenterBalance.update.mock.calls[0][0];
    expect(Number(balanceUpdateCall.data.budgetCommitted)).toBe(1000); // 2000 - 1000
    expect(Number(balanceUpdateCall.data.budgetSpent)).toBe(1000); // 0 + 1000
  });

  it('deve manter status SCHEDULED se ainda há parcelas pendentes', async () => {
    const scheduleId = 'schedule-1';
    const userId = 'user-123';
    const input = {
      executedDate: new Date('2025-01-15'),
      status: PaymentScheduleStatus.PAID,
    };

    const mockInstallment = {
      id: 'inst-1',
      installmentNumber: 1,
      amount: new Prisma.Decimal(1000),
      paidAt: null,
      isDownPayment: false,
    };

    const mockSchedule = {
      id: scheduleId,
      installmentId: 'inst-1',
      installment: mockInstallment,
      status: PaymentScheduleStatus.SCHEDULED,
      request: {
        id: 'request-1',
        status: PaymentRequestStatus.SCHEDULED,
        budgetRequired: true,
        costCenterId: 'cost-center-1',
        costCenterRef: {
          balances: [{
            costCenterId: 'cost-center-1',
            budgetYear: 2025,
            budgetTotal: new Prisma.Decimal(10000),
            budgetCommitted: new Prisma.Decimal(2000),
            budgetSpent: new Prisma.Decimal(0),
            budgetAvailable: new Prisma.Decimal(8000),
          }],
        },
        installments: [
          mockInstallment,
          { id: 'inst-2', installmentNumber: 2, amount: new Prisma.Decimal(1000), paidAt: null, isDownPayment: false },
        ],
      },
    };

    (prisma.paymentSchedule.findUnique as jest.Mock).mockResolvedValue(mockSchedule);

    (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
      const mockTx = {
        paymentSchedule: {
          update: jest.fn().mockResolvedValue({ ...mockSchedule, status: PaymentScheduleStatus.PAID }),
        },
        paymentInstallment: {
          findMany: jest.fn().mockResolvedValue([
            { id: 'inst-2', paidAt: null }, // Ainda há parcela pendente
          ]),
          update: jest.fn().mockResolvedValue({}),
        },
        costCenterBalance: {
          update: jest.fn().mockResolvedValue({}),
        },
        budgetTransaction: {
          create: jest.fn().mockResolvedValue({}),
        },
        paymentRequest: {
          update: jest.fn().mockResolvedValue({
            ...mockSchedule.request,
            status: PaymentRequestStatus.SCHEDULED, // ✅ Deve permanecer SCHEDULED
          }),
        },
        paymentStatusHistory: {
          create: jest.fn().mockResolvedValue({}),
        },
      };
      return await callback(mockTx);
    });

    await JAPFinanceService.executePayment(scheduleId, input, userId);

    // Verificar que o status permanece SCHEDULED (não PAID) porque ainda há parcelas pendentes
    const transactionCallback = (prisma.$transaction as jest.Mock).mock.calls[0][0];
    const mockTx = {
      paymentSchedule: {
        update: jest.fn().mockResolvedValue({ ...mockSchedule, status: PaymentScheduleStatus.PAID }),
      },
      paymentInstallment: {
        findMany: jest.fn().mockResolvedValue([{ id: 'inst-2', paidAt: null }]),
        update: jest.fn().mockResolvedValue({}),
      },
      costCenterBalance: {
        update: jest.fn().mockResolvedValue({}),
      },
      budgetTransaction: {
        create: jest.fn().mockResolvedValue({}),
      },
      paymentRequest: {
        update: jest.fn().mockResolvedValue({
          ...mockSchedule.request,
          status: PaymentRequestStatus.SCHEDULED,
        }),
      },
      paymentStatusHistory: {
        create: jest.fn().mockResolvedValue({}),
      },
    };
    
    await transactionCallback(mockTx);
    
    expect(mockTx.paymentRequest.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: PaymentRequestStatus.SCHEDULED,
        }),
      })
    );
  });

  it('deve atualizar status para PAID quando todas as parcelas foram pagas', async () => {
    const scheduleId = 'schedule-1';
    const userId = 'user-123';
    const input = {
      executedDate: new Date('2025-01-15'),
      status: PaymentScheduleStatus.PAID,
    };

    const mockInstallment = {
      id: 'inst-1',
      installmentNumber: 1,
      amount: new Prisma.Decimal(1000),
      paidAt: null,
      isDownPayment: false,
    };

    const mockSchedule = {
      id: scheduleId,
      installmentId: 'inst-1',
      installment: mockInstallment,
      status: PaymentScheduleStatus.SCHEDULED,
      request: {
        id: 'request-1',
        status: PaymentRequestStatus.SCHEDULED,
        budgetRequired: true,
        costCenterId: 'cost-center-1',
        costCenterRef: {
          balances: [{
            costCenterId: 'cost-center-1',
            budgetYear: 2025,
            budgetTotal: new Prisma.Decimal(10000),
            budgetCommitted: new Prisma.Decimal(2000),
            budgetSpent: new Prisma.Decimal(0),
            budgetAvailable: new Prisma.Decimal(8000),
          }],
        },
        installments: [mockInstallment], // Última parcela
      },
    };

    (prisma.paymentSchedule.findUnique as jest.Mock).mockResolvedValue(mockSchedule);

    (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
      const mockTx = {
        paymentSchedule: {
          update: jest.fn().mockResolvedValue({ ...mockSchedule, status: PaymentScheduleStatus.PAID }),
        },
        paymentInstallment: {
          findMany: jest.fn().mockResolvedValue([]), // ✅ Nenhuma parcela pendente
          update: jest.fn().mockResolvedValue({}),
        },
        costCenterBalance: {
          update: jest.fn().mockResolvedValue({}),
        },
        budgetTransaction: {
          create: jest.fn().mockResolvedValue({}),
        },
        paymentRequest: {
          update: jest.fn().mockResolvedValue({
            ...mockSchedule.request,
            status: PaymentRequestStatus.PAID, // ✅ Deve mudar para PAID
          }),
        },
        paymentStatusHistory: {
          create: jest.fn().mockResolvedValue({}),
        },
      };
      return await callback(mockTx);
    });

    await JAPFinanceService.executePayment(scheduleId, input, userId);

    // Verificar que o status mudou para PAID quando todas as parcelas foram pagas
    const transactionCallback = (prisma.$transaction as jest.Mock).mock.calls[0][0];
    const mockTx = {
      paymentSchedule: {
        update: jest.fn().mockResolvedValue({ ...mockSchedule, status: PaymentScheduleStatus.PAID }),
      },
      paymentInstallment: {
        findMany: jest.fn().mockResolvedValue([]),
        update: jest.fn().mockResolvedValue({}),
      },
      costCenterBalance: {
        update: jest.fn().mockResolvedValue({}),
      },
      budgetTransaction: {
        create: jest.fn().mockResolvedValue({}),
      },
      paymentRequest: {
        update: jest.fn().mockResolvedValue({
          ...mockSchedule.request,
          status: PaymentRequestStatus.PAID,
        }),
      },
      paymentStatusHistory: {
        create: jest.fn().mockResolvedValue({}),
      },
    };
    
    await transactionCallback(mockTx);
    
    expect(mockTx.paymentRequest.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: PaymentRequestStatus.PAID,
        }),
      })
    );
  });

  it('deve logar aviso quando schedule sem installmentId para solicitação com parcelas', async () => {
    const scheduleId = 'schedule-1';
    const userId = 'user-123';
    const input = {
      executedDate: new Date('2025-01-15'),
      status: PaymentScheduleStatus.PAID,
    };

    const mockSchedule = {
      id: scheduleId,
      installmentId: null, // ✅ Sem installmentId
      installment: null,
      status: PaymentScheduleStatus.SCHEDULED,
      request: {
        id: 'request-1',
        status: PaymentRequestStatus.SCHEDULED,
        budgetRequired: true,
        costCenterId: 'cost-center-1',
        installments: [
          { id: 'inst-1', installmentNumber: 1, amount: new Prisma.Decimal(1000), paidAt: null, isDownPayment: false },
        ], // ✅ Tem parcelas
        costCenterRef: {
          balances: [{
            costCenterId: 'cost-center-1',
            budgetYear: 2025,
            budgetTotal: new Prisma.Decimal(10000),
            budgetCommitted: new Prisma.Decimal(2000),
            budgetSpent: new Prisma.Decimal(0),
            budgetAvailable: new Prisma.Decimal(8000),
          }],
        },
      },
    };

    (prisma.paymentSchedule.findUnique as jest.Mock).mockResolvedValue(mockSchedule);

    const { logger } = require('../../../utils/logger');

    (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
      const mockTx = {
        paymentSchedule: {
          update: jest.fn().mockResolvedValue({ ...mockSchedule, status: PaymentScheduleStatus.PAID }),
        },
        costCenterBalance: {
          update: jest.fn().mockResolvedValue({}),
        },
        budgetTransaction: {
          create: jest.fn().mockResolvedValue({}),
        },
        paymentRequest: {
          update: jest.fn().mockResolvedValue({
            ...mockSchedule.request,
            status: PaymentRequestStatus.PAID,
          }),
        },
        paymentStatusHistory: {
          create: jest.fn().mockResolvedValue({}),
        },
      };
      return await callback(mockTx);
    });

    await JAPFinanceService.executePayment(scheduleId, input, userId);

    // Verificar que o aviso foi logado
    expect(logger.warn).toHaveBeenCalledWith(
      '⚠️ Schedule sem installmentId para solicitação com parcelas',
      expect.objectContaining({
        requestId: 'request-1',
        scheduleId: scheduleId,
        installmentsCount: 1,
      })
    );
  });
});


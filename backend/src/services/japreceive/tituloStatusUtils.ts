import type { JapReceiveTitulo } from '@prisma/client';

export type TituloStatusCalculado = 'PAGO' | 'ABERTO' | 'ESTORNADO';

export type TituloLike = Pick<
  JapReceiveTitulo,
  'dataLiquidacao' | 'saldo' | 'valorNominal' | 'valor'
>;

export function calcularStatusTitulo(titulo: TituloLike): TituloStatusCalculado {
  const valorNominal =
    titulo.valorNominal != null ? Number(titulo.valorNominal) : null;
  const valor = titulo.valor != null ? Number(titulo.valor) : null;
  const saldo = titulo.saldo != null ? Number(titulo.saldo) : null;

  const todosValoresNulos =
    valorNominal == null && valor == null && saldo == null;
  const todosValoresZero =
    valorNominal === 0 && valor === 0 && saldo === 0 && !titulo.dataLiquidacao;
  if (todosValoresNulos || todosValoresZero) return 'ESTORNADO';

  if (titulo.dataLiquidacao && saldo === 0) return 'PAGO';

  if (!titulo.dataLiquidacao && (saldo ?? 0) > 0) return 'ABERTO';

  if ((saldo ?? 0) === 0) return 'PAGO';

  return 'ABERTO';
}

export function isTituloAberto(titulo: TituloLike): boolean {
  return calcularStatusTitulo(titulo) === 'ABERTO';
}


import { prisma } from '../lib/prisma';
import { logger } from '../utils/logger';

export class AutoIncrementService {
  /**
   * Gera o próximo número sequencial para um campo autoIncrement de um formulário.
   * Usa o maior valor existente nas submissões ou o startFrom como base.
   */
  static async getNextSequentialNumber(
    formId: string,
    fieldId: string,
    startFrom: number = 1
  ): Promise<number> {
    try {
      const result = await prisma.$queryRawUnsafe<{ max_val: string | null }[]>(
        `SELECT MAX((submission_data->>$1)::int) as max_val
         FROM form_submissions
         WHERE form_id = $2
           AND status != 'draft'
           AND submission_data->>$1 IS NOT NULL
           AND submission_data->>$1 ~ '^[0-9]+$'`,
        fieldId,
        formId
      );

      const currentMax = result[0]?.max_val ? parseInt(result[0].max_val, 10) : null;
      const nextNumber = Math.max(currentMax ?? 0, startFrom - 1) + 1;

      logger.info('AutoIncrement: próximo número calculado', {
        formId,
        fieldId,
        currentMax,
        startFrom,
        nextNumber,
      });

      return nextNumber;
    } catch (error) {
      logger.error('AutoIncrement: erro ao calcular próximo número', { formId, fieldId, error });
      return startFrom;
    }
  }

  /**
   * Detecta campos autoIncrement no schema e injeta os valores no submissionData.
   * Retorna o submissionData atualizado.
   */
  static async injectAutoIncrementValues(
    formId: string,
    formSchema: any,
    submissionData: Record<string, any>
  ): Promise<Record<string, any>> {
    const fields = formSchema?.fields;
    if (!Array.isArray(fields)) return submissionData;

    const updatedData = { ...submissionData };

    for (const field of fields) {
      if (field.properties?.autoIncrement) {
        const startFrom = field.properties.autoIncrementStartFrom ?? 1;
        const nextNumber = await this.getNextSequentialNumber(formId, field.id, startFrom);
        updatedData[field.id] = String(nextNumber);

        logger.info('AutoIncrement: valor injetado', {
          formId,
          fieldId: field.id,
          fieldLabel: field.label,
          value: nextNumber,
        });
      }
    }

    return updatedData;
  }
}

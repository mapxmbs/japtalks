/**
 * Estrutura de metadata para centros de custo especiais
 */
export interface CostCenterMetadata {
  /**
   * Se true, pula a etapa de compliance após aprovação orçamentária
   */
  skipCompliance?: boolean;

  /**
   * Se true, oculta o campo "Unidade da despesa" no formulário
   */
  hideExpenseUnit?: boolean;

  /**
   * Se true, os itens deste centro de custo são tratados como fornecedores
   * (usado para centro de Importação)
   */
  itemsAreSuppliers?: boolean;

  /**
   * Se true, requer apenas seleção de empresa (empresa editável, não dropdown)
   */
  requiresCompanyOnly?: boolean;
}

/**
 * Verifica se um centro de custo é especial baseado no metadata
 */
export function isSpecialCostCenter(metadata: any): boolean {
  if (!metadata || typeof metadata !== 'object') {
    return false;
  }
  
  const meta = metadata as CostCenterMetadata;
  return !!(
    meta.skipCompliance ||
    meta.hideExpenseUnit ||
    meta.itemsAreSuppliers ||
    meta.requiresCompanyOnly
  );
}

/**
 * Verifica se o centro de custo deve pular compliance
 */
export function shouldSkipCompliance(metadata: any): boolean {
  if (!metadata || typeof metadata !== 'object') {
    return false;
  }
  
  return !!(metadata as CostCenterMetadata).skipCompliance;
}

/**
 * Verifica se o centro de custo deve ocultar o campo de unidade
 */
export function shouldHideExpenseUnit(metadata: any): boolean {
  if (!metadata || typeof metadata !== 'object') {
    return false;
  }
  
  return !!(metadata as CostCenterMetadata).hideExpenseUnit;
}

/**
 * Verifica se os itens são fornecedores
 */
export function areItemsSuppliers(metadata: any): boolean {
  if (!metadata || typeof metadata !== 'object') {
    return false;
  }
  
  return !!(metadata as CostCenterMetadata).itemsAreSuppliers;
}



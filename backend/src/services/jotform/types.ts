/**
 * Tipos TypeScript para estruturas de dados da API do JotForm
 * Baseado na documentação oficial e estrutura real da API
 */

/**
 * Resposta da API do JotForm para propriedades do formulário
 */
export interface JotFormPropertiesResponse {
  responseCode: number;
  message: string;
  content: JotFormFormProperties;
  duration?: string;
  info?: any;
}

/**
 * Propriedades completas de um formulário do JotForm
 */
export interface JotFormFormProperties {
  // Propriedades básicas de estilo e configuração
  activeRedirect?: string;
  alignment?: string;
  assignLinkExpireDate?: string;
  assignLinkExpireTimezone?: string;
  assignSlug?: string;
  background?: string;
  clearFieldOnHide?: string;
  datetimeMigrationIncludesBirthDate?: string;
  datetimeMigrationStatus?: string;
  defaultTheme?: string;
  errorNavigation?: string;
  expireDate?: string;
  expireDateTimeZone?: string;
  fontcolor?: string;
  fontsize?: string;
  formBackgroundImage?: string;
  formType?: string;
  formWidth?: string;
  hideMailEmptyFields?: string;
  highlightLine?: string;
  injectCSS?: string;
  labelWidth?: string;
  lastQuestionID?: string;
  limitSubmission?: string;
  lineSpacing?: string;
  messageOfLimitedForm?: string;
  pageBackgroundImage?: string;
  pagetitle?: string;
  pageTitleChanged?: string;
  sendpostdata?: string;
  statelessColorScheme?: string;
  styleJSON?: string;
  styles?: string;
  thanktext?: string;
  thankurl?: string;
  unique?: string;
  uniqueField?: string;
  useJotformSign?: string;
  useJotformSignAuditTrail?: string;
  useJotformSignEmail?: string;
  useJotformSignHIPAAPIN?: string;

  // Array de condições (lógica condicional)
  conditions?: JotFormCondition[];
  
  // Lógica condicional (formato alternativo - objeto com QIDs como chaves)
  conditionalLogic?: Record<string, any>;
  
  // Lógica condicional (formato alternativo - showWhen)
  showWhen?: Record<string, any>;

  // Array de configurações de email
  emails?: JotFormEmail[];
  
  // Mensagens de sucesso
  successMessage?: string;
  successPageDescription?: string;
  
  // Tema e cores
  theme?: string;
  backgroundColor?: string;

  // Configurações de idioma
  language?: JotFormLanguage[];

  // Página de agradecimento
  thankYouPage?: JotFormThankYouPage[];

  // Página de boas-vindas
  welcomePage?: JotFormWelcomePage[];

  // Configurações de submissão
  submissionSettings?: any[];

  // Integrações
  integrations?: JotFormIntegrations;

  // Informações básicas do formulário
  slug?: string;
  id?: string;
  count?: string;
  title?: string;
  height?: string;
  status?: string;
  type?: string;
  formOwnerAccountType?: string;
  isHIPAA?: string;
  owner?: string;
  formOwnerName?: string;
  isEUForm?: string;
  themeID?: string;
  themeRevisionID?: string;
  isNewPDFUser?: boolean;
  isDraftEnabled?: boolean;
  hasDraftChanges?: boolean;
}

/**
 * Condição de lógica condicional do JotForm
 */
export interface JotFormCondition {
  action: string; // JSON stringificado com ações
  id: string;
  index: string;
  link?: string;
  priority: string;
  terms: string; // JSON stringificado com termos
  type: 'field' | 'email' | 'calculation' | 'payment';
  disabled?: string;
  isError?: string;
}

/**
 * Configuração de email do JotForm
 */
export interface JotFormEmail {
  body?: string;
  branding21Email?: string;
  dirty?: string;
  disabled?: string;
  from?: string;
  hideEmptyFields?: string;
  html?: string;
  lastQuestionID?: string;
  name?: string;
  newDisableFlow?: string;
  pdfattachment?: string;
  pdfId?: string;
  replyTo?: string;
  sendOnEdit?: string;
  sendOnSubmit?: string;
  subject?: string;
  to?: string;
  type?: string;
  uniqueID?: string;
  updateEmail?: string;
  uploadAttachment?: string;
}

/**
 * Configuração de idioma do JotForm
 */
export interface JotFormLanguage {
  detectUserLanguage?: string;
  firstPageOnly?: string;
  options?: string;
  originalLanguage?: string;
  primaryLanguage?: string;
  saveUserLanguage?: string;
  showStatus?: string;
  theme?: string;
  version?: string;
}

/**
 * Página de agradecimento do JotForm
 */
export interface JotFormThankYouPage {
  imageSrc?: string;
  lastActiveEditor?: string;
  redirectLink?: string;
  removeImage?: string;
  subTitle?: string;
  title?: string;
  type?: string;
  uniqueGlobalSubHeaderEditorName?: string;
}

/**
 * Página de boas-vindas do JotForm
 */
export interface JotFormWelcomePage {
  buttonText?: string;
  isActive?: string;
  logo?: string;
  showQuestionCount?: string;
  subTitle?: string;
  title?: string;
}

/**
 * Integrações do JotForm
 */
export interface JotFormIntegrations {
  'google-sheets'?: {
    [key: string]: string; // Ações de integração com Google Sheets
    integrationAccountID?: string;
  };
  webhooks?: {
    endpoints?: string; // JSON stringificado com array de URLs
  };
  [key: string]: any; // Outras integrações podem existir
}

/**
 * Ação dentro de uma condição (deserializada do JSON string)
 */
export interface JotFormConditionAction {
  id: string;
  visibility?: 'Show' | 'Hide' | 'HideMultiple';
  isError?: boolean;
  field?: string;
  fields?: string[];
  email?: string;
  to?: string;
  mailType?: string;
}

/**
 * Termo dentro de uma condição (deserializada do JSON string)
 */
export interface JotFormConditionTerm {
  id: string;
  field: string;
  operator: 'equals' | 'notEquals' | 'contains' | 'notContains' | 'greaterThan' | 'lessThan' | 'isEmpty' | 'isNotEmpty';
  value?: string;
  isError?: boolean;
}

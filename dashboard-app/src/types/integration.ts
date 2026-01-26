export type IntegrationType = 'email' | 'n8n' | 'slack' | 'google_drive' | 'google_sheets' | 'google_calendar';

export type IntegrationEvent = 'submission' | 'approval' | 'rejection' | 'reminder';

export interface FormIntegration {
  id: string;
  formId: string;
  type: IntegrationType;
  config: IntegrationConfig;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IntegrationConfig {
  type: IntegrationType;
  [key: string]: any;
}

export interface EmailIntegrationConfig {
  type: 'email';
  recipients: string[];
  events: IntegrationEvent[];
  template?: {
    subject?: string;
    body?: string;
  };
}

export interface N8NIntegrationConfig {
  type: 'n8n';
  webhookUrl: string;
  method?: 'POST' | 'PUT' | 'PATCH';
  headers?: Record<string, string>;
  bodyTemplate?: string;
  events: Array<'submission' | 'approval' | 'rejection'>;
}

export interface SlackIntegrationConfig {
  type: 'slack';
  // OAuth (único método suportado)
  botToken?: string;
  channel?: string; // Canal único (retrocompatibilidade)
  channels?: string[]; // Múltiplos canais/usuários
  events: IntegrationEvent[];
  messageTemplate?: string;
  // Campos selecionados para incluir na mensagem
  selectedFields?: string[]; // IDs dos campos do formulário a serem incluídos
  // OAuth tokens (armazenados na integração após autorização)
  teamId?: string;
  teamName?: string;
  userId?: string;
  botUserId?: string;
  scope?: string;
  refreshToken?: string;
}

export interface GoogleDriveIntegrationConfig {
  type: 'google_drive';
  folderId: string;
  accessToken?: string; // Token OAuth (armazenado criptografado)
  refreshToken?: string; // Refresh token OAuth
  tokenExpiry?: number; // Timestamp de expiração
  events: IntegrationEvent[];
}

export interface GoogleSheetsIntegrationConfig {
  type: 'google_sheets';
  spreadsheetId: string;
  sheetName?: string;
  accessToken?: string; // Token OAuth (armazenado criptografado)
  refreshToken?: string; // Refresh token OAuth
  tokenExpiry?: number; // Timestamp de expiração
  events: IntegrationEvent[];
}

export interface GoogleCalendarIntegrationConfig {
  type: 'google_calendar';
  calendarId: string;
  accessToken?: string; // Token OAuth (armazenado criptografado)
  refreshToken?: string; // Refresh token OAuth
  tokenExpiry?: number; // Timestamp de expiração
  events: IntegrationEvent[];
}

export type AnyIntegrationConfig = 
  | EmailIntegrationConfig
  | N8NIntegrationConfig
  | SlackIntegrationConfig
  | GoogleDriveIntegrationConfig
  | GoogleSheetsIntegrationConfig
  | GoogleCalendarIntegrationConfig;

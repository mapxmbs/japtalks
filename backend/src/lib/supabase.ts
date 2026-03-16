import { createClient, SupabaseClient } from '@supabase/supabase-js';
import path from 'path';
import { config } from 'dotenv';
import { logger } from '../utils/logger';

// Garantir que o .env do backend seja carregado (múltiplos caminhos para nodemon/ts-node)
const possibleEnvPaths = [
  path.resolve(__dirname, '..', '..', '.env'),
  path.resolve(process.cwd(), '.env'),
];
for (const envPath of possibleEnvPaths) {
  const result = config({ path: envPath });
  if (result.parsed && Object.keys(result.parsed).length > 0) break;
}

const supabaseUrl = process.env['SUPABASE_URL']?.trim();
const supabaseServiceKey = process.env['SUPABASE_SERVICE_ROLE_KEY']?.trim();

// Validar URL antes de criar o client (evita throw do SDK por URL malformada)
const isValidSupabaseUrl =
  supabaseUrl &&
  supabaseUrl.startsWith('https://') &&
  supabaseUrl.includes('.supabase.co') &&
  !supabaseUrl.endsWith('/');

let supabaseInstance: SupabaseClient | null = null;

if (supabaseUrl && supabaseServiceKey && isValidSupabaseUrl) {
  try {
    supabaseInstance = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
    logger.info('Supabase client inicializado (Storage disponível).');
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn(
      `Supabase não inicializado (URL ou credenciais inválidas): ${msg}. ` +
      'Verifique SUPABASE_URL (ex.: https://xxx.supabase.co) e SUPABASE_SERVICE_ROLE_KEY no backend/.env.'
    );
    supabaseInstance = null;
  }
} else {
  if (supabaseUrl && supabaseServiceKey && !isValidSupabaseUrl) {
    logger.warn(
      `SUPABASE_URL inválida (use https://SEU_PROJETO.supabase.co, sem barra no final): "${supabaseUrl?.slice(0, 50)}..."`
    );
  } else {
    logger.warn(
      'Supabase não configurado: SUPABASE_URL e/ou SUPABASE_SERVICE_ROLE_KEY ausentes no .env. ' +
      'Upload de arquivos e integrações que usam Storage não funcionarão até configurar backend/.env.'
    );
  }
  supabaseInstance = null;
}

/** Client do Supabase ou null se não configurado. Prefira getSupabase() em código que exige Storage. */
export const supabase = supabaseInstance;

/** Retorna o client Supabase; lança erro claro se não estiver configurado. */
export function getSupabase(): SupabaseClient {
  if (!supabaseInstance) {
    throw new Error(
      'Supabase não configurado. Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no arquivo backend/.env.'
    );
  }
  return supabaseInstance;
}

// Nome do bucket para arquivos
export const FILES_BUCKET = 'files';

// Verificar se o bucket existe
export async function ensureBucketExists() {
  const client = supabaseInstance;
  if (!client) return;
  try {
    const { data: buckets, error } = await client.storage.listBuckets();
    
    if (error) {
      logger.error('❌ Erro ao listar buckets do Supabase:', error);
      throw error;
    }
    
    const bucketExists = buckets?.some(bucket => bucket.name === FILES_BUCKET);
    
    if (!bucketExists) {
      logger.warn(`⚠️ Bucket "${FILES_BUCKET}" não encontrado. Crie-o no Supabase Dashboard.`);
    } else {
      logger.info(`✅ Bucket "${FILES_BUCKET}" encontrado no Supabase Storage`);
    }
  } catch (error) {
    logger.error('❌ Erro ao verificar bucket:', error);
  }
}


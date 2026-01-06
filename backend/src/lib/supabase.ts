import { createClient } from '@supabase/supabase-js';
import { logger } from '../utils/logger';

const supabaseUrl = process.env['SUPABASE_URL'];
const supabaseServiceKey = process.env['SUPABASE_SERVICE_ROLE_KEY'];

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórios');
}

export const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

// Nome do bucket para arquivos
export const FILES_BUCKET = 'files';

// Verificar se o bucket existe
export async function ensureBucketExists() {
  try {
    const { data: buckets, error } = await supabase.storage.listBuckets();
    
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


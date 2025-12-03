import { Client } from 'pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

// Carregar variáveis de ambiente
dotenv.config();

const client = new Client({
  connectionString: process.env['DATABASE_URL']
});

async function main() {
  console.log('🌱 Iniciando seed direto do banco de dados...');

  try {
    await client.connect();
    console.log('✅ Conectado ao banco de dados');

    // Criar usuário admin
    const adminPasswordHash = await bcrypt.hash('admin123', 10);
    const adminResult = await client.query(`
      INSERT INTO users (id, email, password_hash, name, role, department, is_active, created_at, updated_at)
      VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, NOW(), NOW())
      ON CONFLICT (email) DO UPDATE SET
        password_hash = EXCLUDED.password_hash,
        name = EXCLUDED.name,
        role = EXCLUDED.role,
        department = EXCLUDED.department,
        is_active = EXCLUDED.is_active,
        updated_at = NOW()
      RETURNING id, email
    `, [
      'admin@japura.com.br',
      adminPasswordHash,
      'Administrador JAPHub',
      'admin',
      'TI',
      true
    ]);

    const adminUser = adminResult.rows[0];
    console.log('✅ Usuário admin criado:', adminUser.email);

    // Criar usuário de teste
    const testPasswordHash = await bcrypt.hash('teste123', 10);
    const testResult = await client.query(`
      INSERT INTO users (id, email, password_hash, name, role, department, is_active, created_at, updated_at)
      VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, NOW(), NOW())
      ON CONFLICT (email) DO UPDATE SET
        password_hash = EXCLUDED.password_hash,
        name = EXCLUDED.name,
        role = EXCLUDED.role,
        department = EXCLUDED.department,
        is_active = EXCLUDED.is_active,
        updated_at = NOW()
      RETURNING id, email
    `, [
      'teste@japura.com.br',
      testPasswordHash,
      'Usuário de Teste',
      'user',
      'RH',
      true
    ]);

    const testUser = testResult.rows[0];
    console.log('✅ Usuário de teste criado:', testUser.email);

    // Criar formulário de exemplo
    const formSchema = {
      fields: [
        {
          id: 'field_1',
          type: 'text',
          label: 'Nome Completo',
          required: true,
          placeholder: 'Digite seu nome completo',
          validation: {
            minLength: 2,
            maxLength: 100
          }
        },
        {
          id: 'field_2',
          type: 'email',
          label: 'Email',
          required: true,
          placeholder: 'seu@email.com',
          validation: {
            pattern: '^[\\w\\.-]+@[\\w\\.-]+\\.[a-zA-Z]{2,}$'
          }
        },
        {
          id: 'field_3',
          type: 'select',
          label: 'Departamento',
          required: true,
          options: [
            { value: 'ti', label: 'Tecnologia da Informação' },
            { value: 'rh', label: 'Recursos Humanos' },
            { value: 'financeiro', label: 'Financeiro' },
            { value: 'comercial', label: 'Comercial' }
          ]
        },
        {
          id: 'field_4',
          type: 'textarea',
          label: 'Comentários',
          required: false,
          placeholder: 'Digite seus comentários aqui...',
          validation: {
            maxLength: 500
          }
        }
      ],
      settings: {
        allowMultipleSubmissions: true,
        requireAuthentication: false,
        showProgressBar: true,
        submitButtonText: 'Enviar Formulário',
        successMessage: 'Formulário enviado com sucesso! Obrigado pela sua participação.',
        theme: {
          primaryColor: '#3B82F6',
          secondaryColor: '#F3F4F6'
        }
      }
    };

    const formResult = await client.query(`
      INSERT INTO forms (id, title, description, form_schema, is_published, is_active, created_by, created_at, updated_at)
      VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, NOW(), NOW())
      RETURNING id, title
    `, [
      'Formulário de Exemplo - Supabase',
      'Formulário criado automaticamente para testar a integração com Supabase',
      JSON.stringify(formSchema),
      true,
      true,
      adminUser.id
    ]);

    const exampleForm = formResult.rows[0];
    console.log('✅ Formulário de exemplo criado:', exampleForm.title);

    // Criar configurações do sistema
    await client.query(`
      INSERT INTO system_settings (id, key, value, description, created_at, updated_at)
      VALUES (gen_random_uuid(), $1, $2, $3, NOW(), NOW())
      ON CONFLICT (key) DO UPDATE SET
        value = EXCLUDED.value,
        description = EXCLUDED.description,
        updated_at = NOW()
    `, ['app_name', JSON.stringify('JAPHub'), 'Nome da aplicação']);

    await client.query(`
      INSERT INTO system_settings (id, key, value, description, created_at, updated_at)
      VALUES (gen_random_uuid(), $1, $2, $3, NOW(), NOW())
      ON CONFLICT (key) DO UPDATE SET
        value = EXCLUDED.value,
        description = EXCLUDED.description,
        updated_at = NOW()
    `, ['app_version', JSON.stringify('2.0.0'), 'Versão da aplicação']);

    await client.query(`
      INSERT INTO system_settings (id, key, value, description, created_at, updated_at)
      VALUES (gen_random_uuid(), $1, $2, $3, NOW(), NOW())
      ON CONFLICT (key) DO UPDATE SET
        value = EXCLUDED.value,
        description = EXCLUDED.description,
        updated_at = NOW()
    `, ['max_file_size', JSON.stringify(10485760), 'Tamanho máximo de arquivo em bytes']);

    console.log('✅ Configurações do sistema criadas');

    // Criar submissão de exemplo
    const submissionData = {
      field_1: 'João Silva',
      field_2: 'joao.silva@empresa.com',
      field_3: 'ti',
      field_4: 'Este é um teste da integração com Supabase!'
    };

    const submissionResult = await client.query(`
      INSERT INTO form_submissions (id, form_id, submitted_by, submission_data, status, is_approved, approved_by, approved_at, comments, created_at, updated_at)
      VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, NOW(), $7, NOW(), NOW())
      RETURNING id
    `, [
      exampleForm.id,
      testUser.id,
      JSON.stringify(submissionData),
      'approved',
      true,
      adminUser.id,
      'Aprovado automaticamente pelo sistema de seed'
    ]);

    console.log('✅ Submissão de exemplo criada:', submissionResult.rows[0].id);

    console.log('🎉 Seed executado com sucesso!');
    console.log('');
    console.log('📋 Credenciais de acesso:');
    console.log('👤 Admin: admin@japura.com.br / admin123');
    console.log('👤 Teste: teste@japura.com.br / teste123');
    console.log('');
    console.log('🔗 Acesse o dashboard do Supabase para ver os dados criados');

  } catch (error) {
    console.error('❌ Erro durante o seed:', error);
    throw error;
  } finally {
    await client.end();
  }
}

main()
  .catch((e) => {
    console.error('❌ Erro durante o seed:', e);
    process.exit(1);
  });

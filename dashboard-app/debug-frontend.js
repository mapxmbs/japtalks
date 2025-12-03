/**
 * SCRIPT DE DEBUG PARA FRONTEND
 * 
 * COMO USAR:
 * 1. Abra o Console do navegador (F12)
 * 2. Copie e cole este código
 * 3. Execute
 * 
 * Ou salve como bookmark:
 * javascript:(function(){/* COLE O CÓDIGO AQUI */})()
 */

(function debugFrontend() {
  console.clear();
  console.log('\n' + '='.repeat(80));
  console.log('🔬 DEBUG FRONTEND - Dashboard App');
  console.log('='.repeat(80) + '\n');

  // ETAPA 1: Verificar se há submissões carregadas
  console.log('📋 ETAPA 1: Verificando estado da aplicação...\n');

  // Tentar acessar o estado do React (depende da implementação)
  const reactRoot = document.querySelector('#root');
  
  if (!reactRoot) {
    console.log('❌ Elemento #root não encontrado');
    return;
  }

  console.log('✅ Aplicação React encontrada');
  console.log('   Para debug mais profundo, vamos testar a API diretamente.\n');

  // ETAPA 2: Testar API diretamente
  console.log('='.repeat(80));
  console.log('🌐 ETAPA 2: Testando API diretamente...\n');

  const API_BASE_URL = 'http://localhost:3001';
  const token = localStorage.getItem('japhub_token');

  if (!token) {
    console.log('⚠️ Token não encontrado. Faça login primeiro.');
    return;
  }

  console.log('✅ Token encontrado');

  // Buscar formulários
  fetch(`${API_BASE_URL}/api/forms`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  })
  .then(res => res.json())
  .then(data => {
    console.log('\n📝 Formulários disponíveis:');
    console.log(`Total: ${data.data?.length || 0}`);
    
    if (data.data && data.data.length > 0) {
      data.data.slice(0, 3).forEach((form, i) => {
        console.log(`\n${i + 1}. ${form.title}`);
        console.log(`   ID: ${form.id}`);
        console.log(`   FormSchema existe: ${!!form.formSchema}`);
        
        if (form.formSchema) {
          console.log(`   Fields: ${form.formSchema.fields?.length || 0}`);
          if (form.formSchema.fields && form.formSchema.fields.length > 0) {
            console.log(`   Primeiros campos:`);
            form.formSchema.fields.slice(0, 2).forEach(field => {
              console.log(`      - ${field.id}: "${field.label}"`);
            });
          }
        }
      });

      // Buscar submissões do primeiro formulário
      const firstFormId = data.data[0].id;
      console.log(`\n=`.repeat(80));
      console.log(`📊 Buscando submissões do formulário: ${data.data[0].title}\n`);

      fetch(`${API_BASE_URL}/api/submissions?formId=${firstFormId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })
      .then(res => res.json())
      .then(subData => {
        console.log(`Total de submissões: ${subData.data?.length || 0}`);
        
        if (subData.data && subData.data.length > 0) {
          const submission = subData.data[0];
          
          console.log(`\n🔍 Analisando primeira submissão:`);
          console.log(`ID: ${submission.id}`);
          console.log(`FormID: ${submission.formId}`);
          console.log(`\n📋 Form object:`);
          console.log(`   - Existe: ${!!submission.form}`);
          console.log(`   - Title: ${submission.form?.title}`);
          console.log(`   - FormSchema existe: ${!!submission.form?.formSchema}`);
          console.log(`   - FormSchema tipo: ${typeof submission.form?.formSchema}`);
          
          if (submission.form?.formSchema) {
            console.log(`   - Fields existe: ${!!submission.form.formSchema.fields}`);
            console.log(`   - Fields length: ${submission.form.formSchema.fields?.length || 0}`);
            
            if (submission.form.formSchema.fields && submission.form.formSchema.fields.length > 0) {
              console.log(`\n✅ FORMSCHEMA TEM CAMPOS!`);
              console.log(`Campos no schema:`);
              submission.form.formSchema.fields.forEach(field => {
                console.log(`   - ${field.id}: "${field.label}"`);
              });
            } else {
              console.log(`\n❌ FORMSCHEMA SEM CAMPOS (fields vazio ou null)`);
            }
          } else {
            console.log(`\n❌ FORMSCHEMA É NULL OU UNDEFINED`);
            console.log(`Objeto form completo:`, submission.form);
          }

          console.log(`\n📊 SubmissionData (dados preenchidos):`);
          const fieldIds = Object.keys(submission.submissionData);
          console.log(`Total de campos: ${fieldIds.length}`);
          fieldIds.forEach(id => {
            console.log(`   - ${id}: ${submission.submissionData[id]}`);
          });

          // Verificar compatibilidade
          if (submission.form?.formSchema?.fields) {
            const schemaIds = submission.form.formSchema.fields.map(f => f.id);
            const matches = fieldIds.filter(id => schemaIds.includes(id));
            
            console.log(`\n🎯 COMPATIBILIDADE:`);
            console.log(`   IDs na submissão: ${fieldIds.length}`);
            console.log(`   IDs no schema: ${schemaIds.length}`);
            console.log(`   IDs que batem: ${matches.length}`);
            
            if (matches.length === fieldIds.length) {
              console.log(`   ✅ TODOS OS IDs BATEM! Os labels devem aparecer corretos.`);
            } else {
              console.log(`   ❌ IDs NÃO BATEM COMPLETAMENTE!`);
              console.log(`   IDs na submissão mas não no schema:`);
              fieldIds.filter(id => !schemaIds.includes(id)).forEach(id => {
                console.log(`      - ${id}`);
              });
            }
          }

          // Testar função de mapeamento
          console.log(`\n=`.repeat(80));
          console.log(`🧪 TESTE DA FUNÇÃO DE MAPEAMENTO:\n`);
          
          console.log(`Se o formSchema está correto, os labels devem ser:`);
          if (submission.form?.formSchema?.fields) {
            fieldIds.forEach(fieldId => {
              const field = submission.form.formSchema.fields.find(f => f.id === fieldId);
              if (field) {
                console.log(`   ✅ ${fieldId} → "${field.label}"`);
              } else {
                console.log(`   ❌ ${fieldId} → "Campo X" (não encontrado no schema)`);
              }
            });
          } else {
            console.log(`   ❌ Sem formSchema, todos aparecem como "Campo 1", "Campo 2", etc.`);
          }

        } else {
          console.log('⚠️ Nenhuma submissão encontrada para este formulário');
        }

        console.log(`\n${'='.repeat(80)}`);
        console.log('✅ DEBUG COMPLETO');
        console.log('='.repeat(80) + '\n');
        
        console.log('📝 PRÓXIMOS PASSOS:');
        console.log('   1. Se formSchema é NULL → Criar novo formulário');
        console.log('   2. Se IDs não batem → Formulário foi alterado');
        console.log('   3. Se tudo está correto → Verificar backend logs');
      })
      .catch(err => {
        console.error('❌ Erro ao buscar submissões:', err);
      });
    } else {
      console.log('⚠️ Nenhum formulário encontrado');
    }
  })
  .catch(err => {
    console.error('❌ Erro ao buscar formulários:', err);
  });

})();

console.log('\n💡 DICA: Execute este script no console do navegador para debug completo!');
console.log('Abra as DevTools (F12) → Console → Cole o código acima\n');



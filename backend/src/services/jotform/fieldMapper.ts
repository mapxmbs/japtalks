import { logger } from '../../utils/logger';

/**
 * Mapeamento de campos do JotForm para campos do JAPFORM
 * Inclui preservação de nomes únicos
 */
export class FieldMapper {
  /**
   * Mapear tipos de campos do JotForm para tipos do JAPFORM
   */
  private static mapFieldType(jotformType: string): string {
    const typeMap: Record<string, string> = {
      // Texto
      'control_textbox': 'text',
      'control_textarea': 'textarea',
      'control_email': 'email',
      'control_phone': 'phone',
      'control_url': 'url',
      'control_password': 'text', // Password como text (sem máscara especial)
      'control_fullname': 'text', // Nome completo como text
      'control_address': 'address', // Endereço estruturado
      'control_address_autocomplete': 'address', // Endereço autocomplete
      'control_city': 'text',
      'control_state': 'text',
      'control_country': 'text',
      'control_zip': 'text',
      'control_geolocation': 'geolocation', // Geolocalização nativa
      
      // Números
      'control_number': 'number',
      'control_currency': 'number', // Currency será tratado como number com formatação
      'control_calculated': 'number', // Campo calculado como number
      
      // Datas
      'control_datetime': 'datetime',
      'control_date': 'date',
      'control_time': 'time',
      'control_birthdate': 'date',
      
      // Seleção
      'control_dropdown': 'select',
      'control_radio': 'radio',
      'control_checkbox': 'checkbox',
      'control_listbox': 'select', // Listbox como select
      'control_checkbox_group': 'checkbox',
      'control_radio_group': 'radio',
      
      // Arquivos
      'control_fileupload': 'file',
      'control_signature': 'signature',
      'control_image': 'file', // Imagem como file
      
      // Outros
      'control_rating': 'rating',
      'control_matrix': 'table',
      'control_slider': 'number',
      'control_spinner': 'number',
      'control_scale': 'rating', // Scale como rating
      'control_star': 'rating', // Star rating como rating
      'control_yesno': 'radio', // Yes/No como radio
      'control_terms': 'checkbox', // Termos como checkbox
      'control_button': 'text', // Button não é campo de entrada, ignorar ou tratar como text
      'control_pagebreak': 'text', // Page break não é campo, ignorar
      'control_captcha': 'text', // CAPTCHA não suportado, tratar como text
      'control_hidden': 'text', // Hidden field como text
      'control_shipping': 'text', // Shipping não suportado, tratar como text
      'control_payment': 'text', // Payment não suportado, tratar como text
      
      // Campos especiais brasileiros
      'control_cpf': 'cpf',
      'control_cnpj': 'cnpj',
      'control_cep': 'cep'
    };

    return typeMap[jotformType] || 'text'; // Fallback para text
  }

  /**
   * Sanitizar nome do JotForm para o formato do JAPFORM
   */
  private static sanitizeFieldName(jotformName: string): string {
    return jotformName
      .toLowerCase()
      .normalize('NFD') // Decompor caracteres acentuados
      .replace(/[\u0300-\u036f]/g, '') // Remover diacríticos
      .replace(/[^a-z0-9]+/g, '_') // Substituir caracteres especiais por underscore
      .replace(/^_+|_+$/g, '') // Remover underscores no início/fim
      .substring(0, 50); // Limitar tamanho
  }

  /**
   * Gerar nome único a partir do label (mesma lógica do FormBuilder)
   */
  private static generateUniqueNameFromLabel(
    label: string,
    existingNames: Set<string>
  ): string {
    if (!label) return '';

    // Normalizar: remover acentos, converter para minúsculas, substituir espaços por underscore
    const normalized = label
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .substring(0, 50);

    // Garantir que seja único
    let uniqueName = normalized;
    let counter = 1;
    while (existingNames.has(uniqueName)) {
      uniqueName = `${normalized}_${counter}`;
      counter++;
    }

    existingNames.add(uniqueName);
    return uniqueName;
  }

  /**
   * Converter campo do JotForm para campo do JAPFORM
   */
  static convertJotFormField(
    jotformQuestion: any,
    questionId: string,
    existingNames: Set<string> = new Set()
  ): any {
    try {
      // Ignorar campos que não são de entrada de dados
      const ignoredTypes = ['control_pagebreak', 'control_button', 'control_captcha'];
      if (ignoredTypes.includes(jotformQuestion.type)) {
        logger.warn('Campo ignorado (não é campo de entrada)', {
          questionId,
          type: jotformQuestion.type
        });
        return null;
      }

      const label = jotformQuestion.text || jotformQuestion.name || jotformQuestion.label || `Campo ${questionId}`;
      const type = this.mapFieldType(jotformQuestion.type);

      // 1. Tentar usar o nome único do JotForm (se existir e for válido)
      let uniqueName: string | undefined;

      if (jotformQuestion.name) {
        // Sanitizar o nome do JotForm para o formato do JAPFORM
        const sanitized = this.sanitizeFieldName(jotformQuestion.name);

        // Verificar se é único
        if (sanitized && !existingNames.has(sanitized)) {
          uniqueName = sanitized;
          existingNames.add(sanitized);
        }
      }

      // 2. Se não tiver nome único válido, gerar a partir do label
      if (!uniqueName) {
        uniqueName = this.generateUniqueNameFromLabel(label, existingNames);
      }

      // 3. Construir campo do JAPFORM
      const field: any = {
        id: `field_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type,
        label,
        name: uniqueName, // ✅ Nome único preservado/gerado
        required: jotformQuestion.required === 'Yes' || jotformQuestion.required === '1' || jotformQuestion.required === true,
        placeholder: jotformQuestion.placeholder || undefined,
        properties: {}
      };

    // 4. Processar opções (para select, radio, checkbox)
    if (['select', 'radio', 'checkbox'].includes(type)) {
      const options: string[] = [];
      
      // Caso especial: control_yesno sempre deve ter opções ['Sim', 'Não']
      if (jotformQuestion.type === 'control_yesno') {
        field.options = ['Sim', 'Não'];
        logger.info('Campo yes/no detectado com opções padrão', {
          questionId,
          label,
          options: field.options
        });
      } else {
      
      // Log para debug
      logger.debug('Processando opções do campo', {
        questionId,
        type,
        label,
        hasOptions: !!jotformQuestion.options,
        hasListItems: !!jotformQuestion.listItems,
        hasAnswerChoices: !!jotformQuestion.answerChoices,
        hasChoices: !!jotformQuestion.choices,
        optionsType: typeof jotformQuestion.options,
        optionsValue: jotformQuestion.options
      });
      
      // Tentar diferentes formatos de opções do JotForm
      
      // Formato 1: options (array ou objeto)
      if (jotformQuestion.options) {
        if (Array.isArray(jotformQuestion.options)) {
          options.push(...jotformQuestion.options.map((opt: any) => {
            // Se for objeto com text/label, usar text/label, senão converter para string
            if (typeof opt === 'object' && opt !== null) {
              return String(opt.text || opt.label || opt.value || opt);
            }
            return String(opt);
          }));
        } else if (typeof jotformQuestion.options === 'object') {
          // Formato: { "0": "Opção 1", "1": "Opção 2" } ou { "0": { "text": "Opção 1" } }
          Object.values(jotformQuestion.options).forEach((opt: any) => {
            if (typeof opt === 'object' && opt !== null && (opt.text || opt.label || opt.value)) {
              options.push(String(opt.text || opt.label || opt.value));
            } else {
              // Se a opção for uma string com pipes, dividir
              const optStr = String(opt);
              if (optStr.includes('|')) {
                const splitOpts = optStr.split('|').map((o: string) => o.trim()).filter(Boolean);
                splitOpts.forEach((o: string) => {
                  if (!options.includes(o)) {
                    options.push(o);
                  }
                });
              } else {
                options.push(optStr);
              }
            }
          });
        } else if (typeof jotformQuestion.options === 'string') {
          // Se for string, pode ser separada por vírgulas, pipes, ponto e vírgula ou quebras de linha
          // JotForm Enterprise usa pipe (|) como separador comum
          const separators = /[|,;\n\r]+/;
          const splitOptions = jotformQuestion.options.split(separators).map((opt: string) => opt.trim()).filter(Boolean);
          options.push(...splitOptions);
        }
      }

      // Formato 2: listItems (formato alternativo)
      if (jotformQuestion.listItems) {
        if (Array.isArray(jotformQuestion.listItems)) {
          jotformQuestion.listItems.forEach((item: any) => {
            const optionText = typeof item === 'object' ? (item.text || item.label || item.value || item) : item;
            const optionStr = String(optionText);
            
            // Se contém pipe, dividir
            if (optionStr.includes('|')) {
              const splitOpts = optionStr.split('|').map((o: string) => o.trim()).filter(Boolean);
              splitOpts.forEach((o: string) => {
                if (o && !options.includes(o)) {
                  options.push(o);
                }
              });
            } else if (optionStr && !options.includes(optionStr)) {
              options.push(optionStr);
            }
          });
        } else if (typeof jotformQuestion.listItems === 'object') {
          // Objeto indexado
          Object.values(jotformQuestion.listItems).forEach((item: any) => {
            const optionText = typeof item === 'object' ? (item.text || item.label || item.value || item) : item;
            const optionStr = String(optionText);
            
            // Se contém pipe, dividir
            if (optionStr.includes('|')) {
              const splitOpts = optionStr.split('|').map((o: string) => o.trim()).filter(Boolean);
              splitOpts.forEach((o: string) => {
                if (o && !options.includes(o)) {
                  options.push(o);
                }
              });
            } else if (optionStr && !options.includes(optionStr)) {
              options.push(optionStr);
            }
          });
        } else if (typeof jotformQuestion.listItems === 'string') {
          // JotForm Enterprise usa pipe (|) como separador comum
          const separators = /[|,;\n\r]+/;
          const splitOptions = jotformQuestion.listItems.split(separators).map((opt: string) => opt.trim()).filter(Boolean);
          splitOptions.forEach((opt: string) => {
            if (!options.includes(opt)) {
              options.push(opt);
            }
          });
        }
      }

      // Formato 3: answerChoices (outro formato possível)
      if (jotformQuestion.answerChoices) {
        if (Array.isArray(jotformQuestion.answerChoices)) {
          jotformQuestion.answerChoices.forEach((choice: any) => {
            const optionText = typeof choice === 'object' ? (choice.text || choice.label || choice.value || choice) : choice;
            const optionStr = String(optionText);
            
            // Se contém pipe, dividir
            if (optionStr.includes('|')) {
              const splitOpts = optionStr.split('|').map((o: string) => o.trim()).filter(Boolean);
              splitOpts.forEach((o: string) => {
                if (o && !options.includes(o)) {
                  options.push(o);
                }
              });
            } else if (optionStr && !options.includes(optionStr)) {
              options.push(optionStr);
            }
          });
        } else if (typeof jotformQuestion.answerChoices === 'object') {
          Object.values(jotformQuestion.answerChoices).forEach((choice: any) => {
            const optionText = typeof choice === 'object' ? (choice.text || choice.label || choice.value || choice) : choice;
            const optionStr = String(optionText);
            
            // Se contém pipe, dividir
            if (optionStr.includes('|')) {
              const splitOpts = optionStr.split('|').map((o: string) => o.trim()).filter(Boolean);
              splitOpts.forEach((o: string) => {
                if (o && !options.includes(o)) {
                  options.push(o);
                }
              });
            } else if (optionStr && !options.includes(optionStr)) {
              options.push(optionStr);
            }
          });
        } else if (typeof jotformQuestion.answerChoices === 'string') {
          // String com pipes
          const separators = /[|,;\n\r]+/;
          const splitOptions = jotformQuestion.answerChoices.split(separators).map((opt: string) => opt.trim()).filter(Boolean);
          splitOptions.forEach((opt: string) => {
            if (!options.includes(opt)) {
              options.push(opt);
            }
          });
        }
      }

      // Formato 4: choices (outro formato possível)
      if (jotformQuestion.choices) {
        if (Array.isArray(jotformQuestion.choices)) {
          jotformQuestion.choices.forEach((choice: any) => {
            const optionText = typeof choice === 'object' ? (choice.text || choice.label || choice.value || choice) : choice;
            const optionStr = String(optionText);
            
            // Se contém pipe, dividir
            if (optionStr.includes('|')) {
              const splitOpts = optionStr.split('|').map((o: string) => o.trim()).filter(Boolean);
              splitOpts.forEach((o: string) => {
                if (o && !options.includes(o)) {
                  options.push(o);
                }
              });
            } else if (optionStr && !options.includes(optionStr)) {
              options.push(optionStr);
            }
          });
        } else if (typeof jotformQuestion.choices === 'object') {
          Object.values(jotformQuestion.choices).forEach((choice: any) => {
            const optionText = typeof choice === 'object' ? (choice.text || choice.label || choice.value || choice) : choice;
            const optionStr = String(optionText);
            
            // Se contém pipe, dividir
            if (optionStr.includes('|')) {
              const splitOpts = optionStr.split('|').map((o: string) => o.trim()).filter(Boolean);
              splitOpts.forEach((o: string) => {
                if (o && !options.includes(o)) {
                  options.push(o);
                }
              });
            } else if (optionStr && !options.includes(optionStr)) {
              options.push(optionStr);
            }
          });
        } else if (typeof jotformQuestion.choices === 'string') {
          // String com pipes
          const separators = /[|,;\n\r]+/;
          const splitOptions = jotformQuestion.choices.split(separators).map((opt: string) => opt.trim()).filter(Boolean);
          splitOptions.forEach((opt: string) => {
            if (!options.includes(opt)) {
              options.push(opt);
            }
          });
        }
      }

      // Formato 5: Verificar se há opções em outros campos (ex: answer, value, etc.)
      if (options.length === 0 && jotformQuestion.answer) {
        // Se answer for um objeto com opções
        if (typeof jotformQuestion.answer === 'object' && jotformQuestion.answer.options) {
          const answerOptions = jotformQuestion.answer.options;
          if (Array.isArray(answerOptions)) {
            answerOptions.forEach((opt: any) => {
              const optionStr = String(typeof opt === 'object' ? (opt.text || opt.label || opt.value || opt) : opt);
              
              // Se contém pipe, dividir
              if (optionStr.includes('|')) {
                const splitOpts = optionStr.split('|').map((o: string) => o.trim()).filter(Boolean);
                splitOpts.forEach((o: string) => {
                  if (o && !options.includes(o)) {
                    options.push(o);
                  }
                });
              } else if (optionStr && !options.includes(optionStr)) {
                options.push(optionStr);
              }
            });
          } else if (typeof answerOptions === 'string') {
            // String com pipes
            const separators = /[|,;\n\r]+/;
            const splitOptions = answerOptions.split(separators).map((opt: string) => opt.trim()).filter(Boolean);
            splitOptions.forEach((opt: string) => {
              if (!options.includes(opt)) {
                options.push(opt);
              }
            });
          }
        }
      }

      // Formato 6: Verificar campo 'text' ou 'value' que pode conter opções separadas por pipe
      // Alguns campos do JotForm podem ter as opções no próprio texto do campo
      if (options.length === 0) {
        const textField = jotformQuestion.text || jotformQuestion.value || jotformQuestion.label;
        if (typeof textField === 'string' && textField.includes('|')) {
          // Se o texto do campo contém pipes, pode ser que as opções estejam lá
          // Mas isso é menos comum, então só fazemos se não encontramos opções em outros lugares
          logger.debug('Tentando extrair opções do campo text/value', {
            questionId,
            textField
          });
        }
      }

        if (options.length > 0) {
          field.options = options;
          logger.info('Opções processadas com sucesso', {
            questionId,
            type,
            label,
            optionsCount: options.length,
            options: options.slice(0, 5) // Log das primeiras 5 opções
          });
        } else {
          // Se não houver opções, adicionar warning mais detalhado
          logger.warn('⚠️ Campo de seleção sem opções encontradas - pode precisar de revisão manual', {
            questionId,
            jotformType: jotformQuestion.type,
            type,
            label,
            questionData: {
              hasOptions: !!jotformQuestion.options,
              hasListItems: !!jotformQuestion.listItems,
              hasAnswerChoices: !!jotformQuestion.answerChoices,
              hasChoices: !!jotformQuestion.choices,
              questionKeys: Object.keys(jotformQuestion).slice(0, 10)
            }
          });
        }
      }
    }

    // 5. Processar validações
    if (jotformQuestion.validation) {
      field.validation = {};

      if (jotformQuestion.validation.min) {
        field.validation.min = Number(jotformQuestion.validation.min);
      }
      if (jotformQuestion.validation.max) {
        field.validation.max = Number(jotformQuestion.validation.max);
      }
      if (jotformQuestion.validation.minLength) {
        field.validation.minLength = Number(jotformQuestion.validation.minLength);
      }
      if (jotformQuestion.validation.maxLength) {
        field.validation.maxLength = Number(jotformQuestion.validation.maxLength);
      }
      if (jotformQuestion.validation.pattern) {
        field.validation.pattern = jotformQuestion.validation.pattern;
      }
      if (jotformQuestion.validation.message) {
        field.validation.message = jotformQuestion.validation.message;
      }
    }

    // 6. Processar propriedades específicas
    if (type === 'textarea' && (jotformQuestion.height || jotformQuestion.rows)) {
      field.properties.rows = Number(jotformQuestion.height || jotformQuestion.rows) || 4;
    }

    if (type === 'file') {
      if (jotformQuestion.accept) {
        field.properties.accept = jotformQuestion.accept;
      }
      if (jotformQuestion.maxFileSize) {
        field.properties.maxSize = Number(jotformQuestion.maxFileSize);
      }
      if (jotformQuestion.multiple === 'Yes' || jotformQuestion.multiple === true) {
        field.properties.multiple = true;
      }
    }

    if (jotformQuestion.helpText || jotformQuestion.description) {
      field.properties.helpText = jotformQuestion.helpText || jotformQuestion.description;
    }

    // Propriedades de visibilidade
    if (jotformQuestion.hidden === 'Yes' || jotformQuestion.hidden === true) {
      field.properties.hidden = true;
    }

    if (jotformQuestion.readonly === 'Yes' || jotformQuestion.readonly === true) {
      field.properties.readOnly = true;
    }

    // 7. Valor padrão
    if (jotformQuestion.value !== undefined && jotformQuestion.value !== null && jotformQuestion.value !== '') {
      field.properties.defaultValue = String(jotformQuestion.value);
    }

    // 8. Propriedades específicas para rating
    if (type === 'rating' && jotformQuestion.max) {
      field.properties.max = Number(jotformQuestion.max) || 5;
    }

    // 9. Propriedades específicas para table/matrix
    if (type === 'table' && jotformQuestion.columns && jotformQuestion.rows) {
      field.properties.columns = Array.isArray(jotformQuestion.columns) 
        ? jotformQuestion.columns.map((col: any) => String(col.text || col.label || col))
        : [];
      field.properties.rows = Array.isArray(jotformQuestion.rows)
        ? jotformQuestion.rows.map((row: any) => String(row.text || row.label || row))
        : [];
    }

    logger.info('Campo convertido do JotForm', {
      questionId,
      label,
      type,
      uniqueName
    });

    return field;
    } catch (error: any) {
      logger.error('Erro ao converter campo do JotForm', {
        questionId,
        error: error.message,
        stack: error.stack
      });
      // Retornar campo básico em caso de erro
      return {
        id: `field_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: 'text',
        label: `Campo ${questionId} (Erro na conversão)`,
        name: `campo_${questionId}_erro`,
        required: false,
        properties: {
          helpText: 'Este campo teve um erro durante a importação. Verifique manualmente.'
        }
      };
    }
  }

  /**
   * Informações do campo mapeado do JotForm
   */
  static JotFormFieldMapping = class {
    uniqueName: string; // Nome sanitizado usado no JAPFORM
    jotformOriginalName: string; // Nome original do JotForm (preserva camelCase)
    type: string; // Tipo do campo (para identificar uploads)

    constructor(uniqueName: string, jotformOriginalName: string, type: string) {
      this.uniqueName = uniqueName;
      this.jotformOriginalName = jotformOriginalName;
      this.type = type;
    }
  };

  /**
   * Converter múltiplos campos do JotForm
   */
  static convertJotFormFields(
    jotformQuestions: Record<string, any>
  ): { 
    fields: any[]; 
    fieldNameMap: Map<string, string>;
    fieldMappingDetailed: Map<string, { uniqueName: string; jotformOriginalName: string; type: string }>;
  } {
    const fields: any[] = [];
    const fieldNameMap = new Map<string, string>(); // qid → uniqueName (compatibilidade)
    const fieldMappingDetailed = new Map<string, { uniqueName: string; jotformOriginalName: string; type: string }>();
    const existingNames = new Set<string>();

    // Ordenar questões por order (se disponível)
    const sortedQuestions = Object.entries(jotformQuestions).sort((a, b) => {
      const orderA = a[1].order ? Number(a[1].order) : 999;
      const orderB = b[1].order ? Number(b[1].order) : 999;
      return orderA - orderB;
    });

    for (const [questionId, question] of sortedQuestions) {
      try {
        const field = this.convertJotFormField(question, questionId, existingNames);
        
        // Ignorar campos nulos (campos que não devem ser importados)
        if (field === null) {
          continue;
        }

        fields.push(field);

        // Armazenar mapeamento: JotForm QID → Nome Único JAPFORM
        if (field && field.name) {
          fieldNameMap.set(questionId, field.name);
          
          // Preservar nome original do JotForm (importante para webhooks)
          // O nome original está em question.name (ex: "numeroDa", "fotoDa", "registroDe")
          const jotformOriginalName = question.name || field.name;
          const fieldType = question.type || 'text';
          
          fieldMappingDetailed.set(questionId, {
            uniqueName: field.name,
            jotformOriginalName: jotformOriginalName,
            type: fieldType
          });
        }
      } catch (error: any) {
        logger.error('Erro ao processar campo do JotForm', {
          questionId,
          error: error.message
        });
        // Continuar processamento mesmo com erro em um campo
      }
    }

    logger.info('Conversão de campos concluída', {
      totalQuestions: Object.keys(jotformQuestions).length,
      convertedFields: fields.length,
      fieldNameMapSize: fieldNameMap.size,
      fieldMappingDetailedSample: Array.from(fieldMappingDetailed.entries()).slice(0, 5)
    });

    return { fields, fieldNameMap, fieldMappingDetailed };
  }
}

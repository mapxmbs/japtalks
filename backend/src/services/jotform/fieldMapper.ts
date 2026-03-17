import { logger } from '../../utils/logger';

const GENERIC_NAME_PREFIXES = [
  // Português
  'insira', 'digite', 'selecione', 'escolha', 'preencha', 'informe',
  'clique', 'marque', 'indique', 'escreva', 'coloque',
  // Inglês
  'enter', 'typea', 'typeyo', 'typehe', 'select', 'choose', 'input',
  'write', 'click', 'pick', 'fill', 'please',
];

/**
 * Mapeamento de campos do JotForm para campos do JAPFORM
 * Inclui preservação de nomes únicos
 */
export class FieldMapper {
  /**
   * Verifica se o nome do campo parece ser um placeholder auto-gerado pelo JotForm
   */
  private static isGenericName(name: string): boolean {
    const lower = name.toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    return GENERIC_NAME_PREFIXES.some(prefix => lower.startsWith(prefix));
  }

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
      'control_hidden': 'hidden',
      'control_shipping': 'text', // Shipping não suportado, tratar como text
      'control_payment': 'text', // Payment não suportado, tratar como text
      
      // Agendamento (Enterprise)
      'control_appointment': 'datetime',
      
      // Campos especiais brasileiros
      'control_cpf': 'cpf',
      'control_cnpj': 'cnpj',
      'control_cep': 'cep'
    };

    return typeMap[jotformType] || 'text'; // Fallback para text
  }

  /**
   * Detecta o tipo real de um campo control_widget baseado em frameSrc, cfname, etc.
   * No JotForm Enterprise, campos como geolocalização são widgets embutidos.
   */
  private static resolveWidgetType(question: any): string {
    const frameSrc = (question.frameSrc || question.finalSrc || '').toLowerCase();
    const cfname = (question.cfname || '').toLowerCase();

    if (frameSrc.includes('geolocation') || frameSrc.includes('maplocator') || frameSrc.includes('locationcoordinates')
      || cfname.includes('geoloca') || cfname.includes('coordenada') || cfname.includes('localiza')) {
      return 'geolocation';
    }

    if (frameSrc.includes('signature') || cfname.includes('assinatura') || cfname.includes('signature')) {
      return 'signature';
    }

    if (frameSrc.includes('rating') || cfname.includes('avalia')) {
      return 'rating';
    }

    if (frameSrc.includes('date') || frameSrc.includes('calendar') || cfname.includes('data') || cfname.includes('date')) {
      return 'datetime';
    }

    if (frameSrc.includes('image') || frameSrc.includes('photo') || cfname.includes('foto') || cfname.includes('image')) {
      return 'file';
    }

    logger.info('Widget não reconhecido, mapeado como text', {
      frameSrc: question.frameSrc,
      cfname: question.cfname,
      text: question.text
    });

    return 'text';
  }

  /**
   * Quando o campo não tem label (text vazio), tenta inferir um nome descritivo
   * a partir das opções ou do yesText/noText do campo.
   * Exemplos:
   *   control_yesno  yesText="Entrega" noText="Retirada" → "Entrega / Retirada"
   *   control_radio  options="Encomenda|Reposição|Parceiro" → "Encomenda / Reposição / Parceiro"
   *   qualquer outro → "Campo {questionId}"
   */
  private static inferLabelFromContent(question: any, questionId: string): string {
    // Yesno com textos customizados — tentar options primeiro (API JotForm padrão)
    if (question.type === 'control_yesno') {
      if (question.options) {
        const opts = typeof question.options === 'string'
          ? question.options.split('|').map((o: string) => o.trim()).filter(Boolean)
          : Array.isArray(question.options)
            ? question.options.map((o: any) => String(o.text || o.label || o.value || o).trim())
            : Object.values(question.options).map((o: any) => String(typeof o === 'object' ? (o.text || o.label || o.value || o) : o).trim());
        if (opts.length >= 2) return `${opts[0]} / ${opts[1]}`;
      }
      const yesText = question.yesText || question.yes || question.labelYes || '';
      const noText  = question.noText  || question.no  || question.labelNo  || '';
      if (yesText || noText) {
        return `${yesText || 'Sim'} / ${noText || 'Não'}`;
      }
    }

    // Radio / checkbox / dropdown com opções
    const optionsRaw = question.options || question.listItems || question.answerChoices || question.choices || '';
    if (typeof optionsRaw === 'string' && optionsRaw.trim()) {
      const parts = optionsRaw.split('|').map((o: string) => o.trim()).filter(Boolean);
      if (parts.length > 0) {
        const preview = parts.slice(0, 3).join(' / ');
        return parts.length > 3 ? `${preview} / ...` : preview;
      }
    }
    if (Array.isArray(optionsRaw) && optionsRaw.length > 0) {
      const parts = optionsRaw.slice(0, 3).map((o: any) => String(o.text || o.label || o.value || o).trim());
      return parts.join(' / ') + (optionsRaw.length > 3 ? ' / ...' : '');
    }

    return `Campo ${questionId}`;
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

    const normalized = label
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .substring(0, 50);

    // Se o label era só pontuação/símbolos e virou string vazia, gerar fallback
    const base = normalized || `campo_${Date.now().toString(36)}`;

    let uniqueName = base;
    let counter = 1;
    while (existingNames.has(uniqueName)) {
      uniqueName = `${base}_${counter}`;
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
    existingNames: Set<string> = new Set(),
    warnings: string[] = []
  ): any {
    try {
      // Ignorar campos que não são de entrada de dados
      const ignoredTypes = ['control_pagebreak', 'control_button', 'control_captcha'];
      if (ignoredTypes.includes(jotformQuestion.type)) {
        logger.debug('Campo ignorado (não é campo de entrada)', {
          questionId,
          type: jotformQuestion.type
        });
        return null;
      }

      // Se o campo não tem label real e o nome é genérico, evitar usar o nome genérico como label.
      // Quando label está vazio, tentar inferir a partir das opções/yesText do próprio campo.
      const rawLabel = jotformQuestion.text || jotformQuestion.label;
      const nameIsGeneric = jotformQuestion.name ? this.isGenericName(jotformQuestion.name) : false;
      const nameFallback = nameIsGeneric ? undefined : jotformQuestion.name;
      const label = rawLabel || nameFallback || this.inferLabelFromContent(jotformQuestion, questionId);

      const type = jotformQuestion.type === 'control_widget'
        ? this.resolveWidgetType(jotformQuestion)
        : this.mapFieldType(jotformQuestion.type);

      // 1. Tentar usar o nome único do JotForm (se existir e for válido)
      let uniqueName: string | undefined;
      const hasRealLabel = !!(jotformQuestion.text || jotformQuestion.label);

      if (jotformQuestion.name) {
        const isGeneric = this.isGenericName(jotformQuestion.name);

        if (isGeneric) {
          // Nome genérico: gerar a partir do label inferido ou do questionId
          const labelBasedName = this.generateUniqueNameFromLabel(label, existingNames);
          uniqueName = labelBasedName;
          if (hasRealLabel) {
            warnings.push(
              `Campo "${label}" teve o nome interno alterado de "${jotformQuestion.name}" para "${labelBasedName}" (nome genérico detectado)`
            );
          } else {
            warnings.push(
              `Campo sem label (QID ${questionId}, nome original: "${jotformQuestion.name}") — label inferido das opções: "${label}". Verifique manualmente.`
            );
          }
          logger.info('Nome genérico detectado, usando label inferido', {
            questionId,
            originalName: jotformQuestion.name,
            newName: labelBasedName,
            label,
            hasRealLabel,
            labelInferred: !hasRealLabel
          });
        } else {
          const sanitized = this.sanitizeFieldName(jotformQuestion.name);
          if (sanitized && !existingNames.has(sanitized)) {
            uniqueName = sanitized;
            existingNames.add(sanitized);
          }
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
      
      // Caso especial: control_yesno — extrair textos customizados de options/props
      if (jotformQuestion.type === 'control_yesno') {
        let yesNoOptions: string[] = [];

        // 1. Tentar extrair de options (formato mais comum na API JotForm)
        if (jotformQuestion.options) {
          if (typeof jotformQuestion.options === 'string' && jotformQuestion.options.includes('|')) {
            yesNoOptions = jotformQuestion.options.split('|').map((o: string) => o.trim()).filter(Boolean);
          } else if (Array.isArray(jotformQuestion.options)) {
            yesNoOptions = jotformQuestion.options.map((o: any) =>
              typeof o === 'object' ? String(o.text || o.label || o.value || o) : String(o)
            ).filter(Boolean);
          } else if (typeof jotformQuestion.options === 'object') {
            yesNoOptions = Object.values(jotformQuestion.options).map((o: any) =>
              typeof o === 'object' ? String(o.text || o.label || o.value || o) : String(o)
            ).filter(Boolean);
          }
        }

        // 2. Fallback para propriedades alternativas (yesText/noText, labelYes/labelNo, etc.)
        if (yesNoOptions.length < 2) {
          const yesText = jotformQuestion.yesText || jotformQuestion.yes || jotformQuestion.labelYes
            || jotformQuestion.positiveAnswer || jotformQuestion.buttonYes;
          const noText  = jotformQuestion.noText  || jotformQuestion.no  || jotformQuestion.labelNo
            || jotformQuestion.negativeAnswer || jotformQuestion.buttonNo;

          if (yesText || noText) {
            yesNoOptions = [yesText || 'Sim', noText || 'Não'];
          }
        }

        // 3. Fallback final: Sim / Não
        if (yesNoOptions.length < 2) {
          yesNoOptions = ['Sim', 'Não'];
        }

        field.options = yesNoOptions;
        logger.info('Campo yes/no detectado', {
          questionId,
          label,
          options: field.options,
          rawOptions: jotformQuestion.options,
          rawKeys: Object.keys(jotformQuestion),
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
      } else if (jotformQuestion.extensions) {
        field.properties.accept = String(jotformQuestion.extensions)
          .split(',')
          .map((ext: string) => `.${ext.trim()}`)
          .join(', ');
      }
      if (jotformQuestion.maxFileSize) {
        const sizeKB = Number(jotformQuestion.maxFileSize);
        field.properties.maxSize = sizeKB > 1024 ? Math.round(sizeKB / 1024) : sizeKB;
      }
      if (jotformQuestion.allowMultiple === 'Yes' || jotformQuestion.allowMultiple === true
        || jotformQuestion.multiple === 'Yes' || jotformQuestion.multiple === true) {
        field.properties.multiple = true;
      }
    }

    if (type === 'datetime' && jotformQuestion.type === 'control_appointment') {
      if (jotformQuestion.timeFormat) {
        field.properties.timeFormat = jotformQuestion.timeFormat === '24 Hour' ? '24' : '12';
      }
    }

    if (type === 'geolocation') {
      if (jotformQuestion.hidden === 'Yes' || jotformQuestion.hidden === true) {
        field.properties.autoCapture = true;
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
    if (type === 'table') {
      // JotForm usa "mcolumns"/"mrows" (pipe-separated) OU "columns"/"rows" (array/object)
      const rawCols = jotformQuestion.mcolumns || jotformQuestion.columns;
      const rawRows = jotformQuestion.mrows || jotformQuestion.rows;

      if (rawCols) {
        if (typeof rawCols === 'string') {
          field.properties.columns = rawCols.split('|').map((c: string) => c.trim()).filter(Boolean);
        } else if (Array.isArray(rawCols)) {
          field.properties.columns = rawCols.map((col: any) => String(col.text || col.label || col));
        }
      }

      if (rawRows) {
        if (typeof rawRows === 'string') {
          field.properties.rows = rawRows.split('|').map((r: string) => r.trim()).filter(Boolean);
        } else if (Array.isArray(rawRows)) {
          field.properties.rows = rawRows.map((row: any) => String(row.text || row.label || row));
        }
      }

      if (jotformQuestion.inputType) {
        field.properties.inputType = jotformQuestion.inputType;
      }

      logger.info('Campos table/matrix processados', {
        questionId,
        label,
        columns: field.properties.columns?.length || 0,
        rows: field.properties.rows?.length || 0,
      });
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
    warnings: string[];
  } {
    const fields: any[] = [];
    const fieldNameMap = new Map<string, string>();
    const fieldMappingDetailed = new Map<string, { uniqueName: string; jotformOriginalName: string; type: string }>();
    const existingNames = new Set<string>();
    const warnings: string[] = [];

    const sortedQuestions = Object.entries(jotformQuestions).sort((a, b) => {
      const orderA = a[1].order ? Number(a[1].order) : 999;
      const orderB = b[1].order ? Number(b[1].order) : 999;
      return orderA - orderB;
    });

    for (const [questionId, question] of sortedQuestions) {
      try {
        const field = this.convertJotFormField(question, questionId, existingNames, warnings);
        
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
      genericNamesDetected: warnings.length
    });

    return { fields, fieldNameMap, fieldMappingDetailed, warnings };
  }
}

import { FieldMapper } from '../fieldMapper';

describe('FieldMapper', () => {
  describe('convertJotFormField', () => {
    it('deve converter control_textbox para text', () => {
      const jotformQuestion = {
        type: 'control_textbox',
        text: 'Nome',
        name: 'nome',
        required: 'Yes'
      };
      
      const result = FieldMapper.convertJotFormField(jotformQuestion, '1');
      
      expect(result).toBeDefined();
      expect(result.type).toBe('text');
      expect(result.label).toBe('Nome');
      expect(result.name).toBe('nome');
      expect(result.required).toBe(true);
    });

    it('deve converter control_datetime para datetime', () => {
      const jotformQuestion = {
        type: 'control_datetime',
        text: 'Data e Hora',
        name: 'dataHora',
        required: 'No'
      };
      
      const result = FieldMapper.convertJotFormField(jotformQuestion, '2');
      
      expect(result).toBeDefined();
      expect(result.type).toBe('datetime');
      expect(result.label).toBe('Data e Hora');
      expect(result.required).toBe(false);
    });

    it('deve converter control_time para time', () => {
      const jotformQuestion = {
        type: 'control_time',
        text: 'Horário',
        name: 'horario'
      };
      
      const result = FieldMapper.convertJotFormField(jotformQuestion, '3');
      
      expect(result).toBeDefined();
      expect(result.type).toBe('time');
      expect(result.label).toBe('Horário');
    });

    it('deve converter control_geolocation para geolocation', () => {
      const jotformQuestion = {
        type: 'control_geolocation',
        text: 'Localização',
        name: 'localizacao'
      };
      
      const result = FieldMapper.convertJotFormField(jotformQuestion, '4');
      
      expect(result).toBeDefined();
      expect(result.type).toBe('geolocation');
    });

    it('deve converter control_yesno para radio com opções Sim/Não', () => {
      const jotformQuestion = {
        type: 'control_yesno',
        text: 'Aceita os termos?',
        name: 'aceitaTermos'
      };
      
      const result = FieldMapper.convertJotFormField(jotformQuestion, '5');
      
      expect(result).toBeDefined();
      expect(result.type).toBe('radio');
      expect(result.options).toEqual(['Sim', 'Não']);
    });

    it('deve converter control_yesno com options customizadas (pipe-separated)', () => {
      const jotformQuestion = {
        type: 'control_yesno',
        text: '',
        name: 'entregaRetirada',
        options: 'Entrega|Retirada'
      };
      
      const result = FieldMapper.convertJotFormField(jotformQuestion, '5b');
      
      expect(result).toBeDefined();
      expect(result.type).toBe('radio');
      expect(result.options).toEqual(['Entrega', 'Retirada']);
    });

    it('deve converter control_yesno com options customizadas (array)', () => {
      const jotformQuestion = {
        type: 'control_yesno',
        text: 'Tipo de entrega',
        name: 'tipoEntrega',
        options: ['Entrega', 'Retirada']
      };
      
      const result = FieldMapper.convertJotFormField(jotformQuestion, '5c');
      
      expect(result).toBeDefined();
      expect(result.type).toBe('radio');
      expect(result.options).toEqual(['Entrega', 'Retirada']);
    });

    it('deve converter checkbox com opções', () => {
      const jotformQuestion = {
        type: 'control_checkbox',
        text: 'Escolha múltiplas opções',
        name: 'opcoes',
        options: ['Opção 1', 'Opção 2', 'Opção 3']
      };
      
      const result = FieldMapper.convertJotFormField(jotformQuestion, '6');
      
      expect(result).toBeDefined();
      expect(result.type).toBe('checkbox');
      expect(result.options).toEqual(['Opção 1', 'Opção 2', 'Opção 3']);
    });

    it('deve processar opções separadas por pipe', () => {
      const jotformQuestion = {
        type: 'control_dropdown',
        text: 'Selecione uma opção',
        name: 'selecao',
        options: 'Opção A|Opção B|Opção C'
      };
      
      const result = FieldMapper.convertJotFormField(jotformQuestion, '7');
      
      expect(result).toBeDefined();
      expect(result.type).toBe('select');
      expect(result.options).toEqual(['Opção A', 'Opção B', 'Opção C']);
    });

    it('deve gerar nome único quando o campo não tem nome', () => {
      const jotformQuestion = {
        type: 'control_textbox',
        text: 'Campo Sem Nome',
        required: 'No'
      };
      
      const result = FieldMapper.convertJotFormField(jotformQuestion, '8');
      
      expect(result).toBeDefined();
      expect(result.name).toBe('campo_sem_nome');
    });

    it('deve ignorar campos do tipo control_pagebreak', () => {
      const jotformQuestion = {
        type: 'control_pagebreak',
        text: 'Quebra de Página'
      };
      
      const result = FieldMapper.convertJotFormField(jotformQuestion, '9');
      
      expect(result).toBeNull();
    });

    it('deve converter control_fileupload para file', () => {
      const jotformQuestion = {
        type: 'control_fileupload',
        text: 'Envie um arquivo',
        name: 'arquivo',
        accept: '.pdf,.doc,.docx',
        maxFileSize: 10485760,
        multiple: 'Yes'
      };
      
      const result = FieldMapper.convertJotFormField(jotformQuestion, '10');
      
      expect(result).toBeDefined();
      expect(result.type).toBe('file');
      expect(result.properties?.accept).toBe('.pdf,.doc,.docx');
      expect(result.properties?.maxSize).toBe(10485760);
      expect(result.properties?.multiple).toBe(true);
    });

    it('deve converter control_address para address', () => {
      const jotformQuestion = {
        type: 'control_address',
        text: 'Endereço Completo',
        name: 'endereco'
      };
      
      const result = FieldMapper.convertJotFormField(jotformQuestion, '11');
      
      expect(result).toBeDefined();
      expect(result.type).toBe('address');
    });
  });

  describe('convertJotFormFields', () => {
    it('deve converter múltiplos campos e gerar mapeamento', () => {
      const jotformQuestions = {
        '1': {
          type: 'control_textbox',
          text: 'Nome',
          name: 'nome',
          order: '1'
        },
        '2': {
          type: 'control_email',
          text: 'E-mail',
          name: 'email',
          order: '2'
        },
        '3': {
          type: 'control_datetime',
          text: 'Data e Hora',
          name: 'dataHora',
          order: '3'
        }
      };
      
      const result = FieldMapper.convertJotFormFields(jotformQuestions);
      
      expect(result.fields).toHaveLength(3);
      expect(result.fieldNameMap.size).toBe(3);
      expect(result.fieldMappingDetailed.size).toBe(3);
      
      expect(result.fieldNameMap.get('1')).toBe('nome');
      expect(result.fieldNameMap.get('2')).toBe('email');
      expect(result.fieldNameMap.get('3')).toBe('datahora');
      
      expect(result.fieldMappingDetailed.get('1')).toMatchObject({
        uniqueName: 'nome',
        jotformOriginalName: 'nome',
        type: 'control_textbox'
      });
    });
  });
});

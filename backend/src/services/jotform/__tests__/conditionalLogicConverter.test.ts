import { ConditionalLogicConverter } from '../conditionalLogicConverter';

describe('ConditionalLogicConverter', () => {
  let fieldNameMap: Map<string, string>;

  beforeEach(() => {
    fieldNameMap = new Map([
      ['1', 'campo1'],
      ['2', 'campo2'],
      ['3', 'campo3']
    ]);
  });

  describe('convertJotFormConditional', () => {
    it('deve converter lógica condicional simples (Formato 1)', () => {
      const jotformConditional = {
        name: '1',
        operator: 'is',
        value: 'sim',
        action: 'show',
        dependents: ['2']
      };

      const result = ConditionalLogicConverter.convertJotFormConditional(
        jotformConditional,
        'field_test',
        fieldNameMap
      );

      expect(result).toBeDefined();
      expect(result.rules).toHaveLength(1);
      expect(result.rules[0].field).toBe('campo1');
      expect(result.rules[0].operator).toBe('equals');
      expect(result.rules[0].value).toBe('sim');
      expect(result.actions).toHaveLength(1);
      expect(result.actions[0].type).toBe('show');
      expect(result.actions[0].targetField).toBe('campo2');
    });

    it('deve converter operador is_not para not_equals', () => {
      const jotformConditional = {
        name: '1',
        operator: 'is_not',
        value: 'nao',
        action: 'hide',
        dependents: ['3']
      };

      const result = ConditionalLogicConverter.convertJotFormConditional(
        jotformConditional,
        'field_test',
        fieldNameMap
      );

      expect(result).toBeDefined();
      expect(result.rules[0].operator).toBe('not_equals');
      expect(result.actions[0].type).toBe('hide');
    });

    it('deve retornar undefined se campo de referência não existir', () => {
      const jotformConditional = {
        name: '999', // QID que não existe no mapeamento
        operator: 'is',
        value: 'teste',
        action: 'show',
        dependents: ['2']
      };

      const result = ConditionalLogicConverter.convertJotFormConditional(
        jotformConditional,
        'field_test',
        fieldNameMap
      );

      expect(result).toBeUndefined();
    });

    it('deve mapear múltiplos campos dependentes', () => {
      const jotformConditional = {
        name: '1',
        operator: 'is',
        value: 'opcao1',
        action: 'show',
        dependents: ['2', '3']
      };

      const result = ConditionalLogicConverter.convertJotFormConditional(
        jotformConditional,
        'field_test',
        fieldNameMap
      );

      expect(result).toBeDefined();
      expect(result.actions).toHaveLength(2);
      expect(result.actions[0].targetField).toBe('campo2');
      expect(result.actions[1].targetField).toBe('campo3');
    });
  });

  describe('applyConditionalLogicToFields', () => {
    it('deve aplicar lógica condicional aos campos corretos', () => {
      const fields = [
        { id: 'field1', name: 'campo1', type: 'text', label: 'Campo 1', required: false },
        { id: 'field2', name: 'campo2', type: 'text', label: 'Campo 2', required: false },
        { id: 'field3', name: 'campo3', type: 'text', label: 'Campo 3', required: false }
      ];

      const jotformConditions = [
        {
          name: '1',
          operator: 'is',
          value: 'sim',
          action: 'show',
          dependents: ['2']
        }
      ];

      const result = ConditionalLogicConverter.applyConditionalLogicToFields(
        fields,
        jotformConditions,
        fieldNameMap
      );

      expect(result).toHaveLength(3);
      
      // Campo2 deve ter lógica condicional aplicada
      const campo2 = result.find(f => f.name === 'campo2');
      expect(campo2?.conditional).toBeDefined();
      expect(campo2?.conditional?.rules).toHaveLength(1);
      expect(campo2?.conditional?.rules?.[0].field).toBe('campo1');
    });

    it('deve retornar campos sem modificação se não houver condições', () => {
      const fields = [
        { id: 'field1', name: 'campo1', type: 'text', label: 'Campo 1', required: false }
      ];

      const result = ConditionalLogicConverter.applyConditionalLogicToFields(
        fields,
        [],
        fieldNameMap
      );

      expect(result).toEqual(fields);
    });
  });
});

import React, { useState } from 'react';
import { FormField } from '../../types/form';
import { 
  Users, 
  CheckCircle, 
  Clock, 
  AlertCircle, 
  Plus, 
  Trash2, 
  ChevronDown, 
  ChevronRight,
  Settings,
  Bell,
  Mail,
  MessageSquare
} from 'lucide-react';

interface WorkflowStep {
  id: string;
  name: string;
  type: 'approval' | 'notification' | 'automation';
  assignees: string[];
  conditions?: {
    field: string;
    operator: string;
    value: string;
  };
  notifications: {
    email: boolean;
    inApp: boolean;
    message: string;
  };
}

interface Workflow {
  id: string;
  name: string;
  description: string;
  steps: WorkflowStep[];
  isActive: boolean;
}

interface WorkflowBuilderProps {
  formId: string;
  onSave: (workflow: Workflow) => void;
}

export const WorkflowBuilder: React.FC<WorkflowBuilderProps> = ({ formId, onSave }) => {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  const handleCreateWorkflow = () => {
    const newWorkflow: Workflow = {
      id: `workflow_${Date.now()}`,
      name: 'Novo Workflow',
      description: 'Workflow de aprovação automático',
      steps: [
        {
          id: `step_${Date.now()}`,
          name: 'Aprovação Inicial',
          type: 'approval',
          assignees: [],
          notifications: {
            email: true,
            inApp: true,
            message: 'Nova submissão aguardando aprovação'
          }
        }
      ],
      isActive: true
    };

    setWorkflows(prev => [...prev, newWorkflow]);
    setSelectedWorkflow(newWorkflow);
  };

  const handleUpdateWorkflow = (workflowId: string, updates: Partial<Workflow>) => {
    setWorkflows(prev => 
      prev.map(w => w.id === workflowId ? { ...w, ...updates } : w)
    );
    
    if (selectedWorkflow?.id === workflowId) {
      setSelectedWorkflow(prev => prev ? { ...prev, ...updates } : null);
    }
  };

  const handleAddStep = (workflowId: string) => {
    const newStep: WorkflowStep = {
      id: `step_${Date.now()}`,
      name: 'Nova Etapa',
      type: 'approval',
      assignees: [],
      notifications: {
        email: true,
        inApp: true,
        message: 'Nova etapa no workflow'
      }
    };

    handleUpdateWorkflow(workflowId, {
      steps: [...(selectedWorkflow?.steps || []), newStep]
    });
  };

  const handleRemoveStep = (workflowId: string, stepId: string) => {
    const updatedSteps = selectedWorkflow?.steps.filter(s => s.id !== stepId) || [];
    handleUpdateWorkflow(workflowId, { steps: updatedSteps });
  };

  const handleSave = () => {
    if (selectedWorkflow) {
      onSave(selectedWorkflow);
    }
  };

  const getStepIcon = (type: string) => {
    switch (type) {
      case 'approval':
        return CheckCircle;
      case 'notification':
        return Bell;
      case 'automation':
        return Settings;
      default:
        return Clock;
    }
  };

  const getStepColor = (type: string) => {
    switch (type) {
      case 'approval':
        return 'bg-japhub-gray-dark';
      case 'notification':
        return 'bg-japhub-gray-dark';
      case 'automation':
        return 'bg-purple-500';
      default:
        return 'bg-gray-500';
    }
  };

  return (
    <div className="border border-gray-200 rounded-lg">
      {/* Header */}
      <div 
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-japhub-gray-light"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Settings className="h-4 w-4 text-japhub-text" />
          </div>
          <div>
            <h4 className="font-medium text-japhub-text">Workflows de Aprovação</h4>
            <p className="text-sm text-japhub-gray-medium">
              {workflows.length > 0 
                ? `${workflows.length} workflow${workflows.length !== 1 ? 's' : ''} configurado${workflows.length !== 1 ? 's' : ''}`
                : 'Nenhum workflow configurado'
              }
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleCreateWorkflow();
            }}
            className="flex items-center space-x-1 px-3 py-1 text-sm bg-blue-100 text-japhub-text rounded-md hover:bg-blue-200 transition-colors"
          >
            <Plus className="h-3 w-3" />
            <span>Novo Workflow</span>
          </button>
          
          <ChevronDown 
            className={`h-4 w-4 text-gray-400 transition-transform ${
              isExpanded ? 'rotate-180' : ''
            }`} 
          />
        </div>
      </div>

      {/* Content */}
      {isExpanded && (
        <div className="border-t border-gray-200 p-4 bg-japhub-gray-light">
          {workflows.length === 0 ? (
            <div className="text-center py-8">
              <div className="mx-auto w-16 h-16 bg-japhub-gray-light rounded-full flex items-center justify-center mb-4">
                <Settings className="h-8 w-8 text-gray-400" />
              </div>
              <h3 className="text-base font-medium text-japhub-text mb-2">
                Nenhum Workflow Configurado
              </h3>
              <p className="text-japhub-gray-medium mb-4">
                Crie workflows para automatizar o processo de aprovação das submissões
              </p>
              <button
                onClick={handleCreateWorkflow}
                className="inline-flex items-center space-x-2 px-4 py-2 bg-japhub-gray-dark text-white rounded-md hover:bg-black transition-colors"
              >
                <Plus className="h-4 w-4" />
                <span>Criar Primeiro Workflow</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Lista de Workflows */}
              <div className="space-y-2">
                {workflows.map(workflow => (
                  <div
                    key={workflow.id}
                    className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                      selectedWorkflow?.id === workflow.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-200'
                    }`}
                    onClick={() => setSelectedWorkflow(workflow)}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h5 className="font-medium text-japhub-text">{workflow.name}</h5>
                        <p className="text-sm text-japhub-gray-medium">{workflow.description}</p>
                        <div className="flex items-center space-x-2 mt-1">
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-sm ${
                            workflow.isActive 
                              ? 'bg-green-100 text-green-800'
                              : 'bg-japhub-gray-light text-japhub-text'
                          }`}>
                            {workflow.isActive ? 'Ativo' : 'Inativo'}
                          </span>
                          <span className="text-sm text-japhub-gray-medium">
                            {workflow.steps.length} etapa{workflow.steps.length !== 1 ? 's' : ''}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Editor de Workflow */}
              {selectedWorkflow && (
                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-4">
                    <h5 className="font-medium text-japhub-text">Configurar Workflow</h5>
                    <button
                      onClick={handleSave}
                      className="px-3 py-1 text-sm bg-japhub-gray-dark text-white rounded-md hover:bg-black transition-colors"
                    >
                      Salvar
                    </button>
                  </div>

                  {/* Informações Básicas */}
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-medium text-japhub-text mb-1">
                        Nome do Workflow
                      </label>
                      <input
                        type="text"
                        value={selectedWorkflow.name}
                        onChange={(e) => handleUpdateWorkflow(selectedWorkflow.id, { name: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-japhub-text mb-1">
                        Descrição
                      </label>
                      <input
                        type="text"
                        value={selectedWorkflow.description}
                        onChange={(e) => handleUpdateWorkflow(selectedWorkflow.id, { description: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                      />
                    </div>
                  </div>

                  {/* Etapas do Workflow */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h6 className="font-medium text-japhub-text">Etapas</h6>
                      <button
                        onClick={() => handleAddStep(selectedWorkflow.id)}
                        className="flex items-center space-x-1 px-2 py-1 text-sm bg-green-100 text-green-700 rounded-md hover:bg-green-200 transition-colors"
                      >
                        <Plus className="h-3 w-3" />
                        <span>Adicionar Etapa</span>
                      </button>
                    </div>

                    <div className="space-y-3">
                      {selectedWorkflow.steps.map((step, index) => {
                        const StepIcon = getStepIcon(step.type);
                        return (
                          <div key={step.id} className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg">
                            <div className={`p-2 rounded-lg ${getStepColor(step.type)}`}>
                              <StepIcon className="h-4 w-4 text-white" />
                            </div>
                            <div className="flex-1">
                              <h6 className="font-medium text-japhub-text">{step.name}</h6>
                              <p className="text-sm text-japhub-gray-medium capitalize">{step.type}</p>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className="text-sm text-japhub-gray-medium">#{index + 1}</span>
                              <button
                                onClick={() => handleRemoveStep(selectedWorkflow.id, step.id)}
                                className="text-red-500 hover:text-red-700"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

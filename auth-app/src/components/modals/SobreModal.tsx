import React from 'react'
import { Modal } from './Modal'

interface SobreModalProps {
  isOpen: boolean
  onClose: () => void
}

const DESCRICAO = `
O JAPHub é a plataforma digital interna da Japurá Pneus, pensada para centralizar e simplificar o dia a dia da empresa.

Aqui você acessa formulários, aprovações, dashboards e módulos como JAPForm e JAPFinance em um só lugar, com login único e segurança integrada.

Tradição que guia, inovação que acelera.
`.trim()

export const SobreModal: React.FC<SobreModalProps> = ({ isOpen, onClose }) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Sobre o JAPHub" size="md">
      <div className="space-y-4">
        <p className="text-sm text-japhub-gray-dark leading-relaxed whitespace-pre-line">
          {DESCRICAO}
        </p>
        <p className="text-xs text-japhub-gray-medium pt-2">
          © Japurá Pneus · JAPHub
        </p>
      </div>
    </Modal>
  )
}

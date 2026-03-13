import React from 'react'

/** Cor do “furo” do aro (centro do pneu) — combina com o fundo da tela */
const RIM_FILL = '#F0EFEE'

/** Ícone de pneu (avaliação) — anel com centro claro (aro) para não parecer bola */
export const TireIcon: React.FC<{
  filled?: boolean
  className?: string
  size?: number
}> = ({ filled = false, className = '', size = 28 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      {/* Contorno externo do pneu */}
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
      />
      {/* Borda interna (onde o aro encaixa) */}
      <circle
        cx="12"
        cy="12"
        r="5"
        stroke="currentColor"
        strokeWidth="1.5"
        fill="none"
      />
      {/* Quando preenchido: pinta só a banda (anel), deixando o centro claro = formato de pneu */}
      {filled && (
        <>
          <circle cx="12" cy="12" r="10" fill="currentColor" />
          <circle cx="12" cy="12" r="4.5" fill={RIM_FILL} />
        </>
      )}
    </svg>
  )
}

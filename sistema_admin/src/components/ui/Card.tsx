import React from 'react'

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string
}

export const Card: React.FC<CardProps> = ({ className = '', children, ...props }) => {
  const classes = `bg-white shadow-sm border border-gray-200 rounded-lg ${className}`
  return (
    <div className={classes} {...props}>
      {children}
    </div>
  )
}

export default Card



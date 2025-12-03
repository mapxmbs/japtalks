/**
 * Componente de loading padronizado
 */
import React from 'react';
interface LoadingSpinnerProps {
    size?: 'sm' | 'md' | 'lg' | 'xl';
    color?: 'blue' | 'gray' | 'white';
    text?: string;
    fullScreen?: boolean;
    className?: string;
}
export declare const LoadingSpinner: React.FC<LoadingSpinnerProps>;
/**
 * Loading com skeleton para cards
 */
export declare const LoadingCard: React.FC<{
    className?: string;
}>;
/**
 * Loading com skeleton para tabelas
 */
export declare const LoadingTable: React.FC<{
    rows?: number;
    columns?: number;
    className?: string;
}>;
/**
 * Loading com skeleton para listas
 */
export declare const LoadingList: React.FC<{
    items?: number;
    className?: string;
}>;
export {};
//# sourceMappingURL=LoadingSpinner.d.ts.map
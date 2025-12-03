import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16'
};
const colorClasses = {
    blue: 'text-blue-600',
    gray: 'text-gray-600',
    white: 'text-white'
};
export const LoadingSpinner = ({ size = 'md', color = 'blue', text, fullScreen = false, className = '' }) => {
    const spinner = (_jsxs("div", { className: `flex flex-col items-center justify-center ${className}`, children: [_jsx("div", { className: `animate-spin rounded-full border-2 border-gray-300 border-t-current ${sizeClasses[size]} ${colorClasses[color]}` }), text && (_jsx("p", { className: `mt-3 text-sm font-medium ${colorClasses[color]}`, children: text }))] }));
    if (fullScreen) {
        return (_jsx("div", { className: "min-h-screen flex items-center justify-center bg-gray-50", children: spinner }));
    }
    return spinner;
};
/**
 * Loading com skeleton para cards
 */
export const LoadingCard = ({ className = '' }) => (_jsxs("div", { className: `bg-white rounded-lg shadow-sm border border-gray-200 p-6 animate-pulse ${className}`, children: [_jsxs("div", { className: "flex items-center space-x-4 mb-4", children: [_jsx("div", { className: "w-12 h-12 bg-gray-300 rounded-lg" }), _jsxs("div", { className: "flex-1", children: [_jsx("div", { className: "h-4 bg-gray-300 rounded w-3/4 mb-2" }), _jsx("div", { className: "h-3 bg-gray-300 rounded w-1/2" })] })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("div", { className: "h-3 bg-gray-300 rounded" }), _jsx("div", { className: "h-3 bg-gray-300 rounded w-5/6" }), _jsx("div", { className: "h-3 bg-gray-300 rounded w-4/6" })] })] }));
/**
 * Loading com skeleton para tabelas
 */
export const LoadingTable = ({ rows = 5, columns = 4, className = '' }) => (_jsxs("div", { className: `bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden ${className}`, children: [_jsx("div", { className: "px-6 py-4 border-b border-gray-200", children: _jsx("div", { className: "h-4 bg-gray-300 rounded w-1/4 animate-pulse" }) }), _jsx("div", { className: "divide-y divide-gray-200", children: Array.from({ length: rows }).map((_, rowIndex) => (_jsx("div", { className: "px-6 py-4", children: _jsx("div", { className: "flex space-x-4", children: Array.from({ length: columns }).map((_, colIndex) => (_jsx("div", { className: "flex-1", children: _jsx("div", { className: "h-3 bg-gray-300 rounded animate-pulse" }) }, colIndex))) }) }, rowIndex))) })] }));
/**
 * Loading com skeleton para listas
 */
export const LoadingList = ({ items = 3, className = '' }) => (_jsx("div", { className: `space-y-4 ${className}`, children: Array.from({ length: items }).map((_, index) => (_jsx("div", { className: "bg-white rounded-lg shadow-sm border border-gray-200 p-4 animate-pulse", children: _jsxs("div", { className: "flex items-center space-x-3", children: [_jsx("div", { className: "w-10 h-10 bg-gray-300 rounded-full" }), _jsxs("div", { className: "flex-1", children: [_jsx("div", { className: "h-4 bg-gray-300 rounded w-1/3 mb-2" }), _jsx("div", { className: "h-3 bg-gray-300 rounded w-2/3" })] }), _jsx("div", { className: "w-20 h-6 bg-gray-300 rounded" })] }) }, index))) }));
//# sourceMappingURL=LoadingSpinner.js.map
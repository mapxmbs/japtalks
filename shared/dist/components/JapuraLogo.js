import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
export const JapuraLogo = ({ size = 'md', showText = true, className = '' }) => {
    const sizeClasses = {
        sm: 'w-6 h-6',
        md: 'w-8 h-8',
        lg: 'w-12 h-12'
    };
    const textSizes = {
        sm: 'text-sm',
        md: 'text-base',
        lg: 'text-lg'
    };
    return (_jsxs("div", { className: `flex items-center space-x-2 ${className}`, children: [_jsx("div", { className: `${sizeClasses[size]} flex items-center justify-center`, children: _jsxs("svg", { viewBox: "0 0 48 48", className: "w-full h-full", fill: "currentColor", children: [_jsx("path", { d: "M12 16c0-2.2 1.8-4 4-4s4 1.8 4 4c0 1.1-.5 2.1-1.2 2.8l-2.8 2.8c-.7.7-1.7 1.2-2.8 1.2s-2.1-.5-2.8-1.2l-2.8-2.8c-.7-.7-1.2-1.7-1.2-2.8z", fill: "currentColor", opacity: "0.8" }), _jsx("path", { d: "M12 32c0-2.2 1.8-4 4-4s4 1.8 4 4c0 1.1-.5 2.1-1.2 2.8l-2.8 2.8c-.7.7-1.7 1.2-2.8 1.2s-2.1-.5-2.8-1.2l-2.8-2.8c-.7-.7-1.2-1.7-1.2-2.8z", fill: "currentColor", opacity: "0.8" }), _jsx("path", { d: "M36 16c0-2.2-1.8-4-4-4s-4 1.8-4 4c0 1.1.5 2.1 1.2 2.8l2.8 2.8c.7.7 1.7 1.2 2.8 1.2s2.1-.5 2.8-1.2l2.8-2.8c.7-.7 1.2-1.7 1.2-2.8z", fill: "currentColor", opacity: "0.8" }), _jsx("path", { d: "M36 32c0-2.2-1.8-4-4-4s-4 1.8-4 4c0 1.1.5 2.1 1.2 2.8l2.8 2.8c.7.7 1.7 1.2 2.8 1.2s2.1-.5 2.8-1.2l2.8-2.8c.7-.7 1.2-1.7 1.2-2.8z", fill: "currentColor", opacity: "0.8" }), _jsx("circle", { cx: "24", cy: "20", r: "2", fill: "currentColor", opacity: "0.6" }), _jsx("circle", { cx: "24", cy: "28", r: "2", fill: "currentColor", opacity: "0.6" })] }) }), showText && (_jsxs("div", { className: "flex flex-col", children: [_jsx("div", { className: `${textSizes[size]} font-bold text-black leading-none`, children: "JAPUR\u00C1" }), _jsx("div", { className: `${textSizes[size]} font-bold text-black leading-none`, children: "PNEUS" }), _jsx("div", { className: "text-xs text-gray-500 font-normal", children: "Desde 1973" })] }))] }));
};
export default JapuraLogo;

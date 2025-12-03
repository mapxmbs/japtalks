import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React from 'react';
export const JapuraLogo = ({ className = '', showText = true, size = 'md' }) => {
    const [imageError, setImageError] = React.useState(false);
    const [imageLoaded, setImageLoaded] = React.useState(false);
    const sizeClasses = {
        sm: 'h-6 w-auto',
        md: 'h-8 w-auto',
        lg: 'h-12 w-auto'
    };
    const textSizeClasses = {
        sm: 'text-sm',
        md: 'text-base',
        lg: 'text-lg'
    };
    const handleImageError = (e) => {
        console.warn('❌ Erro ao carregar logo-japura.png:', e.currentTarget.src);
        console.warn('📍 Verifique se o arquivo existe em /public/logo-japura.png');
        setImageError(true);
    };
    const handleImageLoad = () => {
        console.log('✅ Logo carregada com sucesso!');
        setImageLoaded(true);
    };
    // Teste de diferentes caminhos possíveis
    const imagePaths = [
        '/logo-japura.png',
        './logo-japura.png',
        'logo-japura.png'
    ];
    return (_jsxs("div", { className: `flex items-center space-x-2 ${className}`, children: [process.env.NODE_ENV === 'development' && (_jsx("div", { className: "text-xs text-gray-400 mr-2", children: imageLoaded ? '✅' : imageError ? '❌' : '⏳' })), !imageError ? (_jsx("img", { src: imagePaths[0], alt: "Japur\u00E1 Pneus - Desde 1973", className: `${sizeClasses[size]} object-contain transition-opacity duration-200 ${imageLoaded ? 'opacity-100' : 'opacity-50'}`, loading: "lazy", onError: handleImageError, onLoad: handleImageLoad, style: {
                    minWidth: size === 'sm' ? '24px' : size === 'md' ? '32px' : '48px',
                    minHeight: size === 'sm' ? '24px' : size === 'md' ? '32px' : '48px'
                } })) : (
            /* Fallback quando a imagem não carrega */
            _jsx("div", { className: `${sizeClasses[size]} bg-gray-200 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-300 min-w-[24px] min-h-[24px]`, title: "Logo n\u00E3o encontrada - verifique /public/logo-japura.png", children: _jsx("span", { className: "text-gray-500 text-xs font-medium", children: "LOGO" }) })), showText && (_jsxs("div", { className: "flex flex-col", children: [_jsx("span", { className: `font-bold text-gray-900 ${textSizeClasses[size]}`, children: "JAPHub" }), _jsx("span", { className: "text-xs text-gray-500 hidden sm:block", children: "Sistema de Formul\u00E1rios" })] }))] }));
};
//# sourceMappingURL=JapuraLogo.js.map
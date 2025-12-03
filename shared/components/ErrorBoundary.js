import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * Error Boundary para capturar erros React
 */
import { Component } from 'react';
export class ErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.handleRetry = () => {
            this.setState({
                hasError: false,
                error: null,
                errorInfo: null
            });
        };
        this.handleReload = () => {
            window.location.reload();
        };
        this.state = {
            hasError: false,
            error: null,
            errorInfo: null
        };
    }
    static getDerivedStateFromError(error) {
        return {
            hasError: true,
            error,
            errorInfo: null
        };
    }
    componentDidCatch(error, errorInfo) {
        this.setState({
            error,
            errorInfo
        });
        // Log do erro
        console.error('ErrorBoundary capturou um erro:', error, errorInfo);
        // Callback personalizado
        if (this.props.onError) {
            this.props.onError(error, errorInfo);
        }
    }
    render() {
        if (this.state.hasError) {
            if (this.props.fallback) {
                return this.props.fallback;
            }
            return (_jsx("div", { className: "min-h-screen flex items-center justify-center bg-gray-50", children: _jsxs("div", { className: "max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center", children: [_jsxs("div", { className: "mb-6", children: [_jsx("div", { className: "mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4", children: _jsx("svg", { className: "w-8 h-8 text-red-600", fill: "none", stroke: "currentColor", viewBox: "0 0 24 24", children: _jsx("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" }) }) }), _jsx("h2", { className: "text-xl font-semibold text-gray-900 mb-2", children: "Oops! Algo deu errado" }), _jsx("p", { className: "text-gray-600 mb-6", children: "Ocorreu um erro inesperado. Tente recarregar a p\u00E1gina ou entre em contato com o suporte." })] }), process.env.NODE_ENV === 'development' && this.state.error && (_jsxs("div", { className: "mb-6 p-4 bg-gray-100 rounded-lg text-left", children: [_jsx("h3", { className: "font-medium text-gray-900 mb-2", children: "Detalhes do erro:" }), _jsx("pre", { className: "text-sm text-gray-600 overflow-auto", children: this.state.error.toString() }), this.state.errorInfo && (_jsx("pre", { className: "text-sm text-gray-500 mt-2 overflow-auto", children: this.state.errorInfo.componentStack }))] })), _jsxs("div", { className: "flex space-x-3", children: [_jsx("button", { onClick: this.handleRetry, className: "flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors", children: "Tentar Novamente" }), _jsx("button", { onClick: this.handleReload, className: "flex-1 bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors", children: "Recarregar P\u00E1gina" })] })] }) }));
        }
        return this.props.children;
    }
}
/**
 * Hook para usar ErrorBoundary de forma funcional
 */
export function useErrorHandler() {
    const handleError = (error, errorInfo) => {
        console.error('Erro capturado:', error, errorInfo);
        // Aqui você pode adicionar integração com serviços de monitoramento
        // como Sentry, LogRocket, etc.
    };
    return { handleError };
}
//# sourceMappingURL=ErrorBoundary.js.map
const path = require('path');

/**
 * CRACO config para forçar uma única instância do React.
 * Resolve o erro "Invalid hook call" causado por múltiplas cópias do React.
 * 
 * Com workspaces, o React pode estar em sistema_admin/node_modules ou
 * no node_modules da raiz (JAPHub). Verificamos ambos.
 */
function findReactModules() {
  const appModules = path.resolve(__dirname, 'node_modules');
  const rootModules = path.resolve(__dirname, '../node_modules');
  const fs = require('fs');
  if (fs.existsSync(path.join(appModules, 'react'))) return appModules;
  if (fs.existsSync(path.join(rootModules, 'react'))) return rootModules;
  return appModules; // fallback
}

const nodeModules = findReactModules();

module.exports = {
  webpack: {
    configure: (webpackConfig) => {
      webpackConfig.resolve = webpackConfig.resolve || {};

      // Permitir symlinks (para funcionar bem com workspaces)
      webpackConfig.resolve.symlinks = true;

      // Forçar uma única instância do React (evita Invalid hook call)
      webpackConfig.resolve.alias = {
        ...webpackConfig.resolve.alias,
        react: path.resolve(nodeModules, 'react'),
        'react-dom': path.resolve(nodeModules, 'react-dom'),
        'react/jsx-runtime': path.resolve(nodeModules, 'react/jsx-runtime.js'),
        'react/jsx-dev-runtime': path.resolve(nodeModules, 'react/jsx-dev-runtime.js'),
      };

      return webpackConfig;
    },
  },
};

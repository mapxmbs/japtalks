const path = require('path');
const ModuleScopePlugin = require('react-dev-utils/ModuleScopePlugin');

const sharedPath = path.resolve(__dirname, '../shared');

/** Resolve pacote a partir desta app (suporta hoisting em workspaces — react na raiz do monorepo). */
function resolveHoisted(spec) {
  return require.resolve(spec, { paths: [path.resolve(__dirname)] });
}

module.exports = {
  devServer: {
    client: {
      webSocketTransport: 'ws',
    },
    webSocketServer: 'ws',
  },
  webpack: {
    configure: (webpackConfig) => {
      webpackConfig.resolve = webpackConfig.resolve || {};
      // Permitir symlinks (para funcionar bem com workspaces / hoisting)
      webpackConfig.resolve.symlinks = true;

      // Uma única cópia de React — evita "Cannot read properties of null (reading 'useState')"
      // quando @japhub/shared resolve react a partir de ../shared/node_modules.
      webpackConfig.resolve = webpackConfig.resolve || {};
      webpackConfig.resolve.alias = {
        ...(webpackConfig.resolve.alias || {}),
        // Sempre o bundle compilado — evita resolver `react` via ../shared/node_modules quando
        // o tsconfig mapeia @japhub/shared para a pasta ../shared (ficheiros .tsx no monorepo).
        '@japhub/shared': path.resolve(sharedPath, 'dist/index.js'),
        react: path.dirname(resolveHoisted('react/package.json')),
        'react-dom': path.dirname(resolveHoisted('react-dom/package.json')),
        'react/jsx-runtime': resolveHoisted('react/jsx-runtime'),
        // Dev (FAST_REFRESH / babel) usa jsx-dev-runtime; sem alias pode haver 2ª cópia de React.
        'react/jsx-dev-runtime': resolveHoisted('react/jsx-dev-runtime'),
      };

      // Prioridade: node_modules desta app e da raiz do monorepo antes de subir até shared/node_modules.
      const monorepoRoot = path.resolve(__dirname, '..');
      webpackConfig.resolve.modules = [
        path.resolve(__dirname, 'node_modules'),
        path.resolve(monorepoRoot, 'node_modules'),
        ...(webpackConfig.resolve.modules || ['node_modules']),
      ].filter((m, i, a) => a.indexOf(m) === i);

      // Aliases absolutos para react ficam fora de src/ — CRA bloqueia isso por defeito.
      webpackConfig.resolve.plugins = (webpackConfig.resolve.plugins || []).filter(
        (plugin) => !(plugin instanceof ModuleScopePlugin)
      );

      // @japhub/shared resolve para dist/index.js (já compilado) — não incluir ../shared no babel,
      // para não misturar módulos .tsx do shared com outra árvore de resolução do react.

      if (process.env.PUBLIC_URL) {
        webpackConfig.output = webpackConfig.output || {};
        webpackConfig.output.publicPath = process.env.PUBLIC_URL.endsWith('/')
          ? process.env.PUBLIC_URL
          : process.env.PUBLIC_URL + '/';
      }

      return webpackConfig;
    },
  },
};

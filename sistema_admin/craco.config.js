const path = require('path');

const sharedPath = path.resolve(__dirname, '../shared');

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

      // Incluir ../shared no babel-loader para transpilar TS/TSX fora de src/
      const oneOfRule = webpackConfig.module.rules.find((rule) => rule.oneOf);
      if (oneOfRule) {
        oneOfRule.oneOf.forEach((rule) => {
          if (
            rule.test &&
            rule.test.toString().includes('tsx') &&
            rule.include
          ) {
            if (Array.isArray(rule.include)) {
              rule.include.push(sharedPath);
            } else {
              rule.include = [rule.include, sharedPath];
            }
          }
        });
      }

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

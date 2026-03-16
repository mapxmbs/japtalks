module.exports = {
  webpack: {
    configure: (webpackConfig) => {
      webpackConfig.resolve = webpackConfig.resolve || {};
      // Permitir symlinks (para funcionar bem com workspaces / hoisting)
      webpackConfig.resolve.symlinks = true;
      // Garantir publicPath /admin em dev para funcionar atrás do proxy (5175/admin)
      if (process.env.PUBLIC_URL) {
        webpackConfig.output = webpackConfig.output || {};
        webpackConfig.output.publicPath = process.env.PUBLIC_URL.endsWith('/') ? process.env.PUBLIC_URL : process.env.PUBLIC_URL + '/';
      }
      return webpackConfig;
    },
  },
};

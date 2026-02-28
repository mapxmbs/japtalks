module.exports = {
  webpack: {
    configure: (webpackConfig) => {
      webpackConfig.resolve = webpackConfig.resolve || {};
      // Permitir symlinks (para funcionar bem com workspaces / hoisting)
      webpackConfig.resolve.symlinks = true;
      return webpackConfig;
    },
  },
};

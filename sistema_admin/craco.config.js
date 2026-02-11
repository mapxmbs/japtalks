module.exports = {
  webpack: {
    configure: (webpackConfig) => {
      webpackConfig.resolve.symlinks = true;
      return webpackConfig;
    },
  },
};

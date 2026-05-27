module.exports = {
  apps: [
    {
      name: 'devworkspace',
      script: './server.js',
      interpreter: 'node',
      watch: false,
      env: {
        NODE_ENV: 'production',
      },
      env_development: {
        NODE_ENV: 'development',
      },
    },
  ],
};

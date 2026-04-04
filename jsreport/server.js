const path = require('path')

// Ensure CWD is the jsreport directory for template store resolution
process.chdir(__dirname)

const jsreport = require('jsreport')({
  rootDirectory: __dirname,
  httpPort: 5488,
  store: {
    provider: 'fs',
  },
  extensions: {
    authentication: {
      enabled: false,
    },
    authorization: {
      enabled: false,
    },
    'chrome-pdf': {
      launchOptions: {
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      },
    },
  },
  trustUserCode: true,
  templatingEngines: {
    strategy: 'in-process',
  },
  logger: {
    console: { transport: 'console', level: 'debug' },
  },
})

jsreport
  .init()
  .then(() => {
    console.log('JsReport server started on http://localhost:5488')
    console.log('Studio available at http://localhost:5488')
  })
  .catch((e) => {
    console.error('JsReport failed to start:', e)
    process.exit(1)
  })

/**
 * How Vercel builds and routes the project. It is code and not `vercel.json`
 * because the address of the sign-in service is different for the previews and
 * for the published app.
 */
const signInService = process.env.NEON_AUTH_BASE_URL?.replace(/\/$/, '')

/**
 * Sign-in goes through our own address: Safari blocks cookies set by another
 * domain, so on an iPhone nobody would stay signed in.
 */
const signInRewrites = signInService
  ? [{ source: '/auth/(.*)', destination: `${signInService}/$1` }]
  : []

export const config = {
  // Without this, finding FastAPI could make Vercel treat all of it as a Python project.
  framework: 'vite',
  regions: ['fra1'],
  functions: {
    'api/index.py': {
      excludeFiles:
        '{node_modules/**,public/**,src/**,specs/**,dist/**,scripts/**,.venv/**,**/test_*.py}',
    },
  },
  rewrites: [
    ...signInRewrites,
    { source: '/api/(.*)', destination: '/api/index' },
    { source: '/((?!api/|auth/).*)', destination: '/index.html' },
  ],
}

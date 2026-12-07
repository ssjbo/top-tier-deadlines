import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { findSuccessfulCollection } from '../src/health'
const repo = 'ssjbo/top-tier-deadlines'
const result = await findSuccessfulCollection(async (path) =>
  JSON.parse(execFileSync('gh', ['api', 'repos/' + repo + '/actions' + path], { encoding: 'utf8' })),
)
writeFileSync('dist/collection-health.json', JSON.stringify(result) + '\n')
console.log('Deployment collection record', result)

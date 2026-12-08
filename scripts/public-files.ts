import { cpSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
// Ship the unchanged runtime kit and the tracker. The kit's standalone demos are development examples.
const runtime = [
  'system.css',
  'system.js',
  'ui/base.css',
  'ui/calendar/fragment.css',
  'ui/ui.js',
  'ui/cards.css',
  'layout/layout.js',
  'layout/layout.css',
  'backgrounds/backgrounds.css',
  'motion/motion.css',
  'motion/motion.js',
  'effects/fx.js',
  'effects/silk-folds/effect.js',
  'moments/moments.js',
  'moments/lib.js',
  'moments/counter-rolls/moment.css',
  'moments/counter-rolls/moment.js',
]
export function copyPublic() {
  const paths = [
    'deadlines.json',
    'changes.json',
    'theme.css',
    'mark.svg',
    'lamda.png',
    'skku-signature.svg',
    'fonts',
    'geography',
    'licenses',
    ...runtime.map((name) => 'assets/' + name),
  ]
  if (existsSync('public/share.jpg')) paths.push('share.jpg')
  for (const name of paths) {
    const to = join('dist', name)
    mkdirSync(dirname(to), { recursive: true })
    cpSync(join('public', name), to, { recursive: true })
  }
}

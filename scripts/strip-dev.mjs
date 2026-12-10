// Vite copies everything under public/ into dist/, and it does not care what
// .gitignore says. public/dev holds local test footage - real videos of a real
// person - so without this they would ship with any build that is deployed by
// hand. Deleting them after the build makes that impossible rather than
// unlikely.
import { existsSync, rmSync } from 'node:fs'

const target = 'dist/dev'

if (existsSync(target)) {
  rmSync(target, { recursive: true, force: true })
  console.log(`[strip-dev] removed ${target} from the build`)
}

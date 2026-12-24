import { execFileSync } from 'node:child_process'
import { cpSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// nothing from the machine's own git settings, so results are the same everywhere
export const gitEnv = {
  ...process.env,
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_AUTHOR_NAME: 'Test Me',
  GIT_AUTHOR_EMAIL: 'me@example.com',
  GIT_COMMITTER_NAME: 'Test Me',
  GIT_COMMITTER_EMAIL: 'me@example.com',
}
export const git = (cwd, ...args) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', env: gitEnv, stdio: ['ignore', 'pipe', 'pipe'] }).trim()

/** The stats scripts and what they import, into a throwaway folder. */
export function copyScripts(to) {
  cpSync('scripts', join(to, 'scripts'), { recursive: true, filter: (f) => !f.endsWith('stats.config.json') })
  for (const f of ['package.json', 'src/lib/signal-check.js']) cpSync(f, join(to, f))
}

export function commit(repo, { file, text, date, name = 'Test Me', email = 'me@example.com' }) {
  writeFileSync(join(repo, file), text)
  git(repo, 'add', '.')
  git(repo, '-c', `user.name=${name}`, '-c', `user.email=${email}`, 'commit', '-q', '-m', file, `--author=${name} <${email}>`, `--date=${date}`)
}

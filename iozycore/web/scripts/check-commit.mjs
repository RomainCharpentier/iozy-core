// Checks a commit the way the CI will check it, not the working copy.
// In lot 245 the working copy passed every check, yet the commit deleted a
// file that three others still imported: `main` stopped building, and only
// the CI said so, after the push. This script checks the commit out alone in
// a throwaway worktree, with LF line endings like the Linux runner, installs
// from its lockfile, then runs the steps of the « Contrôles web » job of
// .github/workflows/deploiement.yml, as that same commit writes them.
// The working copy and its node_modules are never touched.
//
//   npm run check:commit                  # HEAD
//   npm run check:commit -- <commit>      # any commit
//
// Exit code 0 when every step passes, 1 otherwise. One run at a time.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, delimiter, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const WORKFLOW = '.github/workflows/deploiement.yml'
const JOB = 'Contrôles web'
const WEB = 'iozycore/web'
const PREFIX = 'iozy-commit-'

const git = (...args) =>
  execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
const root = execFileSync('git', ['rev-parse', '--show-toplevel'], {
  cwd: dirname(fileURLToPath(import.meta.url)),
  encoding: 'utf8',
}).trim()

/** The `run:` commands of the job named `name`, in order. Fails on what it cannot read. */
function jobSteps(text, name) {
  const lines = text.split(/\r?\n/)
  const found = lines.flatMap((line, i) => (line.trim() === `name: ${name}` ? [i] : []))
  if (found.length !== 1) throw new Error(`expected one job named "${name}", found ${found.length}`)
  const indent = (line) => line.length - line.trimStart().length
  const jobIndent = indent(lines[found[0]]) - 2
  const steps = []
  let workingDirectory = null
  for (const line of lines.slice(found[0] + 1)) {
    const trimmed = line.trim()
    if (trimmed === '' || trimmed.startsWith('#')) continue
    if (indent(line) <= jobIndent) break
    const directory = /^working-directory:\s*(\S+)/.exec(trimmed)
    if (directory) workingDirectory = directory[1]
    const run = /^(?:-\s+)?run:\s*(.+)$/.exec(trimmed)
    if (!run) continue
    const command = run[1].replace(/\s+#.*$/, '').replace(/^(["'])(.*)\1$/, '$2')
    if (/^[|>]/.test(command)) throw new Error(`a multi-line step is not supported: ${trimmed}`)
    steps.push(command)
  }
  if (workingDirectory !== WEB) throw new Error(`expected working-directory ${WEB}, found ${workingDirectory}`)
  if (steps.length === 0) throw new Error('the job has no run step')
  return steps
}

function removeWorktree(dir) {
  // node_modules first, by Node: it copes with paths too long for git on Windows.
  rmSync(join(dir, WEB, 'node_modules'), { recursive: true, force: true, maxRetries: 5 })
  spawnSync('git', ['worktree', 'remove', '--force', dir], { cwd: root, stdio: 'ignore' })
  if (existsSync(dir)) rmSync(dir, { recursive: true, force: true, maxRetries: 5 })
  spawnSync('git', ['worktree', 'prune'], { cwd: root, stdio: 'ignore' })
}

/** The environment of a runner: no variables of the `npm run` that started us, and no
 * node_modules/.bin of the working copy on the PATH, where a tool the commit lacks would still be found. */
function runnerEnv() {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(npm_|INIT_CWD$)/i.test(key)))
  const pathKey = Object.keys(env).find((key) => key.toUpperCase() === 'PATH')
  if (pathKey) {
    env[pathKey] = env[pathKey]
      .split(delimiter)
      .filter((entry) => !/[\\/]node_modules[\\/]\.bin[\\/]?$|node-gyp-bin/i.test(entry))
      .join(delimiter)
  }
  return { ...env, CI: 'true', NO_COLOR: '1', FORCE_COLOR: '0' }
}

const duration = (ms) => {
  const s = Math.round(ms / 1000)
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`
}

const wanted = process.argv[2] ?? 'HEAD'
let commit
try {
  commit = git('rev-parse', '--verify', '--quiet', `${wanted}^{commit}`)
} catch {
  console.error(`Not a commit: ${wanted}`)
  process.exit(1)
}
let steps
try {
  steps = jobSteps(git('show', `${commit}:${WORKFLOW}`), JOB)
} catch (error) {
  console.error(`Cannot read the steps of « ${JOB} » in ${WORKFLOW} at ${wanted}: ${error.message.trim()}`)
  process.exit(1)
}

// A run cut short leaves its worktree behind: remove those older than half an hour.
for (const line of git('worktree', 'list', '--porcelain').split('\n')) {
  if (!line.startsWith('worktree ')) continue
  const path = line.slice('worktree '.length).trim()
  if (!basename(path).startsWith(PREFIX)) continue
  if (existsSync(path) && Date.now() - statSync(path).mtimeMs < 30 * 60_000) continue
  removeWorktree(path)
}

console.log(`Commit ${commit.slice(0, 8)} « ${git('log', '-1', '--format=%s', commit)} »`)
console.log(`checked out alone, as the CI will see it: job « ${JOB} », ${steps.length} steps in ${WEB}`)
if (commit === git('rev-parse', 'HEAD')) {
  const differences = git('status', '--porcelain', '--', WEB).split('\n').filter(Boolean)
  if (differences.length > 0) {
    console.log(`Note: ${differences.length} file(s) of the working copy differ from the commit and are not checked:`)
    for (const difference of differences.slice(0, 8)) console.log(`  ${difference}`)
  }
}

// Ctrl+C stops the step under way; the worktree is still removed below.
process.on('SIGINT', () => {})

const started = Date.now()
const dir = mkdtempSync(join(tmpdir(), PREFIX))
let failed = null
try {
  const add = spawnSync(
    'git',
    ['-c', 'core.autocrlf=false', '-c', 'core.eol=lf', 'worktree', 'add', '--detach', dir, commit],
    { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  )
  if (add.status !== 0) {
    failed = 'git worktree add'
    console.error(`  KO   git worktree add\n${add.stderr}`)
  }
  const env = runnerEnv()
  for (const step of failed ? [] : steps) {
    const stepStarted = Date.now()
    const result = spawnSync(step, {
      cwd: join(dir, WEB),
      env,
      shell: true,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 256 * 1024 * 1024,
    })
    const took = duration(Date.now() - stepStarted)
    if (result.status === 0) {
      console.log(`  ok   ${step} (${took})`)
      continue
    }
    failed = step
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}${result.error ? `\n${result.error}` : ''}`
    const tail = output.trimEnd().split(/\r?\n/).slice(-60).join('\n')
    console.error(`  KO   ${step} (${took}, exit code ${result.status})\n\n${tail}\n`)
    break
  }
} finally {
  removeWorktree(dir)
}

if (failed) {
  console.error(`The commit fails at « ${failed} ». Do not push it: fix it in a new commit, then run this again.`)
  process.exit(1)
}
console.log(`The commit passes the ${steps.length} steps of « ${JOB} » (${duration(Date.now() - started)}).`)

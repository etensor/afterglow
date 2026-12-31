import { spawnSync } from 'node:child_process'
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, symlinkSync, unlinkSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'

const originals = ['soliton', 'fibonacci', 'flux', 'acid', 'resonance']
const local = (id: string) => 'shaders/ghostty/' + id + '.glsl'
export const epicFiles = originals.map(local)
export const bundledFiles = [...epicFiles, local('halftone'), local('tunnel')]

export const collection = new Map<string, string[]>([
  ...originals.map((id): [string, string[]] => [id, [local(id)]]),
  ['ion', [local('cursor_lightning'), local('bloom')]],
  ['ember', [local('cursor_blaze'), local('bloom')]],
  ['echo', [local('cursor_sweep'), local('sonic_boom_cursor')]],
  ['analog', [local('cursor_tail'), local('vhs')]],
  ['halftone', [local('halftone')]],
  ['tunnel', [local('tunnel')]],
  ['supernova', [local('soliton'), local('bloom')]],
  ['dynamo', [local('flux'), local('cursor_lightning')]],
])

export function vibeLabel(name: string) {
  return originals.includes(name) ? name + ' (epic)' : name
}

export function currentPath(file: string) {
  const migrated = file.replace(/^shaders\/afterglow\//, 'shaders/ghostty/')
  return epicFiles.includes(migrated) ? migrated : file
}

// The bundled looks come from this collection. Ghostfx reads the same folders.
export const home = 'etensor/gtty-shaders'
export const suggested = [
  [home, 'Afterglow\'s own looks, cursor effects and backdrops'],
  ['sahaj-b/cursor-shaders', 'cursor trails, ripples and booms'],
  ['hackrdotsh/ghostty-shaders', 'CRTs, bloom, glitches and more, from many authors'],
]
const checkout = (root: string, repo: string) => join(root, 'collections', repo)

export function shaderPath(root: string, file: string) {
  const installed = resolve(root, file)
  if (!bundledFiles.includes(file) || existsSync(installed)) return installed
  const options = ['cursor', 'backdrop'].map(kind => join(checkout(root, home), kind, basename(file)))
  return options.find(option => existsSync(option)) ?? installed
}

// Keep existing local files and links owned by the user. A link to a file that
// is gone shows nothing, so replace it.
function link(source: string, target: string) {
  if (existsSync(target)) return false
  if (lstatSync(target, { throwIfNoEntry: false })?.isSymbolicLink()) unlinkSync(target)
  mkdirSync(dirname(target), { recursive: true })
  symlinkSync(source, target)
  return true
}

// Link once so the TUI, Ghostty and other shader pickers see the same GLSL.
export function installShaders(root: string, stack: string[]) {
  let installed = 0
  for (const file of stack) {
    const source = shaderPath(root, file)
    if (source !== resolve(root, file) && link(source, resolve(root, file))) installed++
  }
  return installed
}

// Skip links inside a checkout. They could point anywhere.
function shadersIn(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap(entry => {
    const path = join(folder, entry.name)
    if (entry.name.startsWith('.')) return []
    if (entry.isDirectory()) return shadersIn(path)
    return entry.isFile() && entry.name.endsWith('.glsl') && readFileSync(path, 'utf8').includes('mainImage(') ? [path] : []
  }).sort()
}

// Download a GitHub repository of shaders, or update it, and link what it has.
export function addCollection(root: string, name: string) {
  const repo = name.replace(/^https:\/\/github\.com\//, '').replace(/\/$/, '').replace(/\.git$/, '')
  if (!/^[A-Za-z0-9][\w-]*\/(?!\.{1,2}$)[\w.-]+$/.test(repo)) throw new Error('Expected a GitHub repo as OWNER/REPO')
  const folder = checkout(root, repo)
  const git = (...args: string[]) => spawnSync('git', args, {
    // A mistyped name should fail, not ask for a GitHub password.
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }, stdio: ['ignore', 'ignore', 'pipe'], encoding: 'utf8',
  })
  let stale = false
  if (existsSync(folder)) stale = git('-C', folder, 'pull', '--quiet', '--ff-only').status !== 0
  else {
    mkdirSync(dirname(folder), { recursive: true })
    const clone = git('clone', '--quiet', '--depth', '1', 'https://github.com/' + repo, folder)
    if (clone.status !== 0) {
      throw new Error('Could not download ' + repo + ' · ' + (clone.stderr?.trim().split('\n').at(-1) || 'is git installed?'))
    }
  }
  const files = shadersIn(folder)
  if (!files.length) throw new Error(repo + ' has no Ghostty shaders in it')
  const added = files.filter(file => link(file, resolve(root, local(basename(file, '.glsl')))))
  return { repo, stale, total: files.length, added: added.map(file => basename(file, '.glsl')) }
}

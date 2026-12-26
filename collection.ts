import { existsSync, mkdirSync, symlinkSync } from 'node:fs'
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

export function shaderPath(root: string, file: string) {
  const installed = resolve(root, file)
  if (!bundledFiles.includes(file) || existsSync(installed)) return installed
  return join(import.meta.dirname, 'shaders', basename(file))
}

// Link once so the TUI, Ghostty and other shader pickers see the same GLSL.
// Keep existing local files and links owned by the user.
export function installShaders(root: string, stack: string[]) {
  let installed = 0
  for (const file of stack) {
    if (!bundledFiles.includes(file)) continue
    const target = resolve(root, file)
    const source = shaderPath(root, file)
    if (source === target) continue
    mkdirSync(dirname(target), { recursive: true })
    try {
      symlinkSync(source, target)
      installed++
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST' || !existsSync(target)) throw error
    }
  }
  return installed
}

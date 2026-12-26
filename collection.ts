import { constants, copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'

const originals = ['soliton', 'fibonacci', 'flux', 'resonance']
const local = (id: string) => 'shaders/ghostty/' + id + '.glsl'
const bundled = (id: string) => 'shaders/afterglow/' + id + '.glsl'
export const epicFiles = originals.map(bundled)

export const collection = new Map<string, string[]>([
  ...originals.map((id): [string, string[]] => [id, [bundled(id)]]),
  ['ion', [local('cursor_lightning'), local('bloom')]],
  ['ember', [local('cursor_blaze'), local('bloom')]],
  ['echo', [local('cursor_sweep'), local('sonic_boom_cursor')]],
  ['analog', [local('cursor_tail'), local('vhs')]],
  ['halftone', [local('cursor_warp'), local('dither')]],
  ['tunnel', [local('matrix-hallway'), local('glitchy')]],
  ['supernova', [bundled('soliton'), local('bloom')]],
  ['dynamo', [bundled('flux'), local('cursor_lightning')]],
])

export function vibeLabel(name: string) {
  return originals.includes(name) ? name + ' (epic)' : name
}

// Previews read straight from the checkout. Applied stacks use portable
// config-relative copies, which can then be tuned independently.
export function shaderPath(root: string, file: string) {
  const installed = resolve(root, file)
  if (!epicFiles.includes(file) || existsSync(installed)) return installed
  return join(import.meta.dirname, 'shaders', basename(file))
}

export function installShaders(root: string, stack: string[]) {
  let installed = false
  for (const file of stack) {
    if (!epicFiles.includes(file)) continue
    const target = resolve(root, file)
    const source = shaderPath(root, file)
    if (source === target) continue
    mkdirSync(dirname(target), { recursive: true })
    copyFileSync(source, target, constants.COPYFILE_EXCL)
    installed = true
  }
  return installed
}

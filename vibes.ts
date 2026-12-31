import { linkSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { bundledFiles, collection, currentPath, home, shaderPath } from './collection.ts'

const presets = new Map([
  ['focus', ['cursor_tail']],
  ['midnight', ['cursor_warp', 'ripple_rectangle_cursor']],
  ['cyberpunk', ['electric-modes', 'bloom', 'bettercrt']],
  ['off', []],
])
const valid = /^[a-z0-9][a-z0-9_-]{0,31}$/

function checkName(name: string) {
  if (!valid.test(name)) throw new Error('Use 1–32 lowercase letters, digits, _ or - starting with a letter or digit')
}

// Looks saved in ghostfx. Its file belongs to it, so anything odd in there is
// skipped, and so are names that could not be typed here.
function shared(file: string) {
  try {
    const { presets } = JSON.parse(readFileSync(file, 'utf8'))
    return new Map(Object.entries(presets as object).filter(([name, paths]) => valid.test(name) && Array.isArray(paths)))
  } catch {
    return new Map<string, unknown>()
  }
}

// Afterglow's own names, then the ones only ghostfx has when given its file.
export function names(folder: string, ghostfx?: string) {
  const result = new Set([...presets.keys(), ...collection.keys()])
  try {
    for (const file of readdirSync(folder).sort()) {
      const name = file.slice(0, -5)
      if (file.endsWith('.json') && valid.test(name)) result.add(name)
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
  if (ghostfx) for (const name of shared(ghostfx).keys()) result.add(name)
  return [...result]
}

export function loadVibe(folder: string, root: string, name: string, ghostfx?: string): string[] {
  checkName(name)
  if (name === 'off') return []
  let paths: unknown
  try {
    paths = JSON.parse(readFileSync(join(folder, name + '.json'), 'utf8'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    const preset = presets.get(name)
    paths = preset?.map(id => 'shaders/ghostty/' + id + '.glsl') ?? collection.get(name)?.slice()
    if (!paths && ghostfx) paths = shared(ghostfx).get(name)
    if (!paths) throw new Error('Unknown vibe. Run afterglow --vibes')
  }
  if (!Array.isArray(paths)) throw new Error('Invalid vibe file')
  for (const path of paths) {
    if (typeof path !== 'string' || !path || path.trim() !== path || /[\x00-\x1f"]/.test(path)) {
      throw new Error('Invalid shader path')
    }
    if (!statSync(shaderPath(root, currentPath(path)), { throwIfNoEntry: false })?.isFile()) {
      const hint = bundledFiles.includes(currentPath(path)) ? ' · run afterglow --add ' + home : ''
      throw new Error('Missing shader · ' + path + hint)
    }
  }
  return paths.map(currentPath)
}

export function saveVibe(folder: string, name: string, stack: string[], replace: boolean) {
  checkName(name)
  if (name === 'off') throw new Error('off is reserved')
  mkdirSync(folder, { recursive: true, mode: 0o700 })
  const file = join(folder, name + '.json')
  const temp = join(folder, randomUUID() + '.tmp')
  try {
    writeFileSync(temp, JSON.stringify(stack, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
    if (replace) renameSync(temp, file)
    else linkSync(temp, file)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') throw new Error('Name taken · choose another or use --replace')
    throw error
  } finally {
    try { unlinkSync(temp) } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
  }
}

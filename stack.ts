import { closeSync, openSync, readFileSync, readdirSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

export function library(config: string) {
  const root = dirname(config)
  const folder = join(root, 'shaders', 'ghostty')
  try {
    return readdirSync(folder, { withFileTypes: true })
      .filter(file => /\.glsl$/i.test(file.name) && !/[\x00-\x1f"]/.test(file.name)
        && (file.isFile() || file.isSymbolicLink()))
      .map(file => relative(root, join(folder, file.name))).sort()
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
}

// Keep the original line endings attached to every untouched line.
const directive = /^[ \t]*custom-shader[ \t]*=[ \t]*([^\r\n]*)/
const lines = (source: string) => source.split(/(?<=\n)/)

export function parse(source: string, config: string) {
  const stack: string[] = []
  for (const line of lines(source)) {
    const match = line.match(directive)
    if (!match) continue
    const value = match[1].trim().replace(/^"(.*)"$/, '$1')
    if (!value) stack.length = 0
    else stack.push(relative(dirname(config), resolve(dirname(config), value)))
  }
  return stack
}

export function render(source: string, stack: string[]) {
  const newline = source.match(/\r?\n/)?.[0] ?? '\n'
  const block = stack.map(path => 'custom-shader = ' + path).join(newline)
  let inserted = false
  const result = lines(source).map(line => {
    if (!directive.test(line)) return line
    if (inserted || !block) return ''
    inserted = true
    return block + (line.match(/\r?\n$/)?.[0] ?? '')
  }).join('')
  if (inserted || !block) return result
  return result + (source && !source.endsWith('\n') ? newline : '') + block + newline
}

export function save(config: string, original: string, stack: string[]) {
  const next = render(original, stack)
  const temp = config + '.afterglow.tmp'
  const mode = statSync(config).mode & 0o777
  const fd = openSync(temp, 'wx', mode)
  let committed = false
  try {
    writeFileSync(fd, next, { flush: true })
    if (readFileSync(config, 'utf8') !== original) {
      throw new Error('Config changed on disk. Reopen Afterglow to pick up edits.')
    }
    try {
      writeFileSync(config + '.afterglow.bak', original, { flag: 'wx', mode: 0o600 })
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
    }
    renameSync(temp, config)
    committed = true
  } finally {
    closeSync(fd)
    if (!committed) unlinkSync(temp)
  }
  return next
}

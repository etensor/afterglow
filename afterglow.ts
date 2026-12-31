#!/usr/bin/env node
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { dirname, basename, join } from 'node:path'
import { homedir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { emitKeypressEvents, type Key } from 'node:readline'
import { stdin, stdout } from 'node:process'
import { loadVibe, names, saveVibe } from './vibes.ts'
import { addCollection, bundledFiles, currentPath, epicFiles, home, installShaders, shaderPath, suggested, vibeLabel } from './collection.ts'
import { openWindow } from './launch.ts'
import { library, parse, save } from './stack.ts'

const root = process.env.XDG_CONFIG_HOME || join(homedir(), '.config')
// Ghostty's older file name still works, and most people have that one.
const path = ['ghostty/config.ghostty', 'ghostty/config'].map(file => join(root, file)).find(file => existsSync(file)) ?? join(root, 'ghostty/config.ghostty')
const folder = join(root, 'afterglow/vibes')
const ghostfx = join(root, 'ghostfx/presets.json')
const args = process.argv.slice(2).filter(arg => arg !== '--no-reload')
if (args.includes('--help')) {
  console.log('afterglow [NAME] [--no-reload]\nafterglow launch shell|codex|claude [VIBE] [--audio]\nafterglow --add [OWNER/REPO]\nafterglow --list | --vibes | --save NAME | --replace NAME\n\nEdit ' + path +
    '\nSpace selects · Tab switches panes · +/- moves · s saves vibe · v loads · p previews · a previews with audio · Enter applies · q quits')
  process.exit()
}
if (!existsSync(path)) {
  console.error('Missing Ghostty config at ' + path)
  process.exit(1)
}
const config = realpathSync(path)
let source = readFileSync(config, 'utf8')
let saved = parse(source, path).map(currentPath)
let stack = saved.slice()
const files = [...new Set([...bundledFiles, ...library(path), ...saved])]
const absolute = (file: string) => shaderPath(dirname(path), file)
const missing = new Set(files.filter(file => !existsSync(absolute(file))))
const clean = (s: string) => s.replace(/[\x00-\x1f\x7f-\x9f]/g, '?')
let right = false
let cursor = 0
let pass = 0
let message = ''
let modal: 'save' | 'load' | undefined
let draftName = ''
let choices: string[] = []
let selected = 0
const dirty = () => stack.length !== saved.length || stack.some((file, i) => file !== saved[i])
const readVibe = (name: string) => loadVibe(folder, dirname(path), name, ghostfx)
const label = (name: string) => names(folder).includes(name) ? vibeLabel(name) : name + ' (ghostfx)'
const describe = (paths: string[]) => paths.map(file => basename(file, '.glsl')).join(' → ') || 'no shaders'

function windowShaders(passes: string[], audio: boolean) {
  const ribbon = 'shaders/ghostty/resonance.glsl'
  const mix = audio && !passes.includes(ribbon) ? [...passes, ribbon] : passes
  return mix.map(absolute)
}

function add(name: string) {
  const { repo, stale, total, added } = addCollection(dirname(path), name)
  if (stale) console.error('Could not update ' + repo + ' · using the copy already here')
  console.log(repo + ' · ' + total + ' shaders, ' + added.length + ' new')
  if (added.length) console.log(added.join(' '))
}

function command() {
  const [action, name] = args
  if (action === 'launch' && args.length > 1) {
    const audio = args.at(-1) === '--audio'
    const options = args.slice(2, audio ? -1 : undefined)
    if (options.length > 1) throw new Error('Expected a single vibe name')
    const defaults = new Map([['codex', 'soliton'], ['claude', 'flux']])
    const vibe = options[0] ?? defaults.get(name)
    const passes = vibe ? readVibe(vibe) : saved
    openWindow(windowShaders(passes, audio), name, audio, reason => {
      console.error(clean(reason))
      process.exitCode = 1
    })
  } else if (args.length === 1 && action === '--install') {
    add(home)
  } else if (args.length === 1 && action === '--add') {
    for (const [repo, about] of suggested) console.log(repo.padEnd(28), about)
    console.log('\nAdd one with afterglow --add OWNER/REPO. Any GitHub repo with .glsl files works.')
  } else if (args.length === 2 && action === '--add') {
    add(name)
  } else if (args.length === 1 && action === '--list') {
    parse(source, path).forEach((file, i) => console.log(i + 1, clean(file)))
  } else if (args.length === 1 && action === '--vibes') {
    for (const vibe of names(folder, ghostfx)) {
      try { console.log(label(vibe).padEnd(19), clean(describe(readVibe(vibe)))) }
      catch (error) { console.log(label(vibe).padEnd(19), clean((error as Error).message)) }
    }
  } else if (args.length === 2 && ['--save', '--replace'].includes(action)) {
    saveVibe(folder, name, saved, action === '--replace')
    console.log('Saved vibe · ' + name)
  } else if (args.length === 1 && !action.startsWith('-')) {
    stack = readVibe(action)
    apply()
    console.log(action + ' · ' + message)
  } else throw new Error('Invalid arguments. Run afterglow --help')
}

if (args.length) {
  try { command() }
  catch (error) {
    console.error(clean((error as Error).message))
    process.exit(1)
  }
} else if (!stdin.isTTY || !stdout.isTTY) {
  console.error('Open Afterglow in a terminal or use --list')
  process.exit(1)
}

const reset = '\x1b[0m'
const mint = '38;5;121'
const violet = '38;5;147'
const dim = '38;5;245'
const amber = '38;5;215'
const paint = (color: string, s: string) => '\x1b[' + color + 'm' + s + reset
const fit = (s: string, w: number) => s.length > w ? s.slice(0, w - 1) + '…' : s.padEnd(w)
const number = (n: number) => String(n).padStart(2, '0')

function pane(active: boolean, width: number, height: number, items: string[], index: number, queue: boolean) {
  const accent = queue ? violet : mint
  const start = Math.max(0, Math.min(index - Math.floor(height / 2), items.length - height))
  const title = queue ? 'RENDER ORDER' : 'LIBRARY'
  const count = items.length ? (index + 1) + '/' + items.length : '0'
  const rows = [paint(active ? '1;' + accent : dim, fit(' ' + title, width - count.length) + count)]
  for (let row = 0; row < height; row++) {
    const i = start + row
    const file = items[i]
    if (!file) {
      const empty = queue ? '  No effects' : '  No .glsl files'
      rows.push(paint(dim, fit(row === 0 ? empty : '', width)))
      continue
    }
    const checked = stack.includes(file)
    const marker = queue ? number(i + 1) : checked ? '[✓]' : '[ ]'
    const title = clean(basename(file, '.glsl')).replace(/[_-]/g, ' ')
    const label = epicFiles.includes(file) ? title + ' (epic)' : title
    const line = fit(' ' + marker + '  ' + (missing.has(file) ? '! ' : '') + label, width)
    const color = missing.has(file) ? amber : checked ? accent : '39'
    rows.push(active && i === index
      ? paint('1;38;5;233;48;5;' + (queue ? '147' : '121'), line)
      : paint(color, line))
  }
  return rows
}

function draw() {
  const w = Math.min(stdout.columns - 4, 106)
  const h = stdout.rows
  if (w < 32 || h < 11) {
    stdout.write('\x1b[H\x1b[JResize to 36×11 · q quits')
    return
  }
  if (modal) {
    const lines = [paint(mint, modal === 'save' ? 'SAVE VIBE' : 'LOAD VIBE'), '']
    if (modal === 'save') {
      lines.push('› ' + draftName + '▏', fit(clean(describe(stack)), w))
    } else {
      const start = Math.max(0, selected - (h - 7))
      for (const name of choices.slice(start, start + h - 6)) {
        const active = name === choices[selected]
        let detail: string
        try { detail = describe(readVibe(name)) }
        catch (error) { detail = (error as Error).message }
        const row = fit((active ? '› ' : '  ') + label(name).padEnd(17) + ' ' + clean(detail), w)
        lines.push(active ? paint(mint, row) : row)
      }
    }
    lines.push('', paint(amber, fit(clean(message), w)), paint(violet, modal === 'save'
      ? 'Enter save · Esc cancel' : '↑↓ pick · Enter load · Esc back'))
    stdout.write('\x1b[H\x1b[J  ' + lines.join('\r\n  '))
    return
  }
  const dual = w >= 64
  const width = dual ? Math.floor((w - 3) / 2) : w
  const height = Math.min(h - 10, Math.max(5, files.length, stack.length))
  const left = pane(!right, width, height, files, cursor, false)
  const order = pane(right, dual ? w - width - 3 : width, height, stack, pass, true)
  const status = dirty() ? '● unsaved' : '✓ saved'
  const rule = paint(dim, '─'.repeat(w))
  const rows = [
    paint(mint, '▂▄▆') + paint(violet, '█▆▄▂') + paint('1', fit('  AFTERGLOW', w - 7 - status.length)) + paint(dirty() ? amber : mint, status),
    rule,
    ...left.map((line, i) => dual ? line + paint(dim, ' │ ') + order[i] : right ? order[i] : line),
    rule,
  ]
  const file = right ? stack[pass] : files[cursor]
  const position = right ? pass : stack.indexOf(file)
  const prefix = position < 0 ? '' : 'Pass ' + number(position + 1) + ' · '
  const hint = file === 'shaders/ghostty/dither.glsl' ? ' · Try halftone for text' : ''
  const detail = file ? (missing.has(file) ? 'Missing · ' : prefix) + file + hint : 'Add passes with Space in Library'
  rows.push(paint(message ? amber : dim, fit(clean(message || detail), w)))
  const keys = dual
    ? ['↑↓ navigate   Space toggle   Tab switch   +/- move   c clear',
       's save  v load  p preview  a audio  Enter apply  r undo  q quit']
    : ['↑↓ move  Space pick  Tab pane', '+/- order  p preview  c clear', 's save vibe  v load  r revert', 'a audio  Enter apply  q quit']
  rows.push(...keys.map(key => paint(violet, key)))
  const margin = ' '.repeat(Math.floor((stdout.columns - w) / 2))
  stdout.write('\x1b[H' + rows.map(row => margin + row + '\x1b[K').join('\r\n') + '\x1b[J')
}

function preview(audio: boolean) {
  const child = openWindow(windowShaders(stack, audio), 'shell', audio, reason => {
    message = reason
    draw()
  })
  child.on('exit', code => {
    if (code) {
      message = 'Ghostty preview exited with code ' + code
      draw()
    }
  })
  message = audio ? 'Audio preview · playback monitor' : 'Preview requested in a separate window'
}

function apply() {
  const restored = installShaders(dirname(path), stack)
  const migrate = parse(source, path).some(file => currentPath(file) !== file)
  if (!dirty() && !restored && !migrate) {
    message = 'Already saved'
    return
  }
  if (dirty() || migrate) source = save(config, source, stack)
  saved = stack.slice()
  const reload = !process.argv.includes('--no-reload') && spawnSync('gdbus', [
    'call', '--session', '--dest', 'com.mitchellh.ghostty',
    '--object-path', '/com/mitchellh/ghostty', '--method',
    'org.gtk.Actions.Activate', 'reload-config', '[]', '{}',
  ], { timeout: 2000 }).status === 0
  message = reload ? 'Saved · reload requested for all terminals' : 'Saved · reload Ghostty manually'
}

function handle(key: Key, input: string) {
  const name = key.name
  if (key.ctrl && name === 'c') process.exit()
  if (modal) {
    message = ''
    if (name === 'escape') modal = undefined
    else if (modal === 'save') {
      if (name === 'return') {
        saveVibe(folder, draftName, stack, false)
        message = 'Saved vibe · ' + draftName
        modal = undefined
      } else if (name === 'backspace') draftName = draftName.slice(0, -1)
      else if (input && /^[a-z0-9_-]$/.test(input) && draftName.length < 32) draftName += input
    } else if (name === 'return') {
      stack = readVibe(choices[selected])
      for (const file of stack) {
        if (!files.includes(file)) files.push(file)
      }
      pass = 0
      right = true
      message = choices[selected] + ' · Enter to apply'
      modal = undefined
    } else if (name === 'up' || name === 'k') selected = Math.max(0, selected - 1)
    else if (name === 'down' || name === 'j') selected = Math.min(choices.length - 1, selected + 1)
    return
  }
  if (name === 'q' || name === 'escape') process.exit()
  message = ''
  const index = right ? pass : stack.indexOf(files[cursor])
  if (name === 's') {
    draftName = ''
    modal = 'save'
  } else if (name === 'v') {
    choices = names(folder, ghostfx)
    selected = 0
    modal = 'load'
  } else if (name === 'tab' || name === 'left' || name === 'right') {
    right = name === 'tab' ? !right : name === 'right'
  } else if (['up', 'down', 'j', 'k'].includes(name ?? '')) {
    const step = name === 'up' || name === 'k' ? -1 : 1
    if (right) pass += step
    else cursor += step
  } else if (name === 'space' || (right && name === 'delete')) {
    if (index >= 0) stack.splice(index, 1)
    else if (files[cursor]) {
      stack.push(files[cursor])
      pass = stack.length - 1
    }
  } else if (input === '+' || input === '-') {
    const target = index + (input === '+' ? 1 : -1)
    if (index >= 0 && target >= 0 && target < stack.length) {
      const [file] = stack.splice(index, 1)
      stack.splice(target, 0, file)
      pass = target
    }
  } else if (name === 'c') stack = []
  else if (name === 'r') stack = saved.slice()
  else if (name === 'p' || name === 'a') preview(name === 'a')
  else if (name === 'return') apply()
  cursor = Math.max(0, Math.min(cursor, files.length - 1))
  pass = Math.max(0, Math.min(pass, stack.length - 1))
}

if (!args.length) {
  emitKeypressEvents(stdin)
  stdin.setRawMode(true)
  stdout.write('\x1b[?1049h\x1b[?25l')
  process.on('exit', () => {
    stdin.setRawMode(false)
    stdout.write('\x1b[?25h\x1b[?1049l')
  })
  for (const signal of ['SIGTERM', 'SIGINT', 'SIGHUP'] as const) process.on(signal, () => process.exit())
  stdout.on('resize', draw)
  stdin.on('keypress', (input, key) => {
    try { handle(key, input) }
    catch (error) { message = (error as Error).message }
    draw()
  })
  draw()
}

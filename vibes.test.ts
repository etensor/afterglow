import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { loadVibe, names } from './vibes.ts'

test('switch, clear and restore a named stack from the CLI', t => {
  const root = mkdtempSync(join(tmpdir(), 'afterglow-'))
  t.after(() => rmSync(root, { recursive: true }))
  const config = join(root, 'ghostty/config.ghostty')
  const folder = join(root, 'ghostty/shaders/ghostty')
  mkdirSync(folder, { recursive: true })
  for (const file of ['cursor_tail', 'bloom', 'bettercrt', 'electric-modes']) {
    writeFileSync(join(folder, file + '.glsl'), '')
  }
  writeFileSync(config, '# effects\n')
  function run(...args: string[]) {
    return spawnSync(process.execPath, [join(import.meta.dirname, 'afterglow.ts'), '--no-reload', ...args], {
      env: { ...process.env, XDG_CONFIG_HOME: root }, stdio: 'ignore',
    })
  }
  assert.equal(run('cyberpunk').status, 0)
  const mix = readFileSync(config, 'utf8')
  assert.match(mix, /electric-modes.*bloom.*bettercrt/s)
  assert.equal(run('--save', 'night').status, 0)
  assert.equal(run('off').status, 0)
  assert.equal(readFileSync(config, 'utf8'), '# effects\n')
  assert.equal(run('--save', 'night').status, 1)
  assert.equal(run('night').status, 0)
  assert.equal(readFileSync(config, 'utf8'), mix)
  assert.equal(run('midnight').status, 1)
  assert.equal(run('--save', '../escape').status, 1)
  assert.equal(run('--replace', 'off').status, 1)
  assert.equal(readFileSync(config, 'utf8'), mix)
  assert.equal(run('focus').status, 0)
  assert.equal(run('--replace', 'night').status, 0)
  assert.equal(run('off').status, 0)
  assert.equal(run('night').status, 0)
  assert.match(readFileSync(config, 'utf8'), /cursor_tail/)
})

test('ghostfx presets work as vibes, and Afterglow\'s own names win', t => {
  const root = mkdtempSync(join(tmpdir(), 'afterglow-'))
  t.after(() => rmSync(root, { recursive: true }))
  const config = join(root, 'ghostty/config.ghostty')
  const folder = join(root, 'ghostty/shaders/ghostty')
  const vibes = join(root, 'afterglow/vibes')
  const ghostfx = join(root, 'ghostfx/presets.json')
  const bin = join(root, 'bin')
  for (const dir of [folder, vibes, join(root, 'ghostfx'), bin]) mkdirSync(dir, { recursive: true })
  for (const file of ['a@green', 'b', 'cursor_tail', 'resonance']) writeFileSync(join(folder, file + '.glsl'), '')
  writeFileSync(config, '')
  writeFileSync(join(vibes, 'both.json'), '["shaders/ghostty/b.glsl"]')
  const saved = JSON.stringify({ presets: {
    retro: ['shaders/ghostty/a@green.glsl', 'shaders/ghostty/b.glsl'],
    both: ['shaders/ghostty/a@green.glsl'], focus: [], 'Not a vibe': [], odd: 7, sneaky: ['b.glsl\ncommand = sh'],
  } })
  writeFileSync(ghostfx, saved)
  // Stands in for Ghostty and writes down what it was asked to open.
  writeFileSync(join(bin, 'ghostty'), '#!/bin/sh\nprintf "%s\\n" "$@" > "$OPENED.tmp" && mv "$OPENED.tmp" "$OPENED"\n', { mode: 0o755 })
  const opened = join(root, 'opened')
  function run(...args: string[]) {
    const { status, stdout, stderr } = spawnSync(process.execPath, [join(import.meta.dirname, 'afterglow.ts'), '--no-reload', ...args], {
      env: { ...process.env, XDG_CONFIG_HOME: root, OPENED: opened, PATH: bin + ':' + process.env.PATH }, encoding: 'utf8',
    })
    return { status, out: stdout + stderr }
  }

  const list = run('--vibes').out
  assert.match(list, /^retro \(ghostfx\) +a@green → b$/m)
  assert.match(list, /^both +b$/m)
  assert.match(list, /^focus +cursor_tail$/m)
  assert.doesNotMatch(list, /Not a vibe|odd/)
  assert.equal(run('retro').status, 0)
  assert.match(readFileSync(config, 'utf8'), /a@green\.glsl\n.*b\.glsl/)
  assert.equal(run('sneaky').status, 1)

  assert.equal(run('launch', 'claude', 'retro', '--audio').status, 0)
  for (let i = 0; i < 100 && !existsSync(opened); i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20)
  assert.match(readFileSync(opened, 'utf8'), /a@green\.glsl\n.*b\.glsl\n.*resonance\.glsl\n--title=Claude/)

  // Saving the name here makes it Afterglow's, and leaves the preset alone.
  assert.equal(run('--save', 'retro').status, 0)
  assert.match(run('--vibes').out, /^retro +a@green/m)
  assert.equal(readFileSync(ghostfx, 'utf8'), saved)
})

test('a missing or corrupt ghostfx file is no presets', t => {
  const root = mkdtempSync(join(tmpdir(), 'afterglow-'))
  t.after(() => rmSync(root, { recursive: true }))
  const file = join(root, 'presets.json')
  assert.deepEqual(names(root, file), names(root))
  for (const text of ['{{{', '[]', 'null', '{"presets":null}', '{"presets":[1]}']) {
    writeFileSync(file, text)
    assert.deepEqual(names(root, file), names(root))
    assert.throws(() => loadVibe(root, root, 'retro', file), /Unknown vibe/)
  }
})

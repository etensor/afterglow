import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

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

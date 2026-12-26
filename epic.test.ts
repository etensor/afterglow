import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, readlinkSync, unlinkSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { analyzer } from './audio.ts'
import { bundledFiles, installShaders, shaderPath } from './collection.ts'
import { windowArgs } from './launch.ts'
import { loadVibe } from './vibes.ts'

test('bundled vibes preview from a clean checkout and keep local edits after installation', t => {
  const root = mkdtempSync(join(tmpdir(), 'afterglow-'))
  t.after(() => rmSync(root, { recursive: true }))
  assert.deepEqual(loadVibe(root, root, 'soliton'), ['shaders/ghostty/soliton.glsl'])
  writeFileSync(join(root, 'legacy.json'), '["shaders/afterglow/flux.glsl"]')
  assert.deepEqual(loadVibe(root, root, 'legacy'), ['shaders/ghostty/flux.glsl'])
  const original = bundledFiles.map(file => readFileSync(shaderPath(root, file)))
  installShaders(root, bundledFiles)
  assert.deepEqual(bundledFiles.map(file => readFileSync(join(root, file))), original)
  const edited = join(root, bundledFiles[0])
  assert.equal(readlinkSync(edited), join(import.meta.dirname, 'shaders/soliton.glsl'))
  unlinkSync(edited)
  writeFileSync(edited, '// custom')
  installShaders(root, bundledFiles)
  assert.equal(readFileSync(shaderPath(root, bundledFiles[0]), 'utf8'), '// custom')
})

test('the new instance resets inherited passes before starting the agent', () => {
  const args = windowArgs(['/space here/a.glsl', '/b.glsl'], 'codex')
  assert.deepEqual(args.slice(2), ['--custom-shader=', '--custom-shader=/space here/a.glsl',
    '--custom-shader=/b.glsl', '--title=Codex', '-e', 'codex'])
  assert.throws(() => windowArgs([], 'invalid'))
})

test('bass, midrange and treble drive distinct OSC palette components', () => {
  const pcm = Buffer.alloc(1920)
  for (const [band, hz] of [60, 800, 8500].entries()) {
    const frame = analyzer()
    for (let i = 0; i < pcm.length / 2; i++) {
      pcm.writeInt16LE(Math.round(2400 * Math.sin(2 * Math.PI * hz * i / 24000)), 2 * i)
    }
    const osc = frame(pcm)
    const hex = osc.match(/;255;#([a-f0-9]{6})/)![1]
    const levels = [...Buffer.from(hex, 'hex')]
    assert.equal(levels.indexOf(Math.max(...levels)), band)
    assert.ok(levels[band] > 40)
  }
})

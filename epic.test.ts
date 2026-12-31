import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, symlinkSync, unlinkSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import test from 'node:test'
import { analyzer } from './audio.ts'
import { addCollection, bundledFiles, installShaders, shaderPath } from './collection.ts'
import { windowArgs } from './launch.ts'
import { loadVibe } from './vibes.ts'

const shader = 'void mainImage(out vec4 c, in vec2 p) {}\n'

// A copy of the collection with the same layout, standing in for the real one.
function collectionAt(folder: string) {
  for (const file of bundledFiles) {
    const kind = /soliton|flux/.test(file) ? 'cursor' : 'backdrop'
    mkdirSync(join(folder, kind), { recursive: true })
    writeFileSync(join(folder, kind, basename(file)), '// ' + file + '\n' + shader)
  }
}

test('bundled vibes preview from the collection and keep local edits after installation', t => {
  const root = mkdtempSync(join(tmpdir(), 'afterglow-'))
  t.after(() => rmSync(root, { recursive: true }))
  assert.throws(() => loadVibe(root, root, 'soliton'), /--add etensor\/gtty-shaders/)
  collectionAt(join(root, 'collections/etensor/gtty-shaders'))
  assert.deepEqual(loadVibe(root, root, 'soliton'), ['shaders/ghostty/soliton.glsl'])
  writeFileSync(join(root, 'legacy.json'), '["shaders/afterglow/flux.glsl"]')
  assert.deepEqual(loadVibe(root, root, 'legacy'), ['shaders/ghostty/flux.glsl'])
  const original = bundledFiles.map(file => readFileSync(shaderPath(root, file)))
  installShaders(root, bundledFiles)
  assert.deepEqual(bundledFiles.map(file => readFileSync(join(root, file))), original)
  const edited = join(root, bundledFiles[0])
  assert.equal(readlinkSync(edited), join(root, 'collections/etensor/gtty-shaders/cursor/soliton.glsl'))
  unlinkSync(edited)
  writeFileSync(edited, '// custom')
  installShaders(root, bundledFiles)
  assert.equal(readFileSync(shaderPath(root, bundledFiles[0]), 'utf8'), '// custom')
})

test('adding a repository links its shaders, updates them and leaves yours alone', t => {
  const root = mkdtempSync(join(tmpdir(), 'afterglow-'))
  const origin = join(root, 'github/etensor/gtty-shaders')
  const git = (...args: string[]) => assert.equal(spawnSync('git', ['-C', origin, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args]).status, 0)
  // Git itself rewrites github.com to a folder on disk.
  const fake = { GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_COUNT: '1',
    GIT_CONFIG_KEY_0: 'url.file://' + join(root, 'github') + '/.insteadOf', GIT_CONFIG_VALUE_0: 'https://github.com/' }
  const before = Object.keys(fake).map(key => [key, process.env[key]] as const)
  Object.assign(process.env, fake)
  t.after(() => {
    for (const [key, value] of before) value === undefined ? delete process.env[key] : process.env[key] = value
    rmSync(root, { recursive: true })
  })
  collectionAt(origin)
  writeFileSync(join(origin, 'notes.glsl'), '// not a shader')
  writeFileSync(join(root, 'private.glsl'), shader)
  symlinkSync(join(root, 'private.glsl'), join(origin, 'sneaky.glsl'))
  git('init', '-q')
  git('add', '-A')
  git('commit', '-qm', 'first')

  const at = (name: string) => join(root, 'shaders/ghostty', name + '.glsl')
  mkdirSync(join(root, 'shaders/ghostty'), { recursive: true })
  writeFileSync(at('acid'), 'mine')
  symlinkSync(join(root, 'gone.glsl'), at('flux'))
  assert.equal(addCollection(root, 'etensor/gtty-shaders').added.length, bundledFiles.length - 1)
  assert.equal(readFileSync(at('acid'), 'utf8'), 'mine')
  assert.match(readFileSync(at('flux'), 'utf8'), /mainImage/)
  assert.ok(!existsSync(at('notes')) && !existsSync(at('sneaky')))

  writeFileSync(join(origin, 'cursor/new.glsl'), shader)
  git('add', '-A')
  git('commit', '-qm', 'second')
  assert.deepEqual(addCollection(root, 'https://github.com/etensor/gtty-shaders').added, ['new'])

  rmSync(origin, { recursive: true })
  assert.equal(addCollection(root, 'etensor/gtty-shaders').stale, true)
  assert.throws(() => addCollection(root, 'nobody/nothing'), /Could not download/)
  for (const bad of ['a', 'a/..', '../a', 'a/b/c', '--x/y', 'https://evil.test/a/b']) {
    assert.throws(() => addCollection(root, bad), /OWNER\/REPO/)
  }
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

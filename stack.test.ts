import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parse, render, save } from './stack.ts'

test('preserves comments, animation, spacing and CRLF across scattered passes', () => {
  const before = '# shaders\r\n custom-shader= "/cfg/a.glsl"\r\n\r\n# custom-shader = demo\r\ncustom-shader = b\r\ncustom-shader-animation = true'
  const after = '# shaders\r\ncustom-shader = b\r\ncustom-shader = a.glsl\r\n\r\n# custom-shader = demo\r\ncustom-shader-animation = true'
  assert.equal(render(before, parse(before, '/cfg/config').reverse()), after)
  assert.equal(render(before, []), render(after, []))
})

test('append, reset and repeat', () => {
  const source = render('# end', ['a', '', 'b', 'b'])
  assert.deepEqual(parse(source, '/cfg/config'), ['b', 'b'])
  assert.equal(render(source, []), '# end\n')
})

test('keeps first backup and rejects competing edits', t => {
  const dir = mkdtempSync(join(tmpdir(), 'afterglow-'))
  t.after(() => rmSync(dir, { recursive: true }))
  const file = join(dir, 'config.ghostty')
  writeFileSync(file, '# original')
  const first = save(file, '# original', ['a'])
  const second = save(file, first, ['b'])
  assert.throws(() => save(file, first, []), /changed/)
  assert.equal(readFileSync(file, 'utf8'), second)
  assert.equal(readFileSync(file + '.afterglow.bak', 'utf8'), '# original')
})

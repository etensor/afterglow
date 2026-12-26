import { spawn } from 'node:child_process'
import { join } from 'node:path'

export function windowArgs(shaders: string[], target = 'shell', audio = false) {
  if (!['shell', 'codex', 'claude'].includes(target)) {
    throw new Error('Use afterglow launch shell|codex|claude [VIBE] [--audio]')
  }
  const args = [
    '--gtk-single-instance=false',
    '--working-directory=' + process.cwd(),
    '--custom-shader=',
    ...shaders.map(file => '--custom-shader=' + file),
  ]
  if (target !== 'shell') args.push('--title=' + (target === 'codex' ? 'Codex' : 'Claude'))
  if (audio) {
    // The bridge writes to this PTY only. exec keeps its parent PID stable
    // until the interactive program exits. No user input passes through it.
    args.push('-e', '/bin/sh', '-c', '"$1" "$2" </dev/null & exec "$3"',
      'afterglow', process.execPath, join(import.meta.dirname, 'audio.ts'),
      target === 'shell' ? process.env.SHELL || '/bin/sh' : target)
  } else if (target !== 'shell') args.push('-e', target)
  return args
}

export function openWindow(shaders: string[], target: string, audio: boolean, fail: (reason: string) => void) {
  const child = spawn('ghostty', windowArgs(shaders, target, audio), { detached: true, stdio: 'ignore' })
  child.on('error', error => fail(error.message))
  child.unref()
  return child
}

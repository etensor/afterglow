# ▂▄▆█▆▄▂ Afterglow

A keyboard-driven shader stack editor for Ghostty on Linux. Pick effects in the order you want them to run, try the mix in a separate window, then apply it across your terminals.

![Four original shaders running on simulated terminal input](epic.gif)

The preview renders the GLSL offscreen with simulated cursor movement and audio levels.

## Epic collection

Five Epic shaders ship with Afterglow. Launch a separate window with `afterglow launch shell soliton --audio` or apply the visual effect across Ghostty with `afterglow soliton`.

| Vibe | What moves |
| --- | --- |
| `soliton` | Three electrons orbit the cursor at a steady pace. Bass lights the cloud, mids trace the trails and treble brightens the tips. |
| `fibonacci` | A golden-angle star field turns slowly around the center of the pane, independent of the cursor. Bass, mids and treble light up blue, sage and amber stars respectively. |
| `flux` | A spinning dipole contracts with typing. Pulses follow the field lines, picking up speed with playback. |
| `acid` | Slow liquid contours flow across the pane. Bass and mids brighten the field and highs shift its colors. |
| `resonance` | Seven slow waves ripple along the bottom edge. Bass shapes the swell and mids and highs add light and color. |

Ghostty supplies cursor changes, so navigation and terminal output can trigger motion too. The `halftone` and `tunnel` presets use dedicated shaders that add texture to dark backgrounds and preserve brighter text. The raw third-party effects remain available in the library.

Run `afterglow --install` to link all seven files into `~/.config/ghostty/shaders/ghostty/`. Applying a preset links its shaders on demand. Existing files take precedence. Previews can read directly from the checkout. Old profiles using `shaders/afterglow/` resolve to the new paths, and the next apply updates those paths in the config. Old copies stay available for recovering local edits.

## Launch an agent

```sh
afterglow launch codex                 # Soliton
afterglow launch claude                # Flux
afterglow launch codex fibonacci       # any built-in or saved vibe
afterglow launch shell                 # current stack
afterglow launch shell soliton --audio # Soliton + Resonance
```

Each command starts a separate Ghostty GTK instance in the current working directory. The window gets its own shader stack. Agent commands must be on your PATH.

### Playback sync (experimental)

With `--audio` or **a** in the editor, Afterglow adds Resonance and starts `parec` in that window. It reads the default output monitor through PulseAudio or PipeWire's PulseAudio compatibility service. The analyzer runs locally on 40 ms frames and discards samples after calculating bass, midrange and treble levels. The bands shape the effects' swell, glow and color. The low bands also drive the pulse phase in Flux.

All five Epic shaders read the same audio signal. The helper sends OSC 4 updates to palette slots 254 and 255. Apps using those indexed colors may change appearance. Close the launched shell or agent to stop the monitor. Ordinary previews and `afterglow resonance` run the quieter autonomous animation. Use Ghostty 1.4 with shader animation enabled.

## Editor

```text
  ▂▄▆█▆▄▂  AFTERGLOW                                      ● unsaved
  ─────────────────────────────────────────────────────────────────
   LIBRARY                 3/18  │  RENDER ORDER               2/2
   [✓]  bloom                    │  01  cursor blaze
   [ ]  crt                      │  02  bloom
   [✓]  cursor blaze             │
   [ ]  cursor lighting          │
   [ ]  cursor sweep             │
  ─────────────────────────────────────────────────────────────────
  Pass 01 · shaders/ghostty/cursor_blaze.glsl
  ↑↓ navigate   Space toggle   Tab switch   +/- move   c clear
  s save  v load  p preview  a audio  Enter apply  r undo  q quit
```

## Install

Use Node.js 24 or newer. From this checkout, run

```sh
mkdir -p ~/.local/bin
ln -s "$PWD/afterglow.ts" ~/.local/bin/afterglow
afterglow
```

Keep the checkout in place and include `~/.local/bin` in your PATH. You can also run `./afterglow.ts` directly. There are no npm dependencies.

Afterglow reads `~/.config/ghostty/config.ghostty` and scans `~/.config/ghostty/shaders/ghostty/*.glsl` at launch. It respects `XDG_CONFIG_HOME`. For more mixes, add shaders such as [sahaj-b's cursor shaders](https://github.com/sahaj-b/ghostty-cursor-shaders). Existing passes outside the library appear too. A `!` flags a missing file.

## Named vibes

Press **s** to name the draft, even before applying it. Press **v** to browse vibes, then **Enter** to load one into the editor. Preview with **p** or press **Enter** again to apply. **Esc** closes either dialog.

From a shell, a vibe name applies the stack immediately.

```sh
afterglow --save daily     # remember the current config
afterglow --vibes          # show pass order and missing shaders
afterglow focus            # cursor_tail
afterglow midnight         # cursor_warp → ripple_rectangle_cursor
afterglow cyberpunk        # electric-modes → bloom → CRT
afterglow off              # clear all passes
afterglow daily            # restore your mix
```

More mixes include `ion`, `ember`, `echo`, `analog`, `halftone`, `tunnel`, `supernova` and `dynamo`. Check `afterglow --vibes` for the files each needs.

Names take up to 32 lowercase letters, digits, underscores or hyphens, starting with a letter or digit. Each vibe lives in `~/.config/afterglow/vibes/<name>.json` under the same XDG config root. Personal mixes override built-ins except `off`. Use `afterglow --replace daily` to overwrite an existing mix with the applied stack. Remove its JSON file to forget it. A missing shader cancels the switch before the config is written.

## Mix a stack

Press **c** to start fresh. Use **↑/↓** or **j/k** to browse and **Space** to add a shader to the end or remove it. **Tab** switches between the library and render order. On narrow terminals it switches the visible pane.

| Key | Action |
| --- | --- |
| `-` / `+` | Move a selected pass earlier / later |
| `p` | Launch a separate Ghostty GTK instance with the draft stack |
| `a` | Preview the draft with playback sync in a separate window |
| `Enter` | Save and request a reload via D-Bus |
| `r` | Restore the last saved stack |
| `q` / `Esc` | Quit and discard unsaved changes |

Ghostty runs pass 01 first. Reloading applies the saved stack to all open terminals in the instance. Close the preview window when you're done. Use `afterglow --no-reload` for manual reloads or `afterglow --list` to print the saved order.

## Config edits

The first save creates `config.ghostty.afterglow.bak` beside the config. Afterglow replaces active `custom-shader` lines with a single ordered block at the first directive, using relative paths. With no existing directives it appends the block. Clearing and saving removes every active pass. Comments and other settings keep their original formatting.

Only the main file is edited. If you also set shaders in included files, Ghostty can load additional passes. If the file changes during a session, reopen Afterglow before saving. Ghostty compiles shaders at render time, so check its logs if a pass has no visible effect.

Run the tests with `node --test *.test.ts`.

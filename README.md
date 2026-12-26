# ▂▄▆█▆▄▂ Afterglow

A keyboard-driven shader stack editor for Ghostty on Linux. Pick effects in the order you want them to run, try the mix in a separate window, then apply it across your terminals.

![Four original shaders running on simulated terminal input](epic.gif)

The preview renders the GLSL offscreen with simulated cursor movement and audio levels.

## Epic collection

These four shaders ship with Afterglow. Try a stack in a separate window with `afterglow launch shell soliton`, or apply it across Ghostty with `afterglow soliton`.

| Vibe | What moves |
| --- | --- |
| `soliton` | A six-lobed wave packet leaves a prismatic wake. Crossing a blank cell launches a broader pulse. |
| `fibonacci` | Amber and jade seeds spiral outward at the golden angle, with radius proportional to the square root of the seed index. |
| `flux` | Pulses travel along the field lines of two opposite charges aligned with the cursor's last move. |
| `resonance` | Seven coupled waves ripple along the bottom edge. Add `--audio` when launching a window to follow playback. |

Ghostty supplies the screen texture, cursor geometry and last change time. Soliton samples contrast in the previous cell to estimate a space. Navigation, output and line breaks also trigger motion. Fast typing can restart a pulse before it finishes. Put Soliton first so it sees the original text.

The first apply copies each selected original into `~/.config/ghostty/shaders/afterglow/`. Local copies take precedence, so you can tune them. Remove a local copy and reapply to restore the bundled version.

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

With `--audio`, Afterglow adds Resonance and starts `parec` in that window. It reads the default output monitor through PulseAudio or PipeWire's PulseAudio compatibility service. The analyzer runs locally on 40 ms frames and discards samples after calculating bass, midrange and treble levels. Bass shapes the swell, mids change the ripples, highs shift the hue and the low bands drive phase speed.

The helper sends OSC 4 updates to palette slots 254 and 255. Apps using those indexed colors may change appearance. Close the launched shell or agent to stop the monitor. Ordinary previews and `afterglow resonance` run the quieter autonomous animation. Use Ghostty 1.4 with shader animation enabled.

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
  s save vibe  v load  p preview  Enter apply  r revert  q quit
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
| `Enter` | Save and request a reload via D-Bus |
| `r` | Restore the last saved stack |
| `q` / `Esc` | Quit and discard unsaved changes |

Ghostty runs pass 01 first. Reloading applies the saved stack to all open terminals in the instance. Close the preview window when you're done. Use `afterglow --no-reload` for manual reloads or `afterglow --list` to print the saved order.

## Config edits

The first save creates `config.ghostty.afterglow.bak` beside the config. Afterglow replaces active `custom-shader` lines with a single ordered block at the first directive, using relative paths. With no existing directives it appends the block. Clearing and saving removes every active pass. Comments and other settings keep their original formatting.

Only the main file is edited. If you also set shaders in included files, Ghostty can load additional passes. If the file changes during a session, reopen Afterglow before saving. Ghostty compiles shaders at render time, so check its logs if a pass has no visible effect.

Run the tests with `node --test *.test.ts`.

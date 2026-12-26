# ▂▄▆█▆▄▂ Afterglow

A keyboard-driven shader stack editor for Ghostty on Linux. Pick effects in the order you want them to run, try the mix in a separate window, then apply it across your terminals.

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

Afterglow reads `~/.config/ghostty/config.ghostty` and scans `~/.config/ghostty/shaders/ghostty/*.glsl` at launch. It respects `XDG_CONFIG_HOME`. Bring your own shaders, for example [sahaj-b's cursor shaders](https://github.com/sahaj-b/ghostty-cursor-shaders). Existing passes outside the library appear too. A `!` flags a missing file.

## Named vibes

Press **s** to name the draft, even before applying it. Press **v** to browse vibes, then **Enter** to load one into the editor. Preview with **p** or press **Enter** again to apply. **Esc** closes either dialog.

From a shell, a vibe name applies the stack immediately.

```sh
afterglow --save daily     # remember the current config
afterglow --vibes          # show pass order and missing shaders
afterglow focus            # cursor_tail
afterglow midnight         # cursor_warp → ripple_rectangle_cursor
afterglow cyberpunk        # electric-modes → bloom → crt
afterglow off              # clear all passes
afterglow daily            # restore your mix
```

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

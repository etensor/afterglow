# ▂▄▆█▆▄▂ Afterglow

**Your terminal, but it moves with your typing and your music.**

![Soliton, Fibonacci, Flux and Acid reacting to typing](epic.gif)

Afterglow makes [Ghostty](https://ghostty.org) shaders on Linux move with your typing and your music,
and gives you a small editor for mixing them. Electrons orbit your cursor. A magnetic field tightens as you type.
Put some music on and the bass, mids and highs drive the light.

<sub>The preview is rendered offscreen, with simulated typing and sound.</sub>

## Try it

You need Ghostty 1.4, git and Node.js 24 or newer. There are no npm packages to install.

```sh
git clone https://github.com/etensor/afterglow
cd afterglow
mkdir -p ~/.local/bin && ln -s "$PWD/afterglow.ts" ~/.local/bin/afterglow
afterglow --add etensor/gtty-shaders     # download the shaders

afterglow launch shell soliton           # one new window, your setup untouched
afterglow launch shell soliton --audio   # the same, listening to your music
afterglow                                # open the editor and mix your own
```

Keep the folder where it is, and make sure `~/.local/bin` is in your PATH.

## The shaders

| Vibe | What moves |
| --- | --- |
| `soliton` | Three electrons orbit the cursor at a steady pace. Bass lights the cloud, mids trace the trails and treble brightens the tips. |
| `fibonacci` | A golden-angle star field turns slowly around the center of the pane, independent of the cursor. Bass, mids and treble light up blue, sage and amber stars respectively. |
| `flux` | A spinning dipole contracts with typing. Pulses follow the field lines, picking up speed with playback. |
| `acid` | Slow liquid contours flow across the pane. Bass and mids brighten the field and highs shift its colors. |
| `resonance` | Seven slow waves ripple along the bottom edge. Bass shapes the swell and mids and highs add light and color. |

`halftone` and `tunnel` are there too, for quieter texture on dark backgrounds.

They live in [gtty-shaders](https://github.com/etensor/gtty-shaders), my shader collection, with new
ones added over time. Bring in other collections the same way:

```sh
afterglow --add sahaj-b/cursor-shaders       # cursor trails, ripples and booms
afterglow --add hackrdotsh/ghostty-shaders   # CRTs, bloom, glitches and more
afterglow --add OWNER/REPO                   # any GitHub repo with .glsl files
```

Run the same command again to update one. Files of yours with the same name are never replaced.

Like one? `afterglow soliton` applies it to every Ghostty window. `afterglow off` clears it.

## Give each agent its own look

If you keep several coding agents open, it helps to tell them apart at a glance:

```sh
afterglow launch codex                 # Soliton
afterglow launch claude                # Flux
afterglow launch codex fibonacci       # or any look you like
afterglow launch claude retro --audio  # yours or a ghostfx preset, with music
```

Each one opens in its own window, in the folder you're in, with its own shaders.

## Mix your own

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

Pick effects in the order they should run, preview the mix in a separate window, and save it
as a *vibe* you can call by name:

```sh
afterglow --save daily     # remember what you have now
afterglow midnight         # switch to another look
afterglow daily            # and back
```

Your Ghostty config is backed up before the first change, and only the shader lines are touched.

## The details

<details>
<summary><b>Editor keys</b></summary>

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

</details>

<details>
<summary><b>More about vibes</b></summary>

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

More mixes include `ion`, `ember`, `echo`, `analog`, `halftone`, `tunnel`, `supernova` and `dynamo`. Some use shaders from the two other collections above; `afterglow --vibes` shows what each needs.

Names take up to 32 lowercase letters, digits, underscores or hyphens, starting with a letter or digit. Each vibe lives in `~/.config/afterglow/vibes/<name>.json` under the same XDG config root. Personal mixes override built-ins except `off`. Use `afterglow --replace daily` to overwrite an existing mix with the applied stack. Remove its JSON file to forget it. A missing shader cancels the switch before the config is written.

Presets saved in [ghostfx](https://github.com/etensor/ghostfx) show up here too, marked `(ghostfx)`, and work anywhere a vibe does, `launch` and `--audio` included. If both have a name, Afterglow's is used. Names that don't fit the rule above are skipped. Afterglow never changes ghostfx's file, and your vibes show up there the same way.

</details>

<details>
<summary><b>How it listens to music (experimental)</b></summary>

With `--audio` or **a** in the editor, Afterglow adds Resonance and starts `parec` in that window. It reads the default output monitor through PulseAudio or PipeWire's PulseAudio compatibility service. The analyzer runs locally on 40 ms frames and discards samples after calculating bass, midrange and treble levels. The bands shape the effects' swell, glow and color. The low bands also drive the pulse phase in Flux.

All five main shaders read the same audio signal. The helper sends OSC 4 updates to palette slots 254 and 255. Apps using those indexed colors may change appearance. Close the launched shell or agent to stop the monitor. Ordinary previews and `afterglow resonance` run the quieter autonomous animation. Use Ghostty 1.4 with shader animation enabled.

</details>

<details>
<summary><b>Where the shaders live</b></summary>

Ghostty supplies cursor changes, so navigation and terminal output can trigger motion too. The `halftone` and `tunnel` presets use dedicated shaders that add texture to dark backgrounds and preserve brighter text. The raw third-party effects remain available in the library.

`afterglow --add` clones a repository into `~/.config/ghostty/collections/OWNER/REPO` and links its shaders into `~/.config/ghostty/shaders/ghostty/`. Existing files take precedence. To remove a collection, delete its folder. [ghostfx](https://github.com/etensor/ghostfx) uses the same folders, so a collection added from either tool shows up in both. So do the coloured shaders it makes, like `cursor_lambda@green.glsl`. Old profiles using `shaders/afterglow/` resolve to the new paths, and the next apply updates those paths in the config. Old copies stay available for recovering local edits.

Afterglow reads `~/.config/ghostty/config.ghostty`, or `config` if that is the one you have, and scans `~/.config/ghostty/shaders/ghostty/*.glsl` at launch. It respects `XDG_CONFIG_HOME`. Existing passes outside the library appear too. A `!` flags a missing file.

</details>

<details>
<summary><b>What happens to my config file</b></summary>

The first save creates `config.ghostty.afterglow.bak` beside the config. Afterglow replaces active `custom-shader` lines with a single ordered block at the first directive, using relative paths. With no existing directives it appends the block. Clearing and saving removes every active pass. Comments and other settings keep their original formatting.

Only the main file is edited. If you also set shaders in included files, Ghostty can load additional passes. If the file changes during a session, reopen Afterglow before saving. Ghostty compiles shaders at render time, so check its logs if a pass has no visible effect.

</details>

## How it was made

I gave the same idea to two coding agents to see what each would do with it. This one was
made by Codex. I set the direction, lived with the result, and kept sending shaders back
until they felt right: too fast, too close to the text, too jumpy. The other one, made with
help from Claude, is [ghostfx](https://github.com/etensor/ghostfx), which is more about managing
your shader stack. They came out so different that I kept both.

Run the tests with `node --test *.test.ts`. Ideas and bug reports are welcome in the
[issues](https://github.com/etensor/afterglow/issues).

MIT licensed.

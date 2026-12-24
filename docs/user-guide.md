# aDex User Guide

aDex is a science-fiction desktop environment and terminal, inspired by
eDEX-UI. It puts a real shell, live system monitoring, a file browser and a
network view behind a single themed interface.

---

## Starting the application

Run the built binary:

```bash
./bin/adex
```

The window opens maximised. A boot sequence runs first, reporting each backend
service as it starts — configuration, colour schemes, fonts, network,
filesystem and the terminal service — before handing off to the interface.
If a service fails, the boot screen shows the failure and its detail rather
than exiting silently.

---

## The interface

The window is a top bar over three columns.

![The aDex window in the default layout and Tron theme](images/interface.png)

**Top bar** — section labels on the left (PANEL, SYSTEM, TERMINAL) and right
(PANEL, NETWORK), your shell tabs in the middle, and window controls at the
far right: settings (gear), fullscreen toggle, and quit.

**Left column** — clock, system information, CPU usage, memory and swap, and
the process list.

**Centre** — the terminal, with its tab strip above and a status line below.

**Right column** — network status, the world view globe with your approximate
location, and network traffic graphs.

**Bottom** — the file browser on the left and the on-screen keyboard on the
right.

---

## Terminal tabs

Up to **five** shells can run at once.

| Action | How |
|---|---|
| Switch tab | Click the tab, in the top bar or the shell tab strip |
| New shell | Click any `EMPTY` slot |
| Rename a tab | Double-click its label in the top bar, type, press Enter |
| Cancel a rename | Press Escape |
| Restart a dead shell | Click a tab marked `[DEAD]` |

Tab names persist across restarts. A shell that exits — because you typed
`exit`, or it crashed — is marked `[DEAD]` and can be restarted in place,
keeping its position and name.

---

## Themes and layouts

| Matrix | Blade | Nord |
|---|---|---|
| ![Matrix theme](images/theme-matrix.png) | ![Blade theme](images/theme-blade.png) | ![Nord theme](images/theme-nord.png) |

**21 themes** ship with the application, including `tron` (the default),
`matrix`, `nord`, `apollo`, `blade`, `cyborg`, `interstellar` and `red`.
Selecting a theme changes the accent colour, backgrounds, fonts, terminal
palette and globe colours immediately — no restart, no need to press Save.

**6 layout presets** rearrange the workspace: `default`, `disrupted`,
`typeleft`, `fulltype`, `notype` and `colorfilter`.

Every theme carries its own layout. If you have not chosen a layout
explicitly, the theme's layout is used — so picking `tron-disrupted` switches
you to the disrupted arrangement. Choosing a layout in Settings overrides
that for every theme; clearing it returns to following the theme.

If a stored theme or layout no longer exists — after an upgrade, say — the
application falls back to the default and repairs the stored value, rather
than starting unstyled.

### Custom layouts

Beyond the six built-in presets you can define your own arrangements in
`~/.config/aDex/layouts.json`. Create the file with a list of layouts:

```json
[
  {
    "id": "minimal",
    "displayName": "Minimal",
    "regions": {
      "left":  ["clock", "cpu", "ram"],
      "right": ["netstat"]
    }
  }
]
```

Each layout needs an `id` (what gets stored as your layout choice) and a
`regions` map. Regions are `left`, `centre`, `right` and `bottom`; each holds
the panels to show there, in order.

The terminal is always shown. List `terminal` in `centre` to put other panels
above or below it. A region you leave out is empty.

Available panels:

| Panel | Shows |
|---|---|
| `clock` | Time and date |
| `sysinfo` | System information |
| `hardware` | Manufacturer, model, chassis |
| `cpu` | CPU usage and per-core graphs |
| `ram` | Memory and swap |
| `toplist` | Process list |
| `filesystem` | File browser |
| `netstat` | Network status |
| `globe` | World view |
| `traffic` | Network traffic graphs |
| `keyboard` | On-screen keyboard |

Omit a panel to hide it; reorder the list to reorder the column. Custom
layouts appear in Settings → Theme → Layout preset marked `(custom)`, and the
settings panel shows the file path.

Unknown panel or region names are skipped with a warning rather than breaking
the layout, and a malformed file leaves the built-in presets working. Restart
the application to pick up changes to the file.

---

## Settings

![Settings open on the Theme page](images/settings.png)

Open with the gear icon or **Ctrl+,**. Panels down the left, controls on the
right, and `RESET DEFAULTS` / `CANCEL` / `SAVE` along the bottom.

| Panel | What it controls |
|---|---|
| **Terminal** | Shell path, arguments, working directory |
| **Theme** | Theme, layout preset, globe style, connection traces, satellites, terminal colour palette |
| **Keyboard** | On-screen keyboard layout |
| **Font** | Interface and terminal fonts, terminal font size |
| **Audio** | Master enable, volume, soundpack, per-category cues |
| **Network** | Ping target and refresh behaviour |
| **Security** | Security-related options |
| **System** | Startup directory and system behaviour |
| **Advanced** | Window style (frameless, translucent), GPU acceleration, notifications, file manager view, debug mode, terminal renderer and scrollback |
| **Updates** | Update checking |

### Translucent window

Settings → Advanced → **Translucent Window** lets the desktop show through the
background and the terminal. It is off by default and applies on next launch.
Once on:

- **Background Opacity** (60–100%) changes as you drag. Raise it if text is
  hard to read over a bright desktop, especially in the Blade and Navy themes.
  Below 95%, dimmed labels switch to the full text colour.
- **Blur Behind Window** asks the desktop to blur what shows through. On Linux
  it changes at once, and needs Wayland, GTK 4.24 or later and a compositor
  that supports it, such as Hyprland. The compositor's own settings decide how
  strong it is. On macOS and Windows it applies on next launch.

### Globe style

Settings → Theme → **Globe style** chooses how the world view in the right
column is drawn:

- **Classic** (default) — the stylised rotating dot-grid globe.
- **Countries** — an orthographic projection of real country outlines, so the
  connection marker sits on a recognisable landmass. The map data
  (~105&nbsp;KB) is downloaded only when this style is selected.

Countries renders in a background thread (a Web Worker drawing to an
`OffscreenCanvas`), so it costs about the same as Classic and cannot stutter
the terminal or the charts even when a frame is slow. See
[resource usage](resource-usage.md) for the measurements.

Theme, layout, keyboard, fonts and audio apply **as you change them**, so you
can judge the effect before committing. `CANCEL` reverts to the last saved
values; `SAVE` writes them to
`~/.config/aDex/adex-settings.json` and applies every group.

Changing the shell path affects **new** terminals; existing tabs keep the
shell they started with.

---

### Enlarging a panel

![The enlarged globe, with the space station selected](images/globe.png)

The ⤢ button in a panel's title opens that panel large. Esc, the × button or a
click outside puts it back. For Processes, it opens the process manager.

The enlarged globe is interactive. Drag it or use the arrow keys to turn it, and
scroll or press `+` and `-` to zoom. Click a satellite, a connection or your own
location to see its details:

- **Satellites** — name, altitude, speed, position and orbit. Needs **Real
  Satellite Positions**, described below.
- **Connections** — the country, how many are open, and the remote addresses.
- **Your location** — coordinates, city and internet provider.

The list beside the globe holds the same items and can be searched. Choosing one
turns the globe to it; try `ISS` for the space station.

### Connections and satellites on the globe

Both globe styles can show two extras, both on by default, in Settings → Theme:

- **Connection traces** — a line from you to the country of each open connection.
  aDex looks the country up in a table it carries with it, so no address leaves
  your computer. The table names the country a range is registered in, which is
  not always where the server stands. If **GeoIP** is off in Settings → Network,
  aDex does not know where you are, so it marks the countries without lines.
- **Satellites** — decorative, unless you also turn on **Real Satellite
  Positions**. That shows where the 150 or so brightest satellites are now, the
  space station among them. It is off by default because aDex then downloads
  their orbits (about 12 KB) from [CelesTrak](https://celestrak.org) every six
  hours, which shows that site your IP address. When CelesTrak cannot be
  reached, aDex uses its last copy for up to two weeks, then the decorative ones.

### Debug mode

Settings → Advanced → **Debug Mode** writes detailed messages to `debug.log`,
beside your settings file, from the moment you save. Attach it when you report a
fault. It never holds what you type or what a terminal shows, but it does name
files, folders and hardware, so read it before you share it. At 5 MB it starts
again and keeps one older copy, `debug.log.old`.

## The on-screen keyboard

The keyboard mirrors a physical one and sends keystrokes to the active
terminal. Modifiers (Shift, Ctrl, Alt, Fn) are momentary — they apply to the
next key and release automatically. CapsLock is a true toggle. Layouts are
selectable in Settings → Keyboard.

---

## Audio

Cues accompany the boot and shutdown sequences, typing, terminal output, tab
switches, panel opening, theme changes and destructive actions such as
terminating a process.

Cues fall into four categories you can switch off independently:

| Category | Covers |
|---|---|
| **Keyboard** | Typing, terminal input and output |
| **Destructive** | Process termination, denied actions, alarms |
| **Interface** | Clicks, panels, theme changes |
| **System** | Boot and shutdown sequences |

Master mute and volume affect everything. Two soundpacks are available:
`adex` (recorded samples) and `synth` (generated tones). If a sound file
cannot load, the application falls back to a synthesized tone rather than
failing.

Cues are played by the Go backend rather than the embedded browser. The
browser engine refuses to start audio until you interact with the window,
which used to make the whole boot sequence silent; playing through the
system audio stack has no such restriction, so the splash is audible from
the first frame.

---

## File browser

Lists the current directory, with `Show disks` for mounted volumes. Clicking
a directory navigates into it and changes the active terminal's directory to
match.

---

## System tray

aDex puts an icon in the system tray while it runs.

- **Left click** toggles the window between shown and hidden. The window keeps
  its position and size — hiding is not minimising, and showing does not move
  the window to the tray.
- **Right click** opens quick actions:

| Action | What it does |
|---|---|
| **Show / Hide** | Same as a left click |
| **New Terminal** | Shows the window and opens a new terminal tab |
| **Settings** | Shows the window and opens the settings panel |
| **Lock Session** | Shows the window and locks it. Only listed when a lock passphrase is set — see [Locking the session](#locking-the-session) |
| **Quit aDex** | Shuts down, same as the × button |

Closing the window leaves aDex running in the tray. Use **Quit aDex** from the
tray menu, the **×** button, or **Ctrl+Q** to exit for real.

### If the tray icon looks like a placeholder

Some panels resolve tray icons by *name* from your icon theme rather than
using the image the application supplies directly — waybar is one. aDex
supplies the image, and installs icons into the theme when packaged, but if
you are running an unpackaged build the name may not resolve and the panel
falls back to a generic placeholder. The tray still works: clicks, the menu
and the tooltip are unaffected. Installing the package, or copying
`build/linux/icons/tray-aDex-22.png` to
`~/.local/share/icons/hicolor/22x22/apps/aDex.png` and reloading the panel,
gives it a name to find.

---

## Quitting

Use the **×** button in the top bar or **Ctrl+Q**, then confirm. A shutdown
sequence runs while backend services are released: terminal sessions and
their child processes are terminated, and audio devices are closed, before
the process exits.

---

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+,` | Open settings |
| `Ctrl+Shift+L` | Lock the session |
| `Ctrl+Shift+Q` | Quit |
| `Ctrl+Shift+T` | New terminal tab |
| `Ctrl+Shift+W` | Close terminal tab |
| `Ctrl+Shift+1…5` | Switch to tab 1–5 |
| `Ctrl+\`` | Toggle terminal |
| `Ctrl+Shift+F` | Toggle file browser |
| `Ctrl+Shift+S` | Toggle system monitor |

---

## Locking the session

Set a passphrase in **Settings → Security**, then press **Ctrl+Shift+L** to
lock. You can also set an idle timeout so the session locks itself after a
period of inactivity.

Terminals keep running while locked — locking hides the session, it does not
kill your work. The backend refuses file, terminal and process access while
locked, so the overlay is not the only barrier.

This protects an unattended session from someone walking up to your machine.
It is **not** a substitute for locking your operating-system session: aDex runs
as your user, so anyone with access to your account can open a terminal
directly without going through it.

If you forget the passphrase, delete `~/.config/aDex/lock.json` from another
session to remove the lock.

---

## Troubleshooting

**The interface looks unstyled.** A stored theme naming something that no
longer exists is repaired automatically on next start. If it persists, delete
`~/.config/aDex/adex-settings.json` to return to defaults.

**No sound.** Check Settings → Audio: master enable, volume, and the category
covering the cue you expect. Sounds are also suppressed when the window is in
the background if "mute in background" is on.

**A terminal tab shows `[DEAD]`.** The shell exited. Click the tab to start a
fresh one in the same slot.

**The window will not shrink far enough.** The window has a minimum of
640×480. The interface reflows down to that size.

---

## See also

- [Resource usage](resource-usage.md) — measured memory and CPU
- [Development](development.md) — building and contributing

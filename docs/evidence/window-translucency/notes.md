# window-translucency

- OS:           linux (Arch, Hyprland 0.57.2, GTK 4.24.2, WebKitGTK 2.54.5)
- Theme:        tron
- Wails:        v3.2.0
- Date:         2026-12-24
- App SHA:      7df6999 plus the translucent window change
- Verifier:     pending

## What this proves

With **Translucent window** on, the desktop shows through the backdrop and the
terminal while text and dialogs stay solid, and **Blur behind window** changes
a running window.

## How to reproduce

1. Settings → Advanced → turn on Translucent Window, then restart.
2. Move Background Opacity; the background follows at once.
3. Switch Blur Behind Window off and on.

## Observed

- `blur-off-on.png`: the same window over a checkerboard at 60% opacity, blur
  off (top) and then switched on without a restart (bottom).
- `settings.png`: the controls, in a dialog that stays solid. Taken on sway,
  which cannot blur, so the hint says the desktop does not allow it. On Hyprland
  the same check reports that blur changes at once.
- With `WAYLAND_DEBUG=client`, no `set_blur_region` is sent while blur is off;
  one covering the whole window is sent when it is switched on.
- Works with a GTK theme that colours window backgrounds.

## Not verified

- macOS and Windows: options follow the Wails source, not run.
- X11, GTK older than 4.24, and compositors other than Hyprland and sway.
- CPU cost: measured on a busy machine, with no difference larger than the
  variation between runs. Worth repeating on an idle one.

## Contrast at the default 85%

Terminal text over a pure white desktop, the worst case. Most themes stay at
4.5:1 or above. Blade (3.8) and Navy (4.1) drop below it and need 92% and 89%.
Red (3.6) and Interstellar (2.4) are already below it in a solid window.

Below 95% opacity, dimmed labels use the full text colour. Over white at 85%
that takes them from 4.0 to 6.4 in Cyborg, 3.2 to 4.8 in Nord and 2.3 to 3.4 in
Matrix, whose accent colour is itself too dark to reach 4.5. Calculated from the
theme colours.

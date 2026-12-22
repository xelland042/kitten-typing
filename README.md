# Kitten typing

A cat that sits on your desktop and types when you type. For Omarchy (Hyprland
with the Lua config, and the Omarchy shell). No dependencies to install.

![A menu of sixteen coats above the kitten in its Santa hat and scarf, and the kitten sitting, typing, clicking either mouse button, asleep, being petted, carried, playing with yarn, wearing headphones and changing coats](docs/kitten.png)

    git clone https://github.com/xelland042/kitten-typing
    cd kitten-typing
    ./install            # on
    ./install --remove   # off

`./install` links `plugin/` into `~/.config/omarchy/plugins` and adds one line to
`~/.config/hypr/hyprland.lua`. To try it without either: `qs -p .` shows the cat,
but it only hears your keys once `kitten.lua` is loaded.

| Do this | It does this |
|---|---|
| Type, move or click the mouse | types along, reaches for its mouse |
| Stroke its head | shuts its eyes and purrs, then kneads |
| Drag it, by the cat or its desk | dangles, and stays where you drop it, on any screen |
| Right-click it, and pick a coat | that cat walks in and shoves it off |
| Scroll on it | bigger, smaller |
| Play music or a video | headphones on |
| Nothing | blinks, flicks an ear, bats some yarn, falls asleep after a minute |

The cat in the bar hides or shows it on a click, and offers the coats on a
right-click.

It starts with the desktop and comes back after sleep: it lives in the Omarchy
shell, which Hyprland launches at login and relaunches if it crashes. No terminal
has to stay open, but this folder has to stay where it is. A fullscreen window
covers it, unless `overFullscreen` is on.

`omarchy-shell kitten toggle` hides or shows it too, `omarchy-shell kitten coat calico`
(or `next`) changes the coat: bind either to a key.

## What it can see

Hyprland's event socket carries the events, and every program you run can read
it. So `kitten.lua` only says **which hand** typed, and the paw lands on a random
key on that side. Setting `EXACT_KEYS = true` there makes paws hit the real keys,
and puts everything you type on that socket, including passwords for sudo and the
lock screen. In password windows (1Password, Bitwarden, KeePass, pinentry, polkit)
it only says that a key went down, and the cat shuts its eyes. A sudo prompt in a terminal looks like
any other typing to it.

## Settings

`~/.config/kitten-typing.json`, applied as you save it.

| Key | Values |
|---|---|
| `coat` | `black tuxedo orange grey brown cream white oddeye silver blue chocolate lilac siamese calico tortie cow`, or your own: `{"fur": "#ffd9e6", "tail": "#b48cff", "eye": "#4a9ff5", "eye2": "#e3b93c"}` (also `line ear ears paws bib mask stripes`) |
| `scale`, `opacity` | numbers, 1 is full |
| `x`, `y`, `monitor` | where it sits: 0 to 1 across the output it is on, such as `"DP-1"`. Dragging sets them; unplug that output and it moves to the first one |
| `overFullscreen` | stay on top of fullscreen games |
| `outline`, `highlight`, `letters` | white outline, glowing keys, letters on the keycaps |
| `keycaps` | `cream mint retro pink night lavender` |
| `mouseColor` | any colour |
| `festive` | hat, scarf, lights and snow: `auto` (December to New Year's Day), `on`, `off` |
| `headphones` | `orange black cream bear pink` |
| `keySound`, `mouseSound` | `none classic clicky wood bubble paw xylo bell` |
| `catSounds`, `volume` | purr and boing, and how loud |

## Working on it

`plugin/cat.js` moves and draws the cat, `plugin/Kitten.qml` puts it on screen,
`kitten.lua` feeds it. `node --test test/` runs the tests, and opening
`test/preview.html` (or `?coats`) in a browser shows every pose. After a change,
run `./install` again.

## Licence

MIT, see [LICENSE](LICENSE).

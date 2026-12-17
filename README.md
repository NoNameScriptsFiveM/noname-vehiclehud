<div align="center">

<img src="docs/banner.jpg" alt="NoName Car HUD — free FiveM vehicle HUD" width="100%">

# NoName Car HUD — free FiveM vehicle HUD

**A vehicle HUD with 11 styles and an in-game HUD Studio (`/carhud`).**<br>
Seatbelt · speed limiter · compass with street names · ESX, QBCore, Qbox & Standalone

![FiveM](https://img.shields.io/badge/FiveM-ready-65a1ff?style=flat-square)
![ESX](https://img.shields.io/badge/ESX-compatible-65a1ff?style=flat-square)
![QBCore](https://img.shields.io/badge/QBCore-compatible-65a1ff?style=flat-square)
![Qbox](https://img.shields.io/badge/Qbox-compatible-65a1ff?style=flat-square)
![Standalone](https://img.shields.io/badge/Standalone-yes-65a1ff?style=flat-square)
![Price](https://img.shields.io/badge/price-free-2ea043?style=flat-square)

[🎬 Preview](https://nonamescripts.com/scripts/vehiclehud) · [🛒 More scripts](https://nonamescripts.com) · [💬 Discord](https://discord.gg/nonamescripts)

</div>

---

## ✨ Features

- 🎨 **11 styles** — Flux, Phantom, Holo, Carbon, Apex, Glass, Orbit, Chrono, Halo, Aero, Horizon
- 🛠️ **HUD Studio (`/carhud`)** — each player picks style, accent color, size, opacity and position (9 presets or drag & drop), saved on their PC
- 🧭 **Compass** at the top center of the screen, with street, area and clock
- 🔒 **Seatbelt** (`B`) — warning beep when unbuckled; only a real hard crash throws you through the windshield
- 🚦 **Speed limiter** (`J`) — caps the car at your current speed while you keep driving
- ⛽ **Fuel** — auto-detects ox_fuel, LegacyFuel, ps-fuel, cdn-fuel, lj-fuel and more
- 📏 km/h or mph, shift lights, speed lines
- 🌐 **English & French** included
- ⚡ **ESX, QBCore, Qbox or Standalone** — auto-detected. No SQL, no server script, no dependency

## 📦 Installation

1. Download **`noname_vehiclehud.zip`** from the [latest release](https://github.com/NoNameScriptsFiveM/noname-vehiclehud/releases/latest) — the folder already has the right name. (Using **Code → Download ZIP** instead? Rename the folder to `noname_vehiclehud`.)
2. Put it in your `resources` folder.
3. Add this line to your `server.cfg`, **after** your framework and fuel script:
   ```cfg
   ensure noname_vehiclehud
   ```
4. Edit `config.lua` if needed (language, keys, defaults).

> **Already have a seatbelt or cruise script?** (for example qb-smallresources) Set `Config.Seatbelt.Enabled = false` and/or `Config.Cruise.Enabled = false`, or disable the other script, to avoid double keys.

## ⌨️ Controls

| Action | Default key | Command |
|---|---|---|
| Seatbelt on / off | `B` | `nn_seatbelt` |
| Speed limiter on / off | `J` | `nn_cruise` |
| HUD Studio | – | `/carhud` (aliases `/hudcar`, `/vehhud`) |

Players can rebind keys in *GTA Settings → Key Bindings → FiveM*.

## 🔌 For other scripts

```lua
exports.noname_vehiclehud:IsBuckled()             -- true / false
exports.noname_vehiclehud:GetLimiter()            -- limiter speed in m/s, or nil
LocalPlayer.state:set('nnHideHud', true, false)   -- hide the HUD (cutscenes, menus...)
```

The HUD never touches the minimap, so it works next to any player HUD — like our free [**NoName HUD**](https://github.com/NoNameScriptsFiveM/noname-hud).

---

<div align="center">

### Like it? Check out our premium scripts

[**WeaponCraft**](https://nonamescripts.com/scripts/weaponcraft) · [**Gear**](https://nonamescripts.com/scripts/gear) · [**Posters**](https://nonamescripts.com/scripts/posters) · [**Phone**](https://nonamescripts.com/scripts/phone) · [**Multichar**](https://nonamescripts.com/scripts/multichar) · [**Clothing**](https://nonamescripts.com/scripts/clothing) · [**Pause Menu**](https://nonamescripts.com/scripts/pausemenu) · [**Rewind**](https://nonamescripts.com/scripts/rewind)

⭐ If this helped your server, leave a star — it really helps!

Made by [**NoName Scripts**](https://nonamescripts.com)

</div>


<sub>rpscripts-verify-sgUD-ltabC2K rpscripts-verify-sgUD-1tabC2K rpscripts-verify-sgUD-ItabC2K</sub>

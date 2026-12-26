# ESP32 Universal Remote

Room Remote turns an ESP32-S3 into a Wi-Fi infrared hub. Open its local web page on a phone, tablet or computer. No cloud service or Home Assistant required. Independent project built on [ESPHome](https://esphome.io/).

**v0.1 prototype:** The device list is a sample home theater, not a universal code database. Pioneer VSX-51 power toggle, volume up/down and mute have worked on hardware. The five input commands and the full learning workflow still need hardware verification.

## Try it without hardware

Download and extract the repository, then open **preview.html** alongside remote.js and remote.css. The preview simulates IR commands. Try Devices → LG BD370 → Display, or Settings → Manage activities. Activities are local to each browser and site, not synced to the board.

## Build the hub

![3.3 V transmitter and receiver schematic](hardware/ir-schematic.png)

[Printable schematic](hardware/ir-schematic.pdf) · [Editable drawing](hardware/ir-schematic.html)

With power disconnected, wire the TSOP38238 receiver to 3.3 V, GND and GPIO5 (OUT). Drive the TSAL6400 through a PN2222A: GPIO4 through 680 Ω to base, emitter to ground, collector to LED cathode and anode through 68 Ω to 3.3 V. Check your transistor pinout and board pin availability. Aim the emitter at your equipment.

## Install with ESPHome Device Builder

1. For a new board, copy esp32-s3.yaml, ir_learn.h, remote.js and remote.css into the same configuration directory. Adjust the two GPIO substitutions and choose a unique device name.
2. Copy secrets.example.yaml to secrets.yaml **only if that file doesn't exist**. Otherwise merge the four entries. Set your Wi-Fi details and distinct web and OTA passwords. Never commit secrets.yaml.
3. Validate, then install over USB for the first flash. After boot, open http://room-remote.local/ (or your chosen hostname or board IP) and sign in as admin with the web password. Use only on a trusted LAN: HTTP is not encrypted. Do not forward ports.
4. For later updates, reinstall wirelessly and hard-refresh the page. The web files are embedded in firmware.

**Existing ESPHome installations:** Back up your configuration and assets first. Keep your names, Wi-Fi, API encryption, OTA settings and authentication. Merge the includes, substitutions and relevant components rather than duplicating YAML keys. Update JS and YAML together: the VHS entity now uses TV-SAT instead of TV/SAT. Keep USB available for recovery.

## Teach a button

Tap an empty device key or long-press an assigned key. Start learning, point the original remote at the receiver and tap the same key twice about a second apart. Test once, confirm the equipment responds, then save. Try again after a power cycle. Use one phone at a time during learning.

Learned overrides target web controls, not native ESPHome buttons. Capture is single-frame raw IR at an assumed 38 kHz; toggle bits and multi-frame remotes may fail. There is no backup yet. **Do not reorder device keys:** stored slots depend on their order. Activities can select Pioneer inputs, not run full multi-device sequences.

## Development

With secrets.yaml configured, run these from the repository root (ESPHome 2026.6.5, Node.js and Chrome):

```sh
esphome config esp32-s3.yaml
esphome compile esp32-s3.yaml
npm install --no-save --package-lock=false playwright-core@1.58.2
export CHROME_PATH=/usr/bin/google-chrome  # adjust to your browser
node tests/activities.cjs
node tests/learning.cjs
```

Browser tests simulate devices. Report hardware results with the board, ESPHome version, remote model and exact steps. Remove secrets from logs and configurations.

[Roadmap](ROADMAP.md) · [GPLv3](LICENSE)

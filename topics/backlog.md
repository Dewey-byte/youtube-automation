# Reel backlog

One line per reel. The daily run takes the **first unchecked** topic, makes the reel, uploads it
public, and checks it off with the date, reel folder and video id (`YouTube: queued` while it waits
for upload quota; `TikTok: pending` until the PC catch-up task posts it). Add, remove or reorder freely.

Niche: quick dev tips (JS, Git, terminal, VS Code, Python, CSS, web) + microcontrollers (Arduino,
ESP32, Pico). Up next alternates web/dev and microcontroller topics; keep that rhythm when adding. 20–30 s, one hook + 3 beats + CTA.

## Done
- [x] 3 console tricks (console.log({x}), console.table, console.time, %c) · 2026-12-08 · s7CNf8ei4vE · TikTok ✓ · public
- [x] Undo `git reset --hard` with `git reflog` · 2026-12-08 · sSzeYpo_7u0 · TikTok ✓ · public
- [x] ESP32 instead of WiFi shields (WiFi+BT, Arduino IDE, 240 MHz, deep sleep) · 2026-12-08 · S8QwxzDWytQ · TikTok ✓ · public
- [x] `git stash` vs `git stash -u` (untracked files, stash pop, -m) · 2026-12-08 · 8EsMlt3WkKE · TikTok ✓ · public
- [x] AgriVision ad (capstone promo, 51 s, Brian voice, lofi) · 2026-12-08 · 0sc-F_lTLEk · TikTok ✓ · public  _(one-off ad, not a daily tip)_
- [x] `millis()` instead of `delay()` (blink without freezing, unsigned long rollover) · 2026-12-08 · reel-006-millis · 8jy9-cXun7M · TikTok ✓ · public
- [x] Optional chaining `?.` and nullish `??` (user?.address?.city, ?? vs ||, fn?.()) · 2026-12-09 · reel-007-optional-chaining · EmGPYeOYhgY · TikTok ✓ · public
- [x] `INPUT_PULLUP` — wire a button with zero resistors (reads LOW when pressed) · 2026-12-09 · reel-008-input-pullup · AkQwPwsj28s · TikTok ✓ · public
- [x] VS Code multi-cursor: Ctrl+D, Alt+Click, Ctrl+Shift+L · 2026-12-09 · reel-009-multicursor · ZVIkRH5-Pgc · TikTok ✓ · public
- [x] ESP32 pins to avoid: GPIO 6–11 (flash), 34–39 input-only, strapping pins 0/2/12/15 · 2026-12-09 · reel-010-esp32-pins · SOWGuBVDeTc · TikTok ✓ · public
- [x] `Array.prototype.at(-1)` instead of `arr[arr.length - 1]` · 2026-12-09 · reel-011-array-at · vMP2Rj69SyU · TikTok ✓ · public
- [x] ESP32 ADC2 stops working when WiFi is on — use ADC1 pins (GPIO 32–39) · 2026-12-10 · reel-012-esp32-adc2 · p9Z-VaSiznM · TikTok ✓ · public
- [x] CSS `:has()` — the parent selector finally exists · 2026-12-10 · reel-013-css-has · 1kRMwtpfjwI · TikTok ✓ · public
- [x] ESP32 is 3.3 V — not 5 V tolerant, level shifter or 1k/2k divider · 2026-12-10 · reel-014-esp32-3v3 · loJvgsa9kK0 · TikTok ✓ · public
- [x] `git commit --amend --no-edit` — fix the last commit without a new one · 2026-12-11 · reel-015-git-amend · 4oHRccOJebw · TikTok ✓ · public
- [x] Button bounce: one press = many reads — debounce with a ~50 ms `millis()` check · 2026-12-11 · reel-016-debounce · TzwSKw5UGhM · TikTok ✓ · public
- [x] `structuredClone()` — real deep copies, no JSON hacks · 2026-12-11 · reel-017-structured-clone · h_19P1hxAaM · TikTok ✓ · public
- [x] `volatile` + short ISRs: variables shared with `attachInterrupt()` (ESP32: `IRAM_ATTR`) · 2026-12-12 · reel-018-volatile-isr · 0FMeuaAaMho · TikTok ✓ · public
- [x] Terminal: `Ctrl+R` reverse search through your command history · 2026-12-12 · reel-019-ctrl-r · ZkQlZsbG86k · TikTok ✓ · public
- [x] Arduino Uno has 2 KB of RAM — `Serial.print(F("..."))` keeps strings in flash · 2026-12-12 · reel-020-f-macro · MEPWZW4UJI8 · TikTok ✓ · public
- [x] `Promise.all` vs a for-await loop — 3 requests, 3× faster · 2026-12-13 · reel-021-promise-all · XK_yZ1-sd08 · TikTok ✓ · public
- [x] Raspberry Pi Pico is not a Raspberry Pi — RP2040 microcontroller, 133 MHz dual-core, ~$4 · 2026-12-13 · reel-022-pico-rp2040 · tQK0d3ixhpI · TikTok ✓ · public
- [x] Python f-string debugging: `f"{x=}"` · 2026-12-13 · reel-023-fstring-debug · 97dIWskssXI · TikTok ✓ · public
- [x] MicroPython on ESP32/Pico — type code into a live REPL, no compile step · 2026-12-14 · reel-024-micropython-repl · 29Sr7KSBsXo · TikTok ✓ · public
- [x] CSS `clamp()` for fluid font sizes in one line · 2026-12-15 · reel-025-css-clamp · WeWPQIrkugQ · TikTok ✓ · public
- [x] `analogWrite()` isn't analog — it's PWM (~490 Hz on most Uno pins, 980 Hz on 5/6) · 2026-12-15 · reel-026-analogwrite-pwm · RFqQAIUEXyw · TikTok ✓ · public
- [x] `git bisect` — find the commit that broke it in minutes · 2026-12-16 · reel-027-git-bisect · KY5bU1bzYm8 · TikTok ✓ · public
- [x] Motors and servos: external power + COMMON GROUND, never the Arduino 5 V pin · 2026-12-16 · reel-028-motor-power · uNhQtjasxsk · TikTok ✓ · public
- [x] Destructuring with defaults: `const { a = 1 } = obj` · 2026-12-16 · reel-029-destructuring-defaults · PaBQ-wQUPxU · TikTok ✓ · public
- [x] I2C scanner sketch — find your device's address (OLED 0x3C, LCD backpack 0x27) · 2026-12-17 · reel-030-i2c-scanner · oGJXWJcnpQ4 · TikTok ✓ · public
- [x] `npx kill-port 3000` — "port already in use" fixed · 2026-12-17 · reel-031-kill-port · kGQ5Qo20_Ew · TikTok ✓ · public
- [x] ESP32 garbage on Serial Monitor? Match the baud rate — boot messages are 115200 · 2026-12-17 · reel-032-esp32-baud · DHrLfLs_0i4 · TikTok ✓ · public
- [x] `Object.groupBy()` — group arrays without reduce · 2026-12-18 · reel-033-object-groupby · jZBv5_RTvMk · TikTok ✓ · public
- [x] "Brownout detector was triggered" — ESP32 WiFi current spikes need a solid 5 V supply/cable · 2026-12-18 · reel-034-esp32-brownout · TuXlQ0f8G_Q · TikTok ✓ · public
- [x] Chrome DevTools: `$0`, `copy()`, and `$_` in the console · 2026-12-18 · reel-035-devtools-dollar0 · B4HtV-B_Cuc · TikTok ✓ · public
- [x] `RTC_DATA_ATTR` — keep a variable alive through ESP32 deep sleep · 2026-12-19 · reel-036-rtc-data-attr · Oh97j6q6dUw · TikTok ✓ · public
- [x] `.gitignore` already-tracked files: `git rm --cached` · 2026-12-19 · reel-037-git-rm-cached · B9ys0oYV-Ek · TikTok ✓ · public
- [x] CSS `aspect-ratio` — no more padding-top hacks · 2026-12-19 · reel-038-aspect-ratio · qdn-kEANM-A · TikTok ✓ · public
- [x] Arduino `map()` — rescale a sensor range (0–1023 to 0–255); it does not clamp, use `constrain()` · 2026-12-20 · reel-039-arduino-map · -R_j8lmpnq4 · TikTok ✓ · public
- [x] Python `enumerate()` and `zip()` instead of index loops · 2026-12-20 · reel-040-enumerate-zip · uRNkP6OEtrE · TikTok ✓ · public
- [x] `fetch` with `AbortController` — cancel slow requests, `AbortSignal.timeout()` · 2026-12-21 · reel-041-abort-fetch · 3QAQHrpl26A · TikTok ✓ · public
- [x] `Array.prototype.toSorted()` — sort without mutating the original array · 2026-12-21 · reel-042-to-sorted · BCY0CAdieOs · TikTok ✓ · public
- [x] ESP32 `touchRead()` — touch sensing with no extra parts · 2026-12-21 · reel-043-esp32-touchread · YuD-dqyXjVs · TikTok ✓ · public
- [x] CSS `gap` — spacing for flexbox and grid without margin hacks · 2026-12-22 · reel-044-css-gap · 74np9x7P4v0 · TikTok ✓ · public
- [x] Pico MicroPython `machine.Pin.irq()` — react to a button without polling · 2026-12-22 · reel-045-pico-pin-irq · rOifzRmjdnw · TikTok ✓ · public
- [x] `git switch -` — jump back to the previous branch · 2026-12-22 · reel-046-git-switch-dash · jmqSqJJn3XI · TikTok ✓ · public
- [x] Arduino `Serial.println(x, HEX)` — print numbers in hex or binary · 2026-12-23 · reel-047-serial-hex-bin · -a7FLcs289I · TikTok ✓ · public
- [x] `Array.prototype.flatMap()` — map and flatten in one step · 2026-12-23 · reel-048-flatmap · Kcgzt4FWSu8 · TikTok ✓ · public
- [x] ESP32 `ledcWrite` — hardware PWM on any GPIO · 2026-12-23 · reel-049-esp32-ledc · mGc8mI1_BwY · TikTok ✓ · public
- [x] CSS `object-fit: cover` — images that fill a box without stretching · 2026-12-24 · reel-050-object-fit · z90Nc5N30_M · TikTok ✓ · public
- [x] Arduino `PROGMEM` — keep big constant tables in flash, not RAM · 2026-12-24 · reel-051-progmem · FM1py4_cSto · TikTok ✓ · public
- [x] `git restore --staged` — unstage a file without losing changes · 2026-12-24 · reel-052-git-restore-staged · B0iowcn99ng · TikTok ✓ · public
- [x] ESP32 deep sleep with a timer: `esp_sleep_enable_timer_wakeup` (microseconds) + `esp_deep_sleep_start()` · 2026-12-25 · reel-053-esp32-timer-wakeup · QOtw5BRoxfw · TikTok ✓ · public
- [x] `Intl.NumberFormat` — format currency and big numbers with no library · 2026-12-25 · reel-054-intl-numberformat · S5Sg3gc-dxo · TikTok ✓ · public
- [x] Pico `time.sleep_ms()` vs `time.ticks_ms()` — non-blocking timing in MicroPython · 2026-12-25 · reel-055-pico-ticks-ms · _vRqCBRgcTc · TikTok ✓ · public
- [x] `Array.prototype.findLast()` — search an array from the end · 2026-12-26 · reel-056-find-last · x-F6YsCSjTw · TikTok ✓ · public
- [x] Arduino `randomSeed(analogRead(A0))` — random() gives the same numbers every reset otherwise · 2026-12-26 · reel-057-random-seed · QgKV8h0DgOg · TikTok: pending · public
- [x] CSS `scroll-behavior: smooth` — smooth anchor scrolling in one line · 2026-12-26 · reel-058-scroll-smooth · Zgn8JcfYvNE · TikTok: pending · public
- [x] ESP32 `ESP.getFreeHeap()` — watch your free RAM while the sketch runs · 2026-12-27 · reel-059-esp32-free-heap · H8-YJ7di6G4 · TikTok: pending · public
- [x] `git log --oneline --graph` — read your history at a glance · 2026-12-27 · reel-060-git-log-graph · hs39wT7jXl8 · TikTok: pending · public
- [x] Pico MicroPython `ADC(26).read_u16()` — analog reading scaled 0–65535 · 2026-12-27 · reel-061-pico-adc · TWAfQ2Zfpt8 · TikTok: pending · public
- [x] `Promise.allSettled` — wait for all, even when some fail · 2026-12-28 · reel-062-promise-allsettled · VhM3ndhmqAg · TikTok: pending · public
- [x] Arduino `const uint8_t` instead of `#define` for pin numbers · 2026-12-28 · reel-063-const-vs-define · rriz7Q_25b4 · TikTok: pending · public
- [x] CSS `inset: 0` — top, right, bottom, left in one line · 2026-12-28 · reel-064-css-inset · pCXegRp4jTw · TikTok: pending · public
- [x] ESP32 `analogReadResolution()` — default 12 bits, readings 0–4095 · 2026-12-29 · reel-065-esp32-analog-res · QgvzMsTsTEY · TikTok: pending · public
- [x] `git cherry-pick` — copy one commit onto your branch · 2026-12-29 · reel-066-git-cherry-pick · cam4UdzDuKM · TikTok: pending · public
- [x] Pico MicroPython `PWM(Pin(15))` with `freq()` and `duty_u16()` — dim an LED · 2026-12-29 · reel-067-pico-pwm · _vnzi2fV0nU · TikTok: pending · public
- [x] `String.prototype.replaceAll()` — no more regex just to replace everything · 2026-12-30 · reel-068-replace-all · kZ1CekCOwoM · TikTok: pending · public
- [x] Arduino `Serial.available()` — check before `Serial.read()` (no data returns -1, Uno buffer 64 bytes) · 2026-12-30 · reel-069-serial-available · kbfnH1GrHcI · TikTok: pending · public
- [x] CSS `text-wrap: balance` — headlines without a lonely last word · 2026-12-30 · reel-070-text-wrap-balance · YouTube: queued · TikTok: pending · public

## Up next
- [ ] ESP32 `Preferences.h` — save settings that survive a reboot (flash storage)
- [ ] `Array.prototype.with()` — replace one item without mutating the array
- [ ] Arduino `EEPROM.update()` — write only when the value changed, save EEPROM wear
- [ ] `git diff --staged` — see exactly what you're about to commit
- [ ] Pico MicroPython `machine.Timer` — run a function every N ms in the background
- [ ] CSS `:focus-visible` — focus rings for keyboard users only
- [ ] ESP32 `xTaskCreatePinnedToCore` — run a second loop on the other core
- [ ] `Object.fromEntries()` — turn entries or a Map back into an object
- [ ] Arduino floating pins — an unconnected input reads random values, use a pull-up
- [ ] `crypto.randomUUID()` — real unique IDs with no library
- [ ] Pico MicroPython `machine.WDT` — watchdog reboots a frozen program
- [ ] CSS `100dvh` — full-height sections that behave on mobile browsers
- [ ] Arduino `sizeof(arr) / sizeof(arr[0])` — count the items in an array
- [ ] `git blame -L 10,20 file` — who changed these lines and when
- [ ] ESP32 `WiFi.macAddress()` — read your board's unique MAC address
- [ ] Arduino `tone(pin, freq, duration)` — play a note on a piezo buzzer
- [ ] `git add -p` — stage only part of a file, hunk by hunk
- [ ] ESP32 `ESP.restart()` — reboot the board from code
- [ ] CSS `place-items: center` — center anything in a grid in one line
- [ ] Pico MicroPython `machine.WDT` — a watchdog that resets a frozen program
- [ ] `[...new Set(arr)]` — remove duplicates from an array in one line
- [ ] Arduino `Serial.parseInt()` — read a number typed in the Serial Monitor
- [ ] CSS `prefers-color-scheme` — dark mode with one media query
- [ ] ESP32 `WiFi.macAddress()` — print your board's MAC address
- [ ] `npm ci` vs `npm install` — clean, reproducible installs from the lockfile
- [ ] Pico W MicroPython `Pin("LED")` — blink the onboard LED
- [ ] `Array.prototype.some()` and `every()` — check a condition without a loop
- [ ] Arduino toggle an LED with `digitalWrite(pin, !digitalRead(pin))`
- [ ] `String.prototype.padStart()` — pad numbers with leading zeros
- [ ] ESP32 `WiFi.status()` — wait for `WL_CONNECTED` before you send anything

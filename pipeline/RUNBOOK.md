# Reel runbook (3 a day)

Claude follows this to turn one topic into a public YouTube Short (plus TikTok) on the **Dewey** channel
(`UCKsaCP7N8yxzxlaRDuyidFw`). Every step runs from the project root `D:\GitHub\Youtube Automation`.

**Hard rules**
- Upload **public** (user instruction, 2026-12-08: "upload it always in public"). Because it goes
  live immediately, the review in step 4 must be clean before uploading: facts checked, captions right.
- Budget: the voice costs ~$0.03 per reel (Composio wallet, ElevenLabs). Never regenerate voice
  more than twice for one reel.
- Never invent facts. Each tip must be correct and current; if unsure about a detail, pick
  another topic from the backlog and note why.
- If any step fails twice, stop, leave the reel folder as it is, and report what failed.

## 1. Pick the topic
Open `topics/backlog.md` and take the first unchecked item under "Up next".

**Top up first if it's running low.** The schedule makes 3 reels a day (9:00, 14:00, 19:00), so if
"Up next" has fewer than 12 unchecked topics, append 15 new ones before picking. Rules for new topics:
- Alternate web/dev and microcontroller topics (Arduino, ESP32, Pico), the same rhythm as the list.
- One concrete, checkable tip per line, in the existing style (`thing` — the hook / payoff).
- No duplicates of anything under "Done" or "Up next".
- Only facts you are sure are correct and current; skip anything version-dependent you can't confirm.

**Don't collide with another run.** Take the run lock first: `bash pipeline/cloud/lock.sh acquire pc`
(Git Bash). Exit code 3 means another run holds it: stop and report. Release it when you finish
(`bash pipeline/cloud/lock.sh release`), even after a failure.
Slug: `reel-NNN-short-name` (NNN = next number after the highest `reel-*` folder).

## 2. Write the spec
`node pipeline/new-reel.cjs <slug>`, then write `<slug>/reel.json`. Use
`reel-002-git-reflog/reel.json` as the reference.

Script: exactly **6 phrases**, ~55–70 words in total, so the reel lands at 22–28 s:
1. hook: the mistake or the pain, in under 8 words ("Stop using X like this.", "Lost your commits?")
2. tip 1 / step 1
3. tip 2 / step 2
4. tip 3 or the payoff
5. "Bonus: ..."
6. "Save this before you need it. Follow for one dev tip a day."  (keep this CTA)

Each phrase has `say` (sent to TTS: spell symbols out, e.g. "console dot log", "ref log",
"percent C", "ninety") and `caption` (shown on screen, real spelling: "console.log", "90").

Scenes, one per phrase, in the same order. Types:
| type | fields |
|------|--------|
| `hook` | `stamp` (STOP / WAIT / NEVER / DON'T), `code` (the wrong way), `codeAt`, `strikeAt` |
| `code` | `chip`, `lines[{t, at, strike?}]`, `output{at, label?, lines[{t, at, strike?}]}` |
| `table` | `chip`, `lines`, `header[]`, `rows[[]]`, `at`, `indexCol?`, `cols?` |
| `counter` | `chip`, `lines`, `value`, `decimals`, `unit`, `from`, `to`, `result` |
| `big` | `chip`, `lines`, `text` (giant word), `at`, `tags[]`, `tagsAt` |
| `cta` | `top`, `at`, `bottom[2]`, `bottomAt` (always the last scene) |

- Code markup: `[[accent]]`, `{{dim}}`, the rest is white. Keep code lines ≤ 28 characters and
  output lines ≤ 36 so they stay readable on a phone. Use only basic ASCII in code (no ✓ → …).
- Cues (`at`, `strikeAt`, ...) are the first letters of a word **in that phrase's caption**
  (`"reset"`, `"90"`), `"word#2"` for its second occurrence, or a number of seconds after the
  phrase starts. A missing cue falls back to a default time and logs an error.
- `music`: vary `tonic` (A, D, E, F, G, C) and `seed` per reel. `end.chips`: 4 short recaps.
- `youtube.description`: no `<` or `>` anywhere (YouTube's API rejects them); write `>=` as "at least".
- `youtube.title` ≤ 70 characters, ends in `#Shorts`; `youtube.description` lists the tips + hashtags.

## 3. Voice
ELEVENLABS_TEXT_TO_SPEECH through Composio (`COMPOSIO_MULTI_EXECUTE_TOOL`), one call per phrase,
all six in one batch: voice_id `TX3LPaxmHKxFdv7VOQHJ`, seed 42,
voice_settings `{stability 0.4, similarity_boost 0.8, style 0.3, use_speaker_boost true}`.
Then: `node pipeline/fetch-vo.cjs <slug> <url1> ... <url6>` (URLs in phrase order; they expire in 1 h).

## 4. Review
`node pipeline/build.cjs <slug> --contact`, then look at `out/<slug>/phone_9x16_p1.png` and `_p2.png`:
- frame 1 shows the stamp word (the hook is on screen immediately)
- every scene's code and output are readable and inside the screen
- captions follow the voice; nothing overlaps the captions (y ≈ 1340–1430)
Fix `reel.json` and re-run with `--skip-timing` (the voice timing doesn't change) until it's clean.
If you changed `pipeline/template/film.js`, copy it into the reel folder too.

## 5. Render
`node pipeline/build.cjs <slug> --skip-timing` (≈ 4 min). It writes `out/<slug>/final.mp4`
(master) and `out/<slug>/upload.mp4` (< 10 MB for the browser upload). Check its last lines:
1080x1920, 60 fps, audio present, size under 10 MB.

## 6. Upload (public) through YouTube Studio in Chrome
Composio's YouTube upload can't read local files, so use Claude in Chrome:
1. Open `https://studio.youtube.com/channel/UCKsaCP7N8yxzxlaRDuyidFw/videos/upload?d=ud`.
   If it shows a Google sign-in page, stop and ask the user to sign in.
2. `find` the hidden file input in the "Upload videos" dialog, `file_upload` `out/<slug>/upload.mp4`.
3. Title field: select all, type `youtube.title`. Description field: type `youtube.description`.
   **Never press Escape** in the dialog: it closes the whole upload dialog. A hashtag suggestion
   list may pop up after typing `#`; just click the next field, it closes by itself. Take a
   screenshot after typing to make sure both fields landed (the hashtag panel can move the
   description box down).
   If the dialog does close, the video is already saved as a draft: open
   `https://studio.youtube.com/video/<videoId>/edit` (the id is in the dialog's video link),
   click "Edit draft" (top right), and carry on from step 4.
4. Audience: "No, it's not Made for Kids". Next, Next, Next.
5. Visibility: **Public**. Publish. Note the shorts link the dialog shows.
6. Confirm with Composio `YOUTUBE_LIST_CHANNEL_VIDEOS` (mine: true, maxResults: 1): the newest item
   has the title. Note its `videoId`.

## 7. Upload to TikTok (public, "Everyone") through TikTok Studio in Chrome
The same `out/<slug>/upload.mp4` goes to the user's TikTok too. Composio's TikTok toolkit needs a
developer app and can't read local files, so use Claude in Chrome:
1. Open `https://www.tiktok.com/tiktokstudio/upload`. If it shows a login page, stop and ask the user.
2. `find` the hidden file input, `file_upload` `out/<slug>/upload.mp4`, wait ~6 s.
3. Dismiss tips/popups with their own buttons ("Got it"). If "Turn on automatic content checks?"
   appears, click **Cancel** (it's an account setting; leave it to the user).
4. Description: click the field, Ctrl+A, type the caption = `youtube.title` without `#Shorts`,
   one or two sentences of the tips, then 5 hashtags (`tiktok.caption` in reel.json if present).
   Click an empty spot to close the hashtag suggestions. Never press Escape.
5. Settings: "Who can see this post" → **Everyone** (the default). "Show more" → turn **AI-generated content**
   on (the narrator is an AI voice; confirm "Turn on" if TikTok asks).
6. Click **Post**. Open `https://www.tiktok.com/tiktokstudio/content` and check the new post is
   listed with privacy "Everyone" ("Content under review" / a brief "Only me" is normal for a few minutes).

## 8. Wrap up
- In `topics/backlog.md`, move the topic to "Done" with the date, the YouTube videoId and "TikTok ✓".
- Report to the user: title, `https://youtube.com/shorts/<videoId>`, that it's also on TikTok
  (public), cost, and anything skipped. Both are live; to take one down:
  (YouTube Studio → Visibility → Private; TikTok Studio → Posts → privacy → Only me).

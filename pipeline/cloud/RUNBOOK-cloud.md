# Cloud reel runbook (3 a day, no PC needed)

A cloud scheduled task runs this in a fresh checkout of `Dewey-byte/youtube-automation`. It makes one
public YouTube Short on the **Dewey** channel (`UCKsaCP7N8yxzxlaRDuyidFw`). There is no browser and
no local PC: the voice, the YouTube upload and the file handoff all go through the Composio connector.

Follow `pipeline/RUNBOOK.md` for the content rules, with the changes below. Everything in its
"Hard rules" still applies (public upload, budget, never invent facts, stop after two failures).

**YouTube quota.** Composio uploads through a Google project shared by all its users, with a daily
upload limit that resets at midnight US Pacific (16:00 Manila). When it's used up, uploads fail with
HTTP 429 "Video Uploads per day". That is not an error to fix: queue the reel (below) and carry on.

**Backlog status.** Every line under "Done" names its reel folder and its YouTube state:
`- [x] topic · date · reel-NNN-slug · <videoId> · TikTok: pending · public`, or `YouTube: queued`
in place of the videoId while it's waiting for quota. The PC catch-up task posts TikTok and can
also post queued reels through YouTube Studio, so always keep these markers exact.

## 0. Toolchain and lock
1. `bash pipeline/cloud/setup.sh`. If it fails, stop and report the failing line.
2. `bash pipeline/cloud/lock.sh acquire cloud`. Exit code 3 means another run (cloud or the user's
   PC) is working: stop at once and report "another run holds the lock". Otherwise you hold the lock
   and **must** run `bash pipeline/cloud/lock.sh release` before you finish, on success and on
   failure alike.

## 0b. Queue first
For each "Done" line with `YouTube: queued`, oldest first (at most 2 per run):
1. `node pipeline/build.cjs <slug> --skip-timing` (re-renders from the committed voice clips and
   reel.json; no voice cost, ~5 min).
2. Upload it as in step 6. On success, replace `YouTube: queued` with the videoId and commit
   (`reel: <slug> <videoId>`). On 429, stop trying uploads for the rest of this run.

If 3 or more lines are still `YouTube: queued` after this, don't make a new reel: wrap up (step 8)
and report the queue length. Otherwise continue with a new reel.

## 1-5. Topic, spec, voice, review, render
Exactly as `pipeline/RUNBOOK.md` steps 1-5. Notes for the cloud:
- Skip the runbook's "Don't collide" check: the lock from step 0 replaces it.
- Voice (step 3): the ElevenLabs URLs come back from Composio; `node pipeline/fetch-vo.cjs` downloads
  them. If the download is blocked by the network (HTTP 403 / connection refused from a proxy), stop
  and report "cloud network blocks Composio file URLs" — the environment needs Full network access.
- Review (step 4): you can't see the screen of a user, but you can Read the PNG contact sheets. Do it.

## 6. Hand the video to Composio
1. `bash pipeline/cloud/drop.sh <slug>` — force-pushes `out/<slug>/upload.mp4` as the only file on
   branch `drops`.
2. `COMPOSIO_REMOTE_WORKBENCH`, one cell (GitHub toolkit, account is the default GitHub connection):
   ```python
   import requests
   meta, err = proxy_execute("GET", "/repos/Dewey-byte/youtube-automation/contents/upload.mp4",
                             "github", query_params={"ref": "drops"})
   assert not err, err
   r = requests.get(meta["download_url"], timeout=120); r.raise_for_status()   # tokenized raw URL
   open("/tmp/upload.mp4", "wb").write(r.content)
   up, err = upload_local_file("/tmp/upload.mp4"); assert not err, err
   print(len(r.content), up["s3key"])
   ```
   Check the byte count matches the local file. Note the `s3key`.
3. In the same workbench (or `COMPOSIO_MULTI_EXECUTE_TOOL`): `YOUTUBE_MULTIPART_UPLOAD_VIDEO` with
   `title` = `youtube.title`, `description` = `youtube.description`, `tags` (5-8 from the topic),
   `categoryId` "28" (Science & Technology), `privacyStatus` "public",
   `videoFile` {name "upload.mp4", mimetype "video/mp4", s3key}.
   YouTube rejects descriptions containing `<` or `>` (so no `>=`, `->`, `<br>`): write those in
   words before uploading, and keep `reel.json` in sync.
   If it fails, retry once with `YOUTUBE_UPLOAD_VIDEO` (`videoFilePath`, same fields).
4. Confirm with `YOUTUBE_LIST_CHANNEL_VIDEOS` (mine true, maxResults 1) that the newest video has
   the title; note its `videoId`. Never upload twice: if the first call timed out, list first.
5. **If the upload returns 429 (quota):** don't retry with the other tool. Mark the reel
   `YouTube: queued` (step 8) — it will go up on a later run or from the user's PC.

## 7. TikTok
Not automated in the cloud (TikTok needs the user's own developer app). Mark the backlog line
"TikTok: pending"; the PC catch-up task posts it.

## 8. Wrap up
- `topics/backlog.md`: move the topic to "Done" in the format above (videoId or `YouTube: queued`,
  plus "TikTok: pending").
- Commit the new reel folder and the backlog to `main` with message `reel: <slug> <videoId>`
  (or `reel: <slug> queued`) and push (`git pull --rebase origin main` first if the push is
  rejected). Don't commit `out/`. Work on `main` directly; don't create other branches.
- `bash pipeline/cloud/lock.sh release`.
- Final message: what went up (title + `https://youtube.com/shorts/<videoId>`), what is queued,
  voice cost, anything skipped.

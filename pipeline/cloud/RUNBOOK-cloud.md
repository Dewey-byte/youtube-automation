# Cloud reel runbook (3 a day, no PC needed)

A cloud scheduled task runs this in a fresh checkout of `Dewey-byte/youtube-automation`. It makes one
public YouTube Short on the **Dewey** channel (`UCKsaCP7N8yxzxlaRDuyidFw`). There is no browser and
no local PC: the voice, the YouTube upload and the file handoff all go through the Composio connector.

Follow `pipeline/RUNBOOK.md` for the content rules, with the changes below. Everything in its
"Hard rules" still applies (public upload, budget, never invent facts, stop after two failures).

## 0. Toolchain
`bash pipeline/cloud/setup.sh` (installs ffmpeg, uv, npm packages, Playwright Chromium). If it fails,
stop and report the failing line.

## 1-5. Topic, spec, voice, review, render
Exactly as `pipeline/RUNBOOK.md` steps 1-5. Notes for the cloud:
- The collision check (step 1) uses git: if `origin/main` has a commit from the last 45 minutes whose
  message starts with `reel:` and isn't yours, another run is active; stop.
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

## 7. TikTok
Not automated in the cloud yet (TikTok needs the user's own developer app). Leave the video on the
`drops` branch and mark the backlog line "TikTok: pending".

## 8. Wrap up
- `topics/backlog.md`: move the topic to "Done" with the date, the videoId and "TikTok: pending".
- Commit the new reel folder and the backlog to `main` with message `reel: <slug> <videoId>`
  and push (`git pull --rebase origin main` first if the push is rejected). Don't commit `out/`.
- Final message: title, `https://youtube.com/shorts/<videoId>`, voice cost, anything skipped.

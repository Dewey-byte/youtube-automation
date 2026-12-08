// Save the ElevenLabs clips (presigned URLs from ELEVENLABS_TEXT_TO_SPEECH, in phrase order).
//   node pipeline/fetch-vo.cjs <slug> <url1> <url2> ...   -> <slug>/audio/vo/p1.mp3 ...
const fs = require('node:fs');
const path = require('node:path');

const [slug, ...urls] = process.argv.slice(2);
if (!slug || !urls.length) { console.error('usage: node pipeline/fetch-vo.cjs <slug> <url1> [url2 ...]'); process.exit(1); }
const dir = path.resolve(__dirname, '..', slug, 'audio', 'vo');
fs.mkdirSync(dir, { recursive: true });
(async () => {
  for (const [i, u] of urls.entries()) {
    const r = await fetch(u);
    if (!r.ok) { console.error(`p${i + 1}: HTTP ${r.status}`); process.exit(1); }
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 2000) { console.error(`p${i + 1}: only ${buf.length} bytes`); process.exit(1); }
    fs.writeFileSync(path.join(dir, `p${i + 1}.mp3`), buf);
    console.log(`p${i + 1}.mp3  ${(buf.length / 1024).toFixed(0)} KB`);
  }
})();

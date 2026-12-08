// Start a new reel directory from the template.
//   node pipeline/new-reel.cjs <slug>
// Creates <slug>/ with index.html, film.js, lib/, fonts/, audio/vo/, and a film.json.
// Then write <slug>/reel.json (see pipeline/RUNBOOK.md) and put the voice clips in <slug>/audio/vo/.
const fs = require('node:fs');
const path = require('node:path');

const slug = process.argv[2];
if (!slug || !/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
  console.error('usage: node pipeline/new-reel.cjs <slug: lowercase, digits, dashes>');
  process.exit(1);
}
const ROOT = path.resolve(__dirname, '..');
const dir = path.join(ROOT, slug);
if (fs.existsSync(dir)) { console.error(`${slug}/ already exists`); process.exit(1); }
const tpl = path.join(__dirname, 'template');
fs.cpSync(tpl, dir, { recursive: true });
fs.mkdirSync(path.join(dir, 'audio', 'vo'), { recursive: true });
fs.writeFileSync(path.join(dir, 'film.json'), JSON.stringify({ title: slug, duration: 30, formats: ['9x16'], poster: 1.0 }, null, 1) + '\n');
console.log(`${slug}/ ready. Next: write ${slug}/reel.json, generate voice clips into ${slug}/audio/vo/p1.mp3..pN.mp3, then node pipeline/build.cjs ${slug}`);

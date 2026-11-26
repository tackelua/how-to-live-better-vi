import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'src', 'data');
const EDITORIAL_DIR = path.join(DATA_DIR, 'editorial');
const CHAPTERS_FILE = path.join(DATA_DIR, 'chapters.json');
const ESSAYS_FILE = path.join(DATA_DIR, 'essays.json');
const PILLARS_FILE = path.join(DATA_DIR, 'pillars.json');

function main() {
  const chapters = JSON.parse(fs.readFileSync(CHAPTERS_FILE, 'utf8'));
  const essays = JSON.parse(fs.readFileSync(ESSAYS_FILE, 'utf8'));
  const pillars = JSON.parse(fs.readFileSync(PILLARS_FILE, 'utf8'));

  const chapterByNum = new Map(chapters.map((c) => [c.num, c]));
  const pillarByChapter = new Map();
  for (const p of pillars) {
    for (const chNum of p.chapters) {
      pillarByChapter.set(chNum, p.id);
    }
  }

  const chapterMeta = {};
  const essayMeta = {};

  for (let i = 1; i <= 6; i++) {
    const batchPath = path.join(EDITORIAL_DIR, `batch-${i}.json`);
    if (!fs.existsSync(batchPath)) {
      throw new Error(`Missing editorial batch file: ${batchPath}`);
    }
    const batch = JSON.parse(fs.readFileSync(batchPath, 'utf8'));
    for (const chItem of batch.chapters || []) {
      const ch = chapterByNum.get(Number(chItem.num));
      if (!ch) throw new Error(`Unknown chapter num ${chItem.num} in batch-${i}`);
      const validIds = new Set(ch.entries.map((e) => e.id));
      const quickWinIds = (chItem.quickWinIds || []).filter((id) => validIds.has(id)).slice(0, 2);
      if (quickWinIds.length === 0) {
        // Fallback deterministically from real entries
        const fallback = ch.entries
          .filter((e) => e.tags?.money === '0' && e.grade === 'A')
          .slice(0, 2)
          .map((e) => e.id);
        quickWinIds.push(...(fallback.length ? fallback : ch.entries.slice(0, 2).map((e) => e.id)));
      }
      chapterMeta[ch.slug] = {
        num: ch.num,
        slug: ch.slug,
        pillarId: pillarByChapter.get(ch.num) || chItem.pillarId,
        deck: String(chItem.deck || '').trim(),
        highlights: (chItem.highlights || []).map((s) => String(s).trim()).filter(Boolean).slice(0, 3),
        quickWinIds,
      };
    }
    for (const esItem of batch.essays || []) {
      essayMeta[esItem.slug] = {
        slug: esItem.slug,
        deck: String(esItem.deck || '').trim(),
        tag: String(esItem.tag || 'Chuyên đề').trim(),
      };
    }
  }

  const missingChapters = chapters.filter((c) => !chapterMeta[c.slug]).map((c) => c.slug);
  if (missingChapters.length > 0) {
    throw new Error(`Missing editorial metadata for chapters: ${missingChapters.join(', ')}`);
  }
  const missingEssays = essays.filter((e) => !essayMeta[e.slug]).map((e) => e.slug);
  if (missingEssays.length > 0) {
    throw new Error(`Missing editorial metadata for essays: ${missingEssays.join(', ')}`);
  }

  fs.writeFileSync(
    path.join(DATA_DIR, 'editorial.json'),
    JSON.stringify({ chapters: chapterMeta, essays: essayMeta }, null, 2)
  );
  console.log(
    `MERGED OK: ${Object.keys(chapterMeta).length} chapters, ${Object.keys(essayMeta).length} essays.`
  );
}

main();

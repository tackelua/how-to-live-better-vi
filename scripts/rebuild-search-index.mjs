import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'src', 'data');
const PUBLIC_DIR = path.join(ROOT, 'public');

export function normalizeVi(input) {
  return String(input || '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripMarkdownToText(md) {
  return String(md || '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<https?:\/\/[^>]+>/g, '')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function main() {
  const chaptersPath = path.join(DATA_DIR, 'chapters.json');
  const essaysPath = path.join(DATA_DIR, 'essays.json');
  const chapters = JSON.parse(fs.readFileSync(chaptersPath, 'utf8'));
  const essays = JSON.parse(fs.readFileSync(essaysPath, 'utf8'));

  // Rewrite external quangpao legal=1 link to internal VN law search trigger
  let fixedLinks = 0;
  for (const es of essays) {
    if (typeof es.html === 'string' && es.html.includes('quangpao.github.io/HowToLiveBetter/?legal=1')) {
      es.html = es.html.replace(
        /https:\/\/quangpao\.github\.io\/HowToLiveBetter\/\?legal=1/g,
        '/#tim-phap-luat-vn'
      );
      fixedLinks += 1;
    }
  }
  if (fixedLinks > 0) {
    fs.writeFileSync(essaysPath, JSON.stringify(essays, null, 2));
  }

  const searchItems = [
    ...chapters.map((ch) => ({
      t: 'c',
      id: ch.slug,
      ch: ch.num,
      title: `${ch.num}. ${ch.title}`,
      sub: `${ch.entriesCount} lời khuyên · ~${ch.readingMinutes} phút đọc`,
      url: `/chuong/${ch.slug}`,
      tl: `${ch.num}. ${ch.title}`.toLowerCase(),
      tn: normalizeVi(`${ch.num} ${ch.title}`),
      n: normalizeVi(`${ch.num} ${ch.title}`),
    })),
    ...essays.map((es) => {
      const headingTxt = (es.headings || []).map((h) => h.text).join(' ');
      return {
        t: 'e',
        id: es.slug,
        title: es.title,
        sub: `Chuyên đề dài · ~${es.readingMinutes} phút đọc`,
        url: `/chuyen-de/${es.slug}`,
        tl: String(es.title || '').toLowerCase(),
        tn: normalizeVi(es.title),
        n: normalizeVi(`${es.title} ${headingTxt}`),
      };
    }),
    ...chapters.flatMap((ch) =>
      ch.entries.map((e) => ({
        t: 'i',
        id: e.id,
        ch: ch.num,
        title: e.title,
        sub: `Ch.${ch.num} · Hạng ${e.grade}${e.tags?.money === '0' ? ' · 0đ' : ''}`,
        plain: stripMarkdownToText(e.plain).slice(0, 160),
        url: `/chuong/${ch.slug}#${e.id}`,
        g: e.grade,
        m: e.tags?.money || '',
        b: e.tags?.benefit || '',
        l: e.vnLaw ? 1 : 0,
        tl: String(e.title || '').toLowerCase(),
        tn: normalizeVi(e.title),
        n: normalizeVi(`${e.title} ${stripMarkdownToText(e.plain)} ${stripMarkdownToText(e.vnLaw)}`),
      }))
    ),
  ];

  fs.writeFileSync(path.join(PUBLIC_DIR, 'search-index.json'), JSON.stringify(searchItems));
  const stats = fs.statSync(path.join(PUBLIC_DIR, 'search-index.json'));
  console.log(
    `REBUILD OK: ${searchItems.length} items, ${(stats.size / 1024).toFixed(1)} kB, fixed ${fixedLinks} external legal link(s).`
  );
}

main();

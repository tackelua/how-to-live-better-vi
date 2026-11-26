import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { marked } from 'marked';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'src', 'data');
const CHAPTERS_DIR = path.join(DATA_DIR, 'chapters');
const PUBLIC_DIR = path.join(ROOT, 'public');

const QUANGPAO_URL = 'https://github.com/quangpao/HowToLiveBetter.git';
const LUONGLB_URL = 'https://github.com/luonglb/song-dang-tien.git';

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

export function normalizeVi(input) {
  return String(input || '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function slugifyHeading(text) {
  return normalizeVi(text)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'muc';
}

function stripMarkdownToText(md) {
  return String(md || '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<https?:\/\/[^>]+>/g, '')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function cloneShallow(url, dest) {
  execFileSync('git', ['clone', '--depth', '1', url, dest], { stdio: 'pipe' });
  const rev = execFileSync('git', ['-C', dest, 'log', '-1', '--format=%H|%cI'], {
    encoding: 'utf8',
  }).trim();
  const [sha, date] = rev.split('|');
  return { sha, date };
}

function buildChapterSlugMap(files) {
  const map = new Map();
  for (const f of files) {
    const base = path.basename(f);
    const slug = base.replace(/\.md$/, '');
    const m = /^(\d+)-/.exec(slug);
    if (m) {
      map.set(base, slug);
      map.set(Number(m[1]), slug);
    }
  }
  return map;
}

function rewriteMdLinks(text, chapterSlugMap, currentChapterSlug = '') {
  if (!text) return '';
  let out = text;

  // Rewrite markdown links pointing to chapter files:
  // e.g. (01-dung-chet-som.md#entry-foo), (../sach/19-....md#...), (docs/phap-luat-viet-nam.md)
  out = out.replace(/\]\(([^)]+)\)/g, (full, href) => {
    const clean = href.trim();
    if (/^https?:\/\//i.test(clean) || clean.startsWith('mailto:')) {
      return `](${clean})`;
    }
    if (clean.startsWith('#')) {
      return `](${clean})`;
    }
    if (clean.includes('phap-luat-viet-nam.md')) {
      const hashIdx = clean.indexOf('#');
      const hash = hashIdx >= 0 ? clean.slice(hashIdx) : '';
      return `](/chuyen-de/phap-luat-viet-nam${hash})`;
    }
    const [rawFile, hashPart] = clean.split('#');
    const base = path.basename(rawFile);
    if (chapterSlugMap.has(base)) {
      const targetSlug = chapterSlugMap.get(base);
      const hash = hashPart ? `#${hashPart}` : '';
      return `](/chuong/${targetSlug}${hash})`;
    }
    const numMatch = /^(\d+)-/.exec(base);
    if (numMatch && chapterSlugMap.has(Number(numMatch[1]))) {
      const targetSlug = chapterSlugMap.get(Number(numMatch[1]));
      const hash = hashPart ? `#${hashPart}` : '';
      return `](/chuong/${targetSlug}${hash})`;
    }
    if (base === 'README.md' || clean === '../README.md') {
      return `](/)`;
    }
    return full;
  });

  // Convert bare <https://...> autolinks to standard markdown links if needed (marked supports <https://...>, keep inline clean)
  return out;
}

function renderInlineMarkdown(md, chapterSlugMap, currentSlug = '') {
  const rewritten = rewriteMdLinks(md, chapterSlugMap, currentSlug);
  return marked.parseInline(rewritten, { gfm: true, breaks: false });
}

function renderBlockMarkdown(md, chapterSlugMap, currentSlug = '') {
  const rewritten = rewriteMdLinks(md, chapterSlugMap, currentSlug);
  return marked.parse(rewritten, { gfm: true, breaks: false });
}

function parseEntrySources(rawSources, chapterSlugMap) {
  const rewritten = rewriteMdLinks(rawSources, chapterSlugMap);
  // Extract URLs from <https://...> or [label](url)
  const urls = [];
  const angleMatches = rewritten.matchAll(/<(https?:\/\/[^>]+)>/g);
  for (const m of angleMatches) urls.push(m[1]);
  const mdLinkMatches = rewritten.matchAll(/\]\((https?:\/\/[^)]+)\)/g);
  for (const m of mdLinkMatches) urls.push(m[1]);
  const html = marked.parseInline(rewritten, { gfm: true });
  return {
    raw: rewritten,
    html,
    urls: Array.from(new Set(urls)),
  };
}

function parseTagComment(line) {
  // <!-- nhãn: tiền=0 thời-gian=ít ý-chí=không lợi-ích=lớn thước-đo=tử-vong -->
  const m = /^<!--\s*nhãn:\s*(.*?)\s*-->/.exec(line.trim());
  if (!m) return null;
  const tags = { money: '', time: '', will: '', benefit: '', lens: '' };
  const mapKey = {
    'tiền': 'money',
    'thời-gian': 'time',
    'ý-chí': 'will',
    'lợi-ích': 'benefit',
    'thước-đo': 'lens',
  };
  for (const kv of m[1].split(/\s+/)) {
    const [k, v] = kv.split('=');
    if (mapKey[k] && v) tags[mapKey[k]] = v;
  }
  return tags;
}

function parseChapterMarkdown(filePath, chapterSlugMap) {
  const filename = path.basename(filePath);
  const slug = filename.replace(/\.md$/, '');
  const raw = fs.readFileSync(filePath, 'utf8');
  const lines = raw.split(/\r?\n/);

  let num = Number(/^(\d+)-/.exec(slug)?.[1] || 0);
  let title = '';
  const introLines = [];
  const entries = [];

  let seenTitle = false;
  let current = null;
  let activeField = null;

  const fieldPrefixes = [
    ['- Chi phí:', 'cost'],
    ['- Nói dễ hiểu:', 'plain'],
    ['- Nói dễ hiểu：', 'plain'],
    ['- Lợi ích:', 'benefit'],
    ['- Pháp luật Việt Nam:', 'vnLaw'],
    ['- Mức bằng chứng:', 'grade'],
    ['- Nguồn:', 'sources'],
    ['- Ghi chú:', 'note'],
  ];

  function finalizeEntry(entry) {
    if (!entry) return;
    const id = entry.id || `ch${num}-muc-${entry.n}`;
    const tags = entry.tags || { money: '', time: '', will: '', benefit: '', lens: '' };
    const gradeMatch = /([ABC])/.exec(entry.gradeRaw || '');
    const grade = gradeMatch ? gradeMatch[1] : 'C';

    const cleanField = (val) => (val || '').trim();
    const costRaw = cleanField(entry.cost);
    const plainRaw = cleanField(entry.plain);
    const benefitRaw = cleanField(entry.benefit);
    const vnLawRaw = cleanField(entry.vnLaw);
    const noteRaw = cleanField(entry.note);
    const sourcesRaw = cleanField(entry.sources);

    entries.push({
      id,
      legacyId: entry.legacyId || `${num}-${entry.n}`,
      chapterNum: num,
      chapterSlug: slug,
      n: entry.n,
      title: entry.title,
      tags,
      grade,
      cost: costRaw,
      costHtml: renderInlineMarkdown(costRaw, chapterSlugMap, slug),
      plain: plainRaw,
      plainHtml: renderInlineMarkdown(plainRaw, chapterSlugMap, slug),
      benefit: benefitRaw,
      benefitHtml: renderInlineMarkdown(benefitRaw, chapterSlugMap, slug),
      vnLaw: vnLawRaw,
      vnLawHtml: vnLawRaw ? renderInlineMarkdown(vnLawRaw, chapterSlugMap, slug) : '',
      sources: parseEntrySources(sourcesRaw, chapterSlugMap),
      note: noteRaw,
      noteHtml: noteRaw ? renderBlockMarkdown(noteRaw, chapterSlugMap, slug) : '',
    });
  }

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();

    if (!seenTitle) {
      if (line.startsWith('[←')) continue;
      const h1 = /^#\s+(\d+)\.\s+(.+)$/.exec(line);
      if (h1) {
        num = Number(h1[1]);
        title = h1[2].trim();
        seenTitle = true;
      }
      continue;
    }

    const h3 = /^###\s+(\d+)\.\s+(.+)$/.exec(line);
    if (h3) {
      finalizeEntry(current);
      current = {
        n: Number(h3[1]),
        title: h3[2].trim(),
        id: '',
        legacyId: '',
        tags: null,
        cost: '',
        plain: '',
        benefit: '',
        vnLaw: '',
        gradeRaw: '',
        sources: '',
        note: '',
      };
      activeField = null;
      continue;
    }

    if (!current) {
      introLines.push(line);
      continue;
    }

    const tagObj = parseTagComment(line);
    if (tagObj) {
      current.tags = tagObj;
      continue;
    }

    const anchorMatch = /<a\s+name="([^"]+)"(?:\s+data-legacy="([^"]+)")?/.exec(line);
    if (anchorMatch) {
      current.id = anchorMatch[1];
      if (anchorMatch[2]) current.legacyId = anchorMatch[2];
      continue;
    }

    let matchedField = false;
    for (const [prefix, key] of fieldPrefixes) {
      if (line.startsWith(prefix)) {
        const val = line.slice(prefix.length).trim();
        if (key === 'grade') {
          current.gradeRaw = val;
        } else {
          current[key] = val;
        }
        activeField = key;
        matchedField = true;
        break;
      }
    }
    if (matchedField) continue;

    // Continuation lines inside an entry field
    if (activeField && line.trim()) {
      const targetKey = activeField === 'grade' ? 'gradeRaw' : activeField;
      current[targetKey] = `${current[targetKey]}\n${line}`;
    }
  }

  finalizeEntry(current);

  const introRaw = introLines.join('\n').trim();
  const introParagraphs = [];
  const groups = [];
  for (const para of introRaw.split(/\n\s*\n/)) {
    const trimmed = para.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('**Nhóm mục**') || /^\*\*[^*]+\*\*:/.test(trimmed)) {
      groups.push(renderInlineMarkdown(trimmed, chapterSlugMap, slug));
    } else {
      introParagraphs.push(renderBlockMarkdown(trimmed, chapterSlugMap, slug));
    }
  }

  const gradeCounts = { A: 0, B: 0, C: 0 };
  let freeCount = 0;
  for (const e of entries) {
    if (gradeCounts[e.grade] !== undefined) gradeCounts[e.grade] += 1;
    if (e.tags?.money === '0') freeCount += 1;
  }

  const totalWords = entries.reduce(
    (acc, e) => acc + stripMarkdownToText(`${e.title} ${e.plain} ${e.cost} ${e.benefit} ${e.vnLaw} ${e.note}`).split(/\s+/).length,
    0
  );
  const readingMinutes = Math.max(2, Math.round(totalWords / 210));

  return {
    num,
    slug,
    title,
    sourceFile: `book/${filename}`,
    introHtml: introParagraphs.join('\n'),
    groupsHtml: groups,
    entriesCount: entries.length,
    gradeCounts,
    freeCount,
    readingMinutes,
    entries,
  };
}

function parseEssayMarkdown(filePath, slug, sourceRepo, sourceFile, chapterSlugMap) {
  let raw = fs.readFileSync(filePath, 'utf8');
  const lines = raw.split(/\r?\n/);

  // Extract H1 title and strip leading breadcrumb links like "[← Về mục lục](...)"
  let title = slug;
  const bodyLines = [];
  let foundTitle = false;
  for (const line of lines) {
    if (!foundTitle && /^\[←/.test(line.trim())) continue;
    if (!foundTitle && /^<!--/.test(line.trim())) continue;
    const h1 = /^#\s+(.+)$/.exec(line.trim());
    if (!foundTitle && h1) {
      title = h1[1].trim();
      foundTitle = true;
      continue;
    }
    bodyLines.push(line);
  }

  let bodyMd = bodyLines.join('\n').trim();
  bodyMd = rewriteMdLinks(bodyMd, chapterSlugMap);

  // Convert "chương X mục Y" plain-text cross references in luonglb essays to real anchor links when unambiguous
  bodyMd = bodyMd.replace(/chương\s+(\d+)\s+mục\s+(\d+)/gi, (full, chNumStr, itemNumStr) => {
    const cNum = Number(chNumStr);
    const chSlug = chapterSlugMap.get(cNum);
    if (!chSlug) return full;
    return `[${full}](/chuong/${chSlug})`;
  });

  // Collect headings and render HTML with deterministic IDs
  const headings = [];
  const usedIds = new Map();
  const renderer = new marked.Renderer();

  renderer.heading = function ({ tokens, depth }) {
    const text = this.parser.parseInline(tokens);
    const plain = stripMarkdownToText(text.replace(/<[^>]+>/g, ''));
    let id = slugifyHeading(plain);
    const count = usedIds.get(id) || 0;
    usedIds.set(id, count + 1);
    if (count > 0) id = `${id}-${count + 1}`;
    if (depth === 2 || depth === 3) {
      headings.push({ id, text: plain, level: depth });
    }
    return `<h${depth} id="${id}">${text}</h${depth}>\n`;
  };

  renderer.blockquote = function ({ tokens }) {
    const inner = this.parser.parse(tokens);
    if (inner.includes('Ở Việt Nam') || inner.includes('🇻🇳')) {
      const cleaned = inner
        .replace(/<strong>\s*🇻🇳\s*Ở Việt Nam\s*<\/strong>/g, '')
        .replace(/🇻🇳\s*/g, '')
        .replace(/<p>\s*<\/p>/g, '');
      return `<aside class="vn-callout" aria-label="Đối chiếu Việt Nam"><div class="vn-callout-label">Đối chiếu tại Việt Nam</div>${cleaned}</aside>\n`;
    }
    return `<blockquote>${inner}</blockquote>\n`;
  };

  let html = marked.parse(bodyMd, { renderer, gfm: true, breaks: false });
  html = html.replace(
    /https:\/\/quangpao\.github\.io\/HowToLiveBetter\/\?legal=1/g,
    '/#tim-phap-luat-vn'
  );
  const words = stripMarkdownToText(bodyMd).split(/\s+/).length;
  const readingMinutes = Math.max(3, Math.round(words / 210));

  return {
    slug,
    title,
    sourceRepo,
    sourceFile,
    readingMinutes,
    headings,
    html,
  };
}

function extractSelfCheck(selfcheckPath, entryMap) {
  const html = fs.readFileSync(selfcheckPath, 'utf8');
  const scriptMatch = /const PROFILE = \[[\s\S]*?const MODS = \[[^\]]+\];/.exec(html);
  if (!scriptMatch) {
    throw new Error('Could not locate PROFILE/GROUPS/MODS block in selfcheck.html');
  }

  const sandbox = {
    ans: {},
    Number,
    String,
    Object,
  };
  const extracted = vm.runInNewContext(`${scriptMatch[0]}\n;({ PROFILE, GROUPS, MODS });`, sandbox);

  function parseWhen(fn) {
    if (!fn) return null;
    const src = fn.toString();
    const cond = {};
    const ageMatch = /ageAtLeast\(p,\s*(\d+)\)/.exec(src);
    if (ageMatch) cond.minAge = Number(ageMatch[1]);
    if (/p\.sex\s*===\s*['"]f['"]/.test(src)) cond.sex = 'f';
    if (/p\.sex\s*===\s*['"]m['"]/.test(src)) cond.sex = 'm';
    if (/p\.kid10\s*===\s*['"]y['"]/.test(src)) cond.kid10 = 'y';
    return Object.keys(cond).length ? cond : null;
  }

  let resolvedCount = 0;
  let unresolved = [];

  const groups = extracted.GROUPS.map((g) => ({
    name: g.name,
    mod: g.mod,
    qs: g.qs.map((q) => {
      const entry = entryMap.get(q.entryId) || entryMap.get(`entry-${q.entryId}`);
      if (entry) resolvedCount += 1;
      else unresolved.push(q.entryId);

      const resolvedId = entry ? entry.id : q.entryId;

      const also = (q.also || []).map((a) => {
        const ae = entryMap.get(a.entryId) || entryMap.get(`entry-${a.entryId}`);
        return {
          entryId: ae ? ae.id : a.entryId,
          title: ae ? ae.title : a.key,
          chapterSlug: ae ? ae.chapterSlug : '',
        };
      });

      return {
        id: `entry:${q.entryId}${q.rev ? `:v${q.rev}` : ''}`,
        entryId: resolvedId,
        sec: q.sec,
        text: q.text,
        hint: q.hint || '',
        when: parseWhen(q.when),
        entryTitle: entry ? entry.title : q.text,
        chapterSlug: entry ? entry.chapterSlug : '',
        chapterNum: entry ? entry.chapterNum : q.sec,
        grade: entry ? entry.grade : 'B',
        tags: entry ? entry.tags : { money: '0', time: 'ít', will: 'không', benefit: 'lớn' },
        plain: entry ? entry.plain : '',
        cost: entry ? entry.cost : '',
        also,
      };
    }),
  }));

  if (unresolved.length > 0) {
    console.warn(`SelfCheck unresolved entryIds (${unresolved.length}):`, unresolved.slice(0, 10));
  }

  return {
    profile: extracted.PROFILE,
    mods: extracted.MODS,
    groups,
    resolvedCount,
    unresolvedCount: unresolved.length,
  };
}

function main() {
  ensureDir(DATA_DIR);
  ensureDir(CHAPTERS_DIR);
  ensureDir(PUBLIC_DIR);

  const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'htlb-sync-'));
  const quangpaoDir = path.join(tmpBase, 'quangpao');
  const luonglbDir = path.join(tmpBase, 'luonglb');

  try {
    console.log('Cloning quangpao/HowToLiveBetter...');
    const quangpaoMeta = cloneShallow(QUANGPAO_URL, quangpaoDir);
    console.log('Cloning luonglb/song-dang-tien...');
    const luonglbMeta = cloneShallow(LUONGLB_URL, luonglbDir);

    const bookDir = path.join(quangpaoDir, 'book');
    const bookFiles = fs
      .readdirSync(bookDir)
      .filter((f) => /^\d+-.*\.md$/.test(f))
      .sort()
      .map((f) => path.join(bookDir, f));

    const chapterSlugMap = buildChapterSlugMap(bookFiles);
    const chapters = bookFiles.map((f) => parseChapterMarkdown(f, chapterSlugMap));

    // Map entryId -> entry for fast selfcheck resolution & stats
    const entryMap = new Map();
    let totalEntries = 0;
    const totalGrades = { A: 0, B: 0, C: 0 };
    let totalFree = 0;

    for (const ch of chapters) {
      totalEntries += ch.entriesCount;
      totalGrades.A += ch.gradeCounts.A;
      totalGrades.B += ch.gradeCounts.B;
      totalGrades.C += ch.gradeCounts.C;
      totalFree += ch.freeCount;
      for (const e of ch.entries) {
        entryMap.set(e.id, e);
      }
      const padded = String(ch.num).padStart(2, '0');
      fs.writeFileSync(path.join(CHAPTERS_DIR, `${padded}.json`), JSON.stringify(ch, null, 2));
    }

    fs.writeFileSync(path.join(DATA_DIR, 'chapters.json'), JSON.stringify(chapters, null, 2));

    // Parse 9 essays from luonglb/bai + 1 VN law essay from quangpao/docs/phap-luat-viet-nam.md
    const luonglbBaiDir = path.join(luonglbDir, 'bai');
    const luonglbEssayFiles = fs
      .readdirSync(luonglbBaiDir)
      .filter((f) => f.endsWith('.md'))
      .sort();

    const essays = luonglbEssayFiles.map((fn) => {
      const slug = fn.replace(/\.md$/, '');
      return parseEssayMarkdown(
        path.join(luonglbBaiDir, fn),
        slug,
        'luonglb/song-dang-tien',
        `bai/${fn}`,
        chapterSlugMap
      );
    });

    const vnLawPath = path.join(quangpaoDir, 'docs', 'phap-luat-viet-nam.md');
    if (fs.existsSync(vnLawPath)) {
      essays.unshift(
        parseEssayMarkdown(
          vnLawPath,
          'phap-luat-viet-nam',
          'quangpao/HowToLiveBetter',
          'docs/phap-luat-viet-nam.md',
          chapterSlugMap
        )
      );
    }

    fs.writeFileSync(path.join(DATA_DIR, 'essays.json'), JSON.stringify(essays, null, 2));

    // Selfcheck extraction
    const selfcheck = extractSelfCheck(path.join(quangpaoDir, 'selfcheck.html'), entryMap);
    fs.writeFileSync(path.join(DATA_DIR, 'selfcheck.json'), JSON.stringify(selfcheck, null, 2));

    // Meta info
    const meta = {
      syncedAt: new Date().toISOString(),
      sources: {
        upstream: {
          repo: 'eternity4719/HowToLiveBetter',
          url: 'https://github.com/eternity4719/HowToLiveBetter',
        },
        quangpao: {
          repo: 'quangpao/HowToLiveBetter',
          url: 'https://github.com/quangpao/HowToLiveBetter',
          sha: quangpaoMeta.sha,
          date: quangpaoMeta.date,
        },
        luonglb: {
          repo: 'luonglb/song-dang-tien',
          url: 'https://github.com/luonglb/song-dang-tien',
          sha: luonglbMeta.sha,
          date: luonglbMeta.date,
        },
      },
      counts: {
        chapters: chapters.length,
        entries: totalEntries,
        essays: essays.length,
        gradeA: totalGrades.A,
        gradeB: totalGrades.B,
        gradeC: totalGrades.C,
        freeEntries: totalFree,
        selfcheckQuestions: selfcheck.resolvedCount,
      },
    };
    fs.writeFileSync(path.join(DATA_DIR, 'meta.json'), JSON.stringify(meta, null, 2));

    // Build compact client-side search index with accent-stripped fields & ranking hints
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
      ...essays.map((es) => ({
        t: 'e',
        id: es.slug,
        title: es.title,
        sub: `Chuyên đề dài · ~${es.readingMinutes} phút đọc`,
        url: `/chuyen-de/${es.slug}`,
        tl: String(es.title || '').toLowerCase(),
        tn: normalizeVi(es.title),
        n: normalizeVi(`${es.title} ${es.headings.map((h) => h.text).join(' ')}`),
      })),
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

    // Validation assertions
    if (chapters.length !== 36) throw new Error(`Expected 36 chapters, got ${chapters.length}`);
    if (totalEntries < 750) throw new Error(`Expected >= 750 entries, got ${totalEntries}`);
    if (essays.length !== 10) throw new Error(`Expected 10 essays, got ${essays.length}`);
    if (selfcheck.unresolvedCount > 0) {
      throw new Error(`Found ${selfcheck.unresolvedCount} unresolved selfcheck entryIds`);
    }

    // Check for leftover .md links in parsed HTML
    let brokenMdLinks = 0;
    for (const ch of chapters) {
      for (const e of ch.entries) {
        const combined = `${e.plainHtml} ${e.costHtml} ${e.benefitHtml} ${e.vnLawHtml} ${e.noteHtml}`;
        if (/href="[^"]*\.md(#[^"]*)?"/.test(combined)) {
          brokenMdLinks += 1;
          console.warn('Leftover .md link in', ch.slug, e.id);
        }
      }
    }
    if (brokenMdLinks > 0) {
      throw new Error(`Found ${brokenMdLinks} entries with unrewritten .md links`);
    }

    console.log('SYNC OK:', JSON.stringify(meta.counts, null, 2));
  } finally {
    fs.rmSync(tmpBase, { recursive: true, force: true });
  }
}

main();

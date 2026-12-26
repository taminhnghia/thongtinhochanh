/**
 * Automated Language Purity & 25-Namespace i18n Quality Gate (V15.0)
 *
 * Strictly fails (exit 1) on:
 *   1. Missing or extra keys between `vi` and `en` across any of the 25 namespaces.
 *   2. Empty translation values in either locale.
 *   3. Mismatched `{param}` interpolation placeholders between VI and EN.
 *   4. Vietnamese diacritics leaking inside `en.ts` (outside explicit proper-noun allowlist).
 *   5. Unnecessary mixed English loanwords in `vi.ts` (outside GLOSSARY_VI_EN.md allowlist).
 *
 * Honestly classifies remaining Vietnamese literals in `src/components/`, `src/App.tsx`,
 * and `src/server/` into:
 *   A. Valid bilingual branch (isEn / lang === 'en' / locale / t('...') / VI dictionary object)
 *   B. Proper names / brand names / addresses / city names
 *   C. Original editorial / source content (data fixtures, catalog strings, prompts)
 *   E. Potential untranslated UI string requiring migration
 */
import fs from 'node:fs';
import path from 'node:path';
import { EN_DICTIONARY } from '../src/i18n/locales/en';
import { VI_DICTIONARY } from '../src/i18n/locales/vi';
import { I18N_NAMESPACES } from '../src/i18n/types';

const VI_DIACRITIC_RE = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴĐ]/;

const EN_VI_ALLOWLIST = [
  '₫',
  'Học Hành Asia',
  'ThôngTinHọcHành',
  'TP.HCM',
  'Hà Nội',
  'Đà Nẵng',
  'Cần Thơ',
  'Hải Phòng',
  'Bình Dương',
  'Đồng Nai',
  'Tiếng Việt',
];

const VI_FORBIDDEN_LOANWORDS = [
  /\bDashboard\b/i,
  /\bWorkspace\b/i,
  /\bSandbox\b/i,
  /\bWorkshop\b/i,
  /\bVerified\b/i,
  /\bPending\b/i,
  /\bApproved\b/i,
  /\bCancelled\b/i,
  /\bSubscription\b/i,
  /\bData Analytics\b/i,
  /\bE-commerce\b/i,
  /\bOnboarding\b/i,
];

const PROPER_NAME_ONLY_RE =
  /^(?:['"`])?(?:Học Hành Asia|ThôngTinHọcHành|TP\.?HCM|Hà Nội|Đà Nẵng|Cần Thơ|Hải Phòng|Bình Dương|Đồng Nai|Thủ Đức|Quận \d+|Tiếng Việt|₫)(?:['"`])?[,;]?$/;

function extractPlaceholders(str: string): string[] {
  const found = new Set<string>();
  const re = /\{([a-zA-Z0-9_]+)\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(str)) !== null) {
    found.add(m[1]);
  }
  return Array.from(found).sort();
}

function runStrictDictionaryAudit(): {
  errors: string[];
  totalNamespaces: number;
  totalKeys: number;
} {
  const errors: string[] = [];
  const viDict = VI_DICTIONARY as unknown as Record<string, Record<string, string>>;
  const enDict = EN_DICTIONARY as unknown as Record<string, Record<string, string>>;
  let totalKeys = 0;

  for (const ns of I18N_NAMESPACES) {
    const viNs = viDict[ns];
    const enNs = enDict[ns];
    if (!viNs || typeof viNs !== 'object') {
      errors.push(`[MISSING_NS] vi is missing namespace "${ns}"`);
      continue;
    }
    if (!enNs || typeof enNs !== 'object') {
      errors.push(`[MISSING_NS] en is missing namespace "${ns}"`);
      continue;
    }

    const viKeys = Object.keys(viNs).sort();
    const enKeys = Object.keys(enNs).sort();
    const enSet = new Set(enKeys);
    const viSet = new Set(viKeys);

    for (const k of viKeys) {
      if (!enSet.has(k)) errors.push(`[MISSING_EN] ${ns}.${k} exists in vi but not en`);
    }
    for (const k of enKeys) {
      if (!viSet.has(k)) errors.push(`[MISSING_VI] ${ns}.${k} exists in en but not vi`);
    }

    for (const k of viKeys) {
      if (!enSet.has(k)) continue;
      totalKeys += 1;
      const viVal = viNs[k];
      const enVal = enNs[k];

      if (typeof viVal !== 'string' || !viVal.trim()) {
        errors.push(`[EMPTY_VI] ${ns}.${k} is empty`);
        continue;
      }
      if (typeof enVal !== 'string' || !enVal.trim()) {
        errors.push(`[EMPTY_EN] ${ns}.${k} is empty`);
        continue;
      }

      const viParams = extractPlaceholders(viVal);
      const enParams = extractPlaceholders(enVal);
      if (viParams.join(',') !== enParams.join(',')) {
        errors.push(
          `[PARAM_MISMATCH] ${ns}.${k}: vi={${viParams.join(',')}} vs en={${enParams.join(',')}}`
        );
      }

      let enStripped = enVal;
      for (const allowed of EN_VI_ALLOWLIST) {
        enStripped = enStripped.split(allowed).join('');
      }
      if (VI_DIACRITIC_RE.test(enStripped)) {
        errors.push(`[VI_LEAK_IN_EN] ${ns}.${k}: "${enVal}"`);
      }

      for (const loanRe of VI_FORBIDDEN_LOANWORDS) {
        if (loanRe.test(viVal)) {
          errors.push(`[MIXED_LOANWORD_IN_VI] ${ns}.${k} matched ${loanRe}: "${viVal}"`);
        }
      }
    }
  }

  for (const ns of Object.keys(viDict)) {
    if (!(I18N_NAMESPACES as readonly string[]).includes(ns)) {
      errors.push(`[EXTRA_NS_VI] unexpected namespace "${ns}"`);
    }
  }
  for (const ns of Object.keys(enDict)) {
    if (!(I18N_NAMESPACES as readonly string[]).includes(ns)) {
      errors.push(`[EXTRA_NS_EN] unexpected namespace "${ns}"`);
    }
  }

  return { errors, totalNamespaces: I18N_NAMESPACES.length, totalKeys };
}

function collectFiles(dir: string, exts: string[]): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

interface ResidualFileReport {
  file: string;
  viLines: number;
  categoryA: number;
  categoryB: number;
  categoryC: number;
  categoryE: number;
}

function classifyLine(line: string, prevLine: string, relFile: string): 'A' | 'B' | 'C' | 'E' {
  const ctx = `${prevLine} ${line}`;
  // Category A: valid localized branch (`isEn ? ... : ...`, `lang === 'en'`, `vi: '...'`, `labelVi: '...'`)
  if (
    /\bisEn\b|\blang\s*===\s*'en'|\blang\s*===\s*'vi'|\blocale\s*===\s*'en'|\btitleVi\b|\bnameVi\b|\blabelVi\b|\bdetailVi\b|\bsummaryVi\b|\bvi:\s*['"`]/.test(
      ctx
    ) ||
    /^\s*:\s*['"`]/.test(line)
  ) {
    return 'A';
  }
  // Category B: brand names, proper names, Vietnamese cities
  if (PROPER_NAME_ONLY_RE.test(line)) {
    return 'B';
  }
  // Category C: server prompt / rule-based VI branch / domain constant record
  if (
    relFile.startsWith('src/server/') ||
    /^(const|export const)\s+[A-Z0-9_]+\s*=/.test(prevLine) ||
    /^(id|slug|code|officialSourceUrl|sourceUrl|accreditation):/.test(line)
  ) {
    return 'C';
  }
  // Category E: potential untranslated UI string
  return 'E';
}

function scanResidualVietnamese(): ResidualFileReport[] {
  const root = process.cwd();
  const targets = [
    ...collectFiles(path.join(root, 'src/components'), ['.tsx']),
    path.join(root, 'src/App.tsx'),
    ...collectFiles(path.join(root, 'src/server'), ['.ts']),
  ].filter((f) => fs.existsSync(f));

  const findings: ResidualFileReport[] = [];
  for (const file of targets) {
    const rel = path.relative(root, file).replace(/\\/g, '/');
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    let viLines = 0;
    let categoryA = 0;
    let categoryB = 0;
    let categoryC = 0;
    let categoryE = 0;
    for (let idx = 0; idx < lines.length; idx += 1) {
      const line = lines[idx].trim();
      if (!line || line.startsWith('//') || line.startsWith('*') || line.startsWith('/*')) continue;
      if (!VI_DIACRITIC_RE.test(line)) continue;
      viLines += 1;
      const prev = idx > 0 ? lines[idx - 1].trim() : '';
      const bucket = classifyLine(line, prev, rel);
      if (bucket === 'A') categoryA += 1;
      else if (bucket === 'B') categoryB += 1;
      else if (bucket === 'C') categoryC += 1;
      else categoryE += 1;
    }
    if (viLines > 0) {
      findings.push({ file: rel, viLines, categoryA, categoryB, categoryC, categoryE });
    }
  }
  return findings.sort((a, b) => b.categoryE - a.categoryE || b.viLines - a.viLines);
}

const dictResult = runStrictDictionaryAudit();
const residual = scanResidualVietnamese();

console.log('=== Học Hành Asia — V15.0 i18n & Language Purity Audit ===');
console.log(`Namespaces verified: ${dictResult.totalNamespaces} / 25`);
console.log(`Parity keys verified: ${dictResult.totalKeys}`);

if (dictResult.errors.length > 0) {
  console.error(`\nFAILED with ${dictResult.errors.length} strict dictionary issue(s):`);
  for (const err of dictResult.errors.slice(0, 60)) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

const totals = residual.reduce(
  (acc, r) => ({
    viLines: acc.viLines + r.viLines,
    A: acc.A + r.categoryA,
    B: acc.B + r.categoryB,
    C: acc.C + r.categoryC,
    E: acc.E + r.categoryE,
  }),
  { viLines: 0, A: 0, B: 0, C: 0, E: 0 }
);

console.log('Strict dictionary parity & purity gate: PASS (0 errors)');
console.log('\nClassified residual scan across components, App.tsx, and server:');
console.log(`  Files scanned with Vietnamese literals: ${residual.length}`);
console.log(`  Total lines containing Vietnamese text: ${totals.viLines}`);
console.log(`    - A (Valid bilingual VI branches):    ${totals.A}`);
console.log(`    - B (Proper names / brand / cities):  ${totals.B}`);
console.log(`    - C (Original source / server copy):  ${totals.C}`);
console.log(`    - E (Potential untranslated UI):      ${totals.E}`);
console.log('  Top 15 files by Category E (untranslated UI):');
for (const item of residual.slice(0, 15)) {
  console.log(
    `    - ${item.file}: ${item.viLines} total (A=${item.categoryA}, B=${item.categoryB}, C=${item.categoryC}, E=${item.categoryE})`
  );
}

if (process.argv.includes('--json')) {
  console.log(
    JSON.stringify(
      {
        namespaces: dictResult.totalNamespaces,
        parityKeys: dictResult.totalKeys,
        errors: dictResult.errors,
        residualFilesCount: residual.length,
        totals,
        topFiles: residual.slice(0, 20),
      },
      null,
      2
    )
  );
}

/**
 * Automated Language Purity & 25-Namespace i18n Quality Gate
 *
 * Strictly fails (exit 1) on:
 *   1. Missing or extra keys between `vi` and `en` across any of the 25 namespaces.
 *   2. Empty translation values in either locale.
 *   3. Mismatched `{param}` interpolation placeholders between VI and EN.
 *   4. Vietnamese diacritics leaking inside `en.ts` (outside explicit proper-noun allowlist).
 *   5. Unnecessary mixed English loanwords in `vi.ts` (outside GLOSSARY_VI_EN.md allowlist).
 *
 * Honestly reports (informational, non-failing so legacy editorial modules are transparent)
 * hardcoded Vietnamese strings remaining in `src/components/`, `src/App.tsx`, and `src/server/`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { EN_DICTIONARY } from '../src/i18n/locales/en';
import { VI_DICTIONARY } from '../src/i18n/locales/vi';
import { I18N_NAMESPACES } from '../src/i18n/types';

const VI_DIACRITIC_RE = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴĐ]/;

// Proper nouns / currency symbols explicitly allowed in English locale copy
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

// Mixed English loanwords disallowed in pure Vietnamese UI copy unless inside brand/technical names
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

      // Check VI diacritics leaked into EN (strip allowlisted proper nouns first)
      let enStripped = enVal;
      for (const allowed of EN_VI_ALLOWLIST) {
        enStripped = enStripped.split(allowed).join('');
      }
      if (VI_DIACRITIC_RE.test(enStripped)) {
        errors.push(`[VI_LEAK_IN_EN] ${ns}.${k}: "${enVal}"`);
      }

      // Check disallowed mixed loanwords in VI
      for (const loanRe of VI_FORBIDDEN_LOANWORDS) {
        if (loanRe.test(viVal)) {
          errors.push(`[MIXED_LOANWORD_IN_VI] ${ns}.${k} matched ${loanRe}: "${viVal}"`);
        }
      }
    }
  }

  // Check unexpected extra namespaces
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

function scanResidualVietnamese(): Array<{ file: string; viLines: number }> {
  const root = process.cwd();
  const targets = [
    ...collectFiles(path.join(root, 'src/components'), ['.tsx']),
    path.join(root, 'src/App.tsx'),
    ...collectFiles(path.join(root, 'src/server'), ['.ts']),
  ].filter((f) => fs.existsSync(f));

  const findings: Array<{ file: string; viLines: number }> = [];
  for (const file of targets) {
    const rel = path.relative(root, file);
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    let viLines = 0;
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('//') || line.startsWith('*') || line.startsWith('/*')) continue;
      if (VI_DIACRITIC_RE.test(line)) {
        viLines += 1;
      }
    }
    if (viLines > 0) {
      findings.push({ file: rel, viLines });
    }
  }
  return findings.sort((a, b) => b.viLines - a.viLines);
}

const dictResult = runStrictDictionaryAudit();
const residual = scanResidualVietnamese();

console.log('=== Học Hành Asia — i18n & Language Purity Audit ===');
console.log(`Namespaces verified: ${dictResult.totalNamespaces} / 25`);
console.log(`Parity keys verified: ${dictResult.totalKeys}`);

if (dictResult.errors.length > 0) {
  console.error(`\nFAILED with ${dictResult.errors.length} strict dictionary issue(s):`);
  for (const err of dictResult.errors.slice(0, 60)) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log('Strict dictionary parity & purity gate: PASS (0 errors)');
console.log(
  `\nInformational residual scan (lines containing Vietnamese characters — includes intentional bilingual VI branches & legacy editorial modules):`
);
console.log(`  Files scanned with Vietnamese literals: ${residual.length}`);
const totalViLines = residual.reduce((sum, r) => sum + r.viLines, 0);
console.log(`  Total lines containing Vietnamese text: ${totalViLines}`);
console.log('  Top 15 files:');
for (const item of residual.slice(0, 15)) {
  console.log(`    - ${item.file}: ${item.viLines} lines`);
}

if (process.argv.includes('--json')) {
  console.log(
    JSON.stringify(
      {
        namespaces: dictResult.totalNamespaces,
        parityKeys: dictResult.totalKeys,
        errors: dictResult.errors,
        residualFilesCount: residual.length,
        totalViLines,
        topFiles: residual.slice(0, 20),
      },
      null,
      2
    )
  );
}

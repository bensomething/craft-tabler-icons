#!/usr/bin/env node
/**
 * Updates the bundled Tabler Icons to a given release.
 *
 *   node scripts/update-tabler.mjs [version|latest] [--summary <file>] [--changelog]
 *   node scripts/update-tabler.mjs --check
 *
 * Replaces src/icons/{outline,filled}, the three monolithic webfonts and
 * LICENSE-tabler, rebuilds the picker search index (icons.json), verifies the
 * result, and records the version in .tabler-version.
 *
 * --changelog adds a draft "Unreleased" entry to CHANGELOG.md (skipped if
 * there already is one). Reword it before releasing.
 *
 * --check prints the bundled and latest versions.
 *
 * Any icon name that disappears is reported as a probable rename: map it in
 * Icon::RENAMED (src/models/Icon.php) so saved values keep resolving.
 *
 * Needs Node 18+ and npm/tar on the PATH. No dependencies.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const P = {
    version: path.join(ROOT, '.tabler-version'),
    icons: path.join(ROOT, 'src/icons'),
    fonts: path.join(ROOT, 'src/web/assets/picker/dist/fonts'),
    index: path.join(ROOT, 'src/web/assets/picker/dist/icons.json'),
    license: path.join(ROOT, 'LICENSE-tabler'),
    iconModel: path.join(ROOT, 'src/models/Icon.php'),
    changelog: path.join(ROOT, 'CHANGELOG.md'),
};
const FONTS = ['tabler-icons.woff2', 'tabler-icons-300.woff2', 'tabler-icons-filled.woff2'];
const VARIANTS = ['outline', 'filled'];

// ---------------------------------------------------------------------------

const args = process.argv.slice(2);
const flag = (name) => {
    const i = args.indexOf(name);
    if (i === -1) return undefined;
    const value = args[i + 1];
    args.splice(i, 2);
    return value;
};

const npm = (...a) => execFileSync('npm', a, { encoding: 'utf8' }).trim();
const currentVersion = () => (fs.existsSync(P.version) ? fs.readFileSync(P.version, 'utf8').trim() : null);
const latestVersion = () => npm('view', '@tabler/icons', 'version');

function fail(message) {
    console.error(`\n✗ ${message}`);
    process.exit(2);
}

if (args.includes('--check')) {
    const current = currentVersion();
    const latest = latestVersion();
    console.log(`bundled=${current ?? 'unknown'}\nlatest=${latest}`);
    process.exit(0);
}

const summaryFile = flag('--summary');
const writeChangelog = args.includes('--changelog');
if (writeChangelog) args.splice(args.indexOf('--changelog'), 1);
const requested = args[0] ?? 'latest';
const version = requested === 'latest' ? latestVersion() : requested.replace(/^v/, '');
const previous = currentVersion();

console.log(`Updating Tabler Icons ${previous ?? '(unknown)'} → ${version}`);

// --- Fetch packages --------------------------------------------------------

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tabler-update-'));
process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));

function fetchPackage(name) {
    const dest = path.join(tmp, name.replace(/[@/]/g, '_'));
    fs.mkdirSync(dest);
    const tarball = npm('pack', `${name}@${version}`, '--silent', '--pack-destination', dest).split('\n').pop();
    execFileSync('tar', ['xzf', path.join(dest, tarball), '-C', dest]);
    return path.join(dest, 'package');
}

const iconsPkg = fetchPackage('@tabler/icons');
const fontPkg = fetchPackage('@tabler/icons-webfont');

// --- Snapshot the current state for the summary -----------------------------

const listSvgs = (dir) =>
    fs.existsSync(dir)
        ? new Map(
              fs
                  .readdirSync(dir)
                  .filter((f) => f.endsWith('.svg'))
                  .map((f) => [f.slice(0, -4), fs.readFileSync(path.join(dir, f), 'utf8')]),
          )
        : new Map();

const before = Object.fromEntries(VARIANTS.map((v) => [v, listSvgs(path.join(P.icons, v))]));
const oldIndex = fs.existsSync(P.index) ? JSON.parse(fs.readFileSync(P.index, 'utf8')) : [];
const oldByName = new Map(oldIndex.map((e) => [e.n, e]));

// --- Copy files -------------------------------------------------------------

for (const v of VARIANTS) {
    const src = path.join(iconsPkg, 'icons', v);
    if (!fs.existsSync(src)) fail(`Package has no icons/${v} directory`);
    const dest = path.join(P.icons, v);
    fs.rmSync(dest, { recursive: true, force: true });
    fs.mkdirSync(dest, { recursive: true });
    for (const f of fs.readdirSync(src).filter((f) => f.endsWith('.svg'))) {
        fs.copyFileSync(path.join(src, f), path.join(dest, f));
    }
}

for (const f of FONTS) {
    const src = path.join(fontPkg, 'dist/fonts', f);
    if (!fs.existsSync(src)) fail(`Webfont package has no dist/fonts/${f}`);
    fs.copyFileSync(src, path.join(P.fonts, f));
}

fs.copyFileSync(path.join(iconsPkg, 'LICENSE'), P.license);

// --- Build the picker search index ------------------------------------------
//
// Entry: {n, t, c, o?, f?}, sorted by name, compact JSON, no trailing newline.
// t = upstream tags as strings (null → "null", numbers stringified), minus any
// tag equal to the name and any duplicate, then the lowercased category is
// appended only if it isn't already a substring of the joined tags.

function buildEntry(icon) {
    const seen = new Set();
    const tags = [];
    for (const raw of icon.tags ?? []) {
        const tag = raw === null ? 'null' : String(raw);
        if (tag === icon.name || seen.has(tag)) continue;
        seen.add(tag);
        tags.push(tag);
    }
    let t = tags.join(' ');
    const category = (icon.category ?? '').toLowerCase();
    if (!t.includes(category)) t = t ? `${t} ${category}` : category;

    const entry = { n: icon.name, t, c: icon.category ?? '' };
    if (icon.styles?.outline?.unicode) entry.o = icon.styles.outline.unicode;
    if (icon.styles?.filled?.unicode) entry.f = icon.styles.filled.unicode;
    return entry;
}

const upstream = JSON.parse(fs.readFileSync(path.join(iconsPkg, 'icons.json'), 'utf8'));
const index = Object.values(upstream)
    .map(buildEntry)
    .sort((a, b) => (a.n < b.n ? -1 : a.n > b.n ? 1 : 0));
fs.writeFileSync(P.index, JSON.stringify(index));

// --- Verify -----------------------------------------------------------------

function cssCodepoints(file) {
    const css = fs.readFileSync(file, 'utf8');
    const map = new Map();
    for (const [, selectors, cp] of css.matchAll(/([^{}]+)\{\s*content:\s*"\\([0-9a-fA-F]+)";?\s*\}/g)) {
        for (const sel of selectors.split(',')) {
            const m = sel.trim().match(/^\.ti-([a-z0-9-]+)(?::before)?$/);
            if (m) map.set(m[1], cp.toLowerCase());
        }
    }
    return map;
}

const outlineCss = cssCodepoints(path.join(fontPkg, 'dist/tabler-icons.css'));
const filledCss = cssCodepoints(path.join(fontPkg, 'dist/tabler-icons-filled.css'));
const after = Object.fromEntries(VARIANTS.map((v) => [v, listSvgs(path.join(P.icons, v))]));
const problems = [];

for (const e of index) {
    if (e.o) {
        if (!after.outline.has(e.n)) problems.push(`${e.n}: has outline codepoint but no outline SVG`);
        if (outlineCss.get(e.n) !== e.o) problems.push(`${e.n}: outline codepoint ${e.o} ≠ webfont ${outlineCss.get(e.n)}`);
    }
    if (e.f) {
        if (!after.filled.has(e.n)) problems.push(`${e.n}: has filled codepoint but no filled SVG`);
        if (filledCss.get(e.n) !== e.f) problems.push(`${e.n}: filled codepoint ${e.f} ≠ webfont ${filledCss.get(e.n)}`);
    }
}
const indexed = new Set(index.map((e) => e.n));
for (const v of VARIANTS) {
    for (const n of after[v].keys()) {
        if (!indexed.has(n)) problems.push(`${n}: ${v} SVG not in the search index`);
    }
}
if (problems.length) {
    fail(`Verification failed (${problems.length}):\n  ${problems.slice(0, 50).join('\n  ')}`);
}

fs.writeFileSync(P.version, `${version}\n`);

// --- Summarise --------------------------------------------------------------

const renamedKeys = new Set(
    [...fs.readFileSync(P.iconModel, 'utf8').matchAll(/^\s*'([a-z0-9-]+)'\s*=>/gm)].map((m) => m[1]),
);

const diff = {};
for (const v of VARIANTS) {
    const b = before[v];
    const a = after[v];
    diff[v] = {
        added: [...a.keys()].filter((n) => !b.has(n)).sort(),
        removed: [...b.keys()].filter((n) => !a.has(n)).sort(),
        redrawn: [...a.keys()].filter((n) => b.has(n) && b.get(n) !== a.get(n)).sort(),
    };
}
const recategorised = index
    .filter((e) => oldByName.has(e.n) && oldByName.get(e.n).c !== e.c)
    .map((e) => `${e.n} (${oldByName.get(e.n).c} → ${e.c})`);
const retagged = index.filter((e) => oldByName.has(e.n) && oldByName.get(e.n).t !== e.t).map((e) => e.n);
const unmappedRemovals = diff.outline.removed.filter((n) => !renamedKeys.has(n));

// Every stable Tabler release after the bundled one, up to the target, so a
// batched update links each release's notes.
const semver = (v) => v.split('.').map(Number);
const compare = (a, b) => {
    const [x, y] = [semver(a), semver(b)];
    for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
    return 0;
};
const releases = previous
    ? JSON.parse(npm('view', '@tabler/icons', 'versions', '--json'))
          .filter((v) => /^\d+\.\d+\.\d+$/.test(v) && compare(v, previous) > 0 && compare(v, version) <= 0)
          .sort(compare)
    : [];
if (!releases.includes(version)) releases.push(version);
const notesUrl = (v) => `https://github.com/tabler/tabler-icons/releases/tag/v${v}`;

const list = (items) => (items.length ? items.map((i) => `\`${i}\``).join(', ') : '_none_');
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const lines = [
    `## Tabler Icons ${previous ?? '?'} → ${version}`,
    '',
    `Release notes: ${releases.map((v) => `[${v}](${notesUrl(v)})`).join(', ')}`,
    '',
    `| | Outline | Filled |`,
    `|---|---|---|`,
    `| Added | ${diff.outline.added.length} | ${diff.filled.added.length} |`,
    `| Removed | ${diff.outline.removed.length} | ${diff.filled.removed.length} |`,
    `| Redrawn | ${diff.outline.redrawn.length} | ${diff.filled.redrawn.length} |`,
    '',
    `Recategorised: ${recategorised.length}. Tags changed: ${retagged.length}.`,
    '',
];
if (unmappedRemovals.length) {
    lines.push(
        '> [!WARNING]',
        `> ${plural(unmappedRemovals.length, 'outline icon')} removed and not yet in \`Icon::RENAMED\`. These are usually renames: map each old name to its replacement in \`src/models/Icon.php\` before merging.`,
        '>',
        `> ${list(unmappedRemovals)}`,
        '',
    );
}
lines.push(
    '<details><summary>Details</summary>',
    '',
    `**Added (outline):** ${list(diff.outline.added)}`,
    '',
    `**Added (filled):** ${list(diff.filled.added)}`,
    '',
    `**Removed (outline):** ${list(diff.outline.removed)}`,
    '',
    `**Removed (filled):** ${list(diff.filled.removed)}`,
    '',
    `**Redrawn (outline):** ${list(diff.outline.redrawn)}`,
    '',
    `**Redrawn (filled):** ${list(diff.filled.redrawn)}`,
    '',
    `**Recategorised:** ${recategorised.length ? recategorised.join(', ') : '_none_'}`,
    '',
    '</details>',
    '',
);
const summary = lines.join('\n');

console.log(`\n✓ Verified ${index.length} index entries against SVGs and webfont CSS\n`);
console.log(summary);
if (summaryFile) fs.writeFileSync(summaryFile, summary);

// --- Draft changelog entry --------------------------------------------------

if (writeChangelog) {
    const changelog = fs.readFileSync(P.changelog, 'utf8');
    if (/^## Unreleased/m.test(changelog)) {
        console.warn('CHANGELOG.md already has an Unreleased section; not adding an entry.');
    } else {
        const parts = [];
        if (diff.outline.added.length) parts.push(plural(diff.outline.added.length, 'icon'));
        if (diff.filled.added.length) parts.push(`filled variants of ${plural(diff.filled.added.length, 'icon')}`);
        const what = parts.length ? `, adding ${parts.join(' and ')}` : '';
        const entry = [
            '## Unreleased',
            '',
            '### Changed',
            '',
            releases.length === 1
                ? `- Updated to [Tabler Icons ${version}](${notesUrl(version)})${what}.`
                : `- Updated to Tabler Icons ${version}, covering ${releases
                      .map((v) => `[${v}](${notesUrl(v)})`)
                      .join(', ')
                      .replace(/, ([^,]*)$/, ' and $1')}${what}.`,
            '',
            '',
        ].join('\n');
        fs.writeFileSync(P.changelog, changelog.replace(/^(# Changelog\n\n)/, `$1${entry}`));
    }
}

#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const ts = require(require.resolve('typescript', { paths: [process.cwd(), path.resolve(__dirname, '../../..')] }));
const root = path.resolve(__dirname, '..');
const sourceRoot = path.join(root, 'src');
const locales = ['fa', 'en', 'ar', 'zh'];
const errors = [];
const warnings = [];
const report = (list, file, message) => list.push(path.relative(root, file).replaceAll('\\', '/') + ': ' + message);

function nameOf(node) {
  return ts.isIdentifier(node) || ts.isStringLiteral(node) || ts.isNumericLiteral(node) ? node.text : undefined;
}
function properties(node) {
  if (!node || !ts.isObjectLiteralExpression(node)) return null;
  const result = new Map();
  for (const item of node.properties) if (ts.isPropertyAssignment(item)) {
    const name = nameOf(item.name);
    if (name !== undefined) result.set(name, item.initializer);
  }
  return result;
}
function unwrap(node) {
  while (node && (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node))) node = node.expression;
  return node;
}
function localeObjects(file) {
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const found = new Map();
  for (const statement of source.statements) if (ts.isVariableStatement(statement)) {
    for (const item of statement.declarationList.declarations) {
      if (ts.isIdentifier(item.name) && locales.includes(item.name.text)) found.set(item.name.text, unwrap(item.initializer));
    }
  }
  return found;
}
function compare(file, referenceNode, localeNode, label) {
  const reference = properties(unwrap(referenceNode));
  const current = properties(unwrap(localeNode));

  if (!reference || !current) {
    report(errors, file, label + ': expected a static dictionary object');
    return;
  }

  for (const [key, refValue] of reference) {
    const currentValue = current.get(key);

    if (currentValue === undefined) {
      report(errors, file, label + ': missing key "' + key + '"');
      continue;
    }

    if (ts.isObjectLiteralExpression(unwrap(refValue))) {
      compare(file, refValue, currentValue, label + '.' + key);
      continue;
    }

    const sourceValue = unwrap(refValue);
    const translatedValue = unwrap(currentValue);

    if (
      !sourceValue ||
      !(ts.isStringLiteral(sourceValue) || ts.isNoSubstitutionTemplateLiteral(sourceValue)) ||
      !sourceValue.text.trim()
    ) {
      report(errors, file, label + '.' + key + ': Persian source value must be a non-empty string');
    }

    if (
      !translatedValue ||
      !(ts.isStringLiteral(translatedValue) || ts.isNoSubstitutionTemplateLiteral(translatedValue)) ||
      !translatedValue.text.trim()
    ) {
      report(errors, file, label + '.' + key + ': translation must be a non-empty string');
    }
  }

  for (const key of current.keys()) {
    if (!reference.has(key)) {
      report(errors, file, label + ': extra key "' + key + '" (not in fa)');
    }
  }
}
function walk(dir, callback) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) { if (!['node_modules', '.next', 'dist', 'build'].includes(entry.name)) walk(file, callback); }
    else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) callback(file);
  }
}

const messagesFile = path.join(sourceRoot, 'i18n/messages.ts');
const dictionaries = localeObjects(messagesFile);
const fa = dictionaries.get('fa');
if (!fa) report(errors, messagesFile, 'Persian (fa) source dictionary not found');
else for (const locale of locales.filter((value) => value !== 'fa')) {
  const dictionary = dictionaries.get(locale);
  if (!dictionary) report(errors, messagesFile, 'locale object "' + locale + '" not found');
  else compare(messagesFile, fa, dictionary, locale);
}

const references = new Map();
const dynamicSections = new Set();
const textAttrs = new Set(['alt','placeholder','title','aria-label','aria-description','aria-valuetext']);
walk(sourceRoot, (file) => {
  const relative = path.relative(sourceRoot, file).replaceAll('\\', '/');
  if (relative.startsWith('i18n/messages.') || relative.includes('translation-data')) return;
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  function visit(node) {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && ['t','translate'].includes(node.expression.text)) {
      const [sectionArg, keyArg] = node.arguments;
      if (sectionArg && ts.isStringLiteralLike(sectionArg)) {
        const section = sectionArg.text;
        if (keyArg && ts.isStringLiteralLike(keyArg)) {
          if (!references.has(section)) references.set(section, new Set());
          references.get(section).add(keyArg.text);
        } else if (keyArg) dynamicSections.add(section);
      }
    }
    if (ts.isJsxText(node)) {
      const value = node.text.replace(/\s+/g, ' ').trim();
      if (value && /[\p{L}\p{N}]/u.test(value)) report(warnings, file, 'visible JSX text should use a translation key: "' + value.slice(0, 60) + '"');
    }
    if (ts.isJsxAttribute(node) && node.initializer && textAttrs.has(node.name.getText(source))) {
      const init = node.initializer;
      if (ts.isStringLiteralLike(init) && /[\p{L}\p{N}]/u.test(init.text) && !['true','false','ltr','rtl','button','submit','email','tel','password','search','application'].includes(init.text)) {
        report(warnings, file, 'textual JSX attribute "' + node.name.getText(source) + '" contains hardcoded text "' + init.text.slice(0, 60) + '"');
      }
    }
    if (ts.isJsxAttribute(node) && node.name.getText(source) === 'className' && node.initializer) {
      const value = node.initializer.getText(source);
      const physicalUtilities = [...value.matchAll(/(?:text-(?:left|right)|(?:ml|mr|pl|pr|left|right)-[\w/.[\]%-]+)/g)].map((match) => match[0]);
      if (physicalUtilities.length) {
        report(warnings, file, 'physical left/right utilities found: "' + [...new Set(physicalUtilities)].join(', ') + '"');
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
});

walk(path.join(sourceRoot, 'lib'), (file) => {
  if (!file.includes('translation-data')) return;
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  for (const statement of source.statements) if (ts.isVariableStatement(statement)) {
    for (const declaration of statement.declarationList.declarations) {
      if (!ts.isIdentifier(declaration.name) || !declaration.name.text.startsWith('CONSTELLATION_')) continue;
      for (const [id, entry] of properties(unwrap(declaration.initializer)) || []) {
        const translations = properties(unwrap(entry));
        for (const locale of ['en', 'ar', 'zh']) {
          const value = translations && translations.get(locale);
          if (!value || !(ts.isStringLiteral(value) || ts.isNoSubstitutionTemplateLiteral(value)) || !value.text.trim()) {
            report(errors, file, declaration.name.text + '[' + id + ']: missing non-empty "' + locale + '" translation');
          }
        }
        for (const locale of translations?.keys() || []) if (!locales.includes(locale)) report(errors, file, declaration.name.text + '[' + id + ']: unsupported locale key "' + locale + '"');
      }
    }
  }
});

for (const [section, node] of properties(fa) || []) {
  if (dynamicSections.has(section)) continue;
  const used = references.get(section) || new Set();
  for (const key of (properties(node) || new Map()).keys()) if (!used.has(key)) report(warnings, messagesFile, 'possibly unused key: fa.' + section + '.' + key);
}
const warningBaselineFile = path.join(__dirname, 'i18n-warning-baseline.json');
const updateWarningBaseline = process.argv.includes('--update-warning-baseline');
const pruneWarningBaseline = process.argv.includes('--prune-warning-baseline');

if (updateWarningBaseline && pruneWarningBaseline) {
  report(errors, warningBaselineFile, 'choose either --update-warning-baseline or --prune-warning-baseline, not both');
} else if (updateWarningBaseline) {
  if (errors.length === 0) {
    fs.writeFileSync(
      warningBaselineFile,
      JSON.stringify([...new Set(warnings)].sort(), null, 2) + '\n',
      'utf8'
    );
    console.log('i18n warning baseline updated: ' + new Set(warnings).size + ' existing warning signature(s)');
  } else {
    report(errors, warningBaselineFile, 'cannot update warning baseline while i18n errors exist');
  }
} else if (!fs.existsSync(warningBaselineFile)) {
  report(errors, warningBaselineFile, 'warning baseline is missing; run npm run update:i18n-baseline once and review the generated file');
} else {
  try {
    const baseline = JSON.parse(fs.readFileSync(warningBaselineFile, 'utf8'));
    if (!Array.isArray(baseline) || baseline.some((item) => typeof item !== 'string')) {
      throw new Error('expected a JSON array of warning signatures');
    }

    const knownWarnings = new Set(baseline);
    const currentWarnings = new Set(warnings);
    const newWarnings = [...currentWarnings].filter((warning) => !knownWarnings.has(warning));

    for (const warning of newWarnings) {
      report(errors, warningBaselineFile, 'new localization warning: ' + warning);
    }

    if (pruneWarningBaseline && errors.length === 0) {
      const retainedWarnings = [...knownWarnings].filter((warning) => currentWarnings.has(warning)).sort();
      const removedCount = knownWarnings.size - retainedWarnings.length;
      fs.writeFileSync(warningBaselineFile, JSON.stringify(retainedWarnings, null, 2) + '\n', 'utf8');
      console.log(
        'i18n warning baseline pruned: ' + removedCount +
        ' stale signature(s) removed; ' + retainedWarnings.length + ' existing warning signature(s) retained'
      );
    }
  } catch (error) {
    report(errors, warningBaselineFile, 'invalid warning baseline: ' + error.message);
  }
}

for (const item of errors) console.error('ERROR ' + item);
for (const item of warnings) console.warn('WARN  ' + item);
console.log('i18n check: ' + errors.length + ' error(s), ' + warnings.length + ' warning(s)');
if (errors.length) process.exitCode = 1;
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { expect, it, vi } from 'vitest';
import { en } from '../src/i18n/locales/en';
import { pseudoDictionary, pseudoMessage, pseudoT } from './helpers/pseudolocale';

function files(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name).replaceAll('\\', '/');
    return entry.isDirectory() ? files(path) : path.endsWith('.ts') ? [path] : [];
  });
}

it('keeps literal UI text out of host sinks and checks translation keys against English', () => {
  const violations: string[] = [];
  const methods = new Set([
    'setText',
    'setName',
    'setDesc',
    'setTitle',
    'setTooltip',
    'setButtonText',
    'setPlaceholder',
    'appendText',
    'confirm',
  ]);
  const properties = new Set(['text', 'title', 'label', 'hint', 'placeholder', 'aria-label']);
  const inspect = (node: ts.Node, file: string): void => {
    if (ts.isStringLiteralLike(node) && node.text.trim())
      violations.push(`${file}: ${node.getText()}`);
    else if (ts.isTemplateExpression(node)) {
      if (
        [node.head.text, ...node.templateSpans.map((span) => span.literal.text)].some((text) =>
          /[a-z]/i.test(text),
        )
      )
        violations.push(`${file}: ${node.getText()}`);
    } else if (ts.isConditionalExpression(node)) {
      inspect(node.whenTrue, file);
      inspect(node.whenFalse, file);
    }
  };
  for (const file of files('src').filter((file) => !file.startsWith('src/i18n/'))) {
    const source = ts.createSourceFile(
      file,
      readFileSync(file, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
    );
    const visit = (node: ts.Node): void => {
      if (ts.isCallExpression(node)) {
        if (
          node.expression.getText(source) === 't' &&
          node.arguments[0] &&
          ts.isStringLiteral(node.arguments[0])
        )
          expect(
            Object.hasOwn(en, node.arguments[0].text),
            `${file}: ${node.arguments[0].text}`,
          ).toBe(true);
        if (
          ts.isPropertyAccessExpression(node.expression) &&
          methods.has(node.expression.name.text) &&
          node.arguments[0]
        )
          inspect(node.arguments[0], file);
      }
      if (
        ts.isNewExpression(node) &&
        ['Notice', 'Error'].includes(node.expression.getText(source)) &&
        node.arguments?.[0]
      )
        inspect(node.arguments[0], file);
      if (
        ts.isPropertyAssignment(node) &&
        properties.has(node.name.getText(source).replaceAll(/['"]/g, ''))
      )
        inspect(node.initializer, file);
      if (
        ts.isBinaryExpression(node) &&
        node.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
        ts.isPropertyAccessExpression(node.left) &&
        ['textContent', 'title'].includes(node.left.name.text)
      )
        inspect(node.right, file);
      if (
        ts.isCallExpression(node) &&
        ts.isPropertyAccessExpression(node.expression) &&
        node.expression.name.text === 'setAttribute' &&
        node.arguments[0] &&
        ts.isStringLiteral(node.arguments[0]) &&
        ['aria-label', 'title', 'placeholder'].includes(node.arguments[0].text) &&
        node.arguments[1]
      )
        inspect(node.arguments[1], file);
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  expect(violations).toEqual([]);
});

it('pseudolocalizes the entire dictionary with Unicode and expansion, preserving every interpolation token', () => {
  for (const [key, message] of Object.entries(en)) {
    const forms = typeof message === 'string' ? [message] : Object.values(message);
    const translated = pseudoDictionary[key as keyof typeof en];
    expect(translated).toBeDefined();
    for (const form of forms) {
      const expanded = pseudoMessage(form);
      expect(expanded.match(/\{\w+\}/g)).toEqual(form.match(/\{\w+\}/g));
      const parameters = Object.fromEntries(
        (form.match(/\{\w+\}/g) ?? []).map((slot) => [
          slot.slice(1, -1),
          slot === '{count}' ? 2 : '日本語 🌍',
        ]),
      );
      expect(Reflect.apply(pseudoT, null, [key, parameters])).toContain('⟦');
      const length = Array.from(form.replace(/\{\w+\}/g, '')).length;
      expect(Array.from(expanded.replace(/\{\w+\}/g, '')).length).toBeGreaterThanOrEqual(
        length * 1.4,
      );
    }
  }
});

it('does not bundle the test locale into production', () => {
  for (const file of files('src'))
    expect(readFileSync(file, 'utf8')).not.toMatch(/pseudolocale|en-XA|⟦/);
});

it('resolves shared option labels after locale initialization rather than at module import', async () => {
  const { SPEAKER_STYLES } = await import('../src/views/speaker-appearance');
  const { MARKERS, ENCLOSURES } = await import('../src/views/timestamp-appearance');
  const i18n = await import('../src/i18n');
  const translation = vi.spyOn(i18n, 't').mockImplementation(pseudoT);
  try {
    expect(SPEAKER_STYLES.minimal).toBe(pseudoT('speakerAppearance.minimal'));
    expect(MARKERS.timer).toBe(pseudoT('timestampAppearance.timer'));
    expect(ENCLOSURES.none).toBe(pseudoT('timestampAppearance.none'));
  } finally {
    translation.mockRestore();
  }
});

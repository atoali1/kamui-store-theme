// @vitest-environment node
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import * as sass from 'sass';
import postcss, { type Root } from 'postcss';
import tailwindcss from 'tailwindcss';

const themeRoot = fileURLToPath(new URL('../../', import.meta.url));
const tailwindConfig = createRequire(import.meta.url)(`${themeRoot}tailwind.config.cjs`);

async function compile(file: string): Promise<Root> {
  const { css } = sass.compile(`${themeRoot}app/styles/${file}`);
  const result = await postcss([
    tailwindcss({ ...tailwindConfig, content: [{ raw: '' }] }),
  ]).process(css, { from: undefined });
  return result.root;
}

function declsOf(root: Root, selector: string, prop: string): string[] {
  const values: string[] = [];
  root.walkRules((rule) => {
    if (rule.selectors.includes(selector)) rule.walkDecls(prop, (d) => void values.push(d.value));
  });
  return values;
}

describe('page footer on phones', () => {
  it('shows, with its colour running on behind the floating bar', async () => {
    const root = await compile('06-kamui/footer.scss');

    for (const part of ['', '__inner', '__bottom']) {
      expect(declsOf(root, `.store-footer${part}`, 'display')).not.toContain('none');
    }
    expect(declsOf(root, '.store-footer::after', 'box-shadow').join()).toContain('var(--kf-end)');
  });

  it('leaves the account sheet to its own styles', async () => {
    const root = await compile('04-components/mobile-account-sheet.scss');
    root.walkRules((rule) => expect(rule.selector).not.toContain('store-footer'));
  });
});

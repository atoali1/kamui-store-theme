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
  const { css } = sass.compile(`${themeRoot}app/styles/04-components/${file}`);
  const result = await postcss([
    tailwindcss({ ...tailwindConfig, content: [{ raw: '' }] }),
  ]).process(css, { from: undefined });
  return result.root;
}

function declarations(root: Root, selector: string): Record<string, string> {
  const decls: Record<string, string> = {};
  root.walkRules((rule) => {
    if (rule.selectors.includes(selector)) {
      rule.walkDecls((decl) => {
        decls[decl.prop] = decl.value;
      });
    }
  });
  return decls;
}

describe('footer_is_dark (.store-footer--dark)', () => {
  it("has a dark palette that the merchant's colours win over", async () => {
    const root = await compile('../06-kamui/footer.scss');

    for (const [selector, theme] of [
      ['.store-footer--dark', 'light'],
      ["html[data-kamui-theme=dark] .store-footer", 'dark'],
    ]) {
      const palette = declarations(root, selector);
      expect(palette['--kf-end']).toMatch(new RegExp(`^var\\(--kamui-footer-bg-${theme}, #1`));
      expect(palette['--kf-text']).toContain(`var(--kamui-footer-text-${theme}, #`);
      expect(palette['--kf-accent']).toContain('var(--kamui-footer-accent, #');
    }
  });
});

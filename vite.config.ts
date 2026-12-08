import { cloudflare } from "@cloudflare/vite-plugin";
import vue from "@vitejs/plugin-vue";
import { configDefaults, defineConfig, lazyPlugins } from "vite-plus";

// https://vite.dev/config/
export default defineConfig({
  staged: {
    "*": "vp check --fix",
  },
  fmt: {
    ignorePatterns: [".claude/**", "docs/design/**", "worker-configuration.d.ts", "demo/**"],
  },
  lint: {
    ignorePatterns: [".claude/**", "docs/design/**", "worker-configuration.d.ts", "demo/**"],
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true },
  },
  test: {
    // Agent worktrees under .claude/ are other checkouts of this repo, not this one's tests.
    exclude: [...configDefaults.exclude, ".claude/**"],
    // Tests stub CSS out by default. Tests read src/ styles as text: tokens.test.ts the
    // theme tokens, diagrams.test.ts the diagram text sizes, Disclosure.test.ts the 44px
    // target, and standards.test.ts every file for CODING_STANDARDS.md's mechanical rules.
    css: { include: [/src\/.*\.css/] },
  },
  plugins: lazyPlugins(() => [vue(), cloudflare()]),
});

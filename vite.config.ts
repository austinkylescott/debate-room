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
    // Tests stub CSS out by default; tokens.test.ts reads the theme tokens as text, and
    // components/diagrams.test.ts reads the component styles for diagram text sizes, and
    // Disclosure.test.ts reads the button and disclosure rules for the 44px target.
    css: {
      include: [
        /src\/styles\/tokens\.css/,
        /src\/styles\/components\/(button|disclosure)\.css/,
        /src\/styles\/components\/[\w-]+\.css/,
      ],
    },
  },
  plugins: lazyPlugins(() => [vue(), cloudflare()]),
});

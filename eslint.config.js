import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

// Recommended rules only, no formatting rules. If one line needs an exception,
// disable the rule on that line and say why.
export default tseslint.config(
  { ignores: ["dist/", "dist-mobile/", "src-tauri/"] },
  js.configs.recommended,
  tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  {
    files: ["scripts/**/*.mjs"],
    languageOptions: { globals: { console: "readonly", process: "readonly", URL: "readonly" } },
  },
);

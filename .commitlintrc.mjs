/** @type {import('@commitlint/types').UserConfig} */
export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "references-empty": [2, "never"],
  },
  ignores: [
    (message) =>
      /^Signed-off-by: dependabot\[bot\] <support@github\.com>$/m.test(message),
    (message) =>
      /^Signed-off-by: renovate\[bot\] <29139614\+renovate\[bot\]@users\.noreply\.github\.com>$/m.test(
        message,
      ),
    (message) =>
      /^Signed-off-by: skriptfabrik-renovate\[bot\] <353245166\+skriptfabrik-renovate\[bot\]@users\.noreply\.github\.com>$/m.test(
        message,
      ),
  ],
  parserPreset: {
    parserOpts: {
      issuePrefixes: ["#"],
    },
  },
};

# Vite+ Issue #4068 Reproduction

`vp migrate` deletes `.prettierrc` and the `prettier` dependency, but keeps `eslint-plugin-prettier` and the `prettier/prettier` rule. Thus `vp lint` checks the code against the default style of Prettier, not the style of the project.

Issue: [voidzero-dev/vite-plus#4068](https://github.com/voidzero-dev/vite-plus/issues/4068)

## Summary

Tested on macOS (arm64) with Node.js 26.15.1 and pnpm 12.30.1 for the migration.

| Result after `vp migrate`                          | 1.11.0 | 1.11.1 | `09d3728bb` (before #4012) | `0b706ea78` (#4012) |
| -------------------------------------------------- | ------ | ------ | -------------------------- | ------------------- |
| `.prettierrc` and `prettier` removed               | yes    | yes    | yes                        | yes                 |
| `eslint-plugin-prettier` still in `package.json`   | yes    | yes    | yes                        | no                  |
| `eslint-plugin-prettier` still in `lint.jsPlugins` | yes    | yes    | yes                        | no                  |
| `prettier/prettier` still in `lint.rules`          | yes    | yes    | yes                        | no                  |
| `prettier/prettier` errors from `vp lint src`      | 4      | 4      | 4                          | 0                   |

Before the migration, `eslint src` reports 0 problems.

## Fix

[voidzero-dev/vite-plus#4012](https://github.com/voidzero-dev/vite-plus/pull/4012) fixes this issue. Version 1.11.1 does not contain it.

- [`09d3728bb`](https://github.com/voidzero-dev/vite-plus/commit/09d3728bb) is the parent commit of [`0b706ea78`](https://github.com/voidzero-dev/vite-plus/commit/0b706ea78), the commit of #4012. The issue occurs with the first commit and does not occur with the second.
- #4012 does not change Rust code or dependencies. Both builds used the same native binding, so only the TypeScript code was different.
- When `vp migrate` converts ESLint and Prettier, `removePrettierLintRule` in `packages/cli/src/migration/migrator/prettier.ts` removes the rule and the plugin.

## Run the reproduction

You need Node.js and pnpm.

```sh
./reproduce.sh 1.11.1
./reproduce.sh 1.11.0
./reproduce.sh local path/to/vite-plus
```

The `local` target needs a checkout with a completed build (`packages/cli/dist`, `packages/core/dist`, and the native binding). It serves the build through `packages/tools/src/local-npm-registry.ts` of that checkout. To compare two commits, check out and build each commit, then run the `local` target for each build.

The script copies `fixture/` to `/tmp/repro-vite-plus-4068/<target>`, runs ESLint, runs `vp migrate`, and then runs `check.mjs`. Look at the migrated project in that directory. Before you run the same target again, move its directory to the trash.

The script returns these exit codes:

- `0`: Reproduced.
- `2`: Not reproduced. The migration removed the Prettier ESLint integration.
- `1`: Another failure occurred.

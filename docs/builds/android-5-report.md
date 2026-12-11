# Android build 5 (versionCode 5)

Built from main at 0679aed77a37167a4afd6212c0385e9bd239e2e8 (audit fixes PR 7 plus PR 8). Run 48807155633: build, device and release jobs succeeded. Run 48802680035 (a1feaa1) failed its own bundle check on two permissions and produced no release.

Bundle germinote-1.0.0-5.aab: 77,556,918 bytes, sha256 a1d33fcf110b2c6db5bee97c02e09b3eb1020eecf13c1dde9d618d59d6478cfa. Facts read from the bundle are in android-5-verify.txt.

Run in this session: 95 unit and screen render tests (vitest, 9 files) and the TypeScript check, all passing; a scan of all 42,249 ZIP codes through the real season code; the bundle check; the emulator gate in CI. Not run: any physical phone, any store console, notification delivery after reboot.

FREE_BATCHES is 6 and is not ruled by Phil. One constant, src/core/plan.ts.

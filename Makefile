.PHONY: install dev server test ci ci-full mutation act hooks test-build bump-minor bump-patch

install: ; npm install && git config core.hooksPath .githooks
dev: ; npm run dev
server: ; npm run dev:server
test: ; npx vitest run
ci: ; bash scripts/local-ci.sh
ci-full: ; bash scripts/local-ci.sh --mutation
mutation: ; npx stryker run
# Run the GitHub workflow in Docker with nektos/act, to debug it without spending Actions minutes.
act: ; act pull_request -W .github/workflows/ci.yml
hooks: ; git config core.hooksPath .githooks
test-build: ; bash tools/test-build.sh
bump-minor: ; node scripts/bump-version.mjs minor
bump-patch: ; node scripts/bump-version.mjs patch

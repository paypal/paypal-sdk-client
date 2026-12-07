#!/bin/sh

set -e

# Releases a new version (default: `patch`) from the default branch: runs the
# tests, bumps the version, and pushes the release commit and tag. Publishing
# to npm happens in a separate workflow job (see .github/workflows/publish.yml).
# Feature-branch prereleases use the "publish alpha to npm" workflow
# (.github/workflows/publish-alpha.yml).

bump=${1-patch}

if ! git diff-files --quiet; then
  echo "Can not publish with unstaged uncommited changes"
  exit 1
fi

if ! git diff-index --quiet --cached HEAD; then
  echo "Can not publish with staged uncommited changes"
  exit 1
fi

current_branch=$(git rev-parse --abbrev-ref HEAD)
default_branch=$(git remote show origin | sed -n '/HEAD branch/s/.*: //p')

if [ "$current_branch" != "$default_branch" ]; then
  echo "Releases must run from $default_branch (alpha: use publish-alpha.yml)"
  exit 1
fi

npm test
npm version "$bump"

version=$(node -p "require('./package.json').version")

# Push the release commit and its tag in one atomic call, so either both land
# or neither does. A commit on the default branch without its tag would make a
# retry bump the version again.
git push --atomic origin HEAD "v$version"

# Expose the new version to later workflow steps and jobs.
if [ -n "$GITHUB_OUTPUT" ]; then
  echo "version=$version" >> "$GITHUB_OUTPUT"
fi

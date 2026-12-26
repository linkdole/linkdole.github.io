#!/bin/bash
# 검사용 화면을 따로 둔 가지에 남긴다: push-shots.sh <가지> <토큰>
cd shots 2>/dev/null || exit 0
git init -q -b "$1" && git config user.name "github-actions[bot]" && git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git add . && git commit -qm "앱 화면 검사 #$GITHUB_RUN_NUMBER" && git push -qf "https://x-access-token:$2@github.com/$GITHUB_REPOSITORY" "$1"

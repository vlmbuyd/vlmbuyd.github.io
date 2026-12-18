#!/usr/bin/env bash
# study-notes 스킬을 Claude Code와 Codex 사용자 스킬 폴더에 심볼릭 링크로 연결한다.
# 블로그 저장소 안에서 작업할 때는 .claude/skills, .agents/skills 링크가 있어 설치하지 않아도 된다.
set -euo pipefail

SRC="$(cd "$(dirname "$0")" && pwd)"

for dir in "$HOME/.claude/skills" "$HOME/.agents/skills"; do
  mkdir -p "$dir"
  if [ -e "$dir/study-notes" ] && [ ! -L "$dir/study-notes" ]; then
    echo "건너뜀: $dir/study-notes 이 링크가 아닌 폴더로 이미 있습니다."
    continue
  fi
  ln -sfn "$SRC" "$dir/study-notes"
  echo "연결: $dir/study-notes -> $SRC"
done

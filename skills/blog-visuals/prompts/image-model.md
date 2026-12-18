<!-- 이 파일은 design-system/visuals/prompts.ts 에서 뽑았습니다. 고칠 때는 그 파일을 고친 뒤 `node skills/blog-visuals/scripts/visual.mjs prompts --write` 를 실행합니다. -->

# 그림 생성 모델에 줄 때 (낙서 설계도를 쓸 수 없을 때만)

이 블로그는 썸네일과 본문 그림을 코드로 그립니다. 그림 생성 모델은 회고 글의 분위기 그림처럼
낙서로 표현하기 어려운 경우에만 씁니다. 그때도 아래 결을 지킵니다.

프롬프트 틀:
"A minimal hand-drawn pencil doodle of {장면을 영어로 한 문장}, thick wobbly ivory pencil lines on a very dark warm charcoal background (#121315),
one or two shapes softly filled with {색연필 hex} colored pencil, other enclosed faces filled with a slightly lighter warm charcoal (#3b3833) so no shape blends into the background, visible pencil grain, lots of empty space, centered small composition,
no text, no letters, no numbers, no faces, no people, no logos, no gradients, no 3D, no glossy shading, flat, calm, quiet."

- 종이 바탕 글(study, review)은 배경을 "warm off-white sketchbook paper (#F3EEE3) with a {색연필 hex} colored pencil blob behind the drawing, dark brown-black pencil lines (#1C1B19)"로 바꿉니다.
- 어두운 바탕에서는 선 안쪽 면을 바탕과 같은 검정으로 두지 않습니다. 바탕에 묻혀 구멍처럼 보이니, 한 단계 밝은 따뜻한 먹색(#3b3833)이나 색연필 색으로 칠합니다.
- 색연필: blue #8FA6EC, sky #9CC3E4, sage #A2BC9C, ochre #DDB877, rose #D9A0A4, lavender #B7A8DB, clay #CF977A, oat #E2D8C3
- 나온 그림은 글자, 얼굴, 지나친 장식이 없는지 사람이 꼭 확인합니다.

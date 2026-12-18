<!-- 이 파일은 src/lib/visuals/prompts.ts 에서 뽑았습니다. 고칠 때는 그 파일을 고친 뒤 `node skills/blog-visuals/scripts/visual.mjs prompts --write` 를 실행합니다. -->

# 그림 생성 모델에 줄 때 (낙서 설계도를 쓸 수 없을 때만)

이 블로그는 썸네일과 본문 그림을 코드로 그립니다. 그림 생성 모델은 회고 글의 분위기 그림처럼
낙서로 표현하기 어려운 경우에만 씁니다. 그때도 아래 결을 지킵니다.

프롬프트 틀:
"A minimal hand-drawn pencil doodle of {장면을 영어로 한 문장}, thick wobbly ivory pencil lines on a very dark warm charcoal background (#121315),
one or two shapes softly filled with {색연필 hex} colored pencil, visible pencil grain, lots of empty space, centered small composition,
no text, no letters, no numbers, no faces, no people, no logos, no gradients, no 3D, no glossy shading, flat, calm, quiet."

- 종이 바탕 글(study, review)은 배경을 "warm off-white sketchbook paper (#F3EEE3) with a {색연필 hex} colored pencil blob behind the drawing, dark brown-black pencil lines (#1C1B19)"로 바꿉니다.
- 색연필: blue #8FA6EC, sky #9CC3E4, sage #A2BC9C, ochre #DDB877, rose #D9A0A4, lavender #B7A8DB, clay #CF977A, oat #E2D8C3
- 나온 그림은 글자, 얼굴, 지나친 장식이 없는지 사람이 꼭 확인합니다.

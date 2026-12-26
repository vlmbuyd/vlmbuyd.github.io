---
title: atlas
tagline: 쓰고, 잇고, 말로 부탁하면 자라는 개념 지도
summary: 공부한 개념을 카드로 적고 선으로 이어 한 장의 지도로 만드는 앱입니다. 웹과 데스크톱에서 쓸 수 있고, 이 블로그의 개념 지도도 atlas로 보여 줍니다.
period: '2026 ~ 진행 중'
start: 2026-12-18
type: personal
role: 기획, 디자인, 개발
stack: [React, TypeScript, Vite, Tauri, JSON Canvas]
point:
  title: 어디서 열어도 똑같은 지도
  body: 지도는 앱에서 그리지만 읽는 곳은 블로그, 공유 링크, 이미지로 다양합니다. 읽는 곳마다 모양이 달라지지 않도록 지도를 그리는 부분을 하나의 뷰어로 떼어 내고, 모든 화면이 그 뷰어를 함께 쓰게 했습니다.
links:
  - { label: 웹에서 바로 쓰기, href: 'https://vlmbuyd.github.io/atlas/' }
  - { label: 블로그에서 보기, href: 'https://vlmbuyd.github.io/maps/http/' }
  - { label: GitHub, href: 'https://github.com/vlmbuyd/atlas' }
motif: map
logo: atlas
color: blue
order: 3
cover: /archive/atlas/atlas-tour.mp4
frame: app
shots:
  - { src: /archive/atlas/atlas-tour.mp4, alt: 카드에서 가지를 뻗어 새 카드를 쓰고 카드를 끌어 옮기는 장면, caption: Tab으로 가지를 뻗고 끌어서 옮기기 }
  - { src: /archive/atlas/atlas-ai.mp4, alt: 채팅으로 부탁하자 AI가 지도에 카드를 놓고 정리하는 장면, caption: 말로 부탁하면 카드를 놓고 잇고 정리 }
  - { src: /archive/atlas/atlas-blog.mp4, alt: 블로그의 네트워크 개념 지도에서 큰 개념을 눌러 자세한 설명까지 들어가는 장면, caption: 같은 뷰어로 이 블로그에 올린 네트워크 지도 }
---

## 어떤 앱인가요

빈 곳을 두 번 누르고 바로 쓰기 시작합니다. `Tab`을 누르면 옆에 새 카드가 이어지기 때문에, 생각이 뻗어 나가는 순서대로 지도가 자랍니다. 카드가 많아지면 겹치지 않게 한 번에 정리하고, 주제별로 묶어 둘 수 있습니다.

지도 하나는 `.canvas` 파일 하나로 저장합니다. 누구나 쓸 수 있게 공개된 JSON Canvas 형식이라서 Obsidian에서도 그대로 열립니다.

## 하나의 뷰어로 그리기

편집기, 공유 링크, 이미지와 PDF, 블로그가 모두 같은 뷰어로 지도를 그립니다. 그래서 뷰어 하나만 고치면 모든 곳에 같은 모양을 적용할 수 있습니다.

- **글을 가리지 않는 선**: 선이 다른 카드를 가로지르면 휘는 정도를 바꾸고, 그래도 닿으면 카드의 다른 면에서 출발해 돌아갑니다.
- **다시 그려도 같은 손그림**: 선과 화살표에는 손으로 그은 듯한 흔들림이 있습니다. 흔들림을 연결마다 정해진 값으로 계산해서 언제 어디서 열어도 같은 모양입니다. 글은 읽기 편하도록 반듯하게 두었습니다.
- **선명한 이미지**: 화면을 찍어 늘리지 않고, 브라우저가 계산한 자리와 글꼴을 읽어 원하는 크기로 다시 그립니다.

## AI와 함께 고치기

"이 부분 더 풀어 줘"라고 말하면 AI가 답을 글로만 적지 않고 지도에 카드를 놓고 잇습니다. 지도를 고치는 도구는 한 번만 만들고 Claude, OpenAI, Gemini, Ollama가 함께 쓰게 해서, 어떤 모델을 골라도 같은 방식으로 움직입니다. 결과가 마음에 들지 않으면 AI가 바꾼 것만 한 번에 되돌립니다. API 키는 쓰는 사람의 기기에만 저장합니다.

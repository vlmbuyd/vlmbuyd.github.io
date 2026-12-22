---
title: 오브젝트
description: 응집도는 책임의 개수가 아니라 변경의 이유로 판단합니다. 객체지향 설계를 공부하고 knot 코드에 적용한 기록입니다.
kind: study
motif: pencil
color: lavender
order: 4
status: done
period: { from: '2026-07', to: '2026-09' }
postGroups:
  - posts: ['스스로-일하고-함께-일하는-훅']
    label: '책을 읽고 바로 쓴 글'
    note: '오브젝트가 말하는 자율적인 객체를 커스텀 훅에 대입해 봤습니다. knot 녹음 화면 PR에서 나눈 논의를 따라가며, 훅이 어디까지 스스로 일하고 어디서부터 다른 훅과 협력해야 하는지 정리했습니다.'
  - posts: ['디자이너도-기획자도-믿지-않는-아키텍처', '한-곳에서만-쓰는-훅은-어디에-둘까']
    label: '같은 눈으로 넓혀 본 글'
    note: '응집도와 결합도라는 같은 기준으로 팀의 프론트엔드 폴더 구조를 다시 짰습니다. 1편은 컴포넌트를, 2편은 훅과 로직을 바뀌는 이유에 따라 어디에 둘지 정한 과정입니다.'
book:
  title: '오브젝트'
  author: '조영호'
  publisher: '위키북스'
  href: 'https://wikibook.co.kr/object/'
  read: '5장까지 읽음'
chapters:
  - title: '객체와 협력'
    orders: [1, 2, 4]
    art: objectcells
    note: '영화 예매 예제로 자율적인 객체가 협력하는 모습과 캡슐화가 무엇을 지키는지 살펴봤습니다.'
  - title: 'knot 코드에 적용하기'
    orders: [3, 5]
    art: plug
    note: '책에서 배운 관점으로 knot의 좋아요 훅과 녹음 바 훅의 인터페이스를 다시 들여다봤습니다.'
  - title: '읽고 나서'
    orders: [6]
    art: openbook
    note: '원칙을 아는 것과 실제 코드에 적용하는 것 사이의 거리를 돌아봤습니다.'
---

조영호의 오브젝트를 5장까지 읽고 장마다 정리 글을 쓴 뒤,\
같은 관점으로 knot의 녹음 바 훅을 다시 살펴봤습니다.

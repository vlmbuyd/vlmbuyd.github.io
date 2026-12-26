---
# 발표용 슬라이드. 쓰는 법과 틀은 skills/study-slides/SKILL.md 에 있습니다.
post: /posts/http-05-응답이-안-오면-다시-보내도-될까/
slides:
  - type: cover
    title: 응답이 안 오면 다시 보내도 될까?
    sub: HTTP 완벽 가이드 3.3절부터 3.5절까지
    memo: 이번 주에는 메서드와 상태 코드, 헤더를 읽었습니다. 그중에서 안전과 멱등을 중심으로 이야기하겠습니다.

  - type: flow
    title: 결제 버튼을 눌렀는데 응답이 없다
    from: 브라우저
    to: 서버
    messages:
      - { go: POST 3만 원 결제 }
      - { server: 결제를 처리했다 }
      - { back: 결제 성공, lost: true }
    end: 브라우저는 ==결제됐는지 알 수 없다==
    memo: 요청이 도착하지 못했을 수도 있고, 이미 처리됐는데 응답만 사라졌을 수도 있습니다. 브라우저에서는 둘 다 똑같이 타임아웃으로 보입니다. 그럼 다시 눌러도 될지 함께 생각해 보면 좋겠습니다.

  - type: compare
    title: 안전과 멱등은 다르다
    left: { name: 안전, lines: [서버의 상태를 바꾸려 하지 않는다, '`GET` `HEAD` `OPTIONS`'] }
    right: { name: 멱등, lines: [여러 번 보내도 서버에 미치는 효과가 같다, '안전한 메서드와 `PUT` `DELETE`'] }
    end: 같아야 하는 쪽은 응답이 아니라 ==서버에 미치는 효과==
    memo: 처음에는 멱등을 몇 번 요청해도 결과가 같은 것이라고 이해했습니다. 그런데 DELETE를 두 번 보내면 200 다음에 404가 올 수 있습니다. 응답은 달라도 1번 유저가 없다는 상태는 같아서 멱등입니다.

  - type: compare
    title: 나이만 보냈을 때
    note: '`{ name: "June", age: 25 }` 에 `{ age: 26 }` 을 보내면'
    left: { name: PUT, lines: [전체를 갈아 끼운다, '`{ age: 26 }`', 이름이 없어진다] }
    right: { name: PATCH, lines: [보낸 부분만 고친다, '`{ name: "June", age: 26 }`', 이름이 남아 있다] }
    memo: PUT은 필드를 통째로 갈아 끼우는 느낌이고 PATCH는 일부만 고치는 느낌입니다. 그래서 PUT으로 나이만 바꾸려면 이름까지 모두 보내야 합니다.

  - type: table
    title: PATCH는 왜 멱등을 보장하지 않을까
    by: column
    head: [보낸 요청, 1번, 2번, 3번]
    rows:
      - ['`PUT` 나이는 26', '26', '26', '26']
      - ['`PATCH` 나이는 26', '26', '26', '26']
      - ['`PATCH` 1 올리기', '26', '27', '28']
    end: 메서드 이름이 아니라 ==어떻게 설계했는지==에 달렸다
    memo: 최종 값을 보내면 PATCH도 멱등합니다. 하지만 몇을 올릴지 보내는 API라면 보낼 때마다 결과가 달라집니다. 그래서 PATCH라는 이름만 보고는 멱등이라고 말할 수 없습니다.

  - type: flow
    title: 결제는 멱등 키로 구분한다
    from: 브라우저
    to: 서버
    messages:
      - { go: '결제, key abc' }
      - { back: 결제 성공, lost: true }
      - { go: '다시 결제, key abc' }
      - { server: 새로 결제하지 않는다 }
      - { back: 처음 결과 }
    end: 다시 보낼 때는 ==같은 키==를 쓴다
    memo: 버튼을 비활성화해도 새로고침이나 타임아웃 뒤의 재시도까지는 막지 못합니다. 그래서 UUID로 키를 만들어 함께 보내고, 서버가 키를 저장해 두었다가 같은 요청인지 구분합니다.

  - type: flow
    title: POST보다 먼저 나가는 OPTIONS
    from: my.com 화면
    to: api.com 서버
    messages:
      - { go: 'OPTIONS, JSON으로 POST 보내도 돼?' }
      - { back: '204, 보내도 돼' }
      - { go: 'POST /users' }
      - { back: '201' }
    end: HTML 폼으로 보낼 수 없던 요청일 때만 먼저 묻는다
    memo: 이 확인 요청을 preflight라고 합니다. 인터셉터처럼 브라우저가 알아서 보냅니다. 허락받지 못하면 POST는 출발하지 않고 CORS 에러가 납니다. 같은 출처로 보내면 묻지 않습니다.

  - type: table
    title: 헷갈리는 상태 코드
    by: row
    head: [코드, 뜻, 할 일]
    rows:
      - ['401', 누구인지 모른다, 로그인한다]
      - ['403', 권한이 없다, 다시 로그인해도 안 된다]
      - ['502', 뒤의 서버가 제대로 답하지 못했다, 뒤의 서버가 켜져 있는지 본다]
      - ['504', 뒤의 서버를 기다리다 포기했다, 오래 걸리는 작업을 찾는다]
    end: '`504`여도 뒤의 서버는 처리했을 수 있다'
    memo: 상태 코드를 모두 외우기보다 헷갈리는 짝만 골랐습니다. 504를 받은 결제 요청은 맨 앞에서 본 상황과 같습니다. 처리됐는지 먼저 확인해야 합니다.

  - type: table
    title: 헤더는 하는 일로 묶어 본다
    by: row
    head: [하는 일, 헤더]
    rows:
      - [형식을 알린다, '`Content-Type` `Accept`']
      - [누구인지 알린다, '`Authorization` `Cookie`']
      - [받은 응답을 다시 쓴다, '`Cache-Control` `ETag`']
      - [다른 출처를 허용한다, '`Access-Control-Allow-Origin`']
    memo: 책의 분류는 저에게 잘 읽히지 않아서 하는 일로 다시 묶었습니다. 개발자 도구의 네트워크 탭에서 실제 요청을 하나 열어 함께 찾아보면 좋겠습니다.

  - type: talk
    title: 같이 이야기해 보고 싶은 것
    questions:
      - 우리 서비스에서 두 번 처리되면 곤란한 요청은 무엇일까?
      - 배포 중에 `502`가 잠깐 뜨는 까닭은 무엇일까?
      - '`200`인데 본문에 에러가 담겨 오면 어떻게 처리할까?'
    memo: 정답을 맞히기보다 각자 겪은 상황을 하나씩 꺼내 보면 좋겠습니다.
---

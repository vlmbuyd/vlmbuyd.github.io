---
title: "UI 계층 설계 - FSD + Atomic Design Pattern 적용기"
description: "FSD에서 공통 컴포넌트와 도메인별 UI를 어떻게 나눌까?"
date: 2025-03-17T07:12:10.026Z
updated: 2026-12-14T04:07:34.756Z
category: article
tags: ["아키텍처", "FSD", "Atomic Design"]
source: "https://velog.io/@vlmbuyd/UI-계층-설계-FSD-Atomic-Design-Pattern-적용기-2a3rothv"
motif: layers
color: sky
---
## Atomic Design Pattern 적용기

### 도입 계기



그동안 진행했던 다른 React 프로젝트에서는 별다른 고민 없이`components` 디렉토리 내에서 모든 컴포넌트 관리하는 방식 (고전적인 아키텍처)를 사용해왔다.

하지만 그렇게 서비스가 점점 커지다보니, 컴포넌트들이 계층적으로 잘 정리되지 않았고,
이에 대한 해결책으로 `FSD` 구조를 도입해 보았다. `FSD`는 UI 관심사 분리, 추상화, 재사용성을 고려한 아키텍쳐다.

```sketch
{
  "kind": "stacks",
  "caption": "FSD는 Layers, Slices, Segments 세 층으로 폴더를 나눈다.",
  "stacks": [
    { "title": "Layers", "items": ["app", "processes", "pages", "widgets", "features", "entities", "shared"], "open": "entities", "gone": ["processes"] },
    { "title": "Slices", "items": ["user", "post", "comment"], "open": "post" },
    { "title": "Segments", "items": ["ui", "model", "api"] }
  ]
}
```

[Reference](https://emewjin.github.io/feature-sliced-design/)

처음 적용하는 아키텍쳐였기에, 나도 해당 프로젝트의 팀원들도 익숙하지 않아 우선 `shared` `entities` `widgets` 레이어만 도입한 상태였다.

### 초기 FSD 폴더 구조

```bash
src/
├── app/                # 애플리케이션 초기화 및 전역 설정
│   ├── providers/      # App-level providers (ex. Router, Context, etc..)
│   ├── routes/         # 라우트 정의 및 경로 관리
│   ├── styles/         # 전역 스타일 (index.css, theme 등)
│   ├── App.tsx         # 최상위 App 컴포넌트
│   └── index.tsx       # ReactDOM.render 또는 createRoot
├── entities/           # 도메인 엔티티
│   ├── user/           # 사용자 엔티티
│   │   ├── ui/         # 사용자와 관련된 UI 컴포넌트
│   │   ├── model/      # 사용자 상태 관리
│   │   ├── lib/        # 사용자 관련 로직
│   │   └── types.ts    # 사용자 타입 정의
│   ├── todo/           # Todo 엔티티
│   └── ...             # 기타 엔티티
├── pages/              # 페이지 단위 컴포넌트
│   ├── HomePage/       # 홈 페이지
│   │   ├── ui/         # 페이지의 UI 구성 요소
│   │   ├── model/      # 상태 관리 (필요한 경우)
│   │   └── index.ts    # import문 정리
│   ├── LoginPage/      # 로그인 페이지
│   └── ...             # 기타 페이지
├── shared/             # 재사용 가능한 전역 리소스
│   ├── api/            # API 정의
│   ├── components/     # 공용 컴포넌트 (Button, Modal 등)
│   ├── lib/            # 유틸리티 함수 및 외부 라이브러리 (Swiper 등)
│   ├── config/         # 환경 설정 및 상수
│   ├── types/          # 전역 타입 정의
│   ├── hooks/          # 공용 훅
|   ├── styles/         # 전역 스타일
│   └── assets/         # 전역 정적 파일 (이미지, SVG 등)
└── widgets/            # 특정 기능 위젯
    ├── header/         # 헤더 위젯
    ├── footer/         # 푸터 위젯
    └── ...             # 기타 위젯
```

### 문제 인식

처음에는`entities`의 `segment`에서 UI를 함께 관리했다. `entities`가 데이터 관리 모델이라는 개념에 익숙하지 않았고, 기능별로 레이어를 분리하다보니  `entities`도 `ui` 세그먼트를 포함해야 한다고 생각해서이다.

그러다보니 `entities/도메인/ui` 레이어에서 관리해야할 UI가 점점 많아졌고, UI 계층이 복잡해졌다

(`features` 레이어를 도입하지 않은 것도 영향을 미쳤던 것 같다)

![](https://velog.velcdn.com/images/prox_/post/2229b5d8-f39c-458e-88ce-7726a68f4b74/image.png)

결국, 세그먼트 레벨에서도 UI를 계층적으로 분리할 필요성을 느꼈다.

### Atomic Design Pattern 도입 결정
그러던 중, 졸업 캡스톤 멘토링을 해주시는 가비아에 재직 중인 백엔드 개발자 분께서 사내 프론트엔드 팀에서 `Atomic Design Pattern`을 도입하려 한다는 이야기를 전했다. 

평소 FSD 아키텍쳐밖에 접해본 경험이 없고, 또 마침 이러한 UI 아키텍쳐에 관심이 많았던 터라 호기심이 생겨 해당 디자인 패턴에 대해 조사하기 시작했다.


**Atomic Design Pattern이란?**

`Atomic Design Pattern`은 UI 컴포넌트를 계층적으로 나누어 설계하는 방법론으로, 
재사용성과 유지보수성을 높이는 것을 목표로 한다.

![](https://velog.velcdn.com/images/prox_/post/3fadc76c-5885-4ba9-8ec6-5835a2a3ea80/image.png)
[출처](https://fe-developers.kakaoent.com/2022/220505-how-page-part-use-atomic-design-system/)

**`Atom` (원자)**

더 이상 분해할 수 없는 기본적인 HTML 요소(input, button 등).

UI를 구성하는 가장 작은 단위.

**`Molecule` (분자)**

여러 개의 Atom을 조합하여 특정 기능을 수행하는 복합 UI 컴포넌트.

예: 입력 폼, 카드 등.

**`Organisms` (유기체)**

여러 개의 Molecule을 조합하여 보다 복잡한 UI 블록을 구성.

독립적인 UI 단위로 작동하며, 하나 이상의 기능을 포함할 수 있음.

예: 네비게이션 바, 검색창이 포함된 헤더 등.


---


## FSD 구조에 Atomic Design Pattern 적용


처음에는 `Atomic Design Pattern`을 전체 폴더 구조로 적용하는 것도 괜찮아 보였지만,

이 구조는 도메인이 아닌 UI를 기준으로 구조를 나누는 아키텍처이기에  
그렇게 되면 **같은 도메인에 속하는 UI 컴포넌트들이 파편화**될 가능성이 컸다. 
결국, 하나의 도메인을 구현하는 과정에서 여러 디렉토리를 오가야 하는 비효율이 발생할 수도 있다고 판단했다.
(FSD와 같이 도메인 별로 구조를 나누는 것이 더 편리하게 느껴져서 그런 것도 있다.)


그러던 중 내가 기존에 겪었던 문제(UI 계층 분리)를 해결할 수 있는 방법으로 `Atomic Design Pattern`을 UI 세그먼트 레벨에만 부분적으로 활용할 수 있지 않을까? 하는 생각이 들었다

> UI 세그먼트 내부에서 `atoms`, `molecules` 로 계층적으로 분리하는 것!

실무에서 어떻게 사용되고 있는지는 정확히 알 수 없었다. 
하지만 어떤 패턴이든 반드시 정형화된 방식으로 적용할 필요는 없고, 필요에 맞게 변형하여 적용하는 것이 중요하다고 생각했다.  
마침 이번 프로젝트에서는 프론트엔드를 전담하게 되었고, 팀원들과 조율할 필요도 없었기에 직접 시도해볼 수 있었다.


<br>
<br>

그 전에 먼저 내가 나름대로 이해하고 정의한 FSD 구조에 대해 설명하겠다.


### FSD Layer 구조를 얼굴에 비유하기

**shared/ui (털, 피부 등)**

- 여러 부위에서 공통적으로 사용되는 스타일과 UI 요소
- 예: 털, 피부처럼 특정 부위에 국한되지 않고 전반적으로 활용되는 공통 요소

**entities (눈동자, 눈꺼풀)**

- 눈을 구성하는 개별 객체들 (예: 눈동자, 눈꺼풀)
- 시스템의 핵심 데이터를 정의하는 계층

**features (눈 깜빡이기, 보기)**

- 특정 동작이나 기능을 담당 (예: 눈을 깜빡인다, 본다)
- `entities`를 사용하여 비즈니스 로직을 수행함

**widgets (눈)**

- 독립적인 UI 단위 (예: 눈)
- 여러 `entities`와 `features`를 조립하여 독립적인 UI를 구성함

**pages (얼굴)**

- 완성된 하나의 독립적인 페이지 (예: 얼굴)
- 여러 개의 `features`와 `widgets`를 조립하여 하나의 페이지를 구성함


<br>
<br>

### Layer

### `shared/ui/..`

**역할**

- 여러 부위에서 공통적으로 사용되는 스타일과 UI 요소
- 최소한의 상태와 로직만을 포함하는 전역적으로 재사용되는 UI 컴포넌트

**특징**

- GNB, Footer같은 전역 레벨의 UI
- input, button 같은 Atoms 레벨의 UI
- Modal의 ON/OFF 로직 등 특정 UI의 기본 로직

<br>

**경계가 애매한 경우**

shared 레벨의 전역적으로 사용이 확실한 파일이나,
atoms 레벨의 여러 레이어에서 반복적으로 사용가능한 UI 컴포넌트라면
고민 없이 shared에서 관리하겠지만,

> - 예를 들어, 전체 애플리케이션에서 단 두 군데만 사용되는 UI라면?
- 처음에는 한 곳에서만 사용되다가, 
기획 변경이나 기능 확장으로 인해 여러 곳에서 공용으로 사용된다면?

기존에는 이러한 애매한 위치의 UI도 shared 레벨에서 관리하는 경우가 많았다. 
**공유**라는 키워드에 집중했기 때문이다.

하지만 **FSD 구조를 도입하면 이러한 고민이 자연스럽게 해결된다.**

FSD는 Atomic Design Pattern처럼 **UI의 구조를 기준으로 분리하는 것이 아니라, 
기능과 도메인에 따라 구성되도록 설계**되어 있다.

> 따라서, 애매한 컴포넌트는 **features 레벨에서 관리**하고, 
필요한 상위 레이어에서 이를 가져다 사용하면 된다.

즉, **도메인 중심으로 설계하면 애매한 컴포넌트도 자연스럽게 정리**되며, 
별도로 shared에서 공통 UI로 관리할 필요가 줄어든다.

<br>


### `entities`

**역할**

- **도메인 모델의 핵심 데이터 자체를 정의하고 관리**
    
    → **앱에서 사용되는 핵심 데이터 모델을 정의하고, 이를 저장, 변환, 관리하는 역할을 한다는 것**이다.
    
    즉, **이 데이터가 무엇인지**와 **어떻게 가져오고 저장할 것인지**를 다루는 계층이라고 할수 있다.
    

**특징**

- **도메인 모델 정의** → User, Product, Order 등 데이터 구조 정의

- **API 호출 및 데이터 저장** → 백엔드 API와 연결하여 데이터를 가져오고, Redux/Zustand 등에서 관리

- **비즈니스 로직 포함 가능** → 데이터 변형, 상태 관리, 유효성 검사



>**entities vs features 핵심 철학**<br>
`이 데이터는 무엇인가?` → **`entities`**에서 담당<br>
`이 데이터를 가지고 무엇을 할 것인가` → **`features`**에서 담당

따라서, entities에서는 데이터 처리에 관련된 레이어로,
ui를 다루지 않는다


<br>

**코드 예시**


**파일 구조**

```
src
└── entities
    └── user
        ├── api        # API 호출 (server actions, fetch, axios, react-query)
        │   └── userService.ts
        ├── model      # 상태 관리, 데이터 가공, 비즈니스 로직
        │   └── userStore.ts
        ├── types      # 데이터 타입 정의
        │   └── user.ts
        └── lib        # 유틸 함수
            └── formatDate.ts
```

- `api/userService` (API 호출 및 데이터 가공)

    
    ```tsx
    import axios from "axios";
    import { User } from "../model/types";
    
    export const fetchUser = async (id: string): Promise<User> => {
      const response = await axios.get(`/api/users/${id}`);
      return response.data;
    };
    ```
    
    백엔드에서 User 데이터를 가져오는 API 호출 관리
    
    
- `model/types.ts` (도메인 데이터 타입 정의)
    
    ```tsx
    export type User = {
      id: string;
      name: string;
      email: string;
      avatarUrl: string;
    };
    ```
    
    User 데이터 구조 정의 (이 데이터가 무엇인지 설명)
    
    
- `model/userStore.ts` (도메인 상태 정의)
    
    ```tsx
    import { create } from "zustand";
    import { User } from "./types";
    
    interface UserState {
      user: User | null;
      loading: boolean;
      setUser: (user: User) => void;
    }
    
    export const useUserStore = create<UserState>((set) => ({
      user: null,
      loading: false,
      setUser: (user) => set({ user }),
    }));
    ```
    
    User 데이터를 관리하는 Zustand 상태 저장소
    
<br>

### `Features`

**역할**

- **특정 기능을 수행하는 단위**
- `entities`에서 정의한 데이터를 가지고 **특정 기능 및 동작 처리**

**특징**

- 기능 중심의 로직을 포함 (본다, 깜빡인다, 로그인한다, 검색한다)
- `entities`를 사용하여 데이터를 조작하고 **UI 또는 비즈니스 로직을 수행**

**예시**

- auth → 로그인, 로그아웃 기능
- cart → 장바구니 추가/삭제 기능
- search → 검색 기능

<br>

### `Widgets`

**역할**

- **독립적으로 동작하는 UI 블록**
- 여러 `entities`와 `features`를 조립하여 **만든 하나의 완전한 UI 블록**

**특징**

- `entities`를 사용하여 UI를 구성
- 특정 기능이 아니라 **UI 구조 자체를 담당**

**예시**

- UserProfile → 사용자 정보를 표시하는 UI
- CartWidget → 장바구니 정보를 표시하는 UI

<br>


### 최종 파일 구조 (Next App Router 기반 FSD + Atomic Design Pattern)

```
/app              
│   ├── layout.tsx      		
│   ├── page.tsx        		
│   ├── login/          		
│   │   ├── page.tsx    		
│   ├── dashboard/      		
│   └── ...             
│
│── entities/           		# 도메인 엔티티 (핵심 데이터 정의 및 관리)
│   ├── user/           		# 사용자 엔티티
│   │   ├── model/      		# 상태 관리, 데이터 가공, 비즈니스 로직
│   │   ├── api/        		# API 호출
│   │   ├── lib/        		# 관련 유틸 함수
│   │   └── types.ts    		# 사용자 타입 정의
│   └── ...             
│
│── features/           		# 특정 기능을 담당하는 레이어
│   ├── login/          		# 로그인 기능
│   │   ├── model/    		    # 상태 관리 및 로직
│   │   ├── lib/    		    # 관련 유틸 함수
│   │   ├── types/    		    # 타입 정의
│   │   ├── ui/         		# UI 계층 분리 (Atomic Design 적용)
│   │   │   ├── atoms/          
│   │   │   ├── molecules/      
│   │   │   ├── organisms/      
│   ├── search/         		
│   └── ...             
│
│── shared/             		# 전역적으로 재사용 가능한 리소스
│   ├── api/            		# 공용 API 정의
│   ├── ui/     				# 공통 컴포넌트 (Modal, Button 등)
│        ├── modal/
│            ├── atoms/			# UI 계층 분리 (Atomic Design 적용)
│            ├── molecules/
│   ├── model/          		# 상태 관리, 데이터 가공, 비즈니스 로직
│   ├── lib/            		# 유틸리티 함수 및 외부 라이브러리
│   ├── config/         		# 환경 설정 및 상수
│   ├── styles/         		# 전역 스타일 관리
│   └── assets/         		# 정적 파일 (이미지, SVG 등)
│
│── widgets/            		# 독립적으로 동작하는 UI 블록
│   ├── header/         		# 헤더 UI
│   ├── footer/         		# 푸터 UI
│   ├── sidebar/        		# 사이드바 UI
│   └── ...             

```


---
### 적용 및 개선 방향
`Atomic Design Pattern`을 UI 계층에 부분적으로 적용하면서, 기존 `FSD` 구조를 개선할 여지가 있는지 지속적으로 검토할 계획이다. 구조를 유지하면서도 유연성을 확보하는 것이 목표다.

개발을 진행하면서 더 나은 방향으로 개선해 나가는 과정 자체가 의미 있다고 생각한다. 앞으로도 실험하고 적용하면서 최적의 구조를 찾아갈 예정이다.

<br>





> **래퍼런스**
https://emewjin.github.io/feature-sliced-design/
https://hi-claire.tistory.com/59
https://fe-developers.kakaoent.com/2022/220505-how-page-part-use-atomic-design-system/
https://atomicdesign.bradfrost.com/chapter-2/#the-part-and-the-whole
https://yozm.wishket.com/magazine/detail/1531/

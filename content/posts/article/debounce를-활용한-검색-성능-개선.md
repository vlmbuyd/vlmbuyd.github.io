---
title: "Debounce를 활용한 검색 성능 개선"
description: "Debounce를 활용한 TMDB 영화 검색 페이지 성능 개선"
date: 2024-06-27T11:56:30.031Z
updated: 2026-12-12T11:38:07.160Z
category: article
tags: ["성능 최적화", "Debounce", "검색"]
source: "https://velog.io/@vlmbuyd/Debounce를-활용한-검색-성능-개선"
velogThumbnail: /velog/e936e476-929.webp
motif: stopwatch
color: ochre
---
## Debounce란?

Debounce는 특정 이벤트가 연속적으로 발생하는 상황에서, 
**마지막 이벤트가 발생하고 일정 시간동안 추가 이벤트가 발생하지 않을 때, 이벤트(마지막 이벤트)를 1번만 실행하는 기법**이다. 

예를 들어 `Recat`에서 `input`의 `onChange` 속성을 이용하여
사용자에게 받은 입력값을 바탕으로 지속적으로 
함수를 호출한다고  생각해보자.

이렇게 사용자의 입력 값에 변경이 있을 때마다
함수가 지속적으로 호출된다면,
이는 과도한 요청으로 인한 성능 저하로 이어질 수 있다.

`debounce` 기법을 활용하면 이러한 문제를 해결할 수 있다.

### 어떻게?

>사용자가 입력할 때마다 실시간으로 검색 결과를 요청하지 않고, **입력이 끝난 후 일정 시간 후에 요청을 보내는 것**이다.




## 프로젝트에 적용

TMDB의 API를 사용하여 영화 검색 부분을 구현하였다.

![](https://velog.velcdn.com/images/vlmbuyd/post/a4a490d2-72a3-46c6-98ac-cf5b9cf6200c/image.gif)


### 문제점

하지만 위과 같이
`input`의 `onChange`속성을 이용하면
값을 입력할 때마다 `API` 요청을 보내게 된다.

```jsx
//MainPage.jsx
function MainPage() {
  const [inputValue, setInputValue] = useState("");
  const [searchData, setsearchData] = useState([]);

  const handleSubmit = (e) => {
    e.preventDefault();
  };

  const handleInput = async (e) => {
    setInputValue(e.target.value);
    const response = await getSearch(e.target.value); //API 요청
    setsearchData(response.results);
  };

  return (
    <>
      <Styled.Container>
          <form onSubmit={handleSubmit} action="GET">
            <input
              className="search-input"
              value={inputValue}
              onChange={handleInput} /*입력할 때마다 함수 호출 */
            />
            <button className="submit-btn" type="submit" />
          </form>
		
      	...
```




### 해결법


```jsx
//useDebounce.jsx
const useDebounce = (value, delay) => {
  const [debounceValue, setDebounceValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(function () {
      setDebounceValue(value);
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [value]);

  return debounceValue;
};

export default useDebounce;
```

`useEffect`를 활용한 `Custom Hook`을 만들어 사용하였다.

#### useDebounce 동작 원리


>1. `value` 값 (사용자 입력 값) 입력 시
`setTimeout` 을 사용하여 새로운 타이머를 설정

>2. 새로운 `value` 값으로 변경 시 
이전에 설정된 타이머를 `clearTimeout`으로 취소한 후, `setTimeout`으로 다시 새로운 타이머 설정

>3. `setTimeout`에서 설정한 시간이 지났을 때 
`setDebounceValue`로 `debounceValue` 값 업데이트 후 반환
 


`cleanup` 함수?

`useEffect`의 반환값으로 함수를 제공하면, 
이는 `cleanup` 함수로 작동함. 

```jsx
    return () => {
      clearTimeout(timer);
    };
```

이 함수는 다음의 경우에 호출됨.

- 컴포넌트가 언마운트될 때
- useEffect가 재실행되기 직전



```jsx
//MainPage.jsx
function MainPage() {
  const [inputValue, setInputValue] = useState("");
  const [searchData, setsearchData] = useState([]);

  //inputValue(입력값)이 변경될 때마다 useDebounce 훅 호출
  const debouncedValue = useDebounce(inputValue, 1000); 
  
  useEffect(() => {
    const fetchData = async () => {
      if (debouncedValue) {
        const response = await getSearch(debouncedValue);
        setsearchData(response.results);
      }
    };

    fetchData();
  }, [debouncedValue]); //debouncedValue 값이 변경될 때마다 API 호출

  const handleSubmit = (e) => {
    e.preventDefault();
  };

  const handleInput = (e) => {
    setInputValue(e.target.value);
  };

  return (
    <>
      <Styled.Container>
        <h1 className="welcome">환영합니다</h1>
        <h2>🎬Find your movies!</h2>
        <div className="input-container">
          <form onSubmit={handleSubmit} action="GET">
            <input
              className="search-input"
              value={inputValue}
              onChange={handleInput}
            />
         ...
```

`React Hook`의 기본 동작 원리를 간단하게 살펴보면

1. `React`는 컴포넌트를 렌더링할 때마다 훅을 실행
2. `inputValue` (사용자 입력 값)이 변경될 때마다 컴포넌트는 다시 렌더링 됨

즉, `inputValue`가 변경될 때 `MainPage` 컴포넌트가 다시 렌더링 되고,
이 때 `useDebounce(inputValue, 1000)`도 다시 호출된다.


이를 바탕으로 전체적인 동작 흐름을 살펴보자.

#### 전체적인 동작 흐름

>1. 사용자가 입력 필드에 값을 입력할 때마다 `handleInput` 함수가 호출되어 `inputValue` 상태가 업데이트된다.

>2. `inputValue`가 변경될 때마다 `MainPage` 컴포넌트가 다시 렌더링되고, 
`useDebounce` 훅도 다시 호출된다.
( `useEffect`가 실행되어 이전 타이머는 취소되고 
새로운 타이머 설정)

>3. 지정된 지연 시간이 지나면 `useDebounce`의 
`debounceValue`가 업데이트되어 반환된다.


>4. `useDebounce`로부터 반환된 `debouncedValue`가 변경될 때마다 
`MainPage` 컴포넌트의 `useEffect`가 실행되어 `API`를 호출하고, 
검색 결과를 `searchData`로 업데이트 한다.

이러한 과정을 거쳐 `Debounce`를 활용하여 검색 성능을 개선하였다.



### 비교

`Debounce`를 사용하기 전과 후를 비교해보자.

#### Before 

![](https://velog.velcdn.com/images/vlmbuyd/post/9dd29805-c0de-4258-8b67-9b16c00df36a/image.gif)



#### After
![](https://velog.velcdn.com/images/vlmbuyd/post/85eb06ab-3c9c-4f60-82ba-bdee4ddfad0e/image.gif)

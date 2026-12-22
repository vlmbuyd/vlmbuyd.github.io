
### 설치하기

Apple Silicon Mac에서 씁니다. 아래 `.dmg` 파일을 받아 열고 `Blog`를 응용 프로그램 폴더로 옮깁니다.

Apple 공증을 받지 않은 앱이라 처음 열 때 Mac이 막습니다. 터미널에 아래 줄을 한 번 입력하면 열립니다.

```sh
xattr -dr com.apple.quarantine /Applications/Blog.app
```

터미널을 쓰지 않으려면 한 번 열어 본 뒤 `시스템 설정 > 개인정보 보호 및 보안`에서 `그래도 열기`를 누릅니다.

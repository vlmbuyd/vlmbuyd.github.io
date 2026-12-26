# atlas 빌드 파일

이 폴더의 파일은 직접 고치지 않습니다. [atlas](https://github.com/vlmbuyd/atlas) 저장소에서 빌드해 그대로 복사한 결과입니다.

- 원본 커밋: vlmbuyd/atlas@7a5ffeb
- 만드는 법: atlas 저장소에서 `pnpm build:lib`를 실행하고 `packages/lib/dist`의 파일을 이 폴더에 덮어씁니다.

`atlas-renderer`는 지도 화면이 쓰는 뷰어이고, `atlas-editor`는 주인이 편집을 누를 때만 불러오는 편집기입니다. 둘이 함께 쓰는 코드는 `atlas-shared.js`에 들어 있습니다.

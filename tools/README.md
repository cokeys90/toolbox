# tools/

`web/` 과 다른 기술 스택이 꼭 필요한 웹 도구만 들어올 자리입니다. 지금은 비어 있습니다.
보통의 웹 도구는 `web/<id>/` 에 만듭니다.

- 폴더 하나 = 도구 하나 = 주소 하나 (`tools/<id>/` → `toolbox.cokeys90.dev/<id>/`)
- 각 도구는 자기 빌드 방식을 쓰고, 결과물만 `dist/site/<id>/` 로 내보냅니다
- id는 `web/`, `extensions/` 쪽과 겹치면 안 됩니다

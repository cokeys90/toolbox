# 할 일

> 공개 저장소에 올라가는 파일. 비밀값·공개하기 싫은 개인 메모는 넣지 않음 (그런 메모는 로컬 전용 파일로)
> 상태는 세 구역으로만 나눔. 항목 앞에 `[범위]`(저장소·site·확장 id·도구 id)를 붙임
> 기다리는 일은 "무엇을 기다리는지"와 "언제·어떻게 확인하는지"를 같이 씀
> 끝난 항목은 지움 (이력은 git log). 설명이 길면 아래 "상세"나 별도 파일로 링크

## 지금 할 일

- [ ] [poe2] 프롬프트 4개를 크롬의 Claude에 써 보고 답이 쓸 만한지 확인
- [ ] [poe2] 게임에서 실제 비율을 확인하고 교환 추천 5개 만들기 (기준: 미가공 스킬 젬 19레벨, 거래량도 고려)
- [ ] [subs-organizer] 배포 탭 공개 범위 확인 → 상세 1
- [ ] [저장소] 보안 취약점 업데이트: `npm audit fix`(force 없이) 후 `npm run verify` (2026-12-25 기준 critical 2건 vite·cross-spawn, moderate 10건, 모두 개발 도구)
- [ ] [저장소] 배포 액션 버전을 커밋 SHA로 고정
- [ ] [저장소] `.gitignore`에 `service-account*.json` 추가

## 기다리는 일

- [ ] [poe2] 20분마다 이어지는 자동 수집이 하루 동안 끊기지 않는지 (2026-12-25 시작)
  - 확인: `gh run list -R cokeys90/toolbox -w poe2-collect.yml -L 80` 에서 실행 간격이 20~25분인지

- [ ] [poe2-search] firebase가 고정한 `@grpc/grpc-js` 취약점 패치 (2026-11-01 기준 high 4건, firestore 미사용이라 실제 영향 없음)
  - 확인: poe2-search에서 `npm audit` → grpc-js 항목이 `npm audit fix`(force 없이)로 해결되는지
  - 풀리면 `npm audit fix` 후 `npm run build`, `npm run verify`

## 미뤄둔 일

- [ ] [subs-organizer] 다음에 확장을 고치거나 업데이트할 때 옛 주소 util.cokeys90.dev도 한 번에 정리 (2026-12-25 결정). 공개된 스토어 페이지의 홈페이지·개인정보처리방침·도움말 링크가 아직 util 주소라서 그때까지 util은 지우지 않고 유지
  1. 새 버전 묶기: `npm run pack:ext subs-organizer --bump patch` (`homepage_url` 은 이미 toolbox로 바꿔 둠)
  2. 스토어 대시보드에서 새 버전을 올리고, 홈페이지·지원·개인정보처리방침 주소와 상세 설명도 toolbox로 바꿔 제출 (`store/subs-organizer/listing.md` 참고)
  3. 심사 통과 후 공개된 스토어 페이지에 util 주소가 안 남았는지 확인
  4. Firebase Hosting 사용자 지정 도메인에서 util 삭제 → 가비아 DNS에서 util CNAME 삭제
  5. `CLAUDE.md` 의 옛 주소 설명 정리 (Firebase 프로젝트 ID `util-cokeys90-dev` 는 그대로)
- [ ] [저장소] main 브랜치 보호 설정
- [ ] [저장소] Firebase CLI 업데이트: `npm install -g firebase-tools`
- [ ] [subs-organizer] (선택) 대시보드에서 toolbox.cokeys90.dev 도메인 소유 확인 → 등록정보 "공식 URL" 지정

---

# 상세

## 구독 채널 정리함 (subs-organizer) 스토어 등록 마무리

- 확장 ID: `cdfegkfhdfapjejgjlffnhpaenigdaij`
- 제출 버전: 0.1.0 (2026-10-31 제출, 2026-12-25 스토어 공개 확인)
- 개발자 대시보드: https://chrome.google.com/webstore/devconsole

### 1. 배포 탭 공개 범위 확인

- [ ] 대시보드 → 구독 채널 정리함 → **배포** 탭에서 공개 범위 확인
- 계획: 처음에는 **미등록(Unlisted)** + 지역 **대한민국**, 가격 무료
- **공개(Public)** 로 되어 있고 미등록으로 바꾸고 싶다면:
  1. 상태(또는 패키지) 화면에서 **검토 취소**
  2. 배포 탭에서 미등록 + 대한민국으로 변경
  3. 임시 저장 → **검토를 위해 제출** (심사 순서는 처음으로 돌아감)
- 공개로 그냥 가도 괜찮으면 그대로 둔다

### 반려되면

- 대시보드와 메일로 온 반려 사유를 확인하고 고친다
- 코드를 고쳤다면 버전을 올려서 다시 묶는다: `npm run pack:ext subs-organizer --bump patch`
- 확장 동작(저장 데이터, 통신, 권한)이 바뀌면 `site/subs-organizer/privacy.html`, `store/subs-organizer/listing.md` 도 같이 고친다

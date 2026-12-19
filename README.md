# X-MAS OFF

크리스마스 관련 콘텐츠를 차단하는 Chrome 확장 프로그램(Manifest V3). WXT + React + TypeScript.

기획과 규약은 스펙 저장소 [yapp-17/extension-spec](https://github.com/yapp-17/extension-spec) 에 있다.

```bash
pnpm install        # 의존성 설치(락 파일 고정)
pnpm run compile    # 타입 검사
pnpm run test       # 단위 테스트(Vitest)
pnpm run build      # 확장 빌드 → .output/chrome-mv3
pnpm run dev        # 개발 모드
```

## 주민 수첩 포인트 연동

- 주민 수첩 주소를 열면 확장 프로그램이 페이지 bridge를 통해 로컬 차단 수와 서버 계정을 연결합니다.
- 주민 수첩에서 닉네임을 저장하면 extension local storage의 UUID와 함께 `POST /users/anonymous`로 등록합니다.
- 차단된 텍스트는 1점, 이미지는 5점으로 `POST /me/points`에 누적 전송합니다. 요청에는 idempotency key를 포함해 재시도 중 중복 적립을 막습니다.
- 랭킹과 내 포인트는 landing page가 `GET /rankings` 및 extension bridge를 통한 `GET /me` 결과로 표시합니다.
- 서버 주소는 `https://yapp17-server.fly.dev`이며, 개발 서버를 바꾸려면 `entrypoints/background.ts`와 주민 수첩 URL을 수정합니다.
- 전송하는 값은 extension UUID, 닉네임, 텍스트/이미지별 차단 개수뿐입니다. 방문 URL과 페이지 내용은 전송하지 않습니다.

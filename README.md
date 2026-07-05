# MY LOOK TAG — 백엔드 서버

브라우저에서 API 키를 직접 노출하지 않도록, 이 서버가 API 호출을 대신 처리합니다.
AI 모델은 **Google Gemini API**를 사용하며, 무료 티어로 충분히 테스트/개인 프로젝트 용도로 쓸 수 있습니다.

```
브라우저 (index.html)  →  내 서버 (/api/recommend)  →  Google Gemini API
                                    ↑
                          .env에 저장된 API 키 사용
```

## VS Code에서 열기

1. 이 폴더(`look-tag-app`) 전체를 VS Code로 열기 (`File > Open Folder...`)
2. 아래 "설치" 단계 진행
3. `.vscode/launch.json`이 포함되어 있어서, `F5` 누르면 바로 서버가 실행됩니다 (`.env` 자동 로드).
   터미널에서 직접 실행하고 싶으면 아래 "실행" 단계 참고.

## 1. 설치

```bash
npm install
```

## 2. API 키 발급 및 설정 (무료)

1. https://aistudio.google.com/apikey 접속 (구글 계정으로 로그인)
2. "Create API key" 클릭해서 키 발급 — 신용카드 등록 없이 무료로 발급됩니다.
3. `.env.example` 파일을 복사해서 `.env` 파일 생성:

```bash
cp .env.example .env
```

4. `.env` 안에 키 입력:
```
GEMINI_API_KEY=발급받은_키_값
PORT=3000
```

> 무료 티어 한도(요청 수/분, 일일 한도 등)는 Google AI Studio 계정 페이지에서 확인할 수 있어요. 개인 테스트/프로젝트 용도로는 충분하지만, 트래픽이 많은 서비스로 키우면 유료 플랜 전환이 필요할 수 있습니다.

## 3. 실행

```bash
npm start
```

`http://localhost:3000` 접속하면 `public/index.html`이 그대로 서빙됩니다.
(개발 중에는 `npm run dev`로 실행하면 파일 저장 시 자동 재시작됩니다.)

## 4. 배포할 때

- Node.js를 지원하는 아무 호스팅(Render, Railway, Fly.io, 자체 서버 등)에 이 폴더 전체를 올리면 됩니다.
- 배포 환경의 환경변수 설정에 `GEMINI_API_KEY`를 등록하세요. `.env` 파일을 그대로 서버에 올리지 마세요(깃 저장소에도 커밋 금지, `.gitignore`에 이미 포함됨).
- 프론트엔드(`public/index.html`)는 항상 상대경로 `/api/recommend`만 호출하므로, 프론트와 백엔드를 같은 도메인에서 서빙하면 별도 설정이 필요 없습니다. 도메인을 분리한다면 `fetch` 주소를 백엔드 URL로 바꾸고 CORS 허용 도메인을 지정해야 합니다.

## 폴더 구조

```
look-tag-app/
├── .vscode/
│   └── launch.json  # VS Code에서 F5로 바로 실행
├── server.js         # Express 서버 + Google Gemini API 프록시
├── package.json
├── .env.example
├── .env              # 직접 생성 (커밋 금지)
├── .gitignore
└── public/
    └── index.html    # 프론트엔드
```

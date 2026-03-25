# Davinci Agent v2 실행 가이드

이 프로젝트는 스튜디오 다빈치의 전문 지식을 바탕으로 인스타그램 카드뉴스를 생성하고 관리하는 AI 에이전트 시스템입니다.

## 🚀 시작하기

### 1. 의존성 설치
터미널에서 아래 명령어를 실행하여 필요한 라이브러리를 설치하세요.

```bash
# Node.js 패키지 설치
npm install

# Playwright 브라우저 설치
npx playwright install chromium

# Python 패키지 설치
pip install -r requirements.txt
```

### 2. 환경 변수 설정
`.env.example` 파일을 복사하여 `.env` 파일을 만들고, 본인의 API 키를 입력하세요.
- `GEMINI_API_KEY`: Google AI Studio에서 발급받은 키
- `INSTAGRAM_ACCESS_TOKEN`: 인스타그램 그래프 API 토큰 (업로드 기능을 위해 필요)

### 3. 서버 실행
```bash
npm start
```

## 🖼️ 카드뉴스 생성 규칙 (v2 고도화)

1. **5장 구성 고정:** 인스타그램 슬라이드 특성에 맞춘 압축형 5장 구성.
2. **번호 체계:** 
   - 1번(타이틀): 번호 없음.
   - 2번~4번: '01', '02', '03' 순차 부여.
   - 5번(엔딩): 번호 없음.
3. **콘텐츠 로직:**
   - **정보성 (70%):** 사용자가 주입한 전문 지식을 바탕으로 유익한 정보 전달.
   - **사연/참여 (30%):** 블로그 사례와 마지막 장 질문을 통한 사용자 소통 유도.
4. **디자인 컨셉:** 매거진/스크랩북 스타일 (폴라로이드 프레임 + 종이 질감).

## 📁 구조 설명
- `src/intelligence`: AI 대본 생성 및 크롤링 로직
- `src/rendering`: HTML 기반 이미지 렌더링 엔진
- `src/backend`: 웹 서버 및 API 서비스
- `src/frontend`: 관리자 대시보드 UI
- `data/knowledge_base`: 사용자가 가르친 전문 지식 저장소

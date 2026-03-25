# EcoCard-AutoBot: 스튜디오 다빈치 지식 통합형 에이전트 파이프라인 (PRD v2)

이 문서는 스튜디오 다빈치의 전문 지식 데이터를 기반으로 인스타그램 카드뉴스를 자동 생성하는 전체 데이터 흐름과 작업 단계를 기술합니다.

```mermaid
graph TD
    subgraph "1. Intelligence Phase (지식 통합 및 분석)"
        A1[data/knowledge_base/raw_data/*.md] --> B{Knowledge Loader}
        A2[user_knowledge.json] --> B
        B -->|지식 병합 및 Context 주입| C[Gemini 2.0 Flash]
        C -->|전문 지식 기반 분석| D[data/knowledge_base/categorized_data]
    end

    subgraph "2. Strategy Phase (5장 구성 콘텐츠 기획)"
        D & B --> E[Brain Engine: brain.js]
        E -->|PRD v2 명세 적용| F{5장 대본 생성}
        F -->|1. 타이틀 / 2-3. 전문지식 / 4. 사례 / 5. 엔딩| G[data/generated_content.json]
    end

    subgraph "3. Execution Phase (비주얼 생성 및 렌더링)"
        G --> H[Gemini Image Generation]
        H -->|슬라이드별 맞춤 배경/폴라로이드| I[output/bg_1~5.png]
        G & I --> J[render_engine.js]
        J -->|HTML/CSS 템플릿 결합| K[Playwright Screenshot]
        K -->|1080x1350 고화질| L[output/card_1~5.png]
    end

    subgraph "4. Publishing Phase (자동 배포)"
        L --> M[Instagram Graph API]
        M --> N[인스타그램 Carousel 업로드]
    end

    style A1 fill:#f9f,stroke:#333,stroke-width:2px
    style B fill:#bbf,stroke:#333,stroke-width:2px
    style G fill:#ff9,stroke:#333,stroke-width:2px
    style L fill:#bfb,stroke:#333,stroke-width:2px
```

## 파이프라인 핵심 요약 (PRD v2 기준)
1. **지식 우선주의 (Knowledge-First):** `raw_data` 폴더의 모든 전문 지식 문서를 최우선으로 분석하여 브랜드의 전문성을 확보합니다.
2. **5장 고정 구성 (5-Slide Structure):**
   - 1번: 타이틀 (번호 미표시)
   - 2~3번: 전문 지식 전달 (번호: 01, 02)
   - 4번: 실제 사례 및 기술 강조 (번호: 03)
   - 5번: 엔딩 및 소통 (번호 미표시)
3. **비주얼 완결성:** 각 슬라이드에 최적화된 배경 이미지를 AI로 생성하고, HTML/CSS 템플릿을 통해 전문 잡지 스타일의 레이아웃으로 렌더링합니다.
4. **자동화 배포:** 최종 렌더링된 5장의 이미지를 인스타그램 Carousel 형식으로 자동 업로드합니다.

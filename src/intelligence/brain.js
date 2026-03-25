const fs = require('fs');
const path = require('path');
const { GoogleGenAI } = require('@google/genai');
require('dotenv').config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

/**
 * 지식 로더: data/source_documents/ 의 자체 자료만 사용 (인터넷 스크래핑 없음)
 *
 * 사용법: data/source_documents/ 폴더에 .md 또는 .txt 파일을 넣으면
 *         다음 카드뉴스 생성 시 자동으로 반영됩니다.
 */
function loadAllKnowledge() {
  const sourceDir = path.join(__dirname, '../../data/source_documents');
  let mergedKnowledge = "";

  // 1차 소스: source_documents/ 폴더 — 운영자가 직접 관리하는 자체 자료
  if (fs.existsSync(sourceDir)) {
    const files = fs.readdirSync(sourceDir).filter(f => f.endsWith('.md') || f.endsWith('.txt'));
    if (files.length === 0) {
      console.warn('>>> [WARN] data/source_documents/ 폴더에 파일이 없습니다.');
    }
    files.forEach(file => {
      const content = fs.readFileSync(path.join(sourceDir, file), 'utf8');
      mergedKnowledge += `\n===== [${file}] =====\n${content}\n`;
      console.log(`>>> 소스 로드: ${file} (${content.length}자)`);
    });
  } else {
    console.error('>>> [ERROR] data/source_documents/ 폴더가 없습니다. 폴더를 생성하고 자료를 추가하세요.');
  }

  // 2차 소스: user_knowledge.json — 웹 UI를 통해 수동으로 추가한 지식
  const userKnowledgePath = path.join(__dirname, '../../data/knowledge_base/user_knowledge.json');
  if (fs.existsSync(userKnowledgePath)) {
    try {
      const uk = JSON.parse(fs.readFileSync(userKnowledgePath, 'utf8'));
      if (uk.brand_philosophy) {
        mergedKnowledge += `\n===== [브랜드 철학] =====\n${uk.brand_philosophy}\n`;
      }
      if (Array.isArray(uk.expert_knowledge) && uk.expert_knowledge.length > 0) {
        mergedKnowledge += `\n===== [운영자 추가 지식] =====\n`;
        uk.expert_knowledge.forEach(k => {
          mergedKnowledge += `- [${k.category}] ${k.topic}: ${k.content}\n`;
        });
      }
    } catch (e) {
      console.warn('>>> [WARN] user_knowledge.json 파싱 실패:', e.message);
    }
  }

  console.log(`>>> 총 지식 로드 완료: ${mergedKnowledge.length}자`);
  return mergedKnowledge;
}

/**
 * 1. 카드뉴스 대본(JSON) 생성
 */
async function generateCardNewsContent(topic = "사진 복원의 가치") {
  const allKnowledge = loadAllKnowledge();
  
  const prompt = `
    당신은 '스튜디오 다빈치'의 전문 브랜드 마케터이자 지식 큐레이터입니다.
    제공된 [전문 지식]을 바탕으로 인스타그램 카드뉴스 5장 대본을 작성하세요.
    단순 요약이 아닌, 브랜드의 전문성과 철학이 느껴지는 '설명형' 콘텐츠여야 합니다.

    [전문 지식 Context]
    ${allKnowledge}

    [주제]
    ${topic}

    [타겟 독자 & 후킹 전략 (매우 중요)]
    - 타겟: 부모님의 젊은 시절 사진을 복원해 선물하려는 2030 자녀, 영정/장수 사진을 준비하는 5060 세대.
    - 타이틀 톤앤매너: 독자가 스크롤을 멈추게 하는 '질문/공감 유도형'. (예: "왜 우리는 부모님의 제일 예뻤던 시절을 잊고 살았을까요?")
    - 금지어 (Negative Prompt): '대박', '초특가', '무조건' 등 상업적인 단어 절대 금지. 가벼운 인터넷 유행어 절대 금지. 진정성 있고 품격 있는 어조 유지.

    [구성 명세 (반드시 5장 고정)]
    1. 슬라이드 1 (타이틀 표지): 
       - headline: [후킹 문구 가이드] 패턴(A~D) 중 하나를 무조건 적용하되, 한눈에 꽂히도록 절대 15자를 넘지 않게 파격적으로 줄일 것.
       - subtext: "" (1번 슬라이드에는 소제목이 들어가면 절대 안 됩니다. 반드시 빈 문자열로 제출하세요.)
    2. 슬라이드 2 (본론 01): [소제목(최대8자)] + [본문(40~50자 이내, 최대 2줄)]. 문장부호 생략, 단어 위주로 시크하게 끊어치기.
    3. 슬라이드 3 (본론 02): [소제목(최대8자)] + [본문(40~50자 이내, 최대 2줄)]. 수식어(아름다운, 놀라운 등) 전면 금지.
    4. 슬라이드 4 (사례/기술): [소제목(최대8자)] + [본문(40~50자 이내, 최대 2줄)]. 철저히 팩트/결과 위주로 짧게.
    5. 슬라이드 5 (엔딩 CTA): 
       - headline: 최대 10자 이내의 아주 짧은 멘트 (예: "추억, 다시 숨 쉬다")
       - subtext: 글자 수를 극단적으로 줄인 2~3단어 구성의 HTML 태그 2~3개만 작성.
         작성 예시:
         <div class="cta-item">✅ 프로필 클릭</div>
         <div class="cta-item">✅ 1:1 상담</div>
         <div class="cta-item">✅ 무료 견적</div>
       - (번호 미표시)

    [디자인 가이드라인 (이미지 프롬프트 생성용)]
    - 매거진/스크랩북 스타일.
    - 인물이 등장할 경우 반드시 '매우 자연스럽고 현실적인 동양인/한국인(Authentic Korean/Asian)'으로 묘사할 것.
    - 각 슬라이드 주제와 일치하는, 인공지능 느낌이 나지 않는 현실적인(photorealistic) 이미지 묘사 (영어).

    [응답 형식]
    - 코드 블록(\`\`\`json), 설명 텍스트 없이 순수 JSON만 응답하세요.
    - 최상위 키: "slides" (배열), "caption" (문자열), "hashtags" (배열).
    - caption: 인스타그램 게시물 본문. 300자 이내, 감성적인 이모지 포함.
    - hashtags: 관련 해시태그 10~15개 배열. 예: ["#스튜디오다빈치", "#영정사진", ...]
    - 각 슬라이드 객체 필드: step(숫자), headline, subtext, image_prompt.
    - [중요] 1번 슬라이드의 subtext는 반드시 "" (빈 문자열)이어야 합니다!
    - [중요] 2~4번 슬라이드의 subtext는 40~50자 이내로 "극단적 압축"을 해야 합니다. 길게 설명하지 말고 핵심 단어만 나열하듯 툭툭 던지세요.
    - subtext에서 가장 핵심적인 구절 1개를 <mark>단어</mark> 형식으로 감싸세요.
  `;

  console.log(">>> [STEP 1] Generating content with gemini-2.5-flash...");

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt
  });

  const text = response.text;
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    let content = JSON.parse(jsonMatch[0]);
    // 5장 고정 확인 및 step 번호 강제 할당 (PRD v2)
    if (content.slides) {
        if (content.slides.length > 5) content.slides = content.slides.slice(0, 5);
        content.slides = content.slides.map((s, idx) => {
            if (idx === 0) {
                s.subtext = ""; // AI가 무시할 경우를 대비하여 1번 슬라이드 소제목 강제 삭제
            }
            return {
                ...s,
                step: idx + 1 // 1부터 5까지 강제 할당
            };
        });
    }
    
    fs.writeFileSync(path.join(__dirname, '../../data/generated_content.json'), JSON.stringify(content, null, 2), 'utf8');
    console.log(">>> [STEP 1] Content JSON (v2) saved successfully.");
    return content;
  }
  throw new Error("JSON parsing failed");
}

/**
 * 2. 각 슬라이드별 배경 이미지 생성
 */
async function generateImagesForSlides(content) {
  console.log(">>> [STEP 2] Generating images with gemini-3.1-flash-image-preview...");

  for (const slide of content.slides) {
    const step = slide.step;
    console.log(`>>> Generating image for Slide ${step}...`);
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-image-preview",
        contents: `${slide.image_prompt}. Featuring authentic Korean/Asian people, highly photorealistic, real documentary photo, unedited raw photography, natural genuine look, definitely NOT AI generated look.`,
        config: {
          responseModalities: ["TEXT", "IMAGE"]
        }
      });

      // 상세 로그 추가
      if (response.candidates && response.candidates[0].content.parts[0].inlineData) {
        const base64Data = response.candidates[0].content.parts[0].inlineData.data;
        const imagePath = path.join(__dirname, `../../output/bg_${step}.png`);
        fs.writeFileSync(imagePath, Buffer.from(base64Data, 'base64'));
        console.log(`>>> Slide ${step} image saved: bg_${step}.png`);
      } else {
        console.warn(`>>> Slide ${step} image generation failed: No inlineData in response.`, JSON.stringify(response.candidates?.[0]?.finishReason));
      }
    } catch (e) {
      console.error(`>>> Slide ${step} failed:`, e.message);
    }
  }
}

async function runPipeline(topic) {
  const content = await generateCardNewsContent(topic);
  await generateImagesForSlides(content);
  console.log(">>> [FINISHED] PRD v2 Pipeline completed!");
}

if (require.main === module) {
  runPipeline("소중한 사진의 디지털 복원").catch(console.error);
}

module.exports = { runPipeline, generateCardNewsContent, generateImagesForSlides };

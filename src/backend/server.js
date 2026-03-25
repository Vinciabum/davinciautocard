const express = require('express');
const path = require('path');
const fs = require('fs');
const bodyParser = require('body-parser');
const archiver = require('archiver');
const { generateCardNewsContent, generateImagesForSlides } = require('../intelligence/brain');
const { renderCards } = require('../rendering/render_engine');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '../frontend')));
app.use('/output', express.static(path.join(__dirname, '../../output')));

// 1. 상태 조회 API
app.get('/api/content', (req, res) => {
  const contentPath = path.join(__dirname, '../../data/generated_content.json');
  if (fs.existsSync(contentPath)) {
    const content = JSON.parse(fs.readFileSync(contentPath, 'utf8'));
    res.json(content);
  } else {
    res.status(404).json({ error: "No content generated yet." });
  }
});

// 2. 새로운 콘텐츠 생성 요청 API
app.post('/api/generate', async (req, res) => {
  try {
    const { topic } = req.body;
    const content = await generateCardNewsContent(topic);
    await generateImagesForSlides(content);
    await renderCards();
    res.json({ success: true, content });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. 지식 학습 API
app.post('/api/knowledge', (req, res) => {
  const { new_knowledge } = req.body;
  if (!new_knowledge || !new_knowledge.trim()) {
    return res.status(400).json({ error: "학습할 지식 내용이 비어 있습니다." });
  }

  const knowledgePath = path.join(__dirname, '../../data/knowledge_base/user_knowledge.json');

  // 파일이 없으면 최소 구조로 초기화
  let knowledge = { brand_philosophy: "", expert_knowledge: [] };
  if (fs.existsSync(knowledgePath)) {
    try {
      knowledge = JSON.parse(fs.readFileSync(knowledgePath, 'utf8'));
    } catch (e) {
      console.error("user_knowledge.json 파싱 실패, 초기화합니다:", e.message);
    }
  }

  // expert_knowledge 필드가 없거나 배열이 아닌 경우 초기화
  if (!Array.isArray(knowledge.expert_knowledge)) {
    knowledge.expert_knowledge = [];
  }

  knowledge.expert_knowledge.push({
    category: "사용자 추가",
    topic: "실시간 학습",
    content: new_knowledge,
    added_at: new Date().toISOString()
  });

  fs.writeFileSync(knowledgePath, JSON.stringify(knowledge, null, 2));
  res.json({ success: true, message: "에이전트가 새로운 지식을 학습했습니다!" });
});

// 4. 이미지 ZIP 다운로드 API
app.get('/api/download', (req, res) => {
  const archive = archiver('zip', { zlib: { level: 9 } });
  res.attachment('davinci_cards.zip');
  archive.pipe(res);
  
  const outputDir = path.join(__dirname, '../../output');
  const files = fs.readdirSync(outputDir).filter(f => f.endsWith('.png'));
  
  files.forEach(file => {
    archive.file(path.join(outputDir, file), { name: file });
  });
  
  archive.finalize();
});

// 5. 인스타그램 캐러셀 업로드 API (Instagram Graph API)
app.post('/api/publish', async (req, res) => {
  const { caption, hashtags } = req.body;

  const accessToken = process.env.INSTAGRAM_ACCESS_TOKEN;
  const pageId = process.env.INSTAGRAM_PAGE_ID;
  const publicUrl = process.env.PUBLIC_URL;

  if (!accessToken || !pageId) {
    return res.status(400).json({ error: "INSTAGRAM_ACCESS_TOKEN, INSTAGRAM_PAGE_ID 환경변수가 설정되지 않았습니다." });
  }
  if (!publicUrl) {
    return res.status(400).json({ error: "PUBLIC_URL 환경변수가 설정되지 않았습니다. 서버의 외부 접근 가능한 주소를 설정하세요. (예: ngrok URL)" });
  }

  const outputDir = path.join(__dirname, '../../output');
  const cardFiles = [];
  for (let i = 1; i <= 5; i++) {
    const filePath = path.join(outputDir, `card_${i}.png`);
    if (fs.existsSync(filePath)) {
      cardFiles.push(`card_${i}.png`);
    }
  }

  if (cardFiles.length === 0) {
    return res.status(400).json({ error: "업로드할 카드 이미지가 없습니다. 먼저 콘텐츠를 생성하세요." });
  }

  const fullCaption = [caption, ...(hashtags || [])].filter(Boolean).join('\n\n');
  const graphBase = `https://graph.facebook.com/v19.0`;

  try {
    console.log(`>>> [PUBLISH] ${cardFiles.length}장 카드 업로드 시작...`);

    // Step 1: 각 이미지를 캐러셀 아이템 컨테이너로 등록
    const containerIds = [];
    for (const file of cardFiles) {
      const imageUrl = `${publicUrl}/output/${file}`;
      const params = new URLSearchParams({
        image_url: imageUrl,
        is_carousel_item: 'true',
        access_token: accessToken
      });
      const response = await fetch(`${graphBase}/${pageId}/media`, {
        method: 'POST',
        body: params
      });
      const data = await response.json();
      if (!response.ok || !data.id) {
        throw new Error(`이미지 컨테이너 생성 실패 (${file}): ${JSON.stringify(data)}`);
      }
      containerIds.push(data.id);
      console.log(`>>> 이미지 컨테이너 등록: ${file} → ${data.id}`);
    }

    // Step 2: 캐러셀 컨테이너 생성
    const carouselParams = new URLSearchParams({
      media_type: 'CAROUSEL',
      children: containerIds.join(','),
      caption: fullCaption,
      access_token: accessToken
    });
    const carouselResponse = await fetch(`${graphBase}/${pageId}/media`, {
      method: 'POST',
      body: carouselParams
    });
    const carouselData = await carouselResponse.json();
    if (!carouselResponse.ok || !carouselData.id) {
      throw new Error(`캐러셀 컨테이너 생성 실패: ${JSON.stringify(carouselData)}`);
    }
    console.log(`>>> 캐러셀 컨테이너 생성: ${carouselData.id}`);

    // Step 3: 발행
    const publishParams = new URLSearchParams({
      creation_id: carouselData.id,
      access_token: accessToken
    });
    const publishResponse = await fetch(`${graphBase}/${pageId}/media_publish`, {
      method: 'POST',
      body: publishParams
    });
    const publishData = await publishResponse.json();
    if (!publishResponse.ok || !publishData.id) {
      throw new Error(`발행 실패: ${JSON.stringify(publishData)}`);
    }

    console.log(`>>> [PUBLISH] 발행 완료. Post ID: ${publishData.id}`);
    res.json({ success: true, post_id: publishData.id, message: "인스타그램에 성공적으로 발행되었습니다." });

  } catch (error) {
    console.error(">>> [PUBLISH ERROR]", error.message);
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Davinci Agent Server running at http://localhost:${PORT}`);
});

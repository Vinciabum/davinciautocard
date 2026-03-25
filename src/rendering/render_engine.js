const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

async function renderCards() {
  const contentPath = path.join(__dirname, '../../data/generated_content.json');
  if (!fs.existsSync(contentPath)) {
    console.error("Generated content not found. Please run brain.js first.");
    return;
  }

  const content = JSON.parse(fs.readFileSync(contentPath, 'utf8'));
  const templatePath = path.join(__dirname, '../../templates/card_template.html');
  const templateHtml = fs.readFileSync(templatePath, 'utf8');

  // 카드 시리즈 제목: 1번 슬라이드 헤드라인을 푸터에 표시
  const seriesTitle = content.slides[0]?.headline || 'STUDIO DAVINCI';

  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setViewportSize({ width: 1080, height: 1350 });

  console.log("Starting card rendering (magazine style)...");

  for (const slide of content.slides) {
    await page.setContent(templateHtml);

    // DOM 조작
    await page.evaluate((data) => {
      const container = document.getElementById('card-container');
      const stepLabel = document.getElementById('step-label');
      const descText = document.getElementById('desc-text');
      const volLabel = document.getElementById('vol-label');
      const seriesTitleEl = document.getElementById('series-title');

      // 컨테이너 클래스 초기화
      container.className = '';
      if (data.step === 1) container.classList.add('title-slide');
      if (data.step === 5) container.classList.add('ending-slide');

      // 헤드라인 (사진 위)
      document.getElementById('title-text').innerText = data.headline;

      // 슬라이드 번호 배지: 1번(타이틀), 5번(엔딩)은 숨김
      if (data.step === 1 || data.step === 5) {
        stepLabel.classList.add('hidden');
      } else {
        stepLabel.classList.remove('hidden');
        const displayStep = data.step - 1;
        stepLabel.innerText = displayStep < 10 ? `0${displayStep}` : `${displayStep}`;
      }

      // 본문 텍스트 (<mark> 하이라이트 태그 허용)
      descText.innerHTML = data.subtext;

      // 텍스트 길이에 따른 폰트 자동 조절
      const textLength = (data.subtext || '').replace(/<[^>]+>/g, '').length;
      descText.classList.remove('long-text', 'very-long-text');
      if (textLength > 200) {
        descText.classList.add('very-long-text');
      } else if (textLength > 130) {
        descText.classList.add('long-text');
      }

      // 매거진 푸터
      volLabel.innerText = `vol.0${data.step}`;
      seriesTitleEl.innerText = data.seriesTitle || 'STUDIO DAVINCI';

    }, { ...slide, seriesTitle });

    // 배경 이미지 주입
    const bgPath = path.join(__dirname, `../../output/bg_${slide.step}.png`);
    if (fs.existsSync(bgPath)) {
      const bgBase64 = fs.readFileSync(bgPath).toString('base64');
      await page.evaluate((base64) => {
        const imgEl = document.getElementById('image-bg');
        if (imgEl) {
          imgEl.style.backgroundImage = `url('data:image/png;base64,${base64}')`;
          imgEl.style.backgroundSize = 'cover';
          imgEl.style.backgroundPosition = 'center top';
        }
      }, bgBase64);
      console.log(`>>> 배경 이미지 적용: Slide ${slide.step}`);
    } else {
      // 배경 이미지 없을 때 어두운 그라디언트로 대체
      await page.evaluate(() => {
        const imgEl = document.getElementById('image-bg');
        if (imgEl) {
          imgEl.style.background = 'linear-gradient(135deg, #2c3e50 0%, #4a5568 100%)';
        }
      });
      console.warn(`>>> 배경 이미지 없음: Slide ${slide.step} — 기본 배경 적용`);
    }

    // 폰트 로딩 대기
    await page.waitForFunction(() => document.fonts.ready);

    // 스크린샷 저장
    const outputPath = path.join(__dirname, `../../output/card_${slide.step}.png`);
    await page.screenshot({ path: outputPath });
    console.log(`>>> 카드 저장: card_${slide.step}.png`);
  }

  await browser.close();
  console.log(">>> 전체 카드 렌더링 완료.");
}

if (require.main === module) {
  renderCards().catch(console.error);
}

module.exports = { renderCards };

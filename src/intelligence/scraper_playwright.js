const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

async function scrapeDavinci() {
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    
    const knowledgeBase = {
        brand_info: "스튜디오 다빈치 (Studio Davinci)",
        location: "인천광역시 남동구 구월로 119 (인천시청역 3번 출구 앞)",
        contact: "032-426-3123",
        features: [
            "MBC '놀면 뭐하니?' 등 다수 방송 출연",
            "사진 복원 및 영정사진 합성 전문",
            "전국 택배 및 카카오톡 온라인 상담 서비스 제공"
        ],
        categories: []
    };

    try {
        console.log("Navigating to Studio Davinci website...");
        await page.goto('http://multistudio.co.kr/', { waitUntil: 'networkidle' });

        // 메뉴 또는 주요 서비스 영역 추출 (예시 기반)
        const services = await page.evaluate(() => {
            const items = [];
            // 실제 사이트 구조에 맞게 셀렉터 조정이 필요할 수 있으나, 
            // 일반적인 홍보 사이트의 텍스트 기반 추출 시도
            const textContent = document.body.innerText;
            return textContent;
        });

        // 간단한 텍스트 분석 및 카테고리화 (브라우저 외부에서 처리하기 위해 데이터만 가져옴)
        knowledgeBase.raw_text = services;

        // 구체적인 서비스 항목 추출 (가정: 특정 클래스나 태그 사용)
        const categories = await page.evaluate(() => {
            const menuItems = Array.from(document.querySelectorAll('a, span, h2, h3'))
                .map(el => el.innerText.trim())
                .filter(text => text.length > 2 && text.length < 20);
            return [...new Set(menuItems)];
        });
        
        knowledgeBase.potential_keywords = categories;

        fs.writeFileSync(
            path.join(__dirname, '../../data/knowledge_base/scraped_data.json'), 
            JSON.stringify(knowledgeBase, null, 2), 
            'utf8'
        );
        console.log("Scraped data saved to data/knowledge_base/scraped_data.json");

    } catch (error) {
        console.error("Scraping failed:", error);
    } finally {
        await browser.close();
    }
}

scrapeDavinci();

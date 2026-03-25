const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const queries = [
    "영정사진 역사 유래",
    "영정사진 트렌드 변화",
    "장수사진 의미 가치",
    "영정사진 제작 방법 변천사",
    "MZ세대 영정사진 웰다잉"
];

const rawDataDir = path.join(__dirname, '../../data/knowledge_base/raw_data');

async function scrapeDeepKnowledge() {
    const browser = await chromium.launch({ headless: true });
    // Set user agent at context level
    const context = await browser.newContext({
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
    });
    const page = await context.newPage();
    
    if (!fs.existsSync(rawDataDir)) {
        fs.mkdirSync(rawDataDir, { recursive: true });
    }

    try {
        for (const query of queries) {
            console.log(`Searching for: ${query}...`);
            const searchUrl = `https://m.search.naver.com/search.naver?query=${encodeURIComponent(query)}`;
            await page.goto(searchUrl, { waitUntil: 'networkidle' });

            const links = await page.evaluate(() => {
                const results = [];
                const anchors = Array.from(document.querySelectorAll('a'));
                for (const a of anchors) {
                    const href = a.href;
                    if (href && (href.includes('blog.naver.com') || href.includes('news.naver.com') || href.includes('post.naver.com'))) {
                        if (!href.includes('search.naver.com') && !href.includes('MySearch')) {
                            results.push(href);
                        }
                    }
                    if (results.length >= 3) break;
                }
                return results;
            });

            console.log(`Found ${links.length} potential links for "${query}".`);

            for (let i = 0; i < links.length; i++) {
                const link = links[i];
                console.log(`Processing [${i+1}/${links.length}]: ${link}`);
                
                try {
                    const targetUrl = link.includes('blog.naver.com') ? link.replace('blog.naver.com', 'm.blog.naver.com') : link;
                    await page.goto(targetUrl, { waitUntil: 'networkidle', timeout: 30000 });
                    
                    const content = await page.evaluate(() => {
                        const title = document.querySelector('title, h1, .se-title-text, .title, .news_end_title')?.innerText || 'No Title';
                        const body = document.querySelector('.se-main-container, article, #content, .post_ct, #dic_area, .news_end, #postViewArea')?.innerText || 'No Content';
                        return { title: title.trim(), body: body.trim() };
                    });

                    if (content.body && content.body.length > 200) {
                        const timestamp = Date.now();
                        const fileName = `deep_knowledge_${timestamp}_${i}.json`;
                        const filePath = path.join(rawDataDir, fileName);
                        
                        const jsonData = {
                            title: content.title,
                            url: link,
                            content: content.body,
                            query: query,
                            scraped_at: new Date().toISOString()
                        };
                        
                        fs.writeFileSync(filePath, JSON.stringify(jsonData, null, 2), 'utf8');
                        console.log(`Successfully saved: ${fileName}`);
                    }
                } catch (err) {
                    console.error(`Error scraping ${link}:`, err.message);
                }
                await page.waitForTimeout(1000);
            }
        }

    } catch (error) {
        console.error("Critical error:", error);
    } finally {
        await browser.close();
        console.log("Finished.");
    }
}

scrapeDeepKnowledge();

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const keywords = ["스튜디오다빈치", "영정사진", "사진복원", "사진합성"];
const rawDataDir = path.join(__dirname, '../../data/knowledge_base/raw_data');

async function scrapeNaverBlog() {
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    
    if (!fs.existsSync(rawDataDir)) {
        fs.mkdirSync(rawDataDir, { recursive: true });
    }

    const allLinks = new Set();

    try {
        for (const keyword of keywords) {
            console.log(`Searching Naver Blogs for: ${keyword}...`);
            const searchUrl = `https://search.naver.com/search.naver?where=blog&query=${encodeURIComponent("인천 " + keyword)}`;
            await page.goto(searchUrl, { waitUntil: 'networkidle' });

            // Extract blog post links
            const links = await page.evaluate(() => {
                return Array.from(document.querySelectorAll('a'))
                    .map(el => el.href)
                    .filter(href => href.includes('blog.naver.com') && /\/\d+$/.test(href))
                    .slice(0, 3); // Limit to top 3 per keyword for efficiency
            });

            links.forEach(link => allLinks.add(link));
        }

        const uniqueLinks = Array.from(allLinks);
        console.log(`Found ${uniqueLinks.length} unique blog posts. Starting extraction...`);

        for (let i = 0; i < uniqueLinks.length; i++) {
            const link = uniqueLinks[i];
            console.log(`Scraping [${i + 1}/${uniqueLinks.length}]: ${link}`);
            
            try {
                const mobileUrl = link.replace('blog.naver.com', 'm.blog.naver.com');
                await page.goto(mobileUrl, { waitUntil: 'networkidle' });
                
                const content = await page.evaluate(() => {
                    const title = document.querySelector('.se-title-text, .se_title, .title')?.innerText || 'No Title';
                    const body = document.querySelector('.se-main-container, .post_ct, .se_component_wrap')?.innerText || 'No Content';
                    return { title, body };
                });

                if (content.body !== 'No Content') {
                    const fileName = `naver_blog_${Date.now()}_${i}.json`;
                    const filePath = path.join(rawDataDir, fileName);
                    
                    const jsonData = {
                        title: content.title,
                        url: link,
                        content: content.body,
                        scraped_at: new Date().toISOString()
                    };
                    
                    fs.writeFileSync(filePath, JSON.stringify(jsonData, null, 2), 'utf8');
                    console.log(`Successfully saved: ${fileName}`);
                }
            } catch (err) {
                console.error(`Failed to scrape ${link}:`, err.message);
            }
            await new Promise(res => setTimeout(res, 1000));
        }

    } catch (error) {
        console.error("Scraping failed:", error);
    } finally {
        await browser.close();
        console.log("Naver Blog multi-keyword scraping finished.");
    }
}

scrapeNaverBlog();

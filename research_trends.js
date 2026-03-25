const { chromium } = require('playwright');

async function research() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  console.log("Searching for '카드뉴스 가독성 디자인 트렌드' on Naver...");
  await page.goto('https://search.naver.com/search.naver?where=nexearch&sm=top_hty&fbm=0&ie=utf8&query=카드뉴스+가독성+디자인+트렌드');
  
  const results = await page.$$eval('.api_txt_lines', nodes => {
    return nodes.slice(0, 5).map(node => {
      return `[Text]: ${node.innerText}\n`;
    });
  });

  console.log("=== Research Results ===");
  results.forEach(r => console.log(r));

  await browser.close();
}

research().catch(console.error);

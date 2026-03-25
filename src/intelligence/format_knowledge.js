const fs = require('fs');
const path = require('path');

const RAW_DATA_DIR = path.join(__dirname, '../../data/knowledge_base/raw_data');

/**
 * 파일 이름에서 특수문자를 제거하고 AI 친화적인 이름으로 변환합니다.
 */
function sanitizeFileName(name) {
    return name
        .replace(/[^\w\sㄱ-힣]/g, '') // 특수문자 제거 (한글, 영문, 숫자, 공백 유지)
        .replace(/\s+/g, '_')         // 공백을 언더바로 변환
        .substring(0, 50);            // 너무 길지 않게 자름
}

async function renameAndConvertToMd() {
    const files = fs.readdirSync(RAW_DATA_DIR);
    
    for (const file of files) {
        if (file.endsWith('.json') && file !== 'user_knowledge.json' && file !== 'scraped_data.json') {
            const filePath = path.join(RAW_DATA_DIR, file);
            let data;
            try {
                data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
            } catch (e) {
                console.error(`Failed to parse ${file}:`, e.message);
                continue;
            }

            const title = data.title || 'Untitled';
            const content = data.content || '';
            const url = data.url || 'No URL';
            const category = data.category || data.query || 'General';

            // 마크다운 내용 구성
            const mdContent = `# ${title}\n\n**Category:** ${category}\n**Source:** ${url}\n**Date:** ${data.scraped_at || new Date().toISOString()}\n\n---\n\n${content}`;

            // 새 파일 이름 생성
            const baseName = sanitizeFileName(title);
            const newFileName = `${baseName}.md`;
            const newFilePath = path.join(RAW_DATA_DIR, newFileName);

            // 파일 저장 및 기존 JSON 삭제
            fs.writeFileSync(newFilePath, mdContent, 'utf8');
            fs.unlinkSync(filePath);
            console.log(`Converted: ${file} -> ${newFileName}`);
        }
    }
    console.log("All knowledge files converted to Markdown with AI-friendly names.");
}

renameAndConvertToMd();

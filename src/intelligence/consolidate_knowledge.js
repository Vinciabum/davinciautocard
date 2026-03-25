const fs = require('fs');
const path = require('path');

const RAW_DATA_DIR = path.join(__dirname, '../../data/knowledge_base/raw_data');
const OUTPUT_JSON = path.join(__dirname, '../../data/knowledge_base/user_knowledge.json');

const keywords = ["스튜디오다빈치", "영정사진", "사진복원", "사진합성"];

/**
 * JSON 파일들을 읽어 하나의 지식 베이스(user_knowledge.json)로 통합하고 키워드별로 분류합니다.
 * 기존 파일의 brand_philosophy, expert_knowledge는 덮어쓰지 않고 보존합니다.
 */
function consolidateKnowledge() {
    const files = fs.readdirSync(RAW_DATA_DIR);

    // 기존 파일에서 수동 작성 필드 보존 (웹 UI 주입 데이터 유실 방지)
    let existingPhilosophy = "기억을 복원하고, 순간을 완성하는 이미지 전문 스튜디오";
    let existingExpertKnowledge = [];
    if (fs.existsSync(OUTPUT_JSON)) {
        try {
            const existing = JSON.parse(fs.readFileSync(OUTPUT_JSON, 'utf8'));
            if (existing.brand_philosophy) existingPhilosophy = existing.brand_philosophy;
            if (Array.isArray(existing.expert_knowledge)) existingExpertKnowledge = existing.expert_knowledge;
        } catch (e) { /* 무시 */ }
    }

    const knowledgeBase = {
        brand_name: "스튜디오 다빈치",
        brand_philosophy: existingPhilosophy,
        expert_knowledge: existingExpertKnowledge,
        last_updated: new Date().toISOString(),
        categories: {
            "스튜디오다빈치": [],
            "영정사진": [],
            "사진복원": [],
            "사진합성": [],
            "기타": []
        }
    };

    files.forEach(file => {
        // user_knowledge.json 자체는 무시
        if (file === 'user_knowledge.json') return;

        if (file.endsWith('.json')) {
            const filePath = path.join(RAW_DATA_DIR, file);
            let data;
            try {
                data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
            } catch (e) {
                console.error(`Failed to parse ${file}:`, e.message);
                return;
            }
            
            const title = data.title || 'No Title';
            const url = data.url || 'No URL';
            const body = data.content || '';

            const entry = {
                source_file: file,
                title,
                url,
                content: body.substring(0, 1500) // 좀 더 넉넉하게 1500자
            };

            // 키워드 매칭 및 분류
            let matched = false;
            keywords.forEach(kw => {
                // 키워드 매칭 (공백 제거 후 비교로 검색 정확도 향상)
                const searchContent = (title + body).replace(/\s+/g, '');
                const searchKeyword = kw.replace(/\s+/g, '');
                
                if (searchContent.includes(searchKeyword)) {
                    knowledgeBase.categories[kw].push(entry);
                    matched = true;
                }
            });

            if (!matched) {
                knowledgeBase.categories["기타"].push(entry);
            }
        }
    });

    // 결과를 JSON으로 저장
    fs.writeFileSync(OUTPUT_JSON, JSON.stringify(knowledgeBase, null, 2), 'utf8');
    console.log(`Knowledge consolidated successfully into ${OUTPUT_JSON}`);
}

consolidateKnowledge();

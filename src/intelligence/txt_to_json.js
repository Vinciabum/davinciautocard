const fs = require('fs');
const path = require('path');

const RAW_DATA_DIR = path.join(__dirname, '../../data/knowledge_base/raw_data');

function convertTxtToJson() {
    const files = fs.readdirSync(RAW_DATA_DIR);
    
    files.forEach(file => {
        if (file.endsWith('.txt')) {
            const filePath = path.join(RAW_DATA_DIR, file);
            const content = fs.readFileSync(filePath, 'utf8');
            
            const lines = content.split('\n');
            const title = lines.find(l => l.startsWith('Title:'))?.replace('Title:', '').trim() || 'No Title';
            const url = lines.find(l => l.startsWith('URL:'))?.replace('URL:', '').trim() || 'No URL';
            const body = content.split(url)[1]?.trim() || content;

            const jsonData = {
                title,
                url,
                content: body
            };

            const outputFileName = file.replace('.txt', '.json');
            const outputPath = path.join(RAW_DATA_DIR, outputFileName);
            
            fs.writeFileSync(outputPath, JSON.stringify(jsonData, null, 2), 'utf8');
            console.log(`Converted ${file} to ${outputFileName}`);
        }
    });
}

convertTxtToJson();

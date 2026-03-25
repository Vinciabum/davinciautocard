const { runPipeline } = require('./src/intelligence/brain.js');
const { renderCards } = require('./src/rendering/render_engine.js');

async function startTask() {
  const topic = "갑작스러운 상황에도 완벽한 영정사진 제작, 스튜디오 다빈치의 전문성";
  console.log(`>>> Starting Card News generation for: ${topic}`);
  await runPipeline(topic);
  await renderCards();
  console.log(">>> [SUCCESS] Funeral Photo Card News created successfully!");
}

startTask().catch(console.error);

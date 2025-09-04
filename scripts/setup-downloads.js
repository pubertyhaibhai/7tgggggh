
const fs = require('fs-extra');
const path = require('path');

async function setupDownloads() {
  const downloadsDir = path.join(__dirname, '..', 'public', 'downloads');
  await fs.ensureDir(downloadsDir);
  
  // Create .gitkeep to ensure directory is tracked
  const gitkeepPath = path.join(downloadsDir, '.gitkeep');
  if (!fs.existsSync(gitkeepPath)) {
    await fs.writeFile(gitkeepPath, '');
  }
  
  console.log('Downloads directory setup complete');
}

setupDownloads().catch(console.error);

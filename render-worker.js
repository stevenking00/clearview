const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');

const sampleJobPath = path.join(__dirname, 'config', 'sample-job.json');
const jobData = JSON.parse(fs.readFileSync(sampleJobPath, 'utf8'));

const targetFormats = [
  { name: '9-16', width: 1080, height: 1920 },
  { name: '1-1',  width: 1080, height: 1080 },
  { name: '16-9', width: 1920, height: 1080 }
];

async function executeMultiFormatRender(job) {
  const browser = await chromium.launch({
    headless: true,
    args: ['--disable-dev-shm-usage', '--no-sandbox']
  });

  const context = await browser.newContext();
  const page = await context.newPage();

  const templatePath = path.join(__dirname, 'template', 'index.html');
  await page.goto(`file://${templatePath}`);

  const totalFrames = job.renderConfig.fps * job.renderConfig.duration;

  for (const format of targetFormats) {
    const formatFramesDir = path.join(__dirname, 'frames', format.name);
    fs.mkdirSync(formatFramesDir, { recursive: true });

    await page.setViewportSize({ width: format.width, height: format.height });

    const overrides = job.formatOverrides?.[format.name] || {};
    const mergedState = { ...job.state, ...overrides };

    await page.evaluate((data) => window.hydrateScene(data), mergedState);
    await page.evaluate(async () => await window.waitUntilReady());

    for (let frame = 0; frame < totalFrames; frame++) {
      await page.evaluate(async (f) => await window.tick(f), frame);
      const frameName = `${String(frame).padStart(4, '0')}.png`;
      await page.screenshot({
        path: path.join(formatFramesDir, frameName),
        type: 'png'
      });
    }

    const outputPath = path.join(__dirname, `output-${format.name}.mp4`);
    const ffmpegCmd = `ffmpeg -y -framerate ${job.renderConfig.fps} -i "${path.join(formatFramesDir, '%04d.png')}" -c:v libx264 -pix_fmt yuv420p -crf 18 -movflags +faststart "${outputPath}"`;

    try {
      execSync(ffmpegCmd, { stdio: 'ignore' });
      console.log(`Compiled: ${format.name} -> ${outputPath}`);
    } catch (err) {
      console.error(`Failed: ${format.name}`, err.message);
    }

    fs.rmSync(formatFramesDir, { recursive: true, force: true });
  }

  await browser.close();
}

executeMultiFormatRender(jobData);

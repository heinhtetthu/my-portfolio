// Makes resume and cover letter PDFs for the main site and every country in content.json.
// The deploy runs this, so the PDFs are not kept in git.
// Usage: node tools/make-pdfs.js [path to Chrome]
const fs = require('fs');
const http = require('http');
const path = require('path');
const puppeteer = require('puppeteer-core');

const PUBLIC = path.join(__dirname, '..', 'public');
const DOCUMENTS = ['resume', 'cover-letter'];
const CONTENT_TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

function serve(request, response) {
  const file = path.join(PUBLIC, decodeURIComponent(request.url.split('?')[0]));
  fs.readFile(file, (error, content) => {
    if (error) return response.writeHead(404).end();
    const type = CONTENT_TYPES[path.extname(file)] || 'application/octet-stream';
    response.writeHead(200, { 'content-type': type }).end(content);
  });
}

async function main() {
  const server = http.createServer(serve);
  await new Promise((ready) => server.listen(0, ready));
  const { places } = JSON.parse(fs.readFileSync(path.join(PUBLIC, 'content.json'), 'utf8'));
  const countries = (places?.list || []).map((place) => place.slug).filter(Boolean);
  const browser = await puppeteer.launch({
    executablePath: process.argv[2] || process.env.CHROME_PATH || '/usr/bin/google-chrome',
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage();
  for (const country of ['', ...countries]) {
    for (const name of DOCUMENTS) {
      const query = country && `?for=${country}`;
      await page.goto(`http://localhost:${server.address().port}/${name}.html${query}`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('html[data-ready]', { timeout: 15000 });
      await page.evaluate(() => document.fonts.ready);
      const file = `${name}${country && `-${country}`}.pdf`;
      await page.pdf({ path: path.join(PUBLIC, file), preferCSSPageSize: true, printBackground: true });
      console.log('made', file);
    }
  }
  await browser.close();
  server.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

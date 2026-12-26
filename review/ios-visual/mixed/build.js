import fs from 'node:fs';
import { chromium } from 'playwright';
const { serve } = await import(process.argv[2] + '/tools/serve.js');
const site = await serve(),
  browser = await chromium.launch({ executablePath: '/usr/bin/chromium' });
try {
  const page = await browser.newPage();
  await page.route('**/roles.js', (r) => r.fulfill({ path: 'roles.js' }));
  await page.goto(site.url + 'src/settings.js');
  let records = {};
  for (const id of 'ABCDE') {
    const { png, masks, ...meta } = await page.evaluate(async (id) => (await import('/roles.js')).render(id), id);
    for (const [name, data] of Object.entries(masks))
      fs.writeFileSync('masks/' + id + name + '.png', Buffer.from(data, 'base64'));
    fs.writeFileSync(id + '.png', Buffer.from(png, 'base64'));
    records[id] = meta;
  }
  fs.writeFileSync('measurements.json', JSON.stringify(records, null, 2));
} finally {
  await browser.close();
  site.close();
}

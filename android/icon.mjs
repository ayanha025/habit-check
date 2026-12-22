// public/icon.svg → 안드로이드 아이콘(적응형). 바탕은 색, 그림은 가운데 안전 영역(66/108)에 둔다.
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const res = process.argv[2];
const here = import.meta.dirname;
const svg = readFileSync(path.join(here, '../public/icon.svg'), 'utf8');
const bg = svg.match(/<rect[^>]*fill="(#\w+)"/)[1];
const art = svg.replace(/<rect[^>]*\/>/, '');
mkdirSync(path.join(res, 'mipmap-xxxhdpi'), { recursive: true });
mkdirSync(path.join(res, 'mipmap-anydpi-v26'), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 432, height: 432 } });
await page.setContent(`<style>body{margin:0;display:grid;place-items:center;height:432px}svg{width:300px;height:300px}svg svg{width:320px;height:384px}</style>${art}`);
await page.screenshot({ path: path.join(res, 'mipmap-xxxhdpi/ic_fore.png'), omitBackground: true });
await browser.close();
writeFileSync(
  path.join(res, 'mipmap-anydpi-v26/ic_launcher.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background><color android:color="${bg}" /></background>
  <foreground android:drawable="@mipmap/ic_fore" />
</adaptive-icon>
`,
);

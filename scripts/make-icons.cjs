'use strict';
// Render scripts/icon.svg into the app icons: icon-512.png and icon-192.png (listed in
// manifest.webmanifest) and the 180 px iOS touch icon. Run node scripts/release.cjs afterwards.
// The committed PNGs were also recompressed losslessly with Pillow (optimize=True), which halves their size.
// Needs Playwright and Chromium. CHROME may point to the Chromium executable.
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const svg=fs.readFileSync(path.join(__dirname,'icon.svg'));
const targets={'icon-512.png':512,'icon-192.png':192,'apple-touch-icon.png':180};
(async()=>{
  const {chromium}=require('playwright');
  const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
  const src='data:image/svg+xml;base64,'+svg.toString('base64');
  for(const [file,size] of Object.entries(targets)){
    const page=await browser.newPage({viewport:{width:size,height:size},deviceScaleFactor:1});
    await page.setContent('<html><body style="margin:0"><img style="display:block" width="'+size+'" height="'+size+'" src="'+src+'"></body></html>');
    await page.waitForFunction(()=>document.images[0].complete&&document.images[0].naturalWidth>0);
    fs.writeFileSync(path.join(root,file),await page.screenshot({omitBackground:false}));
    await page.close();
    console.log('wrote '+file+' '+size+'x'+size);
  }
  await browser.close();
})().catch(error=>{console.error(error);process.exit(1);});

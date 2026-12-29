import {resolve} from 'node:path';

// Set WATER_CONTROL to a local folder containing the corresponding six
// source files at the comparison instant. Never route the lake or optics.
export async function comparison(page) {
  const folder=process.env.WATER_CONTROL;
  if(!folder)return;
  for(const file of ['birds.js','avifauna/anatomy.js','avifauna/feathers.js',
                     'avifauna/water.js','llaviucu/birds.js','wildlife.js']){
    await page.route('**/flight/js/'+file+'*',route=>route.fulfill({
      path:resolve(folder,file),contentType:'text/javascript'
    }));
  }
}

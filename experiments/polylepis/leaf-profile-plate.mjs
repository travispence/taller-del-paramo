// Fixed-size field and specimen canvases reproduce the scale of the stage 30 plate.
export async function captureLeafPlate(page, url, stage, preset, output) {
  await page.goto(new URL('/lab/', url).href);
  await page.evaluate(async ({stage, preset}) => {
    const {drawField} = await import('/lab/polylepis-field.mjs');
    const {drawSpecimenLeaf} = await import('/lab/polylepis-leaves.mjs');
    const style = document.createElement('style');
    style.textContent = `
      *{box-sizing:border-box}
      body{margin:0;font:16px system-ui,sans-serif;color:#243329;background:#f2f1e9}
      main{padding:22px 28px 16px}
      h1{margin:0;font:32px Georgia,serif}
      p{margin:5px 0 15px;color:#4a594a}
      .grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
      article{border:1px solid #c5cbbd;background:#fbfbf4;padding:11px}
      h2{font:italic 23px Georgia,serif;margin:0 0 7px}
      .pair{display:flex;align-items:center;gap:6px}
      .field{width:69%;height:283px}
      .blade{width:30%;height:255px}
      .caption{margin:9px 0 0;font-size:15px;line-height:1.35}
      .source{margin-top:14px;font-size:14px}
      h2,.caption,.source{color:#233828}
    `;
    document.head.replaceChildren(style);
    document.documentElement.lang = 'es';
    document.body.innerHTML = `<main>
      <h1>Cuatro especies de <i>Polylepis</i> en el Cajas</h1>
      <p>Modelo foliar · misma rama, cámara y escala en las cuatro vistas. A la derecha, una hoja del modelo ampliada a escala común.</p>
      <div class="grid"></div>
      <p class="source">Boza Espinoza y Kessler (2022), figuras 14, 55, 57 y 106 · Herbario Azuay, ejemplares HA 314 y HA 5455.</p>
    </main>`;
    const grid = document.querySelector('.grid');
    for (const {id, description} of preset.species) {
      const panel = document.createElement('article');
      panel.innerHTML = '<h2></h2><div class="pair"><canvas class="field"></canvas><canvas class="blade"></canvas></div><p class="caption"></p>';
      panel.querySelector('h2').textContent = 'Polylepis ' + id;
      panel.querySelector('.caption').textContent = description;
      grid.appendChild(panel);
      drawField(panel.querySelector('.field'), {...preset.tree, stage, leafProfile:id});
      const canvas = panel.querySelector('.blade');
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
      const ctx = canvas.getContext('2d');
      const {scale, seed} = preset.specimen;
      const project = ([x,y,z]) => [canvas.width / 2 + scale*x, canvas.height*.90 - scale*y, z];
      drawSpecimenLeaf(ctx, {stage, view:'foliage', leafProfile:id, project, scale}, seed);
      ctx.fillStyle = '#40513f';
      ctx.fillRect(8, canvas.height-10, scale*.01, 2);
      ctx.font = '11px system-ui';
      ctx.fillText('1 cm', 8, canvas.height-15);
    }
  }, {stage, preset});
  await page.locator('main').screenshot({path:output, quality:94});
}

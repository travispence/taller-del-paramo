import {drawField} from './polylepis-field.mjs';
import {prepareBark} from './polylepis-bark.mjs';

const canvas = new OffscreenCanvas(1, 1);
self.onmessage = async ({data: {state, viewport, preview}}) => {
  try {
    if (!preview) await prepareBark(state.stage);
    drawField(canvas, {...state, fitView: true, preview}, viewport);
    const image = canvas.transferToImageBitmap();
    self.postMessage({image}, [image]);
  } catch (error) {
    self.postMessage({error: String(error)});
  }
};

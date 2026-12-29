export const sites=[
  ['mamamag','Taitachugo–Mamamag',5699,2985,790,['4d2f70dadef4']],
  ['togllacocha','Togllacocha',-83,-125,740,['f5b254e93aed','7369b408174b']],
  ['pools','Summit pools',1730,4190,940,['a184070f33af']],
  ['barrancos','Barrancos',8230,-374,810,['ec2cfdf3c40f','1cbc99b87f0b']],
  ['stream','Highland stream',4510,2609,840,['cb6468b8c43f']],
  ['unidas','Lagunas Unidas',3340,-3000,840,['2e999c9fef47','c72479781605']],
  ['hunanchi','Hunanchi',1397,7872,980,['1f0f5d4dc095']],
  ['meanders','River bends · southeast',9347,7947,960,[],
    'Compare the winding dark channel with the blue game field. Small shifts between them make broad additions risky. Keep the channel clear.'],
  ['road','Roadside meadow',8012,-2482,960,[],
    'The largest initial candidate crossed a meadow near the road. Tracks, buildings and grass make this ambiguous, so the surrounding 380 m is held for review.'],
  ['north','Northern lake shelf',6249,-8830,960,[],
    'Compare the fine green margins between the pools with the coarser game shoreline. Dark areas could be shadow or open water.'],
  ['region','All Cajas',1600,0,19880,[]]
];
export const notes={
  '4d2f70dadef4':'A narrow fringe of reeds crosses the foreground. Look for sheltered inlets and open water between clumps. The photo only shows part of this bank.',
  f5b254e93aed:'A winding channel splits the gold and green mats below the camera. Pink flags possible water or shadow within the existing game field. Keep the channel clear.',
  '7369b408174b':'Bright low vegetation reaches an irregular waterline here. The opposite rocky slope stays open.',
  a184070f33af:'Small pools occupy a sheltered valley floor. The camera looks down on them from higher ground.',
  ec2cfdf3c40f:'A broad, exposed lake bed can look like wet vegetation from above. Check for seasonal water before adding plants.',
  '1cbc99b87f0b':'Dark woodland covers the slope above the lake. A dark aerial patch here can be shade.',
  cb6468b8c43f:'Fast water cuts through tussocks. A stream alone is weak evidence for a broad wetland.',
  '2e999c9fef47':'A thin green strip borders the lake below a wooded slope. Preserve the open water and tree line.',
  c72479781605:'This path runs under trees. Use it to check whether the study mistakes damp woodland for open marsh.',
  '1f0f5d4dc095':'Rock, tussocks and small pools meet here. Check for low shelves between the outcrops.'
};
export const colors={camera:'#fff9e9',base:'#77baff',added:'#61ffcd',review:'#ffbc63',check:'#f699ce'};
export function legend(layer){
  if(layer==='air')return [];
  const keys=[['base','Game wetland potential']];
  if(layer==='study')keys.push(['added','Possible addition'],['review','Needs review'],['check','Check shoreline']);
  return keys;
}
export const fallback='The pin marks the camera. Distant subjects can be well outside this area.';
export function reading(p){
  const [base,added,review]=p.near;
  return 'Within 300 m of the camera · '+base.toFixed(2)+' ha in game, '+added.toFixed(2)+' ha proposed, '+review.toFixed(2)+' ha for review.';
}
export function report(data){
  return Math.round(data.base)+' ha meet the game threshold. The study suggests '+Math.round(data.added)+' ha more and sets aside '+Math.round(data.review)+' ha for review. Colour and terrain give clues to wet ground. They cannot confirm saturation.';
}
const blue=[95,166,255,155],mint=[60,255,183,184],amber=[255,170,51,150];
const palettes={base:[null,blue,blue,null,null,null,blue],study:[null,blue,blue,mint,amber,null,[255,134,197,170]]};
export function color(v,layer){return palettes[layer][v];}

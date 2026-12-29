// Photographic plates already arranged by the observer. A single plate
// may include several ages, bearings, or frames of the same movement.
// Keep each visit beside its evidence. The poster may be a later frame.
export const films=[
  {name:'Sword-billed Hummingbird',id:'sword-billed-hummingbird',still:'thickets/47-sword',clip:'thickets/47-sword',
   group:'Flower visits',plant:'plant:fuchsia-vulcanica',lens:'9.78×',note:'A sword-bill comes in from the right, steadies below a hanging fuchsia, probes and backs away. Watch the angle of the bill as the wings reverse.'},
  {name:'Black-tailed Trainbearer',id:'black-tailed-trainbearer',still:'thickets/47-train',clip:'thickets/47-train',
   group:'Flower visits',plant:'plant:ribes-lehmannii',lens:'4.12×',note:'A male rises to a currant flower. The long outer tail feathers diverge and flex as he steadies, feeds and turns away.'},
  {name:'Doe and buck',id:'deer',variant:1,still:'motion/19-buck-visit',clip:'mammals/deer/19-buck-visit',
   group:'Toreadora',lens:'24×',note:'At 25 metres the deer turn towards the observer. Watch the ears and the rise of the buck’s neck. A fixed viewpoint follows his muzzle.'},
  {name:'A fawn at grass level',id:'deer',variant:2,still:'motion/19-fawn-visit',clip:'mammals/deer/19-fawn-visit',
   group:'Toreadora',lens:'24×',note:'Look between the tall clumps for a line of pale spots. The fawn lifts its head, feeds and turns back towards the doe, seen from 38 metres.'},
  {name:'Following the doe',id:'deer',variant:2,still:'motion/24-fawn-visit',clip:'mammals/deer/24-fawn-visit',
   group:'Toreadora',lens:'24×',note:'The fawn walks past the doe, disappears behind the grass, doubles back and catches up. The camera pans from another angle at 38 metres.'},
  {name:'Llama at Luspa',id:'llama',still:'motion/14-luspa-1',clip:'mammals/llama/14-luspa-1',
   group:'On the hillside',lens:'6×',note:'The pale llama lowers its head to feed among yellow flowers. Follow the weight shifting between its feet as it looks up and walks.'},
  {name:'Andean rabbit',id:'rabbit',still:'motion/32-rabbit-visit',clip:'mammals/highlands/32-rabbit-visit',
   group:'On the hillside',lens:'24×',note:'A rabbit grazes, washes its face twice and looks up. Watch for its lids closing just ahead of each paw.'},
  {name:'Spectacled bear',id:'bear',still:'motion/32-bear-visit',clip:'mammals/highlands/32-bear-visit',
   group:'On the hillside',lens:'12×',note:'A bear noses through the tall grass, lifts its head, rakes the turf and turns. The stalks partly obscure its paws.'},
  {name:'Claws in the grass',id:'bear',still:'motion/41-bear-visit',clip:'mammals/highlands/41-bear-visit',
   group:'Mamamag',lens:'24×',note:'A bear works the turf 15.6 metres away. Watch the cut stems lift between its claws in the second half. This two-second detail begins after the nearby grass resolves.'},
];
for(const f of films)f.study=f.clip.slice(0,f.clip.lastIndexOf('/'))+'/README.md';
const filmRows={'Field films':films.map(f=>[f.name,f.still])};
export const albums={
  motion:{title:'Field films',id:films[0].id,rows:filmRows},
  'birds/bark':{
    title:'Woodpeckers',id:'crimson-woodpecker',rows:{
      'At the trunk':[['Notebook and side view','field'],['Opening view','opening'],['Higher magnification','zoom'],['A gap in the leaves','shade']],
      'The strike':[['Changing the bill','chisel'],['Feet and tail','climb'],['Three ways up','steps'],['Counterweight','balance'],['A quiet perch','quiet']],
      'Bark and plumage':[['The three birds','plumage'],['Crests','crest'],['Around the eye','eyes'],['Wing markings','diamonds'],['Claws','claws'],['Tail feathers','prop']],
    },
  },
  'birds/water':{
    title:'Waterbirds',id:'grebe',
    rows:{
      'In the field':[['Silvery Grebe','grebe'],['Night-heron at Llaviucu','reed'],['Diving sequences','dive'],['Down to feed','dabble'],['Probing the shore','probe'],['Preening','preen']],
      'At the waterline':[['Three diving birds','section-dive'],['Paddling feet','feet'],['Surfaces and rises','section-rise'],['Tail up','section-dabble'],['Reach and strike','section-strike'],['Coot shields','section-shields']],
      'Compare the birds':[['Turn and roll','roll'],['Bills','bills'],['Neck contours','necks'],['Spotted breasts','spots'],['A stiff tail','stiff-tail'],['Swimming','swim']],
    },
  },
  'birds/scrub':{
    title:'Perching birds',id:'azaras-spinetail',
    rows:{
      'Spinetails and allies':[['Azara’s Spinetail at 24×','viburnum'],['Chat-tyrant at 12×','hesperomeles'],['Throat markings','throat'],['Outer feathers','tips'],['Earlier lineup','scrub-earlier'],['Refined lineup','scrub-kept']],
      'Related forms':[['Allies in profile','allies-kept'],['Earlier allies','allies-earlier'],['Three views','perchers-kept'],['Earlier views','perchers-earlier'],['Silhouettes','skyline']],
    },
  },
  'birds/lookalikes':{
    title:'Similar birds',id:'agile-tit-tyrant',
    rows:{
      'Identify the bird':[['Sixteen birds at 12×','mist-sun'],['Reverse side','mist-shade'],['Open wings','mist-flight']],
      'Before and after':[['First lineup','dawn-sun'],['Same order, revised','mist-matched-sun'],['Underwings','dawn-flight'],['Underwings, revised','mist-matched-flight'],['Overhead','dawn-overhead'],['Overhead, revised','mist-matched-overhead'],['Details','passes']],
      'Among the leaves':[['Grass Wren','grass-wren-64'],['Plain-colored Seedeater','plain-colored-seedeater-64'],['Agile Tit-Tyrant','agile-tit-tyrant-64']],
    },
  },
  'trees/panicle':{
    title:'Miconia and toucan',id:'plant:miconia',
    rows:{
      'Following the fruit':[['Bill contact','bite'],['Original perch','first'],['Revised perch','perch'],['Wider field at 12×','near'],['Tight crop at 36×','narrow']],
      'Paired leaves':[['Fruit stem','riser'],['Growth trials','shoots'],['Developing berries','fruit'],['Reverse side','opposite'],['Attachment points','contacts']],
    },
  },
  'plants/composites':{
    title:'Composite flower heads',id:'plant:baccharis',
    rows:{
      'The meadow':[['Flowers at 24×','visit'],['Original heads','first'],['At the landing','bee'],['Supporting shoots','meadow']],
      'Inside the flower':[['A golden head','gold'],['At the rim','rims'],['The back of the head','rear'],['Trial forms','stages']],
    },
  },
  'small/visits':{
    title:'Small movements',id:'tailless-bat',
    rows:{
      'A bat at dusk':[['The approach','bat'],['Turning in air','face'],['Over the shoulder','coat'],['12×','anoura-12x'],['24×','anoura-24x']],
      'A bee takes off':[['Leaving the bloom','bee'],['Feet in flight','leg'],['The full turn','circuit']],
      'Leaf and flower':[['Watching from a leaf','frog'],['Between flowers','flight'],['At the nectar','sip'],['An underwater visitor','feelers']],
    },
  },
  'birds/grip':{
    title:'Toucan · grip',id:'mountain-toucan',
    rows:{
      'Balance on the branch':[['Stance and reach','balance'],['Taking a berry','pluck'],['Anatomy at 24×','survey'],['Opposite bearings','angles'],['Hock trials','search']],
    },
  },
  'trees/stand':{
    title:'Llaviucu · forest edge',id:'plant:myrcianthes',
    rows:{
      'Canopy openings':[['Inside the wood','walk'],['Above the path','rise'],['Arrayán from the path','arrayan'],['Crown spacing','reach'],['Opening a view','remove'],['Leaf sheets','sheets']],
      'Garden in the branches':[['Attached plants at 6×','mounted'],['Bromeliad','bromeliad'],['Edge trial','edge'],['New shoots at 24×','infill']],
      'A visitor at the flower':[['Swordbill','nectar'],['Earlier pass','nectar-03'],['Allowed opening','nectar-mask']],
      'Toucan at the fruit':[['Feeding visit','fruit'],['Earlier pass','fruit-03'],['Allowed opening','fruit-mask']],
    },
  },
  'trees/mature':{
    title:'Mature trees',id:'plant:myrcianthes',
    rows:{
      'Bark and roots':[['Nine trunks','trunks'],['Root shoulders','feet'],['Pigment','channels'],['Upward view','under'],['Streaks','streaks'],['Broken branch','callus']],
      'San Antonio trees':[['Grove','grove'],['Arrayán','myrcianthes'],['Jigua','ocotea'],['Sarar','weinmannia'],['Forks','arms'],['Terminal shoot','shoot'],['Leaves','leaf']],
      'A moving lens':[['Orchid base at 12×','selector'],['Mounted subjects','scan'],['Host and epiphyte','mounted'],['At the fork','watch'],['Step back','gap'],['Feeding visit','visit'],['Swordbill','nectar']],
    },
  },
  'plants/forest':{
    title:'Vines and orchids',id:'plant:passiflora',
    rows:{
      'Passionflower vine':[['Flower and vine','detail'],['Earlier branch','start'],['Changes at the nectar stop','stepping'],['Side view','studies'],['Approach','approach'],['Two angles at 24×','flanks']],
      'Orchid on arrayán':[['Base and sheaths','sheath'],['Earlier leaves','first'],['Stalk behind the flowers','stem'],['Three lenses and mist','orchid']],
    },
  },
  streambank:{
    title:'Piper and frog',id:'plant:piper',
    rows:{
      'At the stream':[['The leaf at 12×','11-leaf'],['The shrub at 6×','11-shrub'],['Toes at 24×','11-frog'],['The first close leaf','01-ribs'],['Surface precision','precision'],['Ground in shade','06-relief']],
      'The supporting shoot':[['Bowed axis','04-axis'],['Shortening nodes','05-axis'],['Crossing leaves','07-speckle'],['Light gap','08-space'],['Growing tip','10-bud']],
      'Two shrubs':[['Intersection','07-spots'],['Better spacing','08-edge'],['Different edges','09-edge'],['Folded tip','11-stalk'],['Rib at a low angle','11-midrib']],
    },
  },
  thickets:{
    title:'Birds’ shrubs',id:'plant:fuchsia-vulcanica',
    rows:{
      'From approach to departure':[['Sword-bill at the tube','47-sword'],['Trainbearer at Ribes','47-train'],['Early approach','30-visit'],['A curved approach','31-visit'],['Withdrawing','32-trains'],['In shade','43-shadow'],['Tail in full sun','44-fork'],['Lost focus','44-sun'],['Focus recovered','45-sun']],
      'Two trainbearers':[['Males and females','46-bib'],['Outer tail feathers','33-colour'],['Rounded tips','34-round'],['Opening the fork','35-shafts'],['Subdued sheen','36-soft'],['Directional colour','37-colour'],['Curve of the bill','38-bill']],
      'A hovering wing':[['Fuchsia at 12×','29-hover'],['The crown at 24×','29-crown'],['Ribes at 12×','29-ribes'],['View from below','29-underwing'],['Wrist and primaries','27-spread'],['Eight phases','28-stroke'],['Depth and exposure','24-depth'],['Second species','24-trainbearer']],
      'Flower visits':[['At the throat','19-enter'],['Earlier reach','18-gap'],['Matched 12× visit','19-field'],['Focus loss','20-lost'],['Held at 24×','21-held'],['Swordbill record','22-swordbill.jpg'],['Trainbearer record','22-trainbearer.jpg']],
      'The growing shoot':[['Both shrubs repeat','48-twins'],['Varying the cane','50-form'],['The twig joint','52-twigs'],['Perch clearance','53-free'],['Flowers of Ribes','56-interior']],
      'Brachyotum':[['Paired bells','60-bells'],['Pores on the anthers','61-pores'],['Leaf undersides','64-bracts'],['Edges and young shoots','66-growth']],
      'Shape and attachment':[['An open passage','17-open'],['Eight anthers','16-anthers'],['Stem and ovary','15-axil'],['Smoothed outline','14-curve'],['First folded blade','13-fold'],['Blade populations','12-ink'],['Pleats','12-pleats'],['Ribes inflorescence','11-bells']],
      'Face detail':[['Crown mapping','23-crowns'],['Postocular feather tips','23-eye'],['First lids','39-lids'],['Lighter rim','40-lids'],['Folding the corners','41-lids'],['Oblique closure','42-angles']],
      'Hanging flowers':[['Fuchsia at 24×','10-fuchsia'],['Ribes at 24×','10-ribes'],['Second generation','10-crown'],['Oreocallis spray','09-lean'],['Brachyotum hairs','08-hairs'],['Leaf axils','04-axil'],['Tube and anthers','01-tube'],['Ribes throat','02-rim'],['Earlier crook','03-crook'],['Original forms','00-six']],
      'Wood and fruit':[['Casha at 24×','p08-grain'],['Joined wood','p07-grain'],['Overlapping ends','p06-collar'],['Covered berries','p08-berries'],['Thicket shapes','p05-silhouettes'],['Crown shapes','p04-perch'],['Lateral growth','p03-sprays'],['Thorns and pomes','p02-thorns'],['Viburnum flowers','p01-viburnum']],
    },
  },
};
export const additional={
  'mammals/feeding':['Feeding visits','mountain-coati','coati-bite'],
  'mammals/llama':['Upland grazers','llama','graze'],
  shallows:['Shallow water','plant:myriophyllum-quitense','milfoil-24x'],
};


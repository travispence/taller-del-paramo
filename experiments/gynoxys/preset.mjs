export const preset = {
  id: 'compact-terminal-v1',
  aspect: 1.15,
  seeds: {
    8127: {label:'Seed 8127', shootCentre:[.045,.97,.36]},
    9473: {label:'Seed 9473', shootCentre:[.15,1.02,.38]}
  },
  views: {
    whole: {label:'Whole shrub', yaw:32, pitch:16, height:1.62, centre:[0,.64,0]},
    shoots: {label:'Flowering shoots', yaw:32, pitch:16, height:.32}
  }
};

export const imagePath = (seed,view,variant) => `./renders/${seed}-${view}-${variant}.webp`;

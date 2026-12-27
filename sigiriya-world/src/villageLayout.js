// Original fictional village, west of the royal gardens. Units are metres.
export const villageBounds={minX:-620,maxX:-450,minZ:-78,maxZ:78};
export function isVillageArea(x,z,p=0){
 return x>=villageBounds.minX-p&&x<=villageBounds.maxX+p&&z>=villageBounds.minZ-p&&z<=villageBounds.maxZ+p;
}
export const houses=[
 {x:-598,z:-18,face:1},{x:-578,z:-18,face:1},{x:-558,z:-18,face:1},
 {x:-598,z:18,face:-1},{x:-578,z:18,face:-1},{x:-558,z:18,face:-1}
];
export const fields=[{x:-595,z:-53,w:24,d:22},{x:-565,z:-53,w:24,d:22},{x:-535,z:-53,w:24,d:22}];
export const stalls=[{x:-537,z:17},{x:-525,z:17},{x:-513,z:17}];
export const workshop={x:-532,z:-18};
export const well={x:-510,z:-18};
export const cart={x:-492,z:26};
export const oxen=[{x:-485,z:30},{x:-485,z:22}];
export const villageObstacles=[
 ...houses.map(({x,z})=>({x,z,w:7,d:6})),
 ...fields.map(({x,z,w,d})=>({x,z,w:w+1,d:d+1})),
 ...stalls.map(({x,z})=>({x,z,w:5,d:4})),
 {...workshop,w:8,d:6},{...well,w:3.4,d:3.4},{...cart,w:6,d:3.5},
 ...oxen.map(({x,z})=>({x,z,w:4,d:2})),
 {x:-472,z:27,w:1.5,d:27},{x:-486,z:40,w:30,d:1.5},{x:-486,z:14,w:30,d:1.5}
];
export const villageResidents=[
 {name:'Dhana',role:'Rice farmer',skin:0x95603f,cloth:0xc7b17c,accent:0x53683c,job:'basket',line:'We tend the rice fields before the heat of midday.',route:[[-598,-13],[-609,-13],[-610,-34],[-610,-51]]},
 {name:'Chitra',role:'Rice grower',skin:0xa76c47,cloth:0xa07749,accent:0x6b3b30,female:true,line:'The bunds hold water in our rice fields.',route:[[-578,-13],[-588,-13],[-588,-28],[-580,-34],[-580,-52]]},
 {name:'Kassapa',role:'Field worker',skin:0x805132,cloth:0xc8b995,accent:0x69563b,line:'The harvest feeds families in the village.',route:[[-558,-13],[-550,-13],[-550,-34],[-550,-53]]},
 {name:'Siri',role:'Market trader',skin:0xad7550,cloth:0x9f493b,accent:0xc19b5d,female:true,job:'basket',line:'We exchange rice, vegetables and handmade goods here.',route:[[-598,13],[-598,4],[-537,4],[-537,12]]},
 {name:'Mitta',role:'Potter',skin:0x8e5c38,cloth:0xae855e,accent:0x683d30,job:'pot',line:'My workshop makes vessels from clay.',route:[[-578,13],[-578,0],[-532,0],[-532,-13]]},
 {name:'Rani',role:'Market vendor',skin:0x986143,cloth:0x67744b,accent:0xd1a66a,female:true,line:'Come to the market during daylight, traveller.',route:[[-558,13],[-558,6],[-525,6],[-525,12]]}
].map(n=>({...n,speed:2.25,village:true}));

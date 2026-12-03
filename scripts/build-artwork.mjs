import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';

// Reproducible projective rectification of the owner's photographs.
// No generated replacement imagery. Relief heights are visual estimates, not measured CAD.
const source = process.argv[2] || '../quadro-foto';
const output = 'public/artwork';
await mkdir(output, { recursive: true });
function solve(a, b) {
  a = a.map((row, i) => [...row, b[i]]);
  for (let i=0;i<8;i++) {
    let pivot=i; for(let j=i+1;j<8;j++) if(Math.abs(a[j][i])>Math.abs(a[pivot][i])) pivot=j;
    [a[i],a[pivot]]=[a[pivot],a[i]];
    const divisor=a[i][i]; for(let k=i;k<9;k++) a[i][k]/=divisor;
    for(let j=0;j<8;j++) if(j!==i) {const f=a[j][i];for(let k=i;k<9;k++) a[j][k]-=f*a[i][k];}
  }
  return a.map(row=>row[8]);
}
async function rectify(filename, corners, name) {
  const {data,info}=await sharp(`${source}/${filename}`).removeAlpha().raw().toBuffer({resolveWithObject:true});
  const a=[],b=[];
  [[0,0],[1,0],[1,1],[0,1]].forEach(([u,v],i)=>{const [x,y]=corners[i];a.push([u,v,1,0,0,0,-u*x,-v*x],[0,0,0,u,v,1,-u*y,-v*y]);b.push(x,y);});
  const h=solve(a,b),w=1536,t=768,buffer=Buffer.alloc(w*t*3);
  for(let y=0;y<t;y++) for(let x=0;x<w;x++) {
    const u=x/(w-1),v=y/(t-1),d=h[6]*u+h[7]*v+1;
    const sx=(h[0]*u+h[1]*v+h[2])/d,sy=(h[3]*u+h[4]*v+h[5])/d;
    const ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy;
    for(let c=0;c<3;c++) {const at=(dx,dy)=>data[(Math.min(info.height-1,Math.max(0,iy+dy))*info.width+Math.min(info.width-1,Math.max(0,ix+dx)))*3+c];buffer[(y*w+x)*3+c]=at(0,0)*(1-fx)*(1-fy)+at(1,0)*fx*(1-fy)+at(0,1)*(1-fx)*fy+at(1,1)*fx*fy;}
  }
  await sharp(buffer,{raw:{width:w,height:t,channels:3}}).webp({quality:90}).toFile(`${output}/${name}.webp`);
  return buffer;
}
const front=await rectify('WhatsApp Image 2026-12-03 at 15.35.44 (5).jpeg',[[55,683],[1122,671],[1140,1098],[40,1111]],'front');
await rectify('WhatsApp Image 2026-12-03 at 15.35.44 (1).jpeg',[[12,418],[1580,430],[1581,1111],[8,1101]],'raw');
await sharp(`${source}/WhatsApp Image 2026-12-03 at 15.35.44 (1).jpeg`).extract({left:320,top:431,width:740,height:82}).resize(1024,256).webp({quality:85}).toFile(`${output}/grain.webp`);
const w=384,h=192;
const pixels=await sharp(front,{raw:{width:1536,height:768,channels:3}}).resize(w,h).median(5).blur(1).raw().toBuffer();
let heights=new Uint8Array(w*h);
// The finished photograph has a dark recessed channel, grey intermediate levels,
// pale aqua upper terraces and cream high points. Preserve those measured image boundaries.
for(let i=0;i<w*h;i++) {
  const luminance=.2126*pixels[i*3]+.7152*pixels[i*3+1]+.0722*pixels[i*3+2];
  heights[i]=[52,88,121,151,179,207].filter(t=>luminance>t).length;
}
for(let pass=0;pass<2;pass++) {
  const next=heights.slice();
  for(let y=1;y<h-1;y++) for(let x=1;x<w-1;x++) {const n=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)n.push(heights[(y+dy)*w+x+dx]);n.sort();next[y*w+x]=n[4];}
  heights=next;
}
await writeFile(`${output}/relief.json`,JSON.stringify({width:w,height:h,levels:7,depth:0.032,heights:Array.from(heights),source:'Owner photograph; rectified front; image-derived terraces with estimated depth'}));
const contours=[];
for(let level=1;level<7;level++) {
  const edges=new Map();
  const solid=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&heights[y*w+x]>=level;
  const add=(ax,ay,bx,by)=>{const key=`${ax},${ay}`;if(!edges.has(key))edges.set(key,[]);edges.get(key).push([bx,by]);};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(solid(x,y)){
    if(!solid(x,y-1))add(x,y,x+1,y);
    if(!solid(x+1,y))add(x+1,y,x+1,y+1);
    if(!solid(x,y+1))add(x+1,y+1,x,y+1);
    if(!solid(x-1,y))add(x,y+1,x,y);
  }
  const loops=[];
  while(edges.size){
    const start=edges.keys().next().value;let key=start,points=[];
    do {const [x,y]=key.split(',').map(Number);points.push([x,y]);const list=edges.get(key);if(!list)break;const next=list.pop();if(!list.length)edges.delete(key);key=next.join(',');}while(key!==start&&points.length<100000);
    let area=0;points.forEach((p,i)=>{const q=points[(i+1)%points.length];area+=p[0]*q[1]-q[0]*p[1];});
    if(Math.abs(area)<65)continue;
    points=points.filter((p,i)=>{const a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length];return (p[0]-a[0])*(b[1]-p[1])!==(p[1]-a[1])*(b[0]-p[0]);});
    const smooth=[];points.forEach((p,i)=>{const q=points[(i+1)%points.length];smooth.push([p[0]*.75+q[0]*.25,p[1]*.75+q[1]*.25],[p[0]*.25+q[0]*.75,p[1]*.25+q[1]*.75]);});
    loops.push({hole:area<0,points:smooth.map(([x,y])=>[+(x/w*4-2).toFixed(4),+(1-y/h*2).toFixed(4)])});
  }
  contours.push({level,loops});
}
await writeFile(`${output}/contours.json`,JSON.stringify(contours));
await sharp(Buffer.from(heights.map(v=>v*40)),{raw:{width:w,height:h,channels:1}}).png().toFile(`${output}/relief-preview.png`);
console.log('Rectified original textures and image-derived relief ready.');

import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';

// Reproducible projective rectification of the owner's photographs.
// No generated replacement imagery. Relief heights are visual estimates, not measured CAD.
const source = process.argv[2] || '../quadro-foto-nuove';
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
  const h=solve(a,b),w=2048,t=1024,buffer=Buffer.alloc(w*t*3);
  for(let y=0;y<t;y++) for(let x=0;x<w;x++) {
    const u=x/(w-1),v=y/(t-1),d=h[6]*u+h[7]*v+1;
    const sx=(h[0]*u+h[1]*v+h[2])/d,sy=(h[3]*u+h[4]*v+h[5])/d;
    const ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy;
    for(let c=0;c<3;c++) {const at=(dx,dy)=>data[(Math.min(info.height-1,Math.max(0,iy+dy))*info.width+Math.min(info.width-1,Math.max(0,ix+dx)))*3+c];buffer[(y*w+x)*3+c]=at(0,0)*(1-fx)*(1-fy)+at(1,0)*fx*(1-fy)+at(0,1)*(1-fx)*fy+at(1,1)*fx*fy;}
  }
  await sharp(buffer,{raw:{width:w,height:t,channels:3}}).webp({quality:97}).toFile(`${output}/${name}.webp`);
  return buffer;
}

await rectify('WhatsApp Image 2026-12-03 at 17.18.23.jpeg',[[67,258],[1713,73],[1722,980],[48,850]],'front');
const fs=await import('node:fs/promises');
const files=(await fs.readdir(source)).filter(f=>/\.jpe?g$/i.test(f));
for(let i=0;i<files.length;i++)await sharp(source+'/'+files[i]).webp({quality:94}).toFile('public/images/nuova-'+i+'.webp');
const {data,info}=await sharp('public/artwork/front.webp').resize(384,192).greyscale().blur(2).raw().toBuffer({resolveWithObject:true});
await writeFile('public/artwork/surface.json',JSON.stringify({width:info.width,height:info.height,heights:Array.from(data,v=>+(v/255).toFixed(3))}));
console.log('New original photo rectified at 2048 × 1024, smooth surface and six detailed photographs ready.');

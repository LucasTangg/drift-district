// Inspect authored game frames, keeping the original captures unmodified.
const sharp=require('sharp')
const {resolve}=require('path'),fs=require('fs')
const dir=resolve('../.drift-work/exports/preview')
async function contact(){
 const names=process.argv[2].split(','),angles=process.argv[3].split(',')
 const w=+process.argv[4]||400,h=Math.floor(w*9/16)
 let cells=[]
 for(let j=0;j<names.length;j++){
   for(let i=0;i<angles.length;i++){
     const file=resolve(dir,names[j]+(angles[i]?'_'+angles[i]:'')+'.jpg')
     if(fs.existsSync(file))cells.push({left:i*w,top:j*h,input:await sharp(file).resize(w,h).toBuffer()})
   }
 }
 await sharp({create:{width:w*angles.length,height:h*names.length,channels:3,background:'#212131'}}).composite(cells).png().toFile(resolve(dir,'contact.png'))
}
contact()

// A self-contained raster stays with each build. Nothing is sent to a server.
export const isSticker=s=>typeof s==='string'&&s.length<=100000&&/^data:image\/(png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(s)
export async function prepareSticker(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024)throw Error('Choose a PNG, JPEG or WebP up to 8 MB')
 let image
 try{image=await createImageBitmap(file)}catch{throw Error('Unable to open that image')}
 try{
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
   for(let limit of [768,576,400,288,192,128]){
     const scale=Math.min(1,limit/Math.max(image.width,image.height))
     canvas.width=Math.max(1,Math.round(image.width*scale))
     canvas.height=Math.max(1,Math.round(image.height*scale))
     ctx.imageSmoothingQuality='high'
     ctx.drawImage(image,0,0,canvas.width,canvas.height)
     const data=canvas.toDataURL('image/webp',.9)
     if(isSticker(data))return data
   }
   throw Error('Choose a smaller decal')
 }finally{image.close()}
}
export function loadSticker(model,src,apply){
 const t=model.trim
 if(t.source!==src){
    t.source=src;t.image=null
    if(src){
      const im=new Image()
      im.onload=()=>{
        if(t.source===src&&!t.disposed){
          t.image=im
          model.lastArt=null
          apply(model,model.b)
        }
      }
      im.src=src
    }
 }
 return t.image
}
export function numbers(ctx,b,x,y,r,round=false){
 if(!b.number)return
 ctx.save();ctx.translate(x,y)
 ctx.fillStyle=b.vinyl
 ctx.beginPath()
 if(round)ctx.arc(0,0,r,0,2*Math.PI)
 else ctx.roundRect(-r*1.07,-r,2.14*r,2*r,10)
 ctx.fill()
 ctx.fillStyle=b.secondary;ctx.font='italic 900 '+Math.round(r*1.7)+'px "Barlow Condensed", sans-serif'
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(b.number,-3,3,r*1.78)
 ctx.restore()
}


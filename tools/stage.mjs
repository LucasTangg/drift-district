// Local-only preview & film export server. Deliberately separate from the static build.
import {createServer} from 'node:http'
import {readFile,writeFile,mkdir,stat} from 'node:fs/promises'
import {randomBytes} from 'node:crypto'
import {resolve,extname,sep} from 'node:path'
const root=resolve('dist'),media=resolve('../.drift-work/exports')
const key=randomBytes(18).toString('hex')
const types={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'}
const publicScripts=['/studio.js','/stage.html','/trailer.js','/audit.js','/presentation.js']
const port=Number(process.argv[2])||4174
const origin='http://127.0.0.1:'+port
const server=createServer(async(req,res)=>{
 try{
   if(req.headers.host!=='127.0.0.1:'+port)throw Error()
   const {pathname}=new URL(req.url,origin)
   if(req.method==='POST'){
      if(req.headers.origin!==origin||req.headers['x-stage']!==key||!/^\/(preview|stills|frames|metrics|audio)\/[\da-z_-]{1,76}\.(png|jpg|json|wav)$/.test(pathname))throw Error()
      const file=resolve(media,'.'+pathname)
      let data=[],size=0
      for await(let c of req){
        size+=c.length
        if(size>40000000)throw Error()
        data.push(c)
      }
      await mkdir(resolve(file,'..'),{recursive:true})
      await writeFile(file,Buffer.concat(data))
      res.writeHead(201).end();return
   }
   const path=pathname==='/'?'/stage.html':pathname==='/scene'?'/index.html':pathname
   const tool=publicScripts.includes(path)
   const file=resolve(tool?'tools':root,'.'+path)
   if((!tool&&!file.startsWith(root+sep))||!(await stat(file)).isFile())throw Error()
   let out=await readFile(file)
   if(pathname==='/scene')out=out.toString().replace('./src/main.js','./studio.js')
   if(path==='/studio.js')out=out.toString().replace('__STAGE_TOKEN__',key)
   res.writeHead(200,{'content-type':types[extname(file)]||'application/octet-stream','cache-control':'no-store'})
   res.end(out)
 }catch{res.writeHead(404).end('Not found')}
})
server.listen(port,'127.0.0.1',()=>console.log('Drift District review • '+origin))

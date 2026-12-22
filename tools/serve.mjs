// Dependency-free dev server. Only files in the build are served.
import { createServer } from 'node:http'
import { stat, readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
const root = resolve('dist')
const type = {'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp'}
const port=Number(process.argv[2])||4173
createServer(async (req,res)=>{
  try{
    const pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname)
    const file = resolve(root,'.'+(pathname==='/'?'/index.html':pathname))
    if (!file.startsWith(root+sep)||!(await stat(file)).isFile()) throw Error()
    const data=await readFile(file)
    res.writeHead(200,{'content-type':type[extname(file)]||'application/octet-stream','cache-control':'no-cache'})
    res.end(data)
  }catch{res.writeHead(404).end('Not found')}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))


import {cpSync,mkdirSync,readdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
for(const name of readdirSync('src').filter(f=>f.endsWith('.js'))){
   const check=spawnSync(process.execPath,['--check','src/'+name],{stdio:'inherit'})
   if(check.status!==0)process.exit(check.status||1)
}
mkdirSync('dist',{recursive:true})
cpSync('public','dist',{recursive:true})
cpSync('src','dist/src',{recursive:true})

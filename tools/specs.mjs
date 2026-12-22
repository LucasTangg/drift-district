import {readFileSync,writeFileSync} from 'node:fs'
const refs=JSON.parse(readFileSync('tools/references.json'))
const data=refs.map(({notes,sources,shape,...c})=>c)
writeFileSync('src/specs.js','// Generated from tools/references.json by tools/specs.mjs\nexport const specs='+JSON.stringify(data,null,2)+'\n')


import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {gzipSync as zip} from 'node:zlib'
const pack=data=>zip(data,{level:9}).toString('base64')
const app=await build({entryPoints:['src/main.js'],bundle:true,write:false,minify:true,format:'iife',target:'chrome105',legalComments:'none'})
let fonts=''
for(let f of ['500-normal','700-normal','900-normal','1000-italic']){
 const [weight,style]=f.split('-')
 fonts+='@font-face{font-family:DM;font-style:'+style+';font-weight:'+weight+';src:url(data:font/woff2;base64,'+read('node_modules/@fontsource/dm-sans/files/dm-sans-latin-'+f+'.woff2').toString('base64')+') format("woff2");}'
}
write('index.html',read('src/shell.html','utf8').replace('/*fonts*/',()=>fonts).replace('/*css*/',()=>read('src/style.css','utf8'))
 .replace('%KIT%',()=>pack(read('assets/club.glb'))).replace('%CODE%',()=>pack(app.outputFiles[0].contents)))

const fs=require('fs'),path=require('path')
const src='miniprogram/',read=p=>fs.readFileSync(p,'utf8')
const modules=['journal','storage','visits','world','island','music','tide','life','places','planet','atlas','palace','export','play','sudoku'].map(f=>f+'.js')
const bundle=[...modules.map(f=>src+'lib/'+f),src+'pages/home/index.js'].map(p=>'defs["'+path.basename(p,'.js')+'"]=function(module,require){\n'+read(p)+'\n}').join('\n')
const images={}
for(const name of fs.readdirSync(src+'assets'))images['/assets/'+name]='data:image/'+(name.endsWith('jpg')?'jpeg':'png')+';base64,'+fs.readFileSync(src+'assets/'+name).toString('base64')
const css=read(src+'app.wxss').replace('@import "./river.wxss";',read(src+'river.wxss')).replace('@import "./play.wxss";',read(src+'play.wxss')).replace(/^page/gm,'body').replace('scroll-view','div').replace(/\bimage\b(?!-)/g,'img')
const songs=Object.fromEntries(['bach-1','bach-2','satie-1'].map(key=>[key,'data:audio/mpeg;base64,'+require('../miniprogram/lib/piano/'+key)]))
const script='const songs='+JSON.stringify(songs)+';\n'+read('checks/adapter.js')
const html='<!DOCTYPE html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>SAVE POINT 4.1 · 晚风小镇</title><style>body{margin:0}input,button,textarea{border:0;background:none;font:inherit}button:focus-visible,input:focus-visible,textarea:focus-visible{outline:2px solid #4d725c;outline-offset:1px} img{display:block;object-fit:contain}.fill,.sky{object-fit:fill}button{display:block} input{background:none} .sheet{animation:none} .wave{animation-duration:3s} button, [data-click]{cursor:pointer} .scroll{overflow-y:auto}'+css+'@media(min-width:601px){body{display:flex;justify-content:center;align-items:center;height:100dvh;background:#e6e5e0}main{width:390px;overflow:hidden;}}</style><main></main><script>var defs={},cache={},images='+JSON.stringify(images)+';\n'+bundle+'\n'+read('checks/wxml.cjs')+'\n'+script+'</script></html>'
fs.writeFileSync('预览.html',html)


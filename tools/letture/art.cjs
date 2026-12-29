// Disegna i testi dei dorsi (PNG trasparenti in .art/), poi usati da pile.py.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');process.chdir(__dirname);const P=80;
const B=JSON.parse(fs.readFileSync('../../src/data/books.json'));
const fd=path.join(__dirname,'node_modules/@fontsource/');
const fam={'bodoni-moda':'Bodoni Moda',oswald:'Oswald','eb-garamond':'EB Garamond','libre-baskerville':'Libre Baskerville','space-grotesk':'Space Grotesk','playfair-display':'Playfair Display'};
let ff='';for(const k in fam)for(const w of [400,600,700])for(const s of ['normal','italic']){const p=`${fd}${k}/files/${k}-latin-${w}-${s}.woff2`;if(fs.existsSync(p))ff+=`@font-face{font-family:'${fam[k]}';font-weight:${w};font-style:${s};src:url(data:font/woff2;base64,${fs.readFileSync(p).toString('base64')})}`}
(async()=>{const b=await chromium.launch();fs.mkdirSync('.art',{recursive:true});
for(const k of B){const W=Math.round(k.L*P),H=Math.round(k.T*P);const p=await b.newPage({viewport:{width:W,height:H}});
const up=k.caps?'text-transform:uppercase;':'';const deco=k.kind=='hard'?`<i style="position:absolute;top:0;bottom:0;left:${.75*P}px;width:3px;background:#fff;box-shadow:9px 0 0 #fff"></i><i style="position:absolute;top:0;bottom:0;right:${.75*P}px;width:3px;background:#fff;box-shadow:-9px 0 0 #fff"></i>`:'';
await p.setContent(`<style>${ff}*{margin:0}body{width:${W}px;height:${H}px;color:#fff;position:relative;overflow:hidden}div{position:absolute;inset:0 ${(k.kind=='hard'?1.35:.95)*P}px;display:flex;align-items:center;justify-content:space-between;font-family:${k.font};white-space:nowrap}b{font-size:${k.size*P}px;font-weight:${k.w};font-style:${k.italic?'italic':'normal'};letter-spacing:${k.track||0}em;${up}line-height:1}span{font-size:${(k.as||.95)*P}px;font-weight:600;${up};letter-spacing:${k.caps?.05:0}em}</style>${deco}<div><b>${k.title}</b><span>${k.spine_author}</span></div>`);
await p.evaluate(()=>document.fonts.ready);await p.evaluate(P=>{const b=document.querySelector('b'),s=document.querySelector('span'),d=document.querySelector('div');s.style.flex=b.style.flex='none';let z=parseFloat(getComputedStyle(b).fontSize);while(b.offsetWidth+s.offsetWidth+1.0*P>d.offsetWidth-0&&z>20){z-=1;b.style.fontSize=z+'px'}},P);
const o=await p.evaluate(()=>{const a=document.querySelector('b').getBoundingClientRect(),c=document.querySelector('span').getBoundingClientRect();return Math.round(c.left-a.right)});
console.log(k.id,'gap',o);await p.screenshot({path:`.art/${k.id}.png`,omitBackground:true});await p.close()}
await b.close()})()

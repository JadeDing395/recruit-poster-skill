window.recruitAppBuild='2026-11-12-frame-content-gate-2';
// Local file bytes must not go through fetch: the plugin CSP blocks data:/blob: connections.
window.readRecruitDownloadBlob=async function(src){
  if(typeof src!=='string')throw Error('文件地址无效');
  if(src.startsWith('data:')){
    const comma=src.indexOf(',');if(comma<0)throw Error('文件数据不完整');
    const header=src.slice(5,comma),payload=src.slice(comma+1),type=header.split(';')[0]||'text/plain';
    try{const bytes=/;base64$/i.test(header)?Uint8Array.from(atob(payload),c=>c.charCodeAt(0)):Uint8Array.from((payload.match(/%[0-9a-f]{2}|[^%]/gi)||[]).flatMap(part=>part.startsWith('%')?[parseInt(part.slice(1),16)]:[...new TextEncoder().encode(part)]));return new Blob([bytes],{type})}catch{throw Error('文件数据损坏，请重新选择素材')}
  }
  if(src.startsWith('blob:')&&window.recruitDownloadBlobForURL){const blob=window.recruitDownloadBlobForURL(src);if(!blob)throw Error('下载链接已失效，请重新点击下载');return blob}
  if(!/^(blob:|https?:\/\/)/i.test(src))throw Error('文件地址无效');
  const response=await fetch(src);if(!response.ok)throw Error('素材图片读取失败，请从素材库重新选择');return response.blob();
};
const sample = [
  ['星海工作室','研发大类','前端开发工程师',true], ['星海工作室','研发大类','服务端开发工程师',false], ['星海工作室','研发大类','测试开发工程师',false],
  ['星海工作室','设计大类','角色原画设计师',true], ['星海工作室','设计大类','UI 设计师',false], ['星海工作室','策划大类','系统策划',false],
  ['像素工坊','研发大类','客户端开发工程师',false], ['像素工坊','产品大类','产品经理',true], ['像素工坊','运营大类','社区运营',false], ['像素工坊','市场大类','市场推广专员',false]
].map(([brand, category, title, urgent]) => ({brand, category, title, urgent, official:true}));
let jobs=[], assets={}, kind='long', selectedId=null, history=[], promptStyle={}, aiVisual='';
let posterTheme={mode:'dark',accent:'#3aa6b9',bg:'#07151a',bg2:'#102a31',surface:'#12343b',line:'#65d2d2',fg:'#efffff',warm:'#f6d18a'};
const templateStates={long:null,cover:null,share:null,share2:null};
window.restoreRecruitVisibleView=function(){
  if(kind!=='share2')return;
  templateStates.share2=blocks;kind='share';
  blocks=templateStates.share?structuredClone(templateStates.share):templateBlocks();
};
const assetDefs=[['topbrand','品牌联合 Logo（顶部组件）'],['xd','主品牌 Logo'],['taptap','子品牌 Logo'],['qr','招聘二维码'],['poster','招聘主图（唯一背景素材）']];
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]));
function toast(t){const x=$('#toast');x.textContent=t;x.classList.add('show');setTimeout(()=>x.classList.remove('show'),2200)}
function recruitBrandKey(value){return String(value||'').trim()||'主品牌'}
function grouped(){const only=$('#officialOnly').checked,g={};jobs.filter(j=>j.title&&(!only||j.official!==false)).forEach(j=>{const brand=recruitBrandKey(j.brand);g[brand]??={};g[brand][j.category]??=[];g[brand][j.category].push(j)});return Object.fromEntries(Object.entries(g))}
function renderAssets(){const el=$('#assets');el.innerHTML=assetDefs.map(([id,label])=>`<label class="asset-row"><img id="thumb-${id}" alt=""><span class="asset-label">${label}</span><small id="name-${id}">未选择</small><span class="choose-file">选择文件</span><input type="file" accept="image/*" data-asset="${id}"></label>`).join('');el.querySelectorAll('[data-asset]').forEach(i=>i.addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{const id=e.target.dataset.asset;assets[id]=id==='xd'?removeWhite(r.result):r.result;$('#thumb-'+id).src=assets[id];$('#name-'+id).textContent=f.name;if(id==='poster'){derivePosterTone(r.result);$('#aiReferenceName').textContent=f.name}renderCanvas()};r.readAsDataURL(f)}))}
function renderStats(){const g=grouped(),all=Object.values(g).flatMap(x=>Object.values(x).flat());$('#jobStats').innerHTML=Object.entries(g).map(([b,c])=>`<span>${b} ${Object.values(c).flat().length}</span>`).join('')+`<span>共 ${all.length} 个岗位</span>`}function removeWhite(src){const img=new Image();img.onload=()=>{const c=document.createElement('canvas'),x=c.getContext('2d');c.width=img.naturalWidth;c.height=img.naturalHeight;x.drawImage(img,0,0);const im=x.getImageData(0,0,c.width,c.height),d=im.data;for(let i=0;i<d.length;i+=4){if(d[i]>245&&d[i+1]>245&&d[i+2]>245)d[i+3]=0}x.putImageData(im,0,0);assets.xd=c.toDataURL('image/png');const t=$('#thumb-xd');if(t)t.src=assets.xd;renderCanvas()};img.src=src;return src}function derivePosterTone(src){const img=new Image();img.onload=()=>{const c=document.createElement('canvas'),x=c.getContext('2d');c.width=1;c.height=1;x.drawImage(img,0,0,1,1);const d=x.getImageData(0,0,1,1).data;const r=d[0],g=d[1],b=d[2];const dark=`rgb(${Math.max(6,r*.30|0)},${Math.max(8,g*.30|0)},${Math.max(10,b*.30|0)})`;const bright=`rgb(${Math.min(255,Math.max(6,r*1.7|0))},${Math.min(255,Math.max(8,g*1.7|0))},${Math.min(255,Math.max(10,b*1.7|0))})`;document.documentElement.style.setProperty('--poster-bg',dark);document.documentElement.style.setProperty('--brand',bright)};img.src=src}
function rgb(v){return {r:v[0],g:v[1],b:v[2]}}
function cssRgb(c){return `rgb(${c.r} ${c.g} ${c.b})`}
function mix(a,b,t){return {r:Math.round(a.r+(b.r-a.r)*t),g:Math.round(a.g+(b.g-a.g)*t),b:Math.round(a.b+(b.b-a.b)*t)}}
function luminance(c){return (0.2126*c.r+0.7152*c.g+0.0722*c.b)/255}
function saturation(c){const max=Math.max(c.r,c.g,c.b),min=Math.min(c.r,c.g,c.b);return max===0?0:(max-min)/max}
function derivePosterTone(src){const img=new Image();img.onload=()=>{const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true}),w=56,h=Math.max(32,Math.round(56*img.naturalHeight/Math.max(1,img.naturalWidth)));c.width=w;c.height=Math.min(96,h);x.drawImage(img,0,0,c.width,c.height);const d=x.getImageData(0,0,c.width,c.height).data,buckets=new Map();for(let i=0;i<d.length;i+=16){const c0=rgb([d[i],d[i+1],d[i+2]]),q={r:Math.min(255,Math.round(c0.r/24)*24),g:Math.min(255,Math.round(c0.g/24)*24),b:Math.min(255,Math.round(c0.b/24)*24)},key=`${q.r},${q.g},${q.b}`;buckets.set(key,(buckets.get(key)||0)+1)}const colors=[...buckets.entries()].sort((a,b)=>b[1]-a[1]).map(([k])=>rgb(k.split(',').map(Number)));const dominant=colors[0]||rgb([40,60,65]);const accent=colors.filter(c=>saturation(c)>.22).sort((a,b)=>(saturation(b)*.75+Math.abs(luminance(b)-.55))-(saturation(a)*.75+Math.abs(luminance(a)-.55)))[0]||dominant;const mode=luminance(dominant)<.56?'dark':'light';const bg=mode==='dark'?mix(dominant,rgb([0,8,12]),.68):mix(dominant,rgb([255,255,255]),.72);const bg2=mode==='dark'?mix(dominant,rgb([7,18,24]),.38):mix(dominant,rgb([255,255,255]),.48);const surface=mode==='dark'?mix(dominant,rgb([4,14,18]),.38):mix(dominant,rgb([255,255,255]),.36);const line=mode==='dark'?mix(accent,rgb([255,255,255]),.18):mix(accent,rgb([20,30,35]),.12);const fg=mode==='dark'?mix(rgb([255,255,255]),accent,.08):mix(rgb([25,30,35]),accent,.12);const warm=mode==='dark'?mix(rgb([255,224,168]),accent,.2):mix(rgb([70,45,25]),accent,.12);const expressive=saturation(accent)>.45;posterTheme={mode,accent:cssRgb(accent),bg:cssRgb(bg),bg2:cssRgb(bg2),surface:cssRgb(surface),line:cssRgb(line),fg:cssRgb(fg),warm:cssRgb(warm)};const root=document.documentElement;Object.entries(posterTheme).forEach(([k,v])=>root.style.setProperty(`--poster-${k}`,v));root.style.setProperty('--brand',posterTheme.accent);root.style.setProperty('--brand-fg',posterTheme.fg);root.style.setProperty('--poster-bg',posterTheme.bg);root.style.setProperty('--poster-radius',mode==='light'?'18px':expressive?'8px':'12px');root.style.setProperty('--poster-border-style',expressive?'solid':'dashed');root.style.setProperty('--poster-box-opacity',mode==='light'?'.78':'.58');renderCanvas()};img.src=src}
function compressImageForRequest(src,max=1536){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>{const scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));c.getContext('2d').drawImage(img,0,0,c.width,c.height);resolve(c.toDataURL('image/png'))};img.onerror=()=>reject(Error('参考图读取失败'));img.src=src})}
function getRecruitGenerationOptions(part){
  const standard=['highlight','qrframe'].includes(part)?'1024x1024':['title','category','qrdecor'].includes(part)?'1536x1024':part==='background'?$('#imageSize').value:'1024x1536';
  const own=$('#'+part+'GenerationResolution')?.value,resolution=own&&own!=='inherit'?own:($('#aiDefaultResolution')?.value||'standard');
  if(!['standard','2k','4k'].includes(resolution))throw Error('请选择有效的生图清晰度');
  if(resolution==='standard')return {size:RecruitImageSize.validate(standard).size,resolution,referenceMax:1536};
  if(!$('#imageModel').value.startsWith('gemini-'))throw Error('高清生图请使用 Nano Banana / Nano Flash，或改选标准清晰度；尚未发起生图');
  const [w,h]=standard.split('x').map(Number),edge=resolution==='2k'?2048:4096,short=resolution==='2k'?1360:2736;
  return {size:RecruitImageSize.validate(w===h?edge+'x'+edge:w>h?edge+'x'+short:short+'x'+edge).size,resolution,referenceMax:2048};
}
function brandInner(brand,cats){return `<div class="brand-title">${brand}</div>${Object.entries(cats).map(([cat,list])=>`<div class="category"><h4>${esc(cat)}</h4><div class="jobs">${list.map(j=>`<div class="job-item ${j.urgent?'urgent':''}">${esc(j.title)}</div>`).join('')}</div></div>`).join('')}`}
function longBlocks(){const g=grouped(),heroH=340,blocks=[{id:'hero',type:'hero',name:'顶部主图（原样，可AI生成）',x:0,y:0,w:540,h:heroH,locked:false,hero:true},{id:'headline',type:'title',name:'标题（建议AI生成）',x:28,y:70,w:235,h:120,text:`${$('#month').value}\n${$('#headline').value}`},{id:'company-logo',type:'logo',name:'公司 Logo',x:25,y:20,w:110,h:32,text:'公司 Logo'}];let y=heroH+20;Object.entries(g).forEach(([brand,cats])=>{const rows=Object.entries(cats).sort(([a],[b])=>a==='技术大类'?-1:b==='技术大类'?1:0),brandY=y,brandH=rows.reduce((n,[,list])=>n+42+list.length*30,54);blocks.push({id:'brand-'+brand,type:'brand',name:brand+' 招聘框',group:brand,x:25,y:brandY,w:490,h:brandH,text:''});blocks.push({id:'brand-logo-'+brand,type:'logo',name:brand+' Logo',x:40,y:brandY+10,w:95,h:28,text:brand,brandLogo:brand});let innerY=brandY+48;rows.forEach(([cat,list])=>{const catGroup=`${brand}::${cat}`;blocks.push({id:`cat-${brand}-${cat}`,type:'category',name:`${brand} / ${cat}`,group:catGroup,x:42,y:innerY,w:456,h:32,text:cat});innerY+=36;list.forEach((j,i)=>{blocks.push({id:`job-${brand}-${cat}-${i}`,type:'job',name:j.title,x:54,y:innerY+i*30,w:430,h:26,text:j.title,urgent:j.urgent});});innerY+=list.length*30+8});y=brandY+brandH+18});blocks.push({id:'qr',type:'qr',name:'二维码 / 底部装饰',x:165,y,w:210,h:130,text:'扫码投递，查看职位详情'});return blocks}
function templateBlocks(){if(kind==='long')return longBlocks();if(kind==='cover')return [{id:'cover-bg',type:'hero',name:'主图（锁定）',x:0,y:0,w:700,h:298,locked:true},{id:'cover-title',type:'title',name:'封面标题',x:34,y:70,w:310,h:150,text:`${$('#month').value}\n${$('#headline').value}`},{id:'cover-logo',type:'logo',name:'品牌 Logo',x:530,y:20,w:150,h:35,text:'品牌联合'}];const right=kind==='share2';return [{id:'share-bg',type:'hero',name:'主图（锁定）',x:0,y:0,w:540,h:640,locked:true},{id:'share-person',type:'person',name:'人物素材（锁定）',x:right?260:20,y:right?20:330,w:250,h:290,locked:true},{id:'share-title',type:'title',name:'职位文字区',x:right?25:30,y:right?365:110,w:right?220:480,h:180,text:'正　在　热　招\n商业化产品经理\n上海｜产品｜商业产品'},{id:'share-logo',type:'logo',name:'品牌 Logo',x:22,y:20,w:160,h:30,text:'BRAND'}]}
function longBlocks(){const g=grouped(),heroH=340,jobH=34,categoryH=34,categoryGap=6,titleText=$('#month').value+'\n'+$('#headline').value,blocks=[{id:'hero',type:'hero',name:'顶部主图（原样，可AI生成）',x:0,y:0,w:540,h:heroH,locked:false,hero:true},{id:'headline',type:'title',name:'标题（跟随主图风格）',x:28,y:70,w:235,h:120,text:titleText},{id:'company-logo',type:'logo',name:'公司 Logo',x:25,y:20,w:110,h:32,text:'公司 Logo'}];let y=heroH+20;Object.entries(g).forEach(([brand,cats])=>{const rows=Object.entries(cats).sort(([a],[b])=>a==='技术大类'?-1:b==='技术大类'?1:0),brandY=y,brandH=rows.reduce((n,[,list])=>n+categoryH+categoryGap+list.length*jobH+8,54);blocks.push({id:'brand-'+brand,type:'brand',name:brand+' 招聘框',group:brand,x:25,y:brandY,w:490,h:brandH,text:''});blocks.push({id:'brand-logo-'+brand,type:'logo',name:brand+' Logo',x:40,y:brandY+10,w:95,h:28,text:brand,brandLogo:brand});let innerY=brandY+48;rows.forEach(([cat,list])=>{blocks.push({id:'cat-'+brand+'-'+cat,type:'category',name:brand+' / '+cat,x:42,y:innerY,w:456,h:categoryH,text:cat});innerY+=categoryH+categoryGap;list.forEach((j,i)=>blocks.push({id:'job-'+brand+'-'+cat+'-'+i,type:'job',name:j.title,x:54,y:innerY+i*jobH,w:430,h:jobH,text:j.title,urgent:j.urgent}));innerY+=list.length*jobH+8});y=brandY+brandH+18});blocks.push({id:'qr',type:'qr',name:'二维码 / 底部装饰',x:165,y:y,w:210,h:130,text:'扫码投递，查看职位详情'});return blocks}
function blockStyle(b){let s='left:'+b.x+'px;top:'+b.y+'px;width:'+b.w+'px;height:'+b.h+'px;text-align:'+(b.align||'left')+';font-size:'+(b.fontSize||14)+'px;color:'+(b.color||'')+';';const src=b.assetSrc||(b.type==='hero'?aiVisual||assets.poster:null);if(src&&b.type==='hero')s+='background-image:url(\''+src+'\');background-size:'+(b.hero?'100% auto':'cover')+';background-position:'+(b.hero?'center top':'center')+';background-repeat:no-repeat;background-color:var(--poster-bg);';else if(src&&b.type==='brand')s+='background-image:url(\''+src+'\');background-size:cover;background-position:center;';return s}
function renderCanvas(){renderStats();const c=$('#canvas');c.className='canvas '+(kind==='cover'?'cover':kind==='share'?'share':kind==='share2'?'share2':'');const maxY=blocks.reduce((m,b)=>Math.max(m,b.y+b.h),720);c.style.height=kind==='long'?Math.max(720,maxY+20)+'px':'';c.style.backgroundImage='linear-gradient(180deg,var(--poster-bg-2),var(--poster-bg) 42%,color-mix(in srgb,var(--poster-bg) 72%,var(--poster-accent) 28%))';c.style.backgroundSize='auto';c.style.backgroundPosition='top center';c.innerHTML=blocks.filter(b=>!b.hidden).map(b=>'<div class="block '+b.type+'-block '+(b.frameSkin?'skinned-frame ':'')+(b.urgent?'urgent-block ':'')+(b.locked?'locked ':'')+(selectedId===b.id?'selected':'')+'" data-id="'+b.id+'" style="'+blockStyle(b)+'">'+blockHTML(b)+'<i class="resize"></i></div>').join('');attachBlockEvents();updateSize()}
let blocks=templateStates.long||longBlocks();
function blockStyle(b){let s=`left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;text-align:${b.align||'left'};font-size:${b.fontSize||14}px;color:${b.color||''};`;const src=b.assetSrc||(b.type==='hero'?aiVisual||assets.poster:null);if(src&&(b.type==='hero'))s+=`background-image:url("${src}");background-size:${b.hero?'contain':'cover'};background-position:${b.hero?'center top':'center'};background-repeat:no-repeat;background-color:var(--poster-bg);`;else if(src&&b.type==='brand')s+=`background-image:url("${src}");background-size:cover;background-position:center;`;return s}
function blockHTML(b){
  if(b.type==='hero')return '';
  if(b.type==='title'){const parts=String(b.text||'').split('\n');return `<div class="title-inner">${parts.map((x,i)=>`<div class="title-line l${i}">${esc(x)}</div>`).join('')}</div>`}
  if(b.type==='logo'){const asset=b.brandLogo==='XD'||b.id==='xd-logo'?'xd':b.brandLogo==='子品牌'||b.id==='taptap-logo'?'taptap':'company';const src=b.assetSrc||assets[asset];return src?`<img src="${src}" style="max-width:100%;max-height:100%;object-fit:contain">`:`<div class="logo-text">${esc(b.text)}</div>`}
  if(b.type==='person')return '';if(b.type==='category')return `<div class="category-label">${esc(b.text)}</div>`;if(b.type==='job'){const mark=b.assetSrc?`<img class="urgent-asset" src="${b.assetSrc}" alt="">`:b.urgent?`<span class="urgent-slot">✦</span>`:`<span class="urgent-slot"></span>`;return `<div class="job-label">${mark}<span>${esc(b.text)}</span></div>`;}
  if(b.type==='brand')return b.frameSkin?'<img class="frame-skin" src="'+b.frameSkin+'" alt="">':esc(b.text||'');
  if(b.type==='qr'){const src=b.assetSrc||assets.qr;return `<div class="qr-block">${esc(b.text)}<div class="qr">${src?`<img src="${src}">`:''}</div><div style="color:#d49f67;margin-top:5px">✦　✦　✦</div></div>`;}
  return `<div style="padding:14px;white-space:pre-wrap">${esc(b.text||'')}</div>`;
}
function saveTemplate(){templateStates[kind]=JSON.parse(JSON.stringify(blocks))}
function renderCanvas(){renderStats();const c=$('#canvas');c.className='canvas '+(kind==='cover'?'cover':kind==='share'?'share':kind==='share2'?'share2':'');const maxY=blocks.reduce((m,b)=>Math.max(m,b.y+b.h),720);c.style.height=(kind==='long'?`${Math.max(720,maxY+20)}px`:'');c.style.backgroundImage=`linear-gradient(180deg,color-mix(in srgb,var(--brand) 30%,var(--poster-bg)),var(--poster-bg) 55%)`;c.style.backgroundSize='auto';c.style.backgroundPosition='top center';c.innerHTML=blocks.map(b=>`<div class="block ${b.type}-block ${b.urgent?'urgent-block':''} ${b.locked?'locked':''} ${selectedId===b.id?'selected':''}" data-id="${b.id}" style="${blockStyle(b)}">${blockHTML(b)}<i class="resize"></i></div>`).join('');attachBlockEvents();updateSize()}
function attachBlockEvents(){document.querySelectorAll('.block').forEach(el=>{el.addEventListener('pointerdown',startDrag);el.addEventListener('click',()=>selectBlock(el.dataset.id))})}
function selectBlock(id){selectedId=id;const b=blocks.find(x=>x.id===id);if(!b){$('#emptyInspector').hidden=false;$('#inspectorForm').hidden=true;return}$('#emptyInspector').hidden=true;$('#inspectorForm').hidden=false;$('#blockName').value=b.name;$('#blockText').value=b.text||'';['X','Y','W','H'].forEach(k=>$('#block'+k).value=b[k.toLowerCase()]);$('#blockAlign').value=b.align||'left';$('#blockFontSize').value=b.fontSize||14;$('#blockColor').value=b.color||'#f4e0c5';const assetBox=$('#assetInspector');const assetInput=$('#blockAssetUpload');const canUpload=['hero','person','logo','asset','qr','brand','job'].includes(b.type);assetBox.hidden=!canUpload;if(canUpload){assetInput.value='';$('#blockAssetName').textContent=b.type==='job'&&b.urgent?(b.assetName||'上传与主图匹配的优先岗位配件'):(b.assetName||'选择文件替换当前组件素材')}renderCanvas()}
function saveHistory(){history.push(JSON.stringify(blocks));if(history.length>20)history.shift()}
function startDrag(e){if(e.target.classList.contains('resize'))return;const id=e.currentTarget.dataset.id,b=blocks.find(x=>x.id===id);if(!b||b.locked)return;selectBlock(id);const sx=e.clientX,sy=e.clientY;const members=b.group?blocks.filter(x=>x.group===b.group&&!x.locked):[b];const origins=members.map(x=>({x:x.x,y:x.y,obj:x}));e.currentTarget.setPointerCapture(e.pointerId);const move=ev=>{const dx=Math.round(ev.clientX-sx),dy=Math.round(ev.clientY-sy);origins.forEach(o=>{o.obj.x=Math.max(0,o.x+dx);o.obj.y=Math.max(0,o.y+dy);const node=document.querySelector(`[data-id="${CSS.escape(o.obj.id)}"]`);if(node){node.style.left=`${o.obj.x}px`;node.style.top=`${o.obj.y}px`}})};const up=()=>{saveHistory();renderCanvas();e.currentTarget.removeEventListener('pointermove',move);e.currentTarget.removeEventListener('pointerup',up)};e.currentTarget.addEventListener('pointermove',move);e.currentTarget.addEventListener('pointerup',up)}
$('#canvas').addEventListener('pointerdown',e=>{if(!e.target.classList.contains('resize'))return;const el=e.target.parentElement,id=el.dataset.id,b=blocks.find(x=>x.id===id);if(!b||b.locked)return;e.stopPropagation();const sx=e.clientX,sy=e.clientY,ow=b.w,oh=b.h;const following=blocks.filter(x=>x.y> b.y+oh);const move=ev=>{const nw=Math.max(80,Math.round(ow+ev.clientX-sx)),nh=Math.max(35,Math.round(oh+ev.clientY-sy)),dy=nh-oh;b.w=nw;b.h=nh;if(b.type==='brand'&&dy)following.forEach(x=>{x.y+=dy;const node=document.querySelector(`[data-id="${CSS.escape(x.id)}"]`);if(node)node.style.top=`${x.y}px`});el.style.width=`${nw}px`;el.style.height=`${nh}px`};const up=()=>{saveHistory();renderCanvas();el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',up)};el.addEventListener('pointermove',move);el.addEventListener('pointerup',up)});
$('#blockAssetUpload').addEventListener('change',e=>{const f=e.target.files[0],b=blocks.find(x=>x.id===selectedId);if(!f||!b)return;const r=new FileReader();r.onload=()=>{saveHistory();if(b.type==='brand')b.frameSkin=r.result;else b.assetSrc=r.result;b.hidden=false;b.assetName=f.name;$('#blockAssetName').textContent=f.name;renderCanvas();selectBlock(b.id);toast('当前组件素材已替换')};r.readAsDataURL(f)});['blockName','blockText','blockX','blockY','blockW','blockH','blockAlign','blockFontSize','blockColor','blockWeight'].forEach(id=>{const el=$('#'+id);if(!el)return;el.addEventListener('input',()=>{const b=blocks.find(x=>x.id===selectedId);if(!b)return;b.name=$('#blockName').value;b.text=$('#blockText').value;b.x=+$('#blockX').value||0;b.y=+$('#blockY').value||0;b.w=+$('#blockW').value||80;b.h=+$('#blockH').value||35;b.align=$('#blockAlign').value;b.fontSize=+$('#blockFontSize').value||14;b.color=$('#blockColor').value;b.fontWeight=$('#blockWeight')?.value||b.fontWeight||500;renderCanvas()})});
$('#deleteBlock').addEventListener('click',()=>{const b=blocks.find(x=>x.id===selectedId);if(!b||b.locked)return;saveHistory();blocks=blocks.filter(x=>x.id!==selectedId);selectedId=null;renderCanvas();$('#emptyInspector').hidden=false;$('#inspectorForm').hidden=true});
function parseBaseData(data){if(!Array.isArray(data?.jobs)||!data?.source?.validated||!data.source.complete)throw Error('数据来源尚未校验，现有画布未修改');return data.jobs}
window.recruitJobHeroTitleSplit=text=>{
  const match=/^([\u3400-\u9fff]{6,12})$/.exec(text);
  return match?Math.ceil(match[1].length/2):0;
};
window.recruitJobHeroTextHTML=b=>{
  const plate=['navy','gold','coral','paper'].includes(b.jobHeroPlate)?' job-hero-plate plate-'+b.jobHeroPlate:'';
  const text=String(b.text||''),split=b.jobHeroSplitTitle&&plate.endsWith('plate-navy')?window.recruitJobHeroTitleSplit(text):0;
  const content=split?esc(text.slice(0,split))+'<span class="job-hero-title-accent">'+esc(text.slice(split))+'</span>':esc(text);
  return '<div class="job-hero-line'+(b.jobHeroTypeset?' job-hero-typeset':'')+plate+'"'+(b.jobHeroTypeset?' style="font-weight:'+(Number(b.fontWeight)||700)+'"':'')+'>'+content+'</div>';
};
function visibleRecruitBlocks(list=blocks,heroOnly=list.find(b=>b.id==='hero'||b.id==='share-bg')?.jobHeroOnly){
  const short=list.find(b=>b.shortPosterArt&&!b.hidden);
  if(short)return [short,...list.filter(b=>!b.hidden&&b.shortPosterOverlay)];
  if(heroOnly!==true)return list.filter(b=>!b.hidden&&(heroOnly!==false||!b.jobHeroLayer));
  const qrIds=new Set(list.filter(b=>b.type==='qr'&&!b.hidden&&(b.assetSrc||assets.qr)).map(b=>b.id));
  const heroBlock=list.find(b=>b.id==='hero'||b.id==='share-bg');
  return list.filter(b=>!b.hidden&&(b===heroBlock||b.jobHeroLayer||qrIds.has(b.id)||qrIds.has(b.qrOwner)));
}
function jobHeroVisibleHeight(list){
  const shown=visibleRecruitBlocks(list,true),extent=list.find(b=>b.id==='canvas-extent');
  const bottom=Math.max(1,...shown.map(b=>{const r=(Number(b.rotation)||0)*Math.PI/180;return b.y+b.h/2+(Math.abs(b.w*Math.sin(r))+Math.abs(b.h*Math.cos(r)))/2}));
  return Math.ceil(Math.max(bottom+(shown.some(b=>b.type==='qr')?(extent?.bottomPadding??20):0),extent?.minCanvasHeight||0));
}
const jobHeroFrameFields=['h','assetSrc','generationReferenceSrc','backgroundApplied','headerOnly','bgScale','bgPosX','bgPosY','sourceWidth','sourceHeight'];
function rememberJobHeroFrameView(hero){
  if(hero.jobHeroFrameView)return;
  hero.jobHeroFrameView=Object.fromEntries(jobHeroFrameFields.filter(key=>Object.hasOwn(hero,key)).map(key=>[key,hero[key]]));
}
function restoreJobHeroFrameView(hero){
  if(hero.jobHeroFrameView)for(const key of jobHeroFrameFields){if(Object.hasOwn(hero.jobHeroFrameView,key))hero[key]=hero.jobHeroFrameView[key];else delete hero[key]}
  delete hero.jobHeroFrameView;hero.jobHeroOnly=false;return hero;
}
function installRecruitJobs(incoming,options={}){
  const current=blocks,previousJobs=jobs,stored=kind==='long'?blocks:(templateStates.long||[]);
  const reference=stored.map(b=>b.id==='hero'&&b.jobHeroOnly?restoreJobHeroFrameView({...b}):b);let next;
  try{blocks=reference;jobs=incoming;const generated=longBlocks();next=window.planRecruitJobImport?window.planRecruitJobImport(generated,reference,options):generated}finally{blocks=current;jobs=previousJobs}
  const hero=next.find(b=>b.id==='hero');if(hero?.jobHeroOnly)hero.jobHeroOnly=false;
  if(kind==='long'){saveHistory();blocks=next;if(!blocks.some(b=>b.id===selectedId))selectedId=null}else templateStates.long=JSON.parse(JSON.stringify(next));
  jobs=incoming;renderCanvas();saveTemplate();
}
// Source selection and reviewed import are owned by studio-source.js.
$('#sample').addEventListener('click',()=>{try{installRecruitJobs([...sample])}catch(e){return toast('示例岗位未载入：'+e.message)}$('#dataStatus').textContent='示例数据';renderCanvas();toast('已载入示例职位')});$('#officialOnly').addEventListener('change',()=>{try{installRecruitJobs(jobs)}catch(e){$('#officialOnly').checked=!$('#officialOnly').checked;toast('筛选未应用：'+e.message)}});function syncDynamicTitles(){blocks.forEach(b=>{if(b.id==='headline')b.text=`${$('#month').value}\n${$('#headline').value}`;if(b.id==='cover-title')b.text=`${$('#month').value}\n${$('#headline').value}`})}$('#month').addEventListener('input',()=>{syncDynamicTitles();renderCanvas()});$('#headline').addEventListener('input',()=>{syncDynamicTitles();renderCanvas()});
document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>{saveTemplate();document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active'));t.classList.add('active');kind=t.dataset.kind;blocks=templateStates[kind]||templateBlocks();selectedId=null;$('#emptyInspector').hidden=false;$('#inspectorForm').hidden=true;renderCanvas()}));
function updateSize(){$('#canvasSize').textContent=kind==='long'?'1080 px · 动态高度':kind==='cover'?'900 × 383 px':'1080 × 1280 px · ≤ 2 MB'}
$('#addBlock').addEventListener('click',()=>{saveHistory();const b={id:'text-'+Date.now(),type:'text',name:'文字区块',x:45,y:blocks.reduce((m,x)=>Math.max(m,x.y+x.h),0)+15,w:450,h:55,text:'点击编辑这里的文字'};blocks.push(b);selectBlock(b.id);renderCanvas()});$('#undo').addEventListener('click',()=>{const old=history.pop();if(old){blocks=JSON.parse(old);renderCanvas();toast('已撤销')}});
$('#applyPrompt').addEventListener('click',async()=>{const p=$('#aiPrompt').value.trim();if(!p)return toast('先输入视觉要求');if(!assets.poster)return toast('先上传招聘主图作为参考图');const model=$('#imageModel').value;const size=RecruitImageSize.validate($('#imageSize').value).size;const btn=$('#applyPrompt');btn.disabled=true;const old=btn.textContent;btn.textContent='正在生成…';$('#promptState').textContent=`${model==='gpt-image-2'?'Image 2（仅文生图）':model==='gemini-3.1-flash-image'?'Nano Flash':'Nano Banana'} 生成中，参考主图已作为底图…`;try{const full=`请基于参考主图生成招聘海报顶部头图：完整保留参考图中的卡通形象、角色和主要视觉素材不变；删除原图中可能存在的任何文字；把“${$('#month').value}  ${$('#headline').value}”用自然、大气、与主图风格一致的字效（含自带装饰框）融入顶部；整体色调、明暗关系、装饰语言、边框材质和小素材必须从参考图推导，不要套用固定蓝色、红色或统一模板；并向下延展一段与参考图连续的背景供下方排版。${p}`;const reference=await compressImageForRequest(assets.poster);const r=await fetch('/api/ai-design',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({model,prompt:full,size,image:reference})});const d=await r.json();if(!r.ok)throw Error(d.error);aiVisual=`data:image/png;base64,${d.b64}`;renderCanvas();toast('AI 头图已生成并回填')}catch(e){$('#promptState').textContent=`生成失败：${e.message}`;toast(e.message)}finally{btn.disabled=false;btn.textContent=old}});
$('#export').addEventListener('click',()=>{saveTemplate();const width=kind==='cover'?900:1080,height=kind==='long'?Math.max(900,blocks.reduce((m,b)=>Math.max(m,b.y+b.h),0)+40):kind==='cover'?383:1280;const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml">${$('#canvas').outerHTML}</div></foreignObject></svg>`;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));a.download=`招聘物料-${kind}.svg`;a.click();toast('已导出可继续编辑的 SVG')});
const usePoster=$('#usePoster');if(usePoster)usePoster.addEventListener('click',()=>document.querySelector('[data-asset="poster"]').click());renderAssets();renderCanvas();// Fetch jobs only when explicitly requested; do not overwrite a restored draft.
function longBlocks(){const g=grouped(),heroH=340,jobH=34,categoryH=34,categoryGap=6,titleText=$('#month').value+'\n'+$('#headline').value,blocks=[{id:'hero',type:'hero',name:'顶部主图（原样，可AI生成）',x:0,y:0,w:540,h:heroH,locked:false,hero:true},{id:'headline',type:'title',name:'标题（跟随主图风格）',x:28,y:70,w:235,h:120,text:titleText,titleDirection:'horizontal',titleStyle:'clean',monthFontSize:46,headlineFontSize:27,monthColor:'#3aa6b9',headlineColor:'#eef8fa'},{id:'top-brand-logo',type:'asset',assetKey:'topbrand',name:'品牌联合 Logo（顶部组件）',x:170,y:18,w:200,h:42,text:'上传顶部 Logo'}];let y=heroH+20;Object.entries(g).forEach(([brand,cats])=>{const rows=Object.entries(cats).sort(([a],[b])=>a==='技术大类'?-1:b==='技术大类'?1:0),brandY=y,brandH=rows.reduce((n,[,list])=>n+categoryH+categoryGap+list.length*jobH+8,54);blocks.push({id:'brand-'+brand,type:'brand',name:brand+' 招聘框',group:brand,x:25,y:brandY,w:490,h:brandH,text:''});blocks.push({id:'brand-logo-'+brand,type:'logo',name:brand+' Logo',x:40,y:brandY+10,w:95,h:28,text:brand,brandLogo:brand});let innerY=brandY+48;rows.forEach(([cat,list])=>{blocks.push({id:'cat-'+brand+'-'+cat,type:'category',name:brand+' / '+cat,x:42,y:innerY,w:456,h:categoryH,text:cat,align:'center'});innerY+=categoryH+categoryGap;list.forEach((j,i)=>blocks.push({id:'job-'+brand+'-'+cat+'-'+i,type:'job',name:j.title,x:54,y:innerY+i*jobH,w:430,h:jobH,text:j.title,urgent:j.urgent}));innerY+=list.length*jobH+8});y=brandY+brandH+18});blocks.push({id:'qr',type:'qr',name:'二维码 / 底部装饰',x:165,y:y,w:210,h:130,text:'扫码投递，查看职位详情'});return blocks}
function blockStyle(b){let s='left:'+b.x+'px;top:'+b.y+'px;width:'+b.w+'px;height:'+b.h+'px;text-align:'+(b.align||'left')+';font-size:'+(b.fontSize||14)+'px;color:'+(b.color||'')+';';const src=b.assetSrc||(b.type==='hero'?aiVisual||assets.poster:null);if(src&&b.type==='hero')s+='background-image:url(\''+src+'\');background-size:'+(b.hero?'100% auto':'cover')+';background-position:'+(b.hero?'center top':'center')+';background-repeat:no-repeat;background-color:var(--poster-bg);';else if(src&&b.type==='brand')s+='background-image:url(\''+src+'\');background-size:cover;background-position:center;';return s}
function blockHTML(b){if(b.type==='hero')return '';if(b.type==='title'){const parts=String(b.text||'').split('\n');return '<div class="title-inner">'+parts.map((x,i)=>'<div class="title-line l'+i+'">'+esc(x)+'</div>').join('')+'</div>'}if(b.type==='asset'){const src=b.assetSrc||assets[b.assetKey];return src?'<img src="'+src+'" style="max-width:100%;max-height:100%;object-fit:contain">':'<div class="logo-text">'+esc(b.text||'上传图片素材')+'</div>'}if(b.type==='logo'){if(b.brandLogo==='combo'){const xd=assets.xd,taptap=assets.taptap;return '<div class="combo-logo-inner">'+(xd?'<img src="'+xd+'" alt="主品牌">':'<span>主品牌</span>')+'<span class="combo-mark">×</span>'+(taptap?'<img src="'+taptap+'" alt="子品牌">':'<span>子品牌</span>')+'</div>'}const asset=b.brandLogo==='XD'||b.id==='xd-logo'?'xd':b.brandLogo==='子品牌'||b.id==='taptap-logo'?'taptap':'company',src=b.assetSrc||assets[asset];return src?'<img src="'+src+'" style="max-width:100%;max-height:100%;object-fit:contain">':'<div class="logo-text">'+esc(b.text)+'</div>'}if(b.type==='person')return '';if(b.type==='category')return '<div class="category-label">'+esc(b.text)+'</div>';if(b.type==='job'){const mark=b.assetSrc?'<img class="urgent-asset" src="'+b.assetSrc+'" alt="">':b.urgent?'<span class="urgent-slot">✦</span>':'<span class="urgent-slot"></span>';return '<div class="job-label">'+mark+'<span>'+esc(b.text)+'</span></div>'}if(b.type==='brand')return esc(b.text);if(b.type==='qr'){const src=b.assetSrc||assets.qr;return '<div class="qr-block">'+esc(b.text)+'<div class="qr">'+(src?'<img src="'+src+'">':'')+'</div><div class="qr-decor">✦　✦　✦</div></div>'}return '<div style="padding:14px;white-space:pre-wrap">'+esc(b.text||'')+'</div>'}
function renderCanvas(){renderStats();const c=$('#canvas');c.className='canvas '+(kind==='cover'?'cover':kind==='share'?'share':kind==='share2'?'share2':'');const maxY=blocks.reduce((m,b)=>Math.max(m,b.y+b.h),720);c.style.height=kind==='long'?Math.max(720,maxY+20)+'px':'';c.style.backgroundImage='linear-gradient(180deg,var(--poster-bg-2),var(--poster-bg) 42%,var(--poster-surface))';c.style.backgroundSize='auto';c.style.backgroundPosition='top center';c.innerHTML=blocks.map(b=>'<div class="block '+b.type+'-block '+(b.urgent?'urgent-block ':'')+(b.locked?'locked ':'')+(selectedId===b.id?'selected':'')+'" data-id="'+b.id+'" style="'+blockStyle(b)+'">'+blockHTML(b)+'<i class="resize"></i></div>').join('');attachBlockEvents();updateSize()}
function renderCanvas(){renderStats();const c=$('#canvas');c.className='canvas '+(kind==='cover'?'cover':kind==='share'?'share':kind==='share2'?'share2':'');const maxY=blocks.reduce((m,b)=>Math.max(m,b.y+b.h),720);c.style.height=kind==='long'?Math.max(720,maxY+20)+'px':'';c.style.backgroundImage='linear-gradient(180deg,var(--poster-bg-2),var(--poster-bg) 42%,var(--poster-surface))';c.style.backgroundSize='auto';c.style.backgroundPosition='top center';c.innerHTML=blocks.map(b=>'<div class="block '+b.type+'-block '+(b.urgent?'urgent-block ':'')+(b.locked?'locked ':'')+(selectedId===b.id?'selected':'')+'" data-id="'+b.id+'" style="'+blockStyle(b)+'">'+blockHTML(b)+'<i class="resize"></i></div>').join('');attachBlockEvents();updateSize()}
function startDrag(e){if(e.target.classList.contains('resize'))return;const el=e.currentTarget,id=el.dataset.id,b=blocks.find(x=>x.id===id);if(!b||b.locked)return;selectedId=id;el.classList.add('selected');const sx=e.clientX,sy=e.clientY,members=b.group?blocks.filter(x=>x.group===b.group&&!x.locked):[b],origins=members.map(x=>({x:x.x,y:x.y,obj:x}));el.setPointerCapture?.(e.pointerId);const move=ev=>{const dx=Math.round(ev.clientX-sx),dy=Math.round(ev.clientY-sy);origins.forEach(o=>{o.obj.x=Math.max(0,o.x+dx);o.obj.y=Math.max(0,o.y+dy);const node=document.querySelector('[data-id="'+CSS.escape(o.obj.id)+'"]');if(node){node.style.left=o.obj.x+'px';node.style.top=o.obj.y+'px'}})};const up=()=>{saveHistory();renderCanvas();el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',up)};el.addEventListener('pointermove',move);el.addEventListener('pointerup',up)}
function startDrag(e){if(e.target.classList.contains('resize'))return;const el=e.currentTarget,id=el.dataset.id,b=blocks.find(x=>x.id===id);if(!b||b.locked)return;selectedId=id;el.classList.add('selected');const sx=e.clientX,sy=e.clientY,members=b.group?blocks.filter(x=>x.group===b.group&&!x.locked):[b],origins=members.map(x=>({x:x.x,y:x.y,obj:x}));el.setPointerCapture?.(e.pointerId);const move=ev=>{const dx=Math.round(ev.clientX-sx),dy=Math.round(ev.clientY-sy);origins.forEach(o=>{o.obj.x=Math.max(0,o.x+dx);o.obj.y=Math.max(0,o.y+dy);const node=document.querySelector('[data-id="'+CSS.escape(o.obj.id)+'"]');if(node){node.style.left=o.obj.x+'px';node.style.top=o.obj.y+'px'}})};const up=()=>{saveHistory();renderCanvas();el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',up)};el.addEventListener('pointermove',move);el.addEventListener('pointerup',up)}
function addAssetBlock(assetKey){const item=assetDefs.find(x=>x[0]===assetKey),label=item?item[1]:assetKey,poster=assetKey==='poster',count=blocks.filter(x=>x.type==='asset').length,b={id:'asset-'+assetKey+'-'+Date.now(),type:'asset',assetKey,name:label,x:poster?25:65+(count%3)*35,y:poster?Math.max(360,blocks.reduce((m,x)=>Math.max(m,x.y+x.h),0)+20):35+(count%4)*58,w:poster?490:180,h:poster?260:60,text:'上传'+label};saveHistory();blocks.push(b);selectBlock(b.id);toast('已添加素材组件')}
function renderAssets(){const el=$('#assets');el.innerHTML=assetDefs.map(([id,label])=>'<div class="asset-row"><img id="thumb-'+id+'" alt=""><span class="asset-label">'+label+'</span><small id="name-'+id+'">未选择</small><div class="asset-actions"><button type="button" class="choose-file" data-pick-asset="'+id+'">选择文件</button><button type="button" class="place-asset" data-place-asset="'+id+'">添加到画布</button></div><input type="file" accept="image/*" data-asset="'+id+'"></div>').join('');const setAsset=(id,f)=>{const r=new FileReader();r.onload=()=>{if(id==='xd'){assets[id]=r.result;removeWhite(r.result)}else assets[id]=r.result;const thumb=$('#thumb-'+id);if(thumb)thumb.src=assets[id]||r.result;const name=$('#name-'+id);if(name)name.textContent=f.name;if(id==='poster'){derivePosterTone(r.result);$('#aiReferenceName').textContent=f.name}renderCanvas()};r.readAsDataURL(f)};el.querySelectorAll('input[data-asset]').forEach(input=>input.addEventListener('change',e=>{const f=e.target.files[0];if(f)setAsset(e.target.dataset.asset,f)}));el.querySelectorAll('[data-pick-asset]').forEach(btn=>btn.addEventListener('click',()=>el.querySelector('[data-asset="'+btn.dataset.pickAsset+'"]').click()));el.querySelectorAll('[data-place-asset]').forEach(btn=>btn.addEventListener('click',()=>addAssetBlock(btn.dataset.placeAsset)))}
function blockHTML(b){if(b.type==='hero')return '';if(b.type==='title'){const parts=String(b.text||'').split('\n');return '<div class="title-inner">'+parts.map((x,i)=>'<div class="title-line l'+i+'">'+esc(x)+'</div>').join('')+'</div>'}if(b.type==='asset'){const src=b.assetSrc||assets[b.assetKey];return src?'<img src="'+src+'" style="max-width:100%;max-height:100%;width:100%;height:100%;object-fit:contain">':'<div class="asset-placeholder">'+esc(b.text||'上传图片素材')+'</div>'}if(b.type==='logo'){const asset=b.brandLogo==='XD'||b.id==='xd-logo'?'xd':b.brandLogo==='子品牌'||b.id==='taptap-logo'?'taptap':'company',src=b.assetSrc||assets[asset];return src?'<img src="'+src+'" style="max-width:100%;max-height:100%;object-fit:contain">':'<div class="logo-text">'+esc(b.text)+'</div>'}if(b.type==='person')return '';if(b.type==='category')return '<div class="category-label">'+esc(b.text)+'</div>';if(b.type==='job'){const mark=b.assetSrc?'<img class="urgent-asset" src="'+b.assetSrc+'" alt="">':b.urgent?'<span class="urgent-slot">✦</span>':'<span class="urgent-slot"></span>';return '<div class="job-label">'+mark+'<span>'+esc(b.text)+'</span></div>'}if(b.type==='brand')return esc(b.text);if(b.type==='qr'){const src=b.assetSrc||assets.qr;return '<div class="qr-block">'+esc(b.text)+'<div class="qr">'+(src?'<img src="'+src+'">':'')+'</div><div class="qr-decor">✦　✦　✦</div></div>'}return '<div style="padding:14px;white-space:pre-wrap">'+esc(b.text||'')+'</div>'}
function blockHTML(b){if(b.type==='hero')return '';if(b.type==='title'){const parts=String(b.text||'').split('\n');return '<div class="title-inner">'+parts.map((x,i)=>'<div class="title-line l'+i+'">'+esc(x)+'</div>').join('')+'</div>'}if(b.type==='asset'){const src=b.assetSrc||assets[b.assetKey];return src?'<img src="'+src+'" style="max-width:100%;max-height:100%;width:100%;height:100%;object-fit:contain">':'<div class="asset-placeholder">'+esc(b.text||'上传图片素材')+'</div>'}if(b.type==='logo'){const asset=b.brandLogo==='XD'||b.id==='xd-logo'?'xd':b.brandLogo==='子品牌'||b.id==='taptap-logo'?'taptap':'company',src=b.assetSrc||assets[asset];return src?'<img src="'+src+'" style="max-width:100%;max-height:100%;object-fit:contain">':'<div class="logo-text">'+esc(b.text)+'</div>'}if(b.type==='person')return '';if(b.type==='category')return '<div class="category-label">'+esc(b.text)+'</div>';if(b.type==='job'){const mark=b.assetSrc?'<img class="urgent-asset" src="'+b.assetSrc+'" alt="">':b.urgent?'<span class="urgent-slot">✦</span>':'<span class="urgent-slot"></span>';return '<div class="job-label">'+mark+'<span>'+esc(b.text)+'</span></div>'}if(b.type==='brand')return esc(b.text);if(b.type==='qr'){const src=b.assetSrc||assets.qr;return '<div class="qr-block">'+esc(b.text)+'<div class="qr">'+(src?'<img src="'+src+'">':'')+'</div><div class="qr-decor">✦　✦　✦</div></div>'}return '<div style="padding:14px;white-space:pre-wrap">'+esc(b.text||'')+'</div>'}
function blockHTML(b){if(b.type==='hero')return '';if(b.type==='title'){const parts=String(b.text||'').split('\n'),direction=b.titleDirection||'horizontal',style=b.titleStyle||'clean',monthSize=+b.monthFontSize||46,headlineSize=+b.headlineFontSize||27,monthColor=b.monthColor||'#3aa6b9',headlineColor=b.headlineColor||'#eef8fa';return '<div class="title-inner title-'+direction+' title-style-'+style+'" style="--title-month-size:'+monthSize+'px;--title-headline-size:'+headlineSize+'px;--title-month-color:'+monthColor+';--title-headline-color:'+headlineColor+'">'+parts.map((x,i)=>'<div class="title-line l'+i+'">'+esc(x)+'</div>').join('')+'</div>'}if(b.type==='asset'){const src=b.assetSrc||assets[b.assetKey];return src?'<img src="'+src+'" style="max-width:100%;max-height:100%;width:100%;height:100%;object-fit:contain">':'<div class="asset-placeholder">'+esc(b.text||'上传图片素材')+'</div>'}if(b.type==='logo'){const asset=b.brandLogo==='XD'||b.id==='xd-logo'?'xd':b.brandLogo==='子品牌'||b.id==='taptap-logo'?'taptap':'company',src=b.assetSrc||assets[asset];return src?'<img src="'+src+'" style="max-width:100%;max-height:100%;object-fit:contain">':'<div class="logo-text">'+esc(b.text)+'</div>'}if(b.type==='person')return '';if(b.type==='category')return '<div class="category-label">'+esc(b.text)+'</div>';if(b.type==='job'){const mark=b.assetSrc?'<img class="urgent-asset" src="'+b.assetSrc+'" alt="">':b.urgent?'<span class="urgent-slot">✦</span>':'<span class="urgent-slot"></span>';return '<div class="job-label">'+mark+'<span>'+esc(b.text)+'</span></div>'}if(b.type==='brand')return esc(b.text);if(b.type==='qr'){const src=b.assetSrc||assets.qr;return '<div class="qr-block">'+esc(b.text)+'<div class="qr">'+(src?'<img src="'+src+'">':'')+'</div><div class="qr-decor">✦　✦　✦</div></div>'}return '<div style="padding:14px;white-space:pre-wrap">'+esc(b.text||'')+'</div>'}
function selectBlock(id){selectedId=id;const b=blocks.find(x=>x.id===id);if(!b){$('#emptyInspector').hidden=false;$('#inspectorForm').hidden=true;return}$('#emptyInspector').hidden=true;$('#inspectorForm').hidden=false;$('#blockName').value=b.name;$('#blockText').value=b.text||'';['X','Y','W','H'].forEach(k=>$('#block'+k).value=b[k.toLowerCase()]);$('#blockAlign').value=b.align||'left';$('#blockFontSize').value=b.fontSize||14;$('#blockColor').value=b.color||'#f4e0c5';const titleBox=$('#titleOptions');if(titleBox)titleBox.hidden=b.type!=='title';if(b.type==='title'){if($('#titleDirection'))$('#titleDirection').value=b.titleDirection||'horizontal';if($('#titleStyle'))$('#titleStyle').value=b.titleStyle||'clean';if($('#titleMonthSize'))$('#titleMonthSize').value=b.monthFontSize||46;if($('#titleHeadlineSize'))$('#titleHeadlineSize').value=b.headlineFontSize||27;if($('#titleMonthColor'))$('#titleMonthColor').value=b.monthColor||'#3aa6b9';if($('#titleHeadlineColor'))$('#titleHeadlineColor').value=b.headlineColor||'#eef8fa'}const assetBox=$('#assetInspector'),assetInput=$('#blockAssetUpload'),canUpload=['hero','person','logo','asset','qr','brand','job'].includes(b.type);assetBox.hidden=!canUpload;if(canUpload){assetInput.value='';$('#blockAssetName').textContent=b.assetName||'选择文件替换当前组件素材'}renderCanvas()}
function bindEditorEnhancements(){['titleDirection','titleStyle','titleMonthSize','titleHeadlineSize','titleMonthColor','titleHeadlineColor'].forEach(id=>{const el=$('#'+id);if(!el)return;el.addEventListener('input',()=>{const b=blocks.find(x=>x.id===selectedId);if(!b||b.type!=='title')return;b.titleDirection=$('#titleDirection').value;b.titleStyle=$('#titleStyle').value;b.monthFontSize=+$('#titleMonthSize').value||46;b.headlineFontSize=+$('#titleHeadlineSize').value||27;b.monthColor=$('#titleMonthColor').value;b.headlineColor=$('#titleHeadlineColor').value;renderCanvas()})});const refresh=$('#refreshBase');if(refresh)refresh.addEventListener('click',()=>$('#loadBase').click())}
function prepareRecruitExportCanvas(canvasEl,exportKind=kind,list=blocks){
  const clone=canvasEl.cloneNode(true);
  if(!['share','share2'].includes(exportKind))return clone;
  // Only the export copy is stripped: editor text remains as a positioning guide.
  for(const b of list){
    if(['title','text','category','job'].includes(b.type)||b.aiPart==='title'||b.id==='ai-title-asset')clone.querySelector('[data-id="'+CSS.escape(b.id)+'"]')?.remove();
  }
  const walker=document.createTreeWalker(clone,NodeFilter.SHOW_TEXT);let node;while(node=walker.nextNode())node.textContent='';
  clone.querySelectorAll('.asset-placeholder,.logo-text,.qr-caption,.qr-decor').forEach(el=>el.remove());
  return clone;
}
let recruitExportBusy=false,recruitExportDownloadUrl='';
async function buildRecruitRaster(format){
  if(!['png','jpeg'].includes(format))throw Error('不支持的图片格式');
  const exportKind=kind;
  for(const name of ['ensureRecruitCoverBackground','ensureRecruitCategorySkins','ensureRecruitFrameSkins','ensureRecruitHeaderTransition'])if(window[name])await window[name]();
  await document.fonts.ready;
  if(kind!==exportKind)throw Error('画布已切换，请在目标画布重新导出');
  saveTemplate();
  const art=exportKind==='share'&&blocks.find(b=>b.shortPosterArt&&!b.hidden),output=art?.outputSize&&window.RecruitImageSize.validate(art.outputSize);
  const canvasEl=$('#canvas'),w=canvasEl.offsetWidth,h=art?art.h:canvasEl.offsetHeight,targetW=output?output.width:exportKind==='cover'?900:1080,targetH=output?output.height:Math.round(h*targetW/w);
  if(!w||!h||targetH>32767||targetW*targetH>48000000)throw Error('画布过大，请缩短长图或拆分后导出');
  const clone=prepareRecruitExportCanvas(canvasEl,exportKind,blocks),root=getComputedStyle(document.documentElement),fill=getComputedStyle(canvasEl).backgroundColor;
  clone.style.transform='none';clone.style.margin='0';clone.style.width=w+'px';clone.style.height=h+'px';
  clone.classList.remove('cover-pan-mode','cover-panning');
  clone.querySelectorAll('.resize,.canvas-ruler,.canvas-alignment-overlay').forEach(el=>el.remove());
  clone.querySelectorAll('.selected,.highlight-selected').forEach(el=>el.classList.remove('selected','highlight-selected'));
  for(const key of root)if(key.startsWith('--'))clone.style.setProperty(key,root.getPropertyValue(key));
  const embedded=new Map();
  const embed=src=>{if(src.startsWith('data:'))return Promise.resolve(src);if(!embedded.has(src))embedded.set(src,(async()=>{const response=await fetch(src,{signal:AbortSignal.timeout(20000)});if(!response.ok)throw Error('素材图片读取失败，请重新上传该素材');const blob=await response.blob();return await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('素材图片读取失败'));reader.readAsDataURL(blob)})})());return embedded.get(src)};
  await Promise.all(Array.from(clone.querySelectorAll('img')).map(async el=>{const src=el.getAttribute('src');if(src)el.setAttribute('src',await embed(src));el.removeAttribute('srcset');el.removeAttribute('loading')}));
  await Promise.all([clone,...clone.querySelectorAll('[style]')].map(async el=>{const value=el.style.backgroundImage;if(!value||value==='none')return;const matches=Array.from(value.matchAll(/url\(["']?([^"')]+)["']?\)/g));let next=value;for(const match of matches)next=next.replace(match[0],'url("'+await embed(match[1])+'")');el.style.backgroundImage=next}));
  const response=await fetch('/styles.css',{signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('导出样式读取失败，请刷新页面后重试');
  const css=await response.text()+'\n'+Array.from(document.querySelectorAll('style')).map(el=>el.textContent).join('\n')+'\n.canvas .block{outline:none!important}.canvas .block .urgent-slot{outline:none!important}';
  const xml=new XMLSerializer(),doc=document.implementation.createDocument('http://www.w3.org/2000/svg','svg',null),svg=doc.documentElement;
  svg.setAttribute('width',w);svg.setAttribute('height',h);svg.setAttribute('viewBox','0 0 '+w+' '+h);
  const style=doc.createElementNS(svg.namespaceURI,'style');style.textContent=css;svg.append(style);
  const foreign=doc.createElementNS(svg.namespaceURI,'foreignObject');foreign.setAttribute('width',w);foreign.setAttribute('height',h);foreign.append(doc.importNode(clone,true));svg.append(foreign);
  const img=new Image();await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('图片渲染超时，请缩小素材后重试')),30000);img.onload=()=>{clearTimeout(timer);resolve()};img.onerror=()=>{clearTimeout(timer);reject(Error('图片渲染失败，请检查素材后重试'))};img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml.serializeToString(doc))});
  const out=document.createElement('canvas');out.width=targetW;out.height=targetH;const ctx=out.getContext('2d');if(!ctx)throw Error('浏览器无法创建导出画布');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,targetW,targetH);ctx.fillStyle=fill;ctx.fillRect(0,0,targetW,targetH);ctx.drawImage(img,0,0,targetW,targetH);
  const blob=await new Promise((resolve,reject)=>{try{out.toBlob(value=>value?resolve(value):reject(Error('图片编码失败，请缩小画布后重试')),format==='jpeg'?'image/jpeg':'image/png',.92)}catch(error){reject(Error('素材不允许导出，请将外链图片下载并重新上传后重试'))}});
  return {blob,width:targetW,height:targetH,filename:'招聘海报-'+exportKind+'.'+(format==='jpeg'?'jpg':'png')};
}
async function exportRaster(format){
  if(recruitExportBusy)return;recruitExportBusy=true;
  const buttons=[$('#export'),$('#exportJpg')],labels=buttons.map(el=>el.textContent);buttons.forEach(el=>{el.disabled=true;el.textContent='正在导出…'});
  let status=$('#exportResult');if(!status){status=document.createElement('div');status.id='exportResult';status.setAttribute('role','status');document.querySelector('.canvas-toolbar').before(status)}status.textContent='正在生成图片，请稍候…';
  try{
    const result=await buildRecruitRaster(format);
    if(recruitExportDownloadUrl)URL.revokeObjectURL(recruitExportDownloadUrl);
    recruitExportDownloadUrl=URL.createObjectURL(result.blob);
    status.replaceChildren(document.createTextNode('图片已生成（'+result.width+' × '+result.height+'）。未自动下载？'));
    const link=document.createElement('a');link.href=recruitExportDownloadUrl;link.download=result.filename;link.textContent='点击保存图片';status.append(link);
    link.click();toast('图片已生成，已请求下载；也可点击“保存图片”');return result;
  }catch(error){status.textContent='导出失败：'+error.message;toast(status.textContent);return null}
  finally{recruitExportBusy=false;buttons.forEach((el,i)=>{el.disabled=false;el.textContent=labels[i]})}
}
function setupFinalInteractions(){bindEditorEnhancements();const exportBtn=$('#export');if(exportBtn){const replacement=exportBtn.cloneNode(true);replacement.textContent='导出 PNG';exportBtn.replaceWith(replacement);replacement.addEventListener('click',()=>exportRaster('png'))}const jpg=$('#exportJpg');if(jpg)jpg.addEventListener('click',()=>exportRaster('jpeg'))}setupFinalInteractions();

/* v2 visual workflow: the AI reference image is not a fixed canvas asset. */
(()=>{
  const modernAssets=[['topbrand','品牌联合 Logo'],['xd','主品牌 Logo'],['taptap','子品牌 Logo'],['qr','招聘二维码']];
  const promptPresets=[
    ['保留人物素材','保留参考图中的人物、卡通形象和主要视觉素材，删除原图中所有文字。'],
    ['自然延展','让顶部主图向下自然延展，保证主图与招聘信息区连续，不出现突兀的深色或纯色硬切带。'],
    ['AI 设计招聘框','根据参考图的明暗、饱和度、材质和装饰语言，重新设计下方两个招聘信息框的圆角、边框、透明度、纹理和小装饰。不要使用固定红色模板。'],
    ['优先岗位装饰','为优先岗位生成与参考图一致的装饰标记和小素材，只生成装饰，不生成具体岗位文字。'],
    ['保证文字可读','为大量中文岗位文字留出清晰、规整且高对比的排版空间，避免纹理压住文字。']
  ];
  const aiBasePrompt='请基于参考图生成一张可作为招聘长图背景的竖版视觉底图：完整保留参考图中的人物、卡通形象和主要视觉素材，删除参考图中所有原有文字；让顶部主图向下自然延展，主图和下方信息区连续融合；根据参考图的明暗、饱和度、材质和装饰语言，设计两个空的招聘信息框区域，包含与主图一致的圆角、边框、透明度、纹理和小素材，不要套用固定红色或蓝色模板；为优先岗位预留同风格的装饰位置；为月份和热招岗位标题预留清晰区域。标题、Logo、岗位、分类和二维码文字由编辑器叠加，禁止在图片中生成任何中文或英文文字。';

  function ensureAIControls(){
    const card=$('.ai-card'); if(!card)return;
    const assetHint=$('.asset-card .hint');if(assetHint)assetHint.textContent='上传 Logo、二维码和优先岗位装饰。招聘主图只在 AI 区域作为参考，不会再作为左侧固定组件。';
    const railTip=document.querySelector('.rail-tip p');if(railTip)railTip.textContent='所有素材、背景、标题和岗位区块都可以独立拖动、缩放和编辑。';
    const hint=card.querySelector('.hint'); if(hint)hint.textContent='上传一张招聘主图作为参考，再用 AI 生成顶部背景、自然延展和招聘框视觉。生成后，画布中的 AI 背景仍可拖动、缩放和调整位置。';
    const oldButton=$('#usePoster');
    if(oldButton){const b=oldButton.cloneNode(true);b.textContent='上传参考图';oldButton.replaceWith(b);b.addEventListener('click',()=>$('#aiReferenceInput').click())}
    if(!$('#aiReferenceInput')){const input=document.createElement('input');input.id='aiReferenceInput';input.type='file';input.accept='image/*';input.hidden=true;card.querySelector('.ai-reference').after(input)}
    const input=$('#aiReferenceInput');
    if(!input.dataset.bound){input.dataset.bound='1';input.addEventListener('change',e=>{const f=e.target.files?.[0];if(!f)return;const r=new FileReader();r.onload=()=>{assets.poster=r.result;$('#aiReferenceName').textContent=f.name;derivePosterTone(r.result);renderCanvas();toast('AI 参考主图已载入')};r.readAsDataURL(f)})}
    let shortcuts=card.querySelector('.prompt-shortcuts');
    if(!shortcuts){shortcuts=document.createElement('div');shortcuts.className='prompt-shortcuts';shortcuts.innerHTML='<span>常用指令</span>'+promptPresets.map(([label,p])=>'<button type="button" data-prompt="'+esc(p)+'">'+label+'</button>').join('');const ta=$('#aiPrompt');if(ta)ta.before(shortcuts)}
    shortcuts.querySelectorAll('button[data-prompt]').forEach(btn=>{if(btn.dataset.bound)return;btn.dataset.bound='1';btn.addEventListener('click',()=>{const ta=$('#aiPrompt');const p=btn.dataset.prompt;ta.value=ta.value?ta.value+'\n'+p:p;ta.focus()})});
    const oldApply=$('#applyPrompt');
    if(oldApply&&!oldApply.dataset.modern){const b=oldApply.cloneNode(true);b.dataset.modern='1';b.textContent='🔥 生成 AI 背景与招聘框视觉';oldApply.replaceWith(b);b.addEventListener('click',generateAIVisual)}
  }

  function renderAssetsModern(){
    const el=$('#assets');if(!el)return;
    el.innerHTML='<div class="asset-list">'+modernAssets.map(([id,label])=>'<div class="asset-row"><img id="thumb-'+id+'" alt=""><span class="asset-label">'+label+'</span><small id="name-'+id+'">未选择</small><div class="asset-actions"><button type="button" class="choose-file" data-pick-asset="'+id+'">上传</button><button type="button" class="place-asset" data-place-asset="'+id+'">添加组件</button></div><input type="file" accept="image/*" data-asset="'+id+'"></div>').join('')+'</div>';
    el.querySelectorAll('[data-pick-asset]').forEach(b=>b.addEventListener('click',()=>el.querySelector('[data-asset="'+b.dataset.pickAsset+'"]').click()));
    el.querySelectorAll('[data-place-asset]').forEach(b=>b.addEventListener('click',()=>addAssetBlockModern(b.dataset.placeAsset)));
    el.querySelectorAll('[data-asset]').forEach(i=>i.addEventListener('change',e=>{const f=e.target.files?.[0];if(!f)return;const r=new FileReader();r.onload=()=>{const id=e.target.dataset.asset;assets[id]=r.result;blocks.filter(b=>b.assetKey===id).forEach(b=>b.hidden=false);const thumb=$('#thumb-'+id);if(thumb)thumb.src=r.result;const name=$('#name-'+id);if(name)name.textContent=f.name;if(window.saveRecruitLibrary)window.saveRecruitLibrary(id,r.result,f.name);renderCanvas();toast(labelForAsset(id)+'已上传，已记入素材库')};r.readAsDataURL(f)}));
    modernAssets.forEach(([id])=>{if(assets[id]){const t=$('#thumb-'+id);if(t)t.src=assets[id]}});
  }
  function labelForAsset(id){return modernAssets.find(x=>x[0]===id)?.[1]||'素材'}
  function addAssetBlockModern(assetKey){const item=modernAssets.find(x=>x[0]===assetKey),count=blocks.filter(x=>x.type==='asset').length;const b={id:'asset-'+assetKey+'-'+Date.now(),type:'asset',assetKey,name:item?.[1]||assetKey,x:40+(count%3)*32,y:30+(count%5)*55,w:180,h:62,text:'上传'+(item?.[1]||assetKey)};saveHistory();blocks.push(b);selectBlock(b.id);toast('已添加可编辑素材组件')}

  function modernLongBlocks(){
    const g=grouped(),hero={id:'hero',type:'hero',name:'AI 背景（可移动、可缩放）',x:0,y:0,w:540,h:1000,locked:false,hero:true,bgScale:100,bgPosX:50,bgPosY:0};
    const previous=blocks.find(b=>b.id==='hero'),previousFrame=blocks.filter(b=>b.type==='brand').sort((a,b)=>a.y-b.y)[0];
    const out=[hero,{id:'headline',type:'title',name:'月份 + 热招岗位',x:28,y:68,w:245,h:125,text:$('#month').value+'\n'+$('#headline').value,titleDirection:'horizontal',titleStyle:'ai',monthFontSize:46,headlineFontSize:27,monthColor:'#3aa6b9',headlineColor:'#eef8fa'},{id:'top-brand-logo',type:'asset',assetKey:'topbrand',name:'品牌联合 Logo',x:170,y:18,w:200,h:42,text:'上传顶部 Logo'}];
    let y=previous?.backgroundApplied?previous.y+previous.h+Math.max(6,previousFrame?previousFrame.y-previous.y-previous.h:6):390,categoryH=34,jobH=34;
    Object.entries(g).forEach(([brand,cats])=>{
      const rows=Object.entries(cats).sort(([a],[b])=>a==='技术大类'?-1:b==='技术大类'?1:0),brandY=y;
      const categoryHeight=cat=>Math.max(categoryH,Math.ceil((blocks.find(b=>b.id==='cat-'+brand+'-'+cat)?.fontSize||16)*1.5+6));
      const brandH=rows.reduce((n,[cat,list])=>n+categoryHeight(cat)+6+list.length*jobH+10,140);
      out.push({id:'brand-'+brand,type:'brand',name:(brand)+' 招聘框',x:25,y:brandY,w:490,h:brandH,text:'',aiPanel:true,logoSpace:100});
      out.push({id:'brand-logo-'+brand,type:'logo',name:(brand)+' Logo',x:65,y:brandY+40,w:95,h:28,text:brand,brandLogo:brand,layoutFrame:'brand-'+brand});
      let innerY=brandY+100;
      rows.forEach(([cat,list])=>{out.push({id:'cat-'+brand+'-'+cat,type:'category',name:brand+' / '+cat,x:42,y:innerY,w:456,h:categoryHeight(cat),text:cat,align:'center'});innerY+=categoryHeight(cat)+6;list.forEach((j,i)=>out.push({id:'job-'+brand+'-'+cat+'-'+i,type:'job',name:j.title,x:54,y:innerY+i*jobH,w:430,h:jobH,text:j.title,urgent:j.urgent}));innerY+=list.length*jobH+10});
      y=brandY+brandH+36;
    });
    out.push({id:'qr',type:'qr',name:'二维码 / 底部装饰',x:165,y:y,w:210,h:130,text:'扫码投递，查看职位详情'});hero.h=384;hero.headerOnly=true;
    if(previous?.backgroundApplied)Object.assign(hero,previous);
    if(previous?.posterLook)hero.posterLook=previous.posterLook;
    const extent=blocks.find(b=>b.id==='canvas-extent');if(extent)out.push({...extent});
    for(const b of out){const old=blocks.find(x=>x.id===b.id);if(b.type==='brand'&&old?.frameSkin)b.frameSkin=old.frameSkin;if(b.type==='category'&&old){for(const key of ['categoryLook','categoryFont','fontSize','fontWeight','color','align'])if(old[key]!==undefined)b[key]=old[key];b.h=Math.max(b.h,Math.ceil((b.fontSize||16)*1.5+6))}if(b.id==='headline')b.hidden=true;if(b.id==='top-brand-logo'&&!assets.topbrand)b.hidden=true;}return out;
  }

  function modernBlockStyle(b){let s='left:'+b.x+'px;top:'+b.y+'px;width:'+b.w+'px;height:'+b.h+'px;text-align:'+(b.align||'left')+';font-size:'+(b.fontSize||14)+'px;color:'+(b.color||'')+';';if(kind==='cover'&&b.type==='hero'&&window.getRecruitCoverBackgroundStyle)return s+window.getRecruitCoverBackgroundStyle(b);const src=b.assetSrc||(b.type==='hero'?aiVisual||assets.poster:null);if(src&&b.type==='hero')s+='background-image:url(\''+src+'\');background-size:'+(b.bgScale||100)+'% auto;background-position:'+(b.bgPosX??50)+'% '+(b.bgPosY??0)+'%;background-repeat:no-repeat;background-color:transparent;z-index:0;';else if(src&&b.type==='brand')s+='background-image:url(\''+src+'\');background-size:cover;background-position:center;';if(b.aiPart==='frame')s+='z-index:3;background:transparent;overflow:visible;';if(b.aiPart==='title'||b.id==='ai-title-asset')s+='z-index:8;background:transparent;';if(b.type==='job'||b.type==='category'||b.type==='logo')s+='z-index:6;';return s}
  function modernBlockHTML(b){
    if(b.type==='logo'&&b.shortPosterOverlay&&b.assetSrc)return '<img src="'+b.assetSrc+'" style="width:100%;height:100%;max-width:none;max-height:none;object-fit:contain;display:block;pointer-events:none">';
    if(b.jobHeroLayer)return window.recruitJobHeroTextHTML(b);
    if(b.type==='category'&&window.renderRecruitCategory)return window.renderRecruitCategory(b);
    if(b.type==='job'&&window.renderRecruitJob)return window.renderRecruitJob(b);
    if(b.type==='hero')return '';
    if(b.type==='title'){const parts=String(b.text||'').split('\n');return '<div class="title-inner title-'+(b.titleDirection||'horizontal')+' title-style-'+(b.titleStyle||'ai')+'" style="--title-month-size:'+(+b.monthFontSize||46)+'px;--title-headline-size:'+(+b.headlineFontSize||27)+'px;--title-month-color:'+(b.monthColor||'var(--poster-accent)')+';--title-headline-color:'+(b.headlineColor||'var(--poster-fg)')+'">'+parts.map((x,i)=>'<div class="title-line l'+i+'">'+esc(x)+'</div>').join('')+'</div>'}
    if(b.type==='asset'){const src=b.assetSrc||assets[b.assetKey];const fit=b.aiPart==='frame'||b.aiPart==='title'?'fill':'contain';return src?'<img src="'+src+'" style="width:100%;height:100%;max-width:none;max-height:none;object-fit:'+fit+';display:block;pointer-events:none">':'<div class="asset-placeholder">'+esc(b.text||'上传图片素材')+'</div>'}
    if(b.type==='logo'){const asset=b.brandLogo==='XD'?'xd':b.brandLogo==='子品牌'?'taptap':b.brandLogo==='combined'||b.id==='cover-logo'?'topbrand':'company',src=b.assetSrc||assets[asset];return src?'<img src="'+src+'" style="max-width:100%;max-height:100%;object-fit:contain">':'<div class="logo-text">'+esc(b.text)+'</div>'}
    if(b.type==='category')return '<div class="category-label" style="font-size:'+(b.fontSize||16)+'px;color:'+(b.color||'inherit')+';font-weight:'+(b.fontWeight||700)+';text-align:'+(b.align||'center')+'">'+esc(b.text)+'</div>';
    if(b.type==='job'){const mark=b.assetSrc?'<img class="urgent-asset" src="'+b.assetSrc+'" alt="">':b.urgent?'✦':'';return '<div class="job-label" style="font-size:'+(b.fontSize||13)+'px;color:'+(b.color||'inherit')+';font-weight:'+(b.fontWeight||500)+';text-align:'+(b.align||'left')+'"><span class="urgent-slot">'+mark+'</span><span>'+esc(b.text)+'</span></div>'}
    if(b.type==='brand')return b.frameSkin?'<img class="frame-skin" src="'+b.frameSkin+'" alt="">':esc(b.text||'');
    if(b.type==='qr'){const src=b.assetSrc||assets.qr;return '<div class="qr-block"><span class="qr-caption">'+esc(b.text)+'</span><div class="qr">'+(src?'<img src="'+src+'">':'')+'</div><div class="qr-decor">✦　✦　✦</div></div>'}
    return '<div style="padding:14px;white-space:pre-wrap">'+esc(b.text||'')+'</div>';
  }
  function modernRenderCanvas(){renderStats();const c=$('#canvas');c.className='canvas '+(kind==='cover'?'cover':kind==='share'?'share':kind==='share2'?'share2':'');c.classList.toggle('job-hero-only',blocks.some(b=>(b.id==='hero'||b.id==='share-bg')&&b.jobHeroOnly));const maxY=blocks.reduce((m,b)=>Math.max(m,b.y+b.h),720);c.style.height=kind==='long'?Math.max(720,maxY+20)+'px':'';const headerSolid=getComputedStyle(document.documentElement).getPropertyValue('--header-solid').trim();c.style.backgroundImage='none';c.style.backgroundColor=headerSolid||'';if(!headerSolid)c.style.backgroundImage='linear-gradient(180deg,color-mix(in srgb,var(--poster-bg-2) 90%,var(--poster-accent) 10%),var(--poster-bg) 46%,color-mix(in srgb,var(--poster-bg) 74%,var(--poster-surface) 26%))';c.innerHTML=visibleRecruitBlocks().map(b=>'<div class="block '+b.type+'-block '+(b.frameSkin?'skinned-frame ':'')+(b.urgent?'urgent-block ':'')+(b.locked?'locked ':'')+(selectedId===b.id?'selected':'')+'" data-id="'+b.id+'" style="'+modernBlockStyle(b)+'">'+modernBlockHTML(b)+'<i class="resize"></i></div>').join('');attachBlockEvents();updateSize()}

  function ensureInspectorOptions(){
    const style=$('#titleStyle');if(style&&!style.querySelector('option[value="ai"]'))style.insertAdjacentHTML('beforeend','<option value="ai">跟随 AI 主图</option>');
    if(!$('#heroOptions')){$('#assetInspector').insertAdjacentHTML('afterend','<div id="heroOptions" hidden><div class="two"><label>背景缩放<input id="heroScale" type="number" min="30" max="300" value="100"></label><label>背景 X 位置<input id="heroPosX" type="number" min="-200" max="200" value="50"></label></div><label>背景 Y 位置<input id="heroPosY" type="number" min="-200" max="200" value="0"></label><small class="inspector-note">AI 生成后的背景仍是独立组件，可拖动、拉伸和调整背景图片位置。</small></div>')}
    ['titleDirection','titleStyle','titleMonthSize','titleHeadlineSize','titleMonthColor','titleHeadlineColor','heroScale','heroPosX','heroPosY'].forEach(id=>{const el=$('#'+id);if(!el||el.dataset.modern)return;el.dataset.modern='1';el.addEventListener('input',()=>{const b=blocks.find(x=>x.id===selectedId);if(!b)return;if(b.type==='title'){b.titleDirection=$('#titleDirection').value;b.titleStyle=$('#titleStyle').value;b.monthFontSize=+$('#titleMonthSize').value||46;b.headlineFontSize=+$('#titleHeadlineSize').value||27;b.monthColor=$('#titleMonthColor').value;b.headlineColor=$('#titleHeadlineColor').value}else if(b.type==='hero'){b.bgScale=+$('#heroScale').value||100;b.bgPosX=+$('#heroPosX').value||0;b.bgPosY=+$('#heroPosY').value||0}renderCanvas()})});
  }
  function modernSelectBlock(id){selectedId=id;const b=blocks.find(x=>x.id===id);if(!b){$('#emptyInspector').hidden=false;$('#inspectorForm').hidden=true;return}$('#emptyInspector').hidden=true;$('#inspectorForm').hidden=false;$('#blockName').value=b.name||'';$('#blockText').value=b.text||'';['X','Y','W','H'].forEach(k=>$('#block'+k).value=b[k.toLowerCase()]??0);$('#blockAlign').value=b.align||'left';$('#blockFontSize').value=b.fontSize||14;$('#blockColor').value=b.color||'#f4e0c5';if($('#blockWeight'))$('#blockWeight').value=String(b.fontWeight||(b.type==='category'?700:500));$('#titleOptions').hidden=b.type!=='title';$('#heroOptions').hidden=b.type!=='hero';if(b.type==='title'){$('#titleDirection').value=b.titleDirection||'horizontal';$('#titleStyle').value=b.titleStyle||'ai';$('#titleMonthSize').value=b.monthFontSize||46;$('#titleHeadlineSize').value=b.headlineFontSize||27;$('#titleMonthColor').value=b.monthColor||'#3aa6b9';$('#titleHeadlineColor').value=b.headlineColor||'#eef8fa'}if(b.type==='hero'){$('#heroScale').value=b.bgScale??100;$('#heroPosX').value=b.bgPosX??50;$('#heroPosY').value=b.bgPosY??0}const canUpload=['hero','person','logo','asset','qr','brand','job'].includes(b.type);$('#assetInspector').hidden=!canUpload;if(canUpload){$('#blockAssetUpload').value='';$('#blockAssetName').textContent=b.assetName||'选择文件替换当前组件素材'}renderCanvas()}

  async function generateAIVisual(){const p=$('#aiPrompt').value.trim();if(!p)return toast('请先输入视觉要求，或点击一条常用指令');if(!assets.poster)return toast('请先上传 AI 参考主图');const model=$('#imageModel').value,size=RecruitImageSize.validate($('#imageSize').value).size,btn=$('#applyPrompt');btn.disabled=true;const old=btn.textContent;btn.textContent='正在生成…';$('#promptState').textContent='AI 正在根据参考图设计背景延展、招聘框和装饰…';try{const full=aiBasePrompt+'\n用户补充要求：'+p;const reference=await compressImageForRequest(assets.poster,1024);const r=await fetch('/api/ai-design',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({model,prompt:full,size,image:reference})});const d=await r.json();if(!r.ok)throw Error(d.error||'AI 生图失败');aiVisual='data:image/png;base64,'+d.b64;const hero=blocks.find(x=>x.id==='hero');if(hero){hero.assetSrc=aiVisual;hero.bgScale=100;hero.bgPosX=50;hero.bgPosY=0}$('#promptState').textContent='AI 背景已生成：可点击画布中的 AI 背景继续拖动、缩放和定位';renderCanvas();toast('AI 背景与招聘框视觉已回填')}catch(e){const raw=e.message||'AI 生图失败';const msg=/HTTP 401|Expired Key|Authentication Error|过期|无效/i.test(raw)?'AI 代理 Key 已过期或无效，请更新 TAPSVC_API_KEY 后重启服务。':raw;$('#promptState').textContent='生成失败：'+msg;toast(msg)}finally{btn.disabled=false;btn.textContent=old}}

  longBlocks=modernLongBlocks;blockStyle=modernBlockStyle;blockHTML=modernBlockHTML;renderCanvas=modernRenderCanvas;selectBlock=modernSelectBlock;renderAssets=renderAssetsModern;addAssetBlock=addAssetBlockModern;
  ensureAIControls();ensureInspectorOptions();renderAssetsModern();blocks=longBlocks();renderCanvas();
})();
(()=>{const style=document.createElement('style');style.textContent='.prompt-shortcuts{display:flex;flex-wrap:wrap;gap:5px;margin-top:10px;align-items:center}.prompt-shortcuts>span{font-size:10px;color:var(--muted);margin-right:2px}.prompt-shortcuts button{border:1px solid var(--line);background:#fff;color:var(--ink);border-radius:999px;padding:4px 7px;font:10px inherit;cursor:pointer}.prompt-shortcuts button:hover{border-color:var(--poster-accent);color:var(--poster-accent);background:color-mix(in srgb,var(--poster-accent) 8%,#fff)}.inspector-note{display:block;color:#9ca3ad;font-size:10px;line-height:1.5;margin-top:6px}.hero-block{z-index:0;background-color:var(--poster-bg);background-repeat:no-repeat}.hero-block.selected{outline-color:var(--poster-accent)}.title-style-ai .title-line{font-family:Georgia,"Songti SC",serif;font-weight:800;letter-spacing:.02em}.title-style-ai .title-line.l0{filter:drop-shadow(0 3px 12px color-mix(in srgb,var(--poster-accent) 45%,transparent))}.title-style-ai .title-line.l1{font-weight:900}.brand-block{border-radius:var(--poster-radius);border-style:var(--poster-border-style);background:linear-gradient(135deg,color-mix(in srgb,var(--poster-surface) 70%,transparent),color-mix(in srgb,var(--poster-bg-2) 64%,var(--poster-accent) 36%));box-shadow:0 12px 26px color-mix(in srgb,var(--poster-bg) 72%,transparent),inset 0 0 0 1px color-mix(in srgb,var(--poster-line) 32%,transparent)}.brand-block:after{border-style:var(--poster-border-style);border-radius:calc(var(--poster-radius) - 4px);opacity:.65}.category-block{background:color-mix(in srgb,var(--poster-accent) 18%,var(--poster-surface));border-bottom:1px solid color-mix(in srgb,var(--poster-line) 62%,transparent);border-radius:calc(var(--poster-radius) - 4px) calc(var(--poster-radius) - 4px) 0 0}.job-block{background:color-mix(in srgb,var(--poster-surface) 60%,transparent);border-color:color-mix(in srgb,var(--poster-line) 34%,transparent);border-style:var(--poster-border-style);border-radius:calc(var(--poster-radius) - 5px)}.block.selected{outline-color:var(--poster-accent)}';document.head.appendChild(style)})();
(()=>{
  const card=document.querySelector('.ai-card');if(!card)return;
  const oldPanel=card.querySelector('.ai-parts-panel');if(oldPanel)oldPanel.style.display='none';
  const oldLegacy=card.querySelector('#aiVisualPreview');if(oldLegacy)oldLegacy.style.display='none';
  if(document.querySelector('.ai-parts-panel-v2'))return;
  const state=window.__recruitAiParts||(window.__recruitAiParts={background:'',title:'',frame:''});
  const css=document.createElement('style');css.textContent='.ai-parts-panel-v2{margin-top:14px;border-top:1px solid var(--line);padding-top:14px}.ai-parts-panel-v2 .ai-part-card{border:1px solid var(--line);border-radius:10px;padding:10px;margin-top:8px;background:#fff}.ai-parts-panel-v2 .ai-part-preview{display:block;width:100%;height:125px;object-fit:contain;border-radius:7px;background:#d5e4ee;margin:8px 0}.ai-parts-panel-v2 .ai-part-preview[hidden]{display:none}.ai-parts-panel-v2 .ai-part-actions{display:flex;gap:6px}.ai-parts-panel-v2 .ai-part-actions button{flex:1;border:1px solid var(--line);background:#fff;color:var(--ink);border-radius:7px;padding:7px 5px;font:10px inherit;cursor:pointer}.ai-parts-panel-v2 .ai-part-actions button.primary{background:var(--poster-accent);border-color:var(--poster-accent);color:#fff}.ai-parts-panel-v2 .ai-part-actions button:disabled{opacity:.55;cursor:wait}.ai-parts-panel-v2 .ai-part-top{display:flex;justify-content:space-between;gap:8px;align-items:center}.ai-parts-panel-v2 .ai-part-title{font-size:11px;font-weight:800;color:var(--ink)}.ai-parts-panel-v2 .ai-part-state{font-size:10px;color:var(--muted)}.ai-parts-panel-v2 .ai-part-desc{font-size:10px;line-height:1.5;color:var(--muted);margin:5px 0 8px}.ai-parts-panel-v2 .ai-parts-all{width:100%;border:1px solid var(--poster-accent);background:var(--poster-accent);color:#fff;border-radius:8px;padding:9px;font:11px inherit;cursor:pointer;margin-bottom:10px}.ai-title-asset{z-index:4!important;border:0!important;background:transparent!important;border-radius:0!important}.ai-frame-block{z-index:1!important;border:0!important;background:transparent!important;border-radius:0!important;pointer-events:auto!important}.ai-frame-block .resize{display:block!important}.canvas.ai-background-applied .hero-block:after{opacity:.12}.canvas.ai-frame-applied .brand-block{background:transparent!important;border-color:transparent!important;box-shadow:none!important}.canvas.ai-frame-applied .brand-block:before,.canvas.ai-frame-applied .brand-block:after{display:none}.canvas.ai-frame-applied .category-block,.canvas.ai-frame-applied .job-block{background:transparent!important;border-color:transparent!important;box-shadow:none!important}.canvas.ai-frame-applied .category-block{border-bottom:0!important}.canvas.ai-frame-applied .job-block{border-radius:0!important}.canvas.ai-frame-applied .ai-frame-block .resize{display:block!important}';document.head.appendChild(css);
  const panel=document.createElement('div');panel.className='ai-parts-panel-v2';
  panel.innerHTML='<strong>头图与配套招聘框</strong><p class="hint">月份与标题融入头图，不再叠加标题素材。用新头图设计简洁的招聘框。</p><button class="ai-parts-all" type="button" data-v2-all>生成整套并应用 · 2 次生图</button>'+['background','frame'].map((part,i)=>'<div class="ai-part-card" data-v2-card="'+part+'"><div class="ai-part-top"><span class="ai-part-title">'+(i?'配套招聘框':'头图（含月份与标题）')+'</span><span class="ai-part-state" data-v2-state>未生成</span></div><img class="ai-part-preview" data-v2-preview hidden alt="生成结果预览"><div class="ai-part-actions"><button type="button" data-v2-generate="'+part+'">'+(i?'仅重做招聘框':'生成头图与配套框')+'</button><button type="button" class="primary" data-v2-apply="'+part+'">'+(i?'应用到招聘框':'应用头图')+'</button></div></div>').join('');card.appendChild(panel);
  $('#applyPrompt').style.display='none';card.querySelector('.hint').textContent='上传参考图 → 设计含标题的头图 → 设计配套框 → 自动应用。岗位、Logo 和二维码保持可编辑。';
  $('.prompt-shortcuts')?.remove();$('#aiPrompt').placeholder='可选补充要求，例如：保留人物与原画风格，框体简洁，细边框、少装饰。';
  const titleText=()=>($('#month')?.value||'8月')+' '+($('#headline')?.value||'热招岗位');
  panel.insertAdjacentHTML('beforeend','<div class="ai-part-card" data-v2-card="category"><div class="ai-part-top"><span class="ai-part-title">AI 大类分隔条</span><span class="ai-part-state" data-v2-state>尚未设计</span></div><p class="ai-part-desc">根据当前头图设计分隔条底图，分类文字保持可编辑。先生成预览，再决定是否应用。</p><label for="categoryPrompt">分隔条设计指令</label><textarea id="categoryPrompt" rows="3">只参考当前海报的配色和线条，设计一条极简下划线。单条细线或轻微弧线即可，文字区域留空。不要人物、小道具、花边、贴纸、复杂边框、发光粒子或场景。</textarea><img class="ai-part-preview" data-v2-preview hidden alt="AI 分隔条预览"><div class="ai-part-actions"><button type="button" data-v2-generate="category">AI 设计分隔条 · 1 次生图</button><button type="button" class="primary" data-v2-apply="category">应用到大类标题</button></div></div>');
  panel.insertAdjacentHTML('beforeend','<div class="ai-part-card" data-v2-card="highlight"><div class="ai-part-top"><span class="ai-part-title">Highlight · 重点岗位图标</span><span class="ai-part-state" data-v2-state>尚未生成</span></div><p class="ai-part-desc">以当前头图为参考，设计一个小图标。只用于重点岗位，普通岗位文字仍然对齐。可修改下面的创作指令。</p><label for="highlightPrompt">图标创作指令</label><textarea id="highlightPrompt" rows="3">设计一个简洁、醒目的小星星或能量标记，沿用当前海报的画风、材质、描边与配色；缩小后仍能清晰辨认。</textarea><div class="ai-part-actions"><button type="button" data-icon-prompt="star">星星 / 闪光</button><button type="button" data-icon-prompt="energy">能量 / 闪电</button><button type="button" data-icon-prompt="motif">主图小元素</button></div><img class="ai-part-preview" data-v2-preview hidden alt="重点岗位图标预览"><div class="ai-part-actions"><button type="button" data-v2-generate="highlight">AI 创作图标 · 1 次生图</button><button type="button" class="primary" data-v2-apply="highlight">应用到重点岗位</button></div></div>');
  panel.querySelectorAll('[data-icon-prompt]').forEach(button=>button.addEventListener('click',()=>{$('#highlightPrompt').value=({star:'设计一个简洁的小星星或闪光标记，沿用海报的材质、描边和配色，轮廓清晰。',energy:'设计一个简洁的小闪电或能量标记，沿用海报的画风和配色，避免细碎装饰。',motif:'从主图中挑选一个有辨识度的小元素，简化成醒目的重点岗位图标，保持原图画风。'})[button.dataset.iconPrompt]}));
  panel.insertAdjacentHTML('beforeend','<div class="ai-part-card" data-v2-card="title"><div class="ai-part-top"><span class="ai-part-title">可复用标题素材</span><span class="ai-part-state" data-v2-state>尚未提取</span></div><p class="ai-part-desc">从已生成头图分离月份与热招标题，保存后可加入任意画布。不会自动叠加到已有标题的头图上。</p><img class="ai-part-preview" data-v2-preview hidden alt="透明标题素材预览"><div class="ai-part-actions"><button type="button" data-v2-generate="title">AI 提取头图标题 · 1 次生图</button><button type="button" class="primary" data-v2-apply="title">加入当前画布</button></div></div>');
  const qrDefaults={qrframe:'只设计一个围住二维码的空心外框，正方形整体构图，参考海报的配色、材质和线条。边框可以是简洁线框、光环或角花，装饰只沿四周边缘排布。中间大块区域完全透明，用于之后放入真实二维码，外侧也透明。不设计独立小贴图，不画二维码、文字或使用示意。',qrdecor:'只设计一枚独立的小贴图，参考海报画风。例如一只小猫、一个小机器人、一朵花或一件小道具，也可搭配少量小元素，但应组成一个紧凑主体。主体居中、轮廓完整，四周透明，不需要给二维码留中间空洞。不要边框、空心环、光圈、围合丝带、环绕构图、二维码或使用示意。'};
  const qrPresets={qrframe:[['简洁线框','用细线与圆角做完整的空心方框，装饰克制。'],['光环外框','沿正方形四周生成轻盈光环边框，中央留空，不画独立角色贴图。'],['角花外框','用花枝或小装饰点缀方框的角，保留空心边框结构。'],['自由外框','边框造型自由，但必须围住中央透明区域，不变成一枚小贴图。']],qrdecor:[['小猫 / 角色','只画一只小猫或一个小角色的完整小贴图，可站立、坐着或挥手，不抱框、不围出空洞。'],['星星 / 道具','只画一颗立体小星星、一枚金币或一件小道具，主体紧凑，不做环形或外框。'],['花朵 / 小枝','只画一朵花或一小枝植物的独立贴图，不做花环，不沿四周围合。'],['自由小贴图','主体和搭配元素自由选择，不限定三个图案；保持单枚紧凑小贴图，不做场景、空心框或环形构图。']]};
  for(const [part,name] of [['qrframe','二维码外框'],['qrdecor','二维码小贴图']]){
    const description=part==='qrframe'?'中间留空，不含二维码。':'独立贴图，不含二维码。';
    panel.insertAdjacentHTML('beforeend','<div class="ai-part-card" data-v2-card="'+part+'"><div class="ai-part-top"><span class="ai-part-title">AI '+name+'</span><span class="ai-part-state" data-v2-state>尚未生成</span></div><p class="ai-part-desc">'+description+'</p><label>设计指令<textarea id="'+part+'Prompt" rows="3">'+qrDefaults[part]+'</textarea></label><img class="ai-part-preview" data-v2-preview hidden alt="'+name+'预览"><div class="ai-part-actions"><button type="button" data-v2-generate="'+part+'">生成'+(part==='qrframe'?'外框':'小贴图')+' · 1 次生图</button><button type="button" class="primary" data-v2-apply="'+part+'">应用'+name+'</button></div></div>');
    const row=document.createElement('div');row.className='ai-part-actions qr-design-presets';
    for(const [text,detail] of qrPresets[part]){
      const button=document.createElement('button');button.type='button';button.textContent=text;button.addEventListener('click',()=>{$('#'+part+'Prompt').value=qrDefaults[part]+' '+detail;row.querySelectorAll('button').forEach(b=>{const on=b===button;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',on?'true':'false')})});row.append(button);
    }
    $('#'+part+'Prompt').closest('label').after(row);
  }
  const label=kind=>kind==='qrframe'?'二维码外框':kind==='qrdecor'?'二维码小贴图':kind==='background'?'主图背景':kind==='title'?'标题字效':kind==='highlight'?'Highlight 图标':kind==='category'?'大类标题素材':'招聘框皮肤';
  const getCard=kind=>document.querySelector('[data-v2-card="'+kind+'"]');
  getCard('title').querySelector('.ai-part-desc').textContent='先圈选月份＋热招岗位，只提取选区内的标题文字，保留原字体与描边，不保留人物、插画或小道具。';
  getCard('title').querySelector('[data-v2-generate]').textContent='圈选并提取标题';
  const setState=(kind,text)=>{const c=getCard(kind);if(c)c.querySelector('[data-v2-state]').textContent=text};
  const showPreview=kind=>{const c=getCard(kind),img=c?.querySelector('[data-v2-preview]');if(!img||!state[kind])return;img.src=state[kind];img.hidden=false;setState(kind,'已生成，可应用')};
  function colorDistance(a,b){return Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2])}
  function checkerColor(v){return Math.round(v/16)*16}
  function cleanGeneratedTransparency(src){return new Promise((resolve)=>{const img=new Image();img.onload=()=>{try{const w=img.naturalWidth,h=img.naturalHeight,c=document.createElement('canvas'),ctx=c.getContext('2d',{willReadFrequently:true});c.width=w;c.height=h;ctx.drawImage(img,0,0);const image=ctx.getImageData(0,0,w,h),d=image.data;if(d.some((v,i)=>i%4===3&&v<240)){resolve(src);return}const at=(x,y)=>(y*w+x)*4;const rgb=i=>[d[i],d[i+1],d[i+2]];const dist=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]);const sat=p=>Math.max(p[0],p[1],p[2])-Math.min(p[0],p[1],p[2]);const lum=p=>(p[0]+p[1]+p[2])/3;const neutral=p=>sat(p)<110&&lum(p)<252;const sample=(x0,y0,period)=>{let r=0,g=0,b=0,n=0;const x1=Math.min(w,x0+Math.max(2,period*0.75|0)),y1=Math.min(h,y0+Math.max(2,period*0.75|0));for(let y=Math.min(h-1,y0+(period*0.25|0));y<y1;y+=2)for(let x=Math.min(w-1,x0+(period*0.25|0));x<x1;x+=2){const q=rgb(at(x,y));r+=q[0];g+=q[1];b+=q[2];n++}return n?[r/n,g/n,b/n]:null};let best=null;for(let period=4;period<=72;period+=2){if(period*2>=w||period*2>=h)break;const c00=sample(0,0,period),c10=sample(period,0,period),c01=sample(0,period,period),c11=sample(period,period,period);if(!c00||!c10||!c01||!c11||![c00,c10,c01,c11].every(neutral))continue;const alt=dist(c00,c10)+dist(c00,c01),same=dist(c00,c11)+dist(c10,c01);if(alt>36&&same<alt*0.65){const score=alt-same;if(!best||score>best.score)best={score,period,A:c00,B:c10}}}if(best){const tol=Math.max(78,dist(best.A,best.B)*0.55);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=at(x,y),q=rgb(i);if(d[i+3]<8||!neutral(q))continue;const nearA=dist(q,best.A)<tol,nearB=dist(q,best.B)<tol;if(!nearA&&!nearB)continue;let mate=false;const step=best.period;for(const [dx,dy] of [[step,0],[-step,0],[0,step],[0,-step]]){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=w||yy>=h)continue;const z=rgb(at(xx,yy));if((nearA&&dist(z,best.B)<tol)||(nearB&&dist(z,best.A)<tol)){mate=true;break}}if(mate)d[i+3]=0}}const seen=new Uint8Array(w*h),qq=[];const push=(x,y)=>{if(x<0||y<0||x>=w||y>=h)return;const k=y*w+x;if(seen[k])return;const i=at(x,y);if(d[i+3]<8||!neutral(rgb(i)))return;seen[k]=1;qq.push(k)};for(let x=0;x<w;x++){push(x,0);push(x,h-1)}for(let y=0;y<h;y++){push(0,y);push(w-1,y)}for(let n=0;n<qq.length;n++){const k=qq[n],x=k%w,y=(k/w)|0;d[at(x,y)+3]=0;push(x-1,y);push(x+1,y);push(x,y-1);push(x,y+1)}ctx.putImageData(image,0,0);let minX=w,minY=h,maxX=-1,maxY=-1,kept=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[at(x,y)+3]>18){kept++;if(x<minX)minX=x;if(y<minY)minY=y;if(x>maxX)maxX=x;if(y>maxY)maxY=y}if(!kept||maxX<0){resolve(src);return}const pad=6,sx=Math.max(0,minX-pad),sy=Math.max(0,minY-pad),sw=Math.min(w-sx,maxX-minX+1+pad*2),sh=Math.min(h-sy,maxY-minY+1+pad*2);if(sw>w*0.97&&sh>h*0.97){resolve(c.toDataURL('image/png'));return}const out=document.createElement('canvas');out.width=Math.max(1,sw);out.height=Math.max(1,sh);out.getContext('2d').drawImage(c,sx,sy,sw,sh,0,0,sw,sh);resolve(out.toDataURL('image/png'))}catch(err){resolve(src)}};img.onerror=()=>resolve(src);img.src=src})}
const prompts={background:()=>{const month=$('#month')?.value||'几月',headline=$('#headline')?.value||'热招岗位';return ['在不影响参考图人物比例、构图和画面风格的前提下，只替换文字。','删除参考图里原有的宣传文字，以及角落上的游戏 Logo。','在原来的标题位置，用与参考图一致的字体样式写上「'+month+'」和「'+headline+'」。两者的大小关系不要固定：根据这张海报原本的版式，选择更好看的层级，月份可以更大，主标题也可以更大。','不要重画人物，不要改构图，不要把画面缩到空白背景上。画质与参考图保持一致。','不要棋盘格，不要新增场景。'].join(' ')},title:()=>{const month=$('#month')?.value||'几月',headline=$('#headline')?.value||'热招岗位';return ['只输出「'+month+'」和「'+headline+'」，作为可以单独拖动、缩放的字体素材。','字体样式、颜色、描边和装饰必须与参考图标题一致。月份和主标题谁大谁小按这张海报更好看的方式决定，不要固定成主标题大、月份小。','背景必须是真正透明。不要棋盘格，不要黑底，不要白底，不要人物，不要场景，不要 Logo。','字要完整、清晰、居中，周围只留少量透明边。'].join(' ')},frame:()=>['Use the uploaded header as the only reference for palette, materials, linework and visual style.','Render sharp, continuous, clean border lines with defined edges. No glitch, dithering, pixel noise, broken lines, blur or broad bloom. Keep the frame close to the image edges with minimal empty margins. Create one simple, calm, elegant recruitment frame. Thin rounded border, generous empty center, very few ornaments. No clouds, flowers, animals, heavy gold carving, or dense decoration.','Use real transparent PNG. If alpha is unsupported, use a perfectly uniform pure white matte outside and inside the border; do not draw white border details on this matte. No checkerboard, no gradient matte. No text, title, logo, scene, or characters.'].join(' ')};
  const headerPromptTemplate = [
    '以我上传的参考图为编辑对象，不重新设计成另一张海报。',
    '保持人物比例、主体构图、画风、材质、明暗和色彩关系，不重画人物，不把原画缩在大片空白中。',
    '删除原图中的宣传文字及角落游戏 Logo，在合适的位置设计「{{月份}}」和「{{主标题}}」。',
    '文字的字体、颜色、描边与装饰要符合参考图风格。月份和主标题的大小、横竖排与层级由画面决定，不固定谁大谁小。',
    '这是一张头图，目标画布区域宽 {{头图宽度}}、高 {{头图高度}}。让主体完整、构图适合这个比例，底部方便与同色系纯色背景柔和衔接。',
    '不要生成下方招聘框、岗位名单、分类、二维码或额外 Logo。不要棋盘格，不新增无关场景。'
  ].join('\n\n');
  const promptStorageKey='recruit-header-prompt-v1';
  const promptInput=$('#aiPrompt');
  promptInput.setAttribute('aria-label','主图完整提示词');
  promptInput.placeholder='在这里编辑完整的主图生成提示词';
  promptInput.style.height='300px';
  promptInput.value=headerPromptTemplate;
  try{const saved=localStorage.getItem(promptStorageKey);if(saved!==null)promptInput.value=saved}catch(e){}
  const promptTools=document.createElement('div');
  promptTools.innerHTML='<label for="aiPrompt"><strong>主图完整提示词 · 可编辑</strong></label><p class="hint">这里的内容就是主图生成指令，不会再暗中追加固定模板。{{月份}}、{{主标题}}、{{头图宽度}}、{{头图高度}} 会自动替换成当前值，也可直接改成固定文字。</p>';
  promptInput.before(promptTools);
  const promptActions=document.createElement('div');
  promptActions.innerHTML='<button type="button" class="outline-btn" id="resetHeaderPrompt">恢复默认模板</button><button type="button" class="outline-btn" id="debugHeaderPrompt">仅生成主图 · 调试 1 次生图</button><small class="inspector-note" id="headerPromptSaveState">修改会自动保存在当前浏览器</small><details><summary>查看实际发送的主图提示词</summary><pre id="resolvedHeaderPrompt" style="white-space:pre-wrap;overflow-wrap:anywhere;font:11px/1.6 inherit"></pre></details>';
  promptInput.after(promptActions);
  function resolveHeaderPrompt(){
    const hero=blocks.find(b=>b.id==='hero');
    const size=$('#imageSize').value.split('x').map(Number),width=hero?.w||540,height=size[0]>0&&size[1]>0?Math.round(width*size[1]/size[0]):hero?.h||384;
    const values={'月份':$('#month').value,'主标题':$('#headline').value,'头图宽度':width,'头图高度':height};
    const mode=$('#headerTitleMode')?.value||'monthly',custom=$('#headerCustomTitle')?.value.trim()||'';
    let template=promptInput.value;
    if(mode!=='monthly'){
      values['月份']='';values['主标题']=custom;
      if(template===headerPromptTemplate)template=template.replace('在合适的位置设计「{{月份}}」和「{{主标题}}」。',mode==='none'?'不添加任何标题或文字。':'在合适的位置只设计「{{主标题}}」，不要添加月份或固定热招标题。').replace('月份和主标题的大小、横竖排与层级由画面决定，不固定谁大谁小。','');
      else template+='\n\n标题方式以本次选择为准：'+(mode==='none'?'不添加任何标题或文字。':'只使用「{{主标题}}」，不要添加月份、固定热招标题或补字。');
    }
    return template.replace(/\{\{(月份|主标题|头图宽度|头图高度)\}\}/g,(_,key)=>String(values[key])).trim();
  }
  function previewHeaderPrompt(){$('#resolvedHeaderPrompt').textContent=resolveHeaderPrompt()}
  window.RecruitStudio=window.RecruitStudio||{};window.RecruitStudio.refreshHeaderPrompt=previewHeaderPrompt;
  function saveHeaderPrompt(){try{localStorage.setItem(promptStorageKey,promptInput.value);$('#headerPromptSaveState').textContent='提示词已保存到当前浏览器'}catch(e){$('#headerPromptSaveState').textContent='提示词保存失败，请先复制备份'}previewHeaderPrompt()}
  promptInput.addEventListener('input',saveHeaderPrompt);
  $('#resetHeaderPrompt').addEventListener('click',()=>{if(promptInput.value!==headerPromptTemplate&&!confirm('恢复默认模板会覆盖当前修改，是否继续？'))return;promptInput.value=headerPromptTemplate;saveHeaderPrompt()});
  $('#debugHeaderPrompt').addEventListener('click',()=>runGeneration('background-only'));
  promptActions.querySelector('details').addEventListener('toggle',previewHeaderPrompt);
  ['month','headline','blockW','blockH','imageSize'].forEach(id=>$('#'+id)?.addEventListener('input',previewHeaderPrompt));
  const sizeHint=document.createElement('small');sizeHint.id='headerRatioHint';sizeHint.className='inspector-note';$('#imageSize').after(sizeHint);
  function previewHeaderSize(){const size=$('#imageSize').value.split('x').map(Number),w=blocks.find(b=>b.id==='hero')?.w||540;sizeHint.textContent='完整图片预计 '+Math.round(w)+' × '+Math.round(w*size[1]/size[0])+' px；应用前可自选头图区高度、上下取景，下方内容顺延。';previewHeaderPrompt()}
  $('#imageSize').addEventListener('change',previewHeaderSize);previewHeaderSize();
  previewHeaderPrompt();
  // Detect painted checkerboard in the interior independently of the outside alpha.
  window.clearRecruitFrameInterior=async function(src){
    const img=new Image();img.src=src;await img.decode();
    const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
    const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
    const im=ctx.getImageData(0,0,c.width,c.height),d=im.data,w=c.width,h=c.height;
    const neutral=k=>{const i=k*4,lo=Math.min(d[i],d[i+1],d[i+2]),hi=Math.max(d[i],d[i+1],d[i+2]);return d[i+3]>30&&hi-lo<38&&lo>100};
    // Fit the two matte tones from the center; no requirement for perfectly uniform squares.
    const bins=new Uint32Array(32);let samples=0,gray=0;
    for(let y=Math.floor(h*.2);y<Math.floor(h*.8);y+=2)for(let x=Math.floor(w*.2);x<Math.floor(w*.8);x+=2){samples++;const k=y*w+x;if(neutral(k)){gray++;bins[Math.min(31,Math.floor((d[k*4]+d[k*4+1]+d[k*4+2])/24))]++}}
    let low=-1,high=-1,score=0;
    for(let i=13;i<30;i++)for(let j=i+2;j<32;j++){const v=Math.min(bins[i],bins[j]);if(v>score){score=v;low=i;high=j}}
    if(gray<samples*.25||score<Math.max(12,gray*.06))return {src,changed:false,removed:0};
    // Require repeated light/dark alternation, not just a gray gradient or white artwork.
    let alternatingRows=0;const midpoint=(low+high+1)*4;
    for(const fy of [.35,.5,.65]){let previous=-1,switches=0;const y=Math.floor(h*fy);
      for(let x=Math.floor(w*.2);x<w*.8;x+=2){const k=y*w+x;if(!neutral(k))continue;const v=(d[k*4]+d[k*4+1]+d[k*4+2])/3;if(Math.abs(v-midpoint)<8)continue;const side=v>midpoint?1:0;if(previous>=0&&side!==previous)switches++;previous=side}
      if(switches>=8)alternatingRows++;
    }
    if(alternatingRows<2)return {src,changed:false,removed:0};
    // Only connected pixels near the fitted neutral matte are removed. Colored artwork is a barrier.
    const lower=Math.max(105,low*8-12),upper=Math.min(255,high*8+20);
    const matches=k=>{if(!neutral(k))return false;const i=k*4,v=(d[i]+d[i+1]+d[i+2])/3;return v>=lower&&v<=upper};
    const seen=new Uint8Array(w*h),queue=new Int32Array(w*h);let end=0;
    function add(k){if(k<0||k>=w*h||seen[k])return;seen[k]=1;if(!matches(k)&&d[k*4+3]!==0)return;queue[end++]=k}
    // The exterior and interior can be disconnected by the frame. Seed both separately.
    for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}for(let y=0;y<h;y++){add(y*w);add(y*w+w-1)}
    for(let y=.3;y<=.7;y+=.1)for(let x=.3;x<=.7;x+=.1)add(Math.floor(h*y)*w+Math.floor(w*x));
    let removed=0;
    for(let n=0;n<end;n++){const k=queue[n],x=k%w;if(d[k*4+3]){d[k*4+3]=0;removed++}if(x>0)add(k-1);if(x<w-1)add(k+1);add(k-w);add(k+w)}
    if(!removed)return {src,changed:false,removed:0};
    ctx.putImageData(im,0,0);return {src:c.toDataURL('image/png'),changed:true,removed,matte:[low*8,high*8]};
  };
  // A near-white model matte can have noisy corners even when its empty center
  // is flat. Prove that shape before flooding ONLY connected near-white pixels;
  // enclosed white highlights and coloured/gray strokes are not global color keys.
  function clearNearWhiteFrameMatte(im){
    const {data:d,width:w,height:h}=im;
    const near=k=>{const i=k*4;return d[i+3]>=240&&Math.min(d[i],d[i+1],d[i+2])>=235&&Math.max(d[i],d[i+1],d[i+2])-Math.min(d[i],d[i+1],d[i+2])<=16};
    const step=Math.max(1,Math.floor(Math.min(w,h)/160)),tones=[];let sampled=0,light=0,edge=0,edgeLight=0;
    for(let y=Math.floor(h*.25);y<h*.75;y+=step)for(let x=Math.floor(w*.25);x<w*.75;x+=step){const k=y*w+x;sampled++;if(near(k)){light++;tones.push((d[k*4]+d[k*4+1]+d[k*4+2])/3)}}
    if(!sampled||light/sampled<.98)return 0;
    tones.sort((a,b)=>a-b);if(tones[Math.floor(tones.length*.95)]-tones[Math.floor(tones.length*.05)]>5)return 0;
    const emptyEdge=k=>d[k*4+3]<8||near(k);
    for(let x=0;x<w;x+=step){edge+=2;if(emptyEdge(x))edgeLight++;if(emptyEdge((h-1)*w+x))edgeLight++}
    for(let y=0;y<h;y+=step){edge+=2;if(emptyEdge(y*w))edgeLight++;if(emptyEdge(y*w+w-1))edgeLight++}
    if(edgeLight/Math.max(1,edge)<.65)return 0;
    // Require real ink on all four frame sides. Do not erase an empty white
    // image or treat a generic bright picture as a proven recruitment frame.
    const sides=[0,0,0,0];
    for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){const k=y*w+x,i=k*4;if(d[i+3]<240||Math.min(d[i],d[i+1],d[i+2])>220)continue;if(x<w*.2)sides[0]++;if(x>w*.8)sides[1]++;if(y<h*.2)sides[2]++;if(y>h*.8)sides[3]++}
    if(sides.some(n=>n<8))return 0;
    const seen=new Uint8Array(w*h),queue=new Uint32Array(w*h);let end=0;
    const add=k=>{if(k<0||k>=w*h||seen[k])return;seen[k]=1;if(near(k))queue[end++]=k};
    for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}for(let y=0;y<h;y++){add(y*w);add(y*w+w-1)}
    for(const fy of [.35,.5,.65])for(const fx of [.35,.5,.65])add(Math.floor(h*fy)*w+Math.floor(w*fx));
    for(let j=0;j<end;j++){const k=queue[j],x=k%w;if(x)add(k-1);if(x+1<w)add(k+1);add(k-w);add(k+w)}
    if(end<w*h*.5||end>w*h*.995)return 0;
    for(let j=0;j<end;j++)d[queue[j]*4+3]=0;
    return end;
  }
  // Never erase all gray/low-saturation pixels: those can be the frame's actual lines.
  async function prepareFrame(src,silent=false){
    const img=new Image();img.src=src;await img.decode();
    if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>20000000)throw Error('素材尺寸异常，请使用不超过 2000 万像素的图片');
    const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
    const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
    const image=ctx.getImageData(0,0,c.width,c.height),d=image.data,w=c.width,h=c.height;
    // Match the final inspection: transparent corners do not prove that the
    // interior or small enclosed gaps are clean. Always examine the untouched
    // pixels before the legacy single-colour key can strand one checker tone.
    let removed=clearSmallChecker(d,w,h,false,true);
    for(let pass=0;pass<3;pass++){
      const count=clearLocalCheckerPatches(image,[...localCheckerPatches(image),...enclosedCheckerPatches(image)]);
      removed+=count;if(!count)break;
    }
    const fringe=softenResidualMatte(image);removed+=fringe.changed;
    removed+=clearNearWhiteFrameMatte(image);
    if(removed)ctx.putImageData(image,0,0);
    const cleaned=()=>removed?c.toDataURL('image/png'):src;
    if(d[3]===0)return cleaned();
    const bg=Array.from(d.slice(0,3));
    const matches=k=>Math.max(...bg.map((v,j)=>Math.abs(d[k*4+j]-v)))<=12;
    // Only a genuinely uniform corner matte is safe to key automatically.
    for(const [ox,oy] of [[0,0],[w-8,0],[0,h-8],[w-8,h-8]])for(let y=Math.max(0,oy);y<Math.min(h,oy+8);y++)for(let x=Math.max(0,ox);x<Math.min(w,ox+8);x++)if(!matches(y*w+x)){if(!silent&&!removed)toast('招聘框底色不均匀，已保留原图，避免损伤线条');return cleaned()}
    const seen=new Uint8Array(w*h),queue=new Int32Array(w*h);let end=0;
    function add(k){if(k<0||k>=w*h||seen[k]||d[k*4+3]===0||!matches(k))return;seen[k]=1;queue[end++]=k}
    for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}for(let y=0;y<h;y++){add(y*w);add(y*w+w-1)}
    add(Math.floor(h/2)*w+Math.floor(w/2)); // Empty interior, only if it matches the exact matte.
    for(let n=0;n<end;n++){const k=queue[n],x=k%w;d[k*4+3]=0;if(x>0)add(k-1);if(x<w-1)add(k+1);add(k-w);add(k+w)}
    if(end>w*h*.995)return src; // Do not return an accidentally empty asset.
    ctx.putImageData(image,0,0);return c.toDataURL('image/png');
  }
  async function prepareTitleAsset(src){
    const img=new Image();img.src=src;await img.decode();const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
    const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);const im=ctx.getImageData(0,0,c.width,c.height),d=im.data,w=c.width,h=c.height;
    const checker=await window.clearRecruitFrameInterior(src);
    if(checker.changed&&checker.removed>w*h*.2)throw Error('标题背景含有画进图片的棋盘格，未应用。请重新提取；生成原图会保留在素材库。');
    let transparent=0;for(let i=3;i<d.length;i+=4)if(d[i]<8)transparent++;
    // A uniform white matte can be keyed from the edges; never key white glyphs globally.
    if(transparent<w*h*.01){
      const corners=[0,w-1,(h-1)*w,w*h-1];
      const white=k=>d[k*4]>=245&&d[k*4+1]>=245&&d[k*4+2]>=245;
      if(corners.every(white)){const seen=new Uint8Array(w*h),queue=new Int32Array(w*h);let end=0;
        function add(k){if(k<0||k>=w*h||seen[k])return;seen[k]=1;if(white(k))queue[end++]=k}
        for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}for(let y=0;y<h;y++){add(y*w);add(y*w+w-1)}
        for(let i=0;i<end;i++){const k=queue[i],x=k%w;d[k*4+3]=0;if(x)add(k-1);if(x<w-1)add(k+1);add(k-w);add(k+w)}transparent=end;
      }
    }
    if(transparent<w*h*.01)throw Error('标题图片没有有效透明背景，未应用到画布。请重新提取；生成原图会保留在素材库。');
    let left=w,top=h,right=-1,bottom=-1,count=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>16){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);count++}
    if(count<w*h*.001)throw Error('标题有效像素过少，未替换现有素材');
    ctx.putImageData(im,0,0);left=Math.max(0,left-6);top=Math.max(0,top-6);right=Math.min(w-1,right+6);bottom=Math.min(h-1,bottom+6);
    const out=document.createElement('canvas');out.width=right-left+1;out.height=bottom-top+1;out.getContext('2d').drawImage(c,left,top,out.width,out.height,0,0,out.width,out.height);return out.toDataURL('image/png');
  }
  const smallAssets=new Map();
  // Detect a painted checkerboard from repeating edge tones, including dark mattes.
  // Do not key every gray pixel: only flood connected background after periodicity checks.
  function clearSmallChecker(data,w,h,detectOnly=false,clearInterior=false){
    const neutral=k=>{const i=k*4;return data[i+3]>16&&Math.max(data[i],data[i+1],data[i+2])-Math.min(data[i],data[i+1],data[i+2])<18};
    const lum=k=>(data[k*4]+data[k*4+1]+data[k*4+2])/3;
    // Avoid regular 2% sampling: generated 50-cell checkerboards put every
    // such scan on a blended tile boundary, hiding both real gray tones.
    const scans=[.013,.073,.157,.239,.317,.413,.587,.683,.761,.843,.927,.987];
    const rows=scans.map(f=>Math.min(h-1,Math.floor(h*f))),cols=scans.map(f=>Math.min(w-1,Math.floor(w*f)));
    const hist=new Uint32Array(64);let total=0,gray=0;
    const sample=k=>{total++;if(neutral(k)){gray++;hist[Math.min(63,Math.floor(lum(k)/4))]++}};
    for(const y of rows)for(let x=0;x<w;x+=Math.max(1,Math.floor(w/512)))sample(y*w+x);
    for(const x of cols)for(let y=0;y<h;y+=Math.max(1,Math.floor(h/512)))sample(y*w+x);
    if(gray<total*.4)return 0;
    let tones=null,best=0;
    for(let a=0;a<64;a++)for(let b=a+2;b<64;b++){
      let ca=0,cb=0;const radius=b-a>4?1:0;
      for(let d=-radius;d<=radius;d++){ca+=hist[a+d]||0;cb+=hist[b+d]||0}
      if(Math.min(ca,cb)<gray*.12||ca+cb<gray*.65)continue;
      if(ca+cb>best){best=ca+cb;tones=[a*4+2,b*4+2]}
    }
    // Generated mattes often contain noisy or compressed gray squares. Fit whole
    // tone clusters instead of selecting two narrow histogram bins from one shade.
    let low=0,high=63,cumulative=0;
    for(let i=0;i<64;i++){cumulative+=hist[i];if(cumulative>=gray*.25){low=i*4+2;break}}
    cumulative=0;for(let i=0;i<64;i++){cumulative+=hist[i];if(cumulative>=gray*.75){high=i*4+2;break}}
    let spread=0;
    for(let pass=0;pass<8&&high>low;pass++){
      const mid=(low+high)/2,n=[0,0],sum=[0,0],square=[0,0];
      for(let i=0;i<64;i++){const v=i*4+2,j=v<mid?0:1;n[j]+=hist[i];sum[j]+=v*hist[i];square[j]+=v*v*hist[i]}
      if(!n[0]||!n[1])break;low=sum[0]/n[0];high=sum[1]/n[1];
      const sd=Math.max(...n.map((count,j)=>Math.sqrt(Math.max(0,square[j]/count-Math.pow(sum[j]/count,2)))));
      if(pass===7&&Math.min(...n)>=gray*.12&&high-low>=10&&sd<Math.min(20,(high-low)*.4)){tones=[low,high];spread=sd*3+4}
    }
    if(!tones)return 0;
    const tolerance=Math.max(3,Math.min(28,Math.max((tones[1]-tones[0])*.3,spread)));
    // Resized checkerboards contain intermediate antialiased shades, not just two exact colors.
    const label=k=>{if(!neutral(k))return -1;const v=lum(k);return v>=tones[0]-tolerance&&v<=tones[1]+tolerance?(v<(tones[0]+tones[1])/2?0:1):-1};
    function transitions(axis,fixed){const n=axis==='x'?w:h;let last=-1,changes=[];
      for(let p=0;p<n;p++){const k=axis==='x'?fixed*w+p:p*w+fixed,side=label(k);if(side<0)continue;if(last>=0&&last!==side)changes.push(p);last=side}
      if(changes.length<4)return changes.length;
      const gaps=changes.slice(1).map((v,i)=>v-changes[i]).filter(v=>v>1).sort((a,b)=>a-b);if(gaps.length<3)return 0;const median=gaps[Math.floor(gaps.length/2)];return gaps.filter(v=>Math.abs(v-median)<=Math.max(2,median*.35)).length>=gaps.length*.7?changes.length:0;
    }
    const horizontal=rows.map(y=>transitions('x',y)),vertical=cols.map(x=>transitions('y',x));
    if(horizontal.filter(n=>n>=4).length<3||vertical.filter(n=>n>=4).length<3)return 0;
    if(detectOnly)return detectOnly==='model'?{tones,tolerance}:w*h;
    const seen=new Uint8Array(w*h),queue=new Uint32Array(w*h);let head=0,tail=0;
    const add=k=>{if(seen[k])return;seen[k]=1;if(data[k*4+3]<8||label(k)>=0)queue[tail++]=k};
    for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}for(let y=0;y<h;y++){add(y*w);add(y*w+w-1)}
    if(clearInterior)for(let y=.3;y<=.7;y+=.1)for(let x=.3;x<=.7;x+=.1)add(Math.floor(h*y)*w+Math.floor(w*x));
    let removed=0;while(head<tail){const k=queue[head++],x=k%w;if(data[k*4+3]){data[k*4+3]=0;removed++}if(x)add(k-1);if(x+1<w)add(k+1);if(k>=w)add(k-w);if(k+w<w*h)add(k+w)}
    // Closed gaps between ribbons can trap more checker tiles. Only clear
    // substantial connected two-tone patches, never isolated gray details.
    if(clearInterior)for(let start=0;start<w*h;start++){
      if(seen[start]||label(start)<0)continue;
      head=0;tail=0;const counts=[0,0];let l=w,r=0,t=h,b=0;
      const collect=k=>{if(seen[k])return;seen[k]=1;const side=label(k);if(side<0)return;queue[tail++]=k;counts[side]++;const x=k%w,y=Math.floor(k/w);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)};
      collect(start);while(head<tail){const k=queue[head++],x=k%w;if(x)collect(k-1);if(x+1<w)collect(k+1);if(k>=w)collect(k-w);if(k+w<w*h)collect(k+w)}
      if(tail>=48&&r-l>=3&&b-t>=3&&Math.min(...counts)>=tail*.2&&(tail/((r-l+1)*(b-t+1))>.1||tail/(r-l+b-t+2)>=3))for(let j=0;j<tail;j++){data[queue[j]*4+3]=0;removed++}
    }
    return removed;
  }
  // Global tone ratios miss small leftover islands after a mostly successful
  // matte. Inspect overlapping windows independently, including low-alpha RGB.
  // A neutral patch alone is never enough: require the existing two-axis
  // periodic checker test before either removing pixels or blocking application.
  function localCheckerPatches(im,firstOnly=false){
    const originalWidth=im.width,originalHeight=im.height,scale=Math.min(1,1024/Math.max(im.width,im.height));
    let d=im.data,w=im.width,h=im.height;
    if(scale<1){const source=document.createElement('canvas');source.width=w;source.height=h;source.getContext('2d').putImageData(im,0,0);const small=document.createElement('canvas');small.width=Math.max(1,Math.round(w*scale));small.height=Math.max(1,Math.round(h*scale));const x=small.getContext('2d',{willReadFrequently:true});x.drawImage(source,0,0,small.width,small.height);w=small.width;h=small.height;d=x.getImageData(0,0,w,h).data}
    const hits=[],sizes=[32,64,128,256].filter(n=>n<=Math.min(w,h));
    if(!sizes.length)return hits;
    for(const size of sizes){const step=size/2,xs=[],ys=[];for(let x=0;x<w-size;x+=step)xs.push(x);xs.push(w-size);for(let y=0;y<h-size;y+=step)ys.push(y);ys.push(h-size);
      for(const y of ys)for(const x of xs){
        if(hits.some(p=>x>=p.sx&&y>=p.sy&&x+size<=p.sx+p.size&&y+size<=p.sy+p.size))continue;
        let n=0,gray=0,low=255,high=0;for(let py=2;py<size;py+=4)for(let px=2;px<size;px+=4){n++;const k=((y+py)*w+x+px)*4;if(d[k+3]>16&&Math.max(d[k],d[k+1],d[k+2])-Math.min(d[k],d[k+1],d[k+2])<18){gray++;low=Math.min(low,d[k]);high=Math.max(high,d[k])}}
        if(gray<n*.4||high-low<8)continue;
        const patch=new Uint8ClampedArray(size*size*4);for(let row=0;row<size;row++)patch.set(d.subarray(((y+row)*w+x)*4,((y+row)*w+x+size)*4),row*size*4);
        const model=clearSmallChecker(patch,size,size,'model');if(!model)continue;
        const left=Math.floor(x*originalWidth/w),top=Math.floor(y*originalHeight/h),right=Math.ceil((x+size)*originalWidth/w),bottom=Math.ceil((y+size)*originalHeight/h);
        hits.push({x:left,y:top,w:right-left,h:bottom-top,sx:x,sy:y,size,model});
        if(firstOnly||hits.length>=64)return hits;
      }
    }
    return hits;
  }
  function clearLocalCheckerPatches(im,patches){
    if(!patches.length)return 0;
    const d=im.data,w=im.width,h=im.height,seen=new Uint8Array(w*h),queue=new Uint32Array(w*h);let removed=0;
    patches.forEach((p,index)=>{
      const {tones,tolerance}=p.model,stamp=index+1;let head=0,tail=0;
      const add=k=>{if(seen[k]===stamp)return;seen[k]=stamp;const i=k*4;if(d[i+3]<=16)return;const lo=Math.min(d[i],d[i+1],d[i+2]),hi=Math.max(d[i],d[i+1],d[i+2]),v=(d[i]+d[i+1]+d[i+2])/3;if(hi-lo<18&&v>=tones[0]-tolerance&&v<=tones[1]+tolerance)queue[tail++]=k};
      for(let y=p.y;y<p.y+p.h;y++)for(let x=p.x;x<p.x+p.w;x++)add(y*w+x);
      // Grow the validated matte component beyond the sampling window. Merely
      // erasing the window strands short strips that are too small to redetect.
      while(head<tail){const k=queue[head++],x=k%w;d[k*4+3]=0;removed++;if(x)add(k-1);if(x+1<w)add(k+1);if(k>=w)add(k-w);if(k+w<w*h)add(k+w)}
    });
    return removed;
  }
  // Small closed letter counters can contain only two or three checker cells,
  // too few for the large-window periodic detector. Validate a complete 2-D
  // alternating square motif within each connected neutral island instead.
  // Plain white glyphs, gray strokes and one-axis shading are not matte proof.
  function enclosedCheckerPatches(im,firstOnly=false){
    const {data:d,width:w,height:h}=im,seen=new Uint8Array(w*h),queue=new Uint32Array(w*h),hits=[];
    const neutral=k=>d[k*4+3]>16&&Math.max(d[k*4],d[k*4+1],d[k*4+2])-Math.min(d[k*4],d[k*4+1],d[k*4+2])<18;
    for(let start=0;start<w*h;start++){
      if(seen[start]||!neutral(start))continue;let head=0,tail=0,left=w,right=0,top=h,bottom=0;
      const add=k=>{if(seen[k])return;seen[k]=1;if(!neutral(k))return;queue[tail++]=k;const x=k%w,y=Math.floor(k/w);left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)};
      add(start);while(head<tail){const k=queue[head++],x=k%w;if(x)add(k-1);if(x+1<w)add(k+1);if(k>=w)add(k-w);if(k+w<w*h)add(k+w)}
      const rw=right-left+1,rh=bottom-top+1;if(tail<24||rw<6||rh<6||rw>512||rh>512||tail<rw*rh*.25)continue;
      const hist=new Uint32Array(256);for(let n=0;n<tail;n++){const k=queue[n]*4;hist[Math.round((d[k]+d[k+1]+d[k+2])/3)]++}
      let total=0,low=0,high=255;for(let v=0;v<256;v++){total+=hist[v];if(total>=tail*.25){low=v;break}}total=0;for(let v=255;v>=0;v--){total+=hist[v];if(total>=tail*.25){high=v;break}}if(high-low<16)continue;
      const mid=(low+high)/2,tolerance=Math.min(24,Math.max(5,(high-low)*.22));
      const side=(x,y)=>{if(x<left||x>right||y<top||y>bottom)return -1;const k=y*w+x;if(!neutral(k))return -1;const i=k*4,v=(d[i]+d[i+1]+d[i+2])/3;return Math.min(Math.abs(v-low),Math.abs(v-high))<=tolerance?(v<mid?0:1):-1};
      let confident=false;
      for(let pitch=2;pitch<=Math.min(40,Math.floor(Math.min(rw,rh)/2));pitch++){
        let tested=0,matched=0;
        for(let y=top;y+pitch<=bottom;y++)for(let x=left;x+pitch<=right;x++){
          const a=side(x,y),b=side(x+pitch,y),c=side(x,y+pitch),e=side(x+pitch,y+pitch);if([a,b,c,e].some(v=>v<0))continue;tested++;if(a!==b&&a!==c&&a===e)matched++;
        }
        if(tested>=12&&matched>=12&&matched/tested>=.88){confident=true;break}
      }
      if(confident){hits.push({x:left,y:top,w:rw,h:rh,model:{tones:[low,high],tolerance}});if(firstOnly||hits.length>=64)return hits}
    }
    return hits;
  }
  // A previous hard key can leave disconnected gray chips and a gray-green
  // checker fringe, with no alternating grid left to detect. Do not key every
  // gray object: require one predominantly colorful component, multiple small
  // neutral debris components and a substantial matching exterior fringe.
  function edgeMatteEvidence(im){
    const {data:d,width:w,height:h}=im,seen=new Uint8Array(w*h),queue=new Uint32Array(w*h),debrisPixels=[];let total=0,biggest=0,bigColor=0,islands=0,debris=0,edge=0,dirtyEdge=0;
    const neutral=k=>{const i=k*4,hi=Math.max(d[i],d[i+1],d[i+2]),lo=Math.min(d[i],d[i+1],d[i+2]);return hi-lo<24&&hi<160&&lo>25};
    for(let start=0;start<w*h;start++){
      if(d[start*4+3]<=16||seen[start])continue;let head=0,tail=0,gray=0,color=0;
      const add=k=>{if(!seen[k]&&d[k*4+3]>16){seen[k]=1;queue[tail++]=k}};add(start);
      while(head<tail){const k=queue[head++],x=k%w,i=k*4,range=Math.max(d[i],d[i+1],d[i+2])-Math.min(d[i],d[i+1],d[i+2]);if(neutral(k))gray++;if(range>=40)color++;
        if(!x||x===w-1||k<w||k>=w*(h-1)||d[(k-1)*4+3]<8||d[(k+1)*4+3]<8||d[(k-w)*4+3]<8||d[(k+w)*4+3]<8){edge++;if(neutral(k))dirtyEdge++}
        if(x)add(k-1);if(x+1<w)add(k+1);if(k>=w)add(k-w);if(k+w<w*h)add(k+w)
      }
      total+=tail;if(tail>biggest){biggest=tail;bigColor=color}
      if(tail<=1024&&gray/tail>.9){islands++;debris+=tail;for(let j=0;j<tail;j++)if(neutral(queue[j]))debrisPixels.push(queue[j])}
    }
    return {suspect:biggest/Math.max(1,total)>.85&&bigColor/Math.max(1,biggest)>.4&&islands>=4&&debris>=64&&dirtyEdge>=128&&dirtyEdge/Math.max(1,edge)>.2,islands,debris,dirtyEdge,edge,debrisPixels};
  }
  function softenResidualMatte(im){
    const evidence=edgeMatteEvidence(im);if(!evidence.suspect)return {changed:0,evidence};
    const {data:d,width:w,height:h}=im,seen=new Uint8Array(w*h),queue=new Uint32Array(w*h);let head=0,tail=0,changed=0;
    for(const k of evidence.debrisPixels){if(d[k*4+3]){d[k*4+3]=0;changed++}}
    const add=k=>{if(seen[k])return;seen[k]=1;const i=k*4,hi=Math.max(d[i],d[i+1],d[i+2]),lo=Math.min(d[i],d[i+1],d[i+2]);
      // Protect blue/navy ink and bright white details; only exterior-connected
      // neutral/gray-green matte is eligible. Never flood through colored ink.
      if(d[i+3]<8||(hi-lo<48&&hi<175&&lo>25&&d[i+1]>=d[i]-3&&d[i+1]>=d[i+2]-4))queue[tail++]=k;
    };
    for(let k=0;k<w*h;k++)if(d[k*4+3]<8)add(k);
    while(head<tail){const k=queue[head++],x=k%w,i=k*4;if(d[i+3]){const range=Math.max(d[i],d[i+1],d[i+2])-Math.min(d[i],d[i+1],d[i+2]),alpha=Math.round(d[i+3]*Math.max(0,Math.min(1,(range-28)/20)));if(alpha!==d[i+3]){d[i+3]=alpha;changed++}}
      if(x)add(k-1);if(x+1<w)add(k+1);if(k>=w)add(k-w);if(k+w<w*h)add(k+w)
    }
    return {changed,evidence};
  }
  // A frame ornament can occupy every corner. Infer a flat matte from repeated
  // border samples, or a light neutral empty center, rather than demanding four
  // matching corners. Gradients and colored center artwork remain unkeyed.
  function inferSolidMatte(data,w,h,clearInterior=false){
    const step=Math.max(1,Math.floor(Math.max(w,h)/256)),bins=new Map(),samples=[];let centerCount=0;
    for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){const k=y*w+x,center=x>w*.35&&x<w*.65&&y>h*.35&&y<h*.65;samples.push({k,center});if(center)centerCount++;if(data[k*4+3]<240)continue;
      const p=[data[k*4],data[k*4+1],data[k*4+2]],key=p.map(v=>Math.floor(v/16)).join(':');let bin=bins.get(key);if(!bin){bin={count:0,sum:[0,0,0]};bins.set(key,bin)}bin.count++;for(let j=0;j<3;j++)bin.sum[j]+=p[j];
    }
    for(const bin of [...bins.values()].sort((a,b)=>b.count-a.count).slice(0,6)){
      const color=bin.sum.map(v=>Math.round(v/bin.count)),near=k=>data[k*4+3]>=240&&color.every((v,j)=>Math.abs(data[k*4+j]-v)<=18);
      let count=0,center=0,edge=0,totalEdge=0;for(const s of samples)if(near(s.k)){count++;if(s.center)center++}
      if(count<samples.length*.2)continue;
      for(let x=0;x<w;x+=step){totalEdge+=2;if(near(x))edge++;if(near((h-1)*w+x))edge++}
      for(let y=0;y<h;y+=step){totalEdge+=2;if(near(y*w))edge++;if(near(y*w+w-1))edge++}
      const emptyCenter=clearInterior&&Math.min(...color)>180&&Math.max(...color)-Math.min(...color)<24&&center/Math.max(1,centerCount)>.8;
      if(edge/Math.max(1,totalEdge)>.45||emptyCenter)return color;
    }
    return null;
  }
  async function prepareSmallAsset(src,options={}){
    const prefix=options.preserveBounds?'title:':options.clearInterior?'qrframe:':'',key=prefix+src;
    if(!options.force&&smallAssets.has(key))return smallAssets.get(key);
    const img=new Image();img.src=src;await img.decode();const w=img.naturalWidth,h=img.naturalHeight;
    if(!w||!h||w*h>20000000)throw Error('素材尺寸异常，请使用不超过 2000 万像素的图片');
    const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0);
    let im=x.getImageData(0,0,w,h),d=im.data,clear=0;
    for(let i=3;i<d.length;i+=4)if(d[i]<250)clear++;
    // Transparent margins do not prove that the opaque interior is clean.
    // Detect periodic mattes inside the visible bounds as well.
    let bx=w,by=h,br=-1,bb=-1;
    for(let y=0;y<h;y++)for(let a=0;a<w;a++)if(d[(y*w+a)*4+3]>16){bx=Math.min(bx,a);by=Math.min(by,y);br=Math.max(br,a);bb=Math.max(bb,y)}
    let checkerRemoved=0;
    if(br>=bx&&bb>=by){
      const cw=br-bx+1,ch=bb-by+1,region=x.getImageData(bx,by,cw,ch);
      checkerRemoved=clearSmallChecker(region.data,cw,ch,false,options.clearInterior);
      if(checkerRemoved){x.putImageData(region,bx,by);im=x.getImageData(0,0,w,h);d=im.data;clear=0;for(let i=3;i<d.length;i+=4)if(d[i]<250)clear++}
    }
    if(checkerRemoved<Math.max(4,w*h*.001)&&clear<Math.max(4,w*h*.001)){
      const corner=[0,w-1,(h-1)*w,w*h-1];let base=Array.from(d.slice(0,3));
      const close=k=>Math.max(...base.map((v,j)=>Math.abs(d[k*4+j]-v)))<=18;
      // A solid matte may be colored; require consistent corners rather than neutral RGB.
      let uniform=corner.every(close);
      for(const k of corner)for(let dy=0;dy<4;dy++)for(let dx=0;dx<4;dx++){const px=k%w<4?dx:w-1-dx,py=k<w?dy:h-1-dy;if(px>=0&&py>=0&&px<w&&py<h&&!close(py*w+px))uniform=false}
      if(!uniform){const inferred=inferSolidMatte(d,w,h,options.clearInterior);if(inferred){base=inferred;uniform=true}}
      if(uniform){const seen=new Uint8Array(w*h),queue=new Int32Array(w*h);let end=0;
        function add(k){if(k<0||k>=w*h||seen[k])return;seen[k]=1;if(close(k))queue[end++]=k}
        for(let a=0;a<w;a++){add(a);add((h-1)*w+a)}for(let b=0;b<h;b++){add(b*w);add(b*w+w-1)}
        if(options.clearInterior)add(Math.floor(h/2)*w+Math.floor(w/2));
        for(let i=0;i<end;i++){const k=queue[i],a=k%w;d[k*4+3]=0;if(a)add(k-1);if(a<w-1)add(k+1);add(k-w);add(k+w)}clear=end;x.putImageData(im,0,0);
      }else{const cleaned=await window.clearRecruitFrameInterior(src);if(cleaned.changed){const matte=new Image();matte.src=cleaned.src;await matte.decode();x.clearRect(0,0,w,h);x.drawImage(matte,0,0);im=x.getImageData(0,0,w,h);d=im.data;clear=cleaned.removed}}
    }
    // An already-transparent outside can surround a closed, white center.
    // QR frames explicitly require this empty hole; do not apply this to artwork.
    if(options.clearInterior){
      const matte=inferSolidMatte(d,w,h,true),middle=Math.floor(h/2)*w+Math.floor(w/2),white=k=>d[k*4+3]>16&&(matte?Math.max(...matte.map((v,j)=>Math.abs(d[k*4+j]-v)))<=18:d[k*4]>=245&&d[k*4+1]>=245&&d[k*4+2]>=245);
      if(white(middle)){const seen=new Uint8Array(w*h),queue=new Int32Array(w*h);let end=0;const add=k=>{if(k<0||k>=w*h||seen[k])return;seen[k]=1;if(white(k))queue[end++]=k};add(middle);for(let i=0;i<end;i++){const k=queue[i],a=k%w;d[k*4+3]=0;if(a)add(k-1);if(a<w-1)add(k+1);add(k-w);add(k+w)}clear+=end;x.putImageData(im,0,0)}
    }
    // Clean confident local checker remnants, then let the independent final
    // inspection decide whether this material is actually safe to apply.
    for(let pass=0;pass<2;pass++){
      im=x.getImageData(0,0,w,h);const patches=[...localCheckerPatches(im),...enclosedCheckerPatches(im)],removed=clearLocalCheckerPatches(im,patches);
      if(!removed)break;x.putImageData(im,0,0);d=im.data;clear=0;for(let k=3;k<d.length;k+=4)if(d[k]<250)clear++;
    }
    im=x.getImageData(0,0,w,h);const fringe=softenResidualMatte(im);if(fringe.changed){x.putImageData(im,0,0);d=im.data;clear=0;for(let k=3;k<d.length;k+=4)if(d[k]<250)clear++}
    if(clear<Math.max(4,w*h*.001))throw Error('未识别出透明或纯色底，画布未修改。请在这张素材卡点击「精修抠底」处理已有图片，不必重新生成。');
    let left=w,top=h,right=-1,bottom=-1;
    for(let b=0;b<h;b++)for(let a=0;a<w;a++)if(d[(b*w+a)*4+3]>16){left=Math.min(left,a);right=Math.max(right,a);top=Math.min(top,b);bottom=Math.max(bottom,b)}
    if(right<left||bottom<top)throw Error('没有检测到有效素材像素，已保留原图，请重新选择素材');
    const width=right-left+1,height=bottom-top+1,out=document.createElement('canvas');out.width=width+8;out.height=height+8;out.getContext('2d').drawImage(c,left,top,width,height,4,4,width,height);
    const result=options.preserveBounds?c.toDataURL('image/png'):out.toDataURL('image/png');
    // Do not mark an unverified output as its own cache hit. The independent
    // inspection may still find residues that require a fresh cleanup pass.
    smallAssets.set(key,result);while(smallAssets.size>12)smallAssets.delete(smallAssets.keys().next().value);return result;
  }
  // A shared gate for generated, historical and manually retouched AI materials.
  const MATTE_VERSION=13;window.recruitMatteVersion=MATTE_VERSION;
  // AI-painted codes may not decode at all. Check for the three QR finder
  // patterns as well as using a native decoder when the browser provides one.
  window.inspectRecruitQrArtwork=async function(src){
    const image=new Image();image.src=src;await image.decode();
    if(!image.naturalWidth||image.naturalWidth*image.naturalHeight>20000000)throw Error('素材尺寸异常');
    if(typeof BarcodeDetector!=='undefined')try{const detector=new BarcodeDetector({formats:['qr_code']});if((await detector.detect(image)).length)return {present:true,method:'barcode-detector'}}catch(e){}
    const scale=Math.min(1,1200/Math.max(image.naturalWidth,image.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(image.naturalWidth*scale));c.height=Math.max(1,Math.round(image.naturalHeight*scale));
    const ctx=c.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(image,0,0,c.width,c.height);
    const w=c.width,h=c.height,d=ctx.getImageData(0,0,w,h).data,gray=new Uint8Array(w*h),hist=new Uint32Array(256);
    for(let k=0;k<gray.length;k++){const v=Math.round(d[k*4]*.299+d[k*4+1]*.587+d[k*4+2]*.114);gray[k]=v;hist[v]++}
    let sum=0;for(let i=0;i<256;i++)sum+=i*hist[i];let weight=0,partial=0,best=-1,threshold=127;
    for(let i=0;i<255;i++){weight+=hist[i];partial+=i*hist[i];if(!weight||weight===gray.length)continue;const score=weight*(gray.length-weight)*Math.pow(partial/weight-(sum-partial)/(gray.length-weight),2);if(score>best){best=score;threshold=i}}
    const dark=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&gray[y*w+x]<=threshold;
    const ratio=a=>{const unit=a.reduce((s,v)=>s+v,0)/7;return unit>=.8&&a.every((v,i)=>Math.abs(v-(i===2?3:1)*unit)<=unit*(i===2?1.1:.7))?unit:0};
    function cross(x,y,unit){
      if(!dark(x,y))return 0;const a=[0,0,1,0,0],limit=Math.ceil(unit*6);
      for(const sign of [-1,1]){let p=1;while(p<=limit&&dark(x,y+sign*p)){a[2]++;p++}const white=sign<0?1:3,outer=sign<0?0:4;while(p<=limit&&y+sign*p>=0&&y+sign*p<h&&!dark(x,y+sign*p)){a[white]++;p++}while(p<=limit&&dark(x,y+sign*p)){a[outer]++;p++}}
      const v=ratio(a);return v&&v/unit>.6&&v/unit<1.6?v:0;
    }
    const patterns=[];
    for(let y=0;y<h;y++){
      const runs=[];let start=0,last=dark(0,y);
      for(let x=1;x<=w;x++){const color=x<w&&dark(x,y);if(x===w||color!==last){runs.push({start,length:x-start,dark:last});start=x;last=color}}
      for(let i=0;i+4<runs.length;i++){const r=runs.slice(i,i+5);if(!r[0].dark||r[1].dark||!r[2].dark||r[3].dark||!r[4].dark)continue;const unit=ratio(r.map(v=>v.length));if(!unit)continue;const x=Math.floor(r[2].start+r[2].length/2);if(!cross(x,y,unit))continue;
        const found=patterns.find(p=>Math.hypot(p.x-x,p.y-y)<Math.max(p.unit,unit)*2&&p.unit/unit>.6&&p.unit/unit<1.6);
        if(found){found.x=(found.x*found.hits+x)/(found.hits+1);found.y=(found.y*found.hits+y)/(found.hits+1);found.hits++}else patterns.push({x,y,unit,hits:1});
      }
    }
    // Crossing 1:1:3:1:1 scanlines alone also occur in blurred checkerboards
    // and layered frames. A finder must have actual nested SQUARE rings in 2D.
    // Validate both the dark core/outer ring and the white separating ring,
    // before choosing a right-angle triplet. Never let cleanup erase a real QR.
    function squareFinder(p){
      for(const scale of [1,.9,1.1])for(const oy of [0,-.35,.35])for(const ox of [0,-.35,.35]){
        const unit=p.unit*scale,cx=p.x+ox*unit,cy=p.y+oy*unit;let black=0,blackOK=0,white=0,whiteOK=0;
        for(let y=-3;y<=3;y++)for(let x=-3;x<=3;x++){
          const px=Math.round(cx+x*unit),py=Math.round(cy+y*unit);if(px<0||py<0||px>=w||py>=h)continue;
          const ink=Math.max(Math.abs(x),Math.abs(y))!==2;
          if(ink){black++;if(dark(px,py))blackOK++}else{white++;if(!dark(px,py))whiteOK++}
        }
        if(black===33&&white===16&&blackOK/black>=.85&&whiteOK/white>=.8)return true;
      }
      return false;
    }
    const strong=patterns.filter(p=>p.hits>=2&&squareFinder(p)).sort((a,b)=>b.hits-a.hits).slice(0,40);
    for(const a of strong)for(const b of strong)for(const e of strong){if(a===b||a===e||b===e)continue;const ab=Math.hypot(b.x-a.x,b.y-a.y),ae=Math.hypot(e.x-a.x,e.y-a.y),units=[a.unit,b.unit,e.unit],unit=units.reduce((s,v)=>s+v,0)/3;
      if(Math.max(...units)/Math.min(...units)>1.8||ab/unit<8||ae/unit<8||ab/unit>180||ae/unit>180||ab/ae<.65||ab/ae>1.5)continue;
      if(Math.abs((b.x-a.x)*(e.x-a.x)+(b.y-a.y)*(e.y-a.y))/(ab*ae)<.2)return {present:true,method:'finder-patterns'};
    }
    return {present:false,method:'finder-patterns'};
  };
  async function inspectTransparency(src,kind){
    if(kind==='background')return {version:MATTE_VERSION,status:'complete',reason:'背景图无需去底'};
    const img=new Image();img.src=src;await img.decode();const w=img.naturalWidth,h=img.naturalHeight;
    if(!w||!h||w*h>20000000)throw Error('素材尺寸异常');
    const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
    const im=ctx.getImageData(0,0,w,h),d=im.data;let transparent=0,foreground=0,edge=0,edgeClear=0,center=0,centerClear=0;
    let left=w,top=h,right=-1,bottom=-1;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=d[(y*w+x)*4+3];if(a<8)transparent++;if(a>16){foreground++;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)}if(x===0||y===0||x===w-1||y===h-1){edge++;if(a<8)edgeClear++}if(x>w*.25&&x<w*.75&&y>h*.25&&y<h*.75){center++;if(a<8)centerClear++}}
    let reason='';
    if(!foreground)reason='未检测到有效素材';
    else if(transparent/(w*h)<.01)reason='没有足够的真实透明像素';
    else if(edgeClear/edge<.6)reason='素材边缘仍有大面积底色';
    else if(['frame','qrframe'].includes(kind)&&centerClear/Math.max(1,center)<.75)reason='外框内部尚未清空';
    if(!reason&&right>=left){
      const region=ctx.getImageData(left,top,right-left+1,bottom-top+1);
      if(clearSmallChecker(region.data,region.width,region.height,true))reason='仍检测到画入图片的棋盘格';
      if(!reason&&localCheckerPatches(region,true).length)reason='局部仍有棋盘格残留，不能标为已完成，请精修抠底后再应用';
      if(!reason&&enclosedCheckerPatches(region,true).length)reason='文字夹缝或封闭区域仍有棋盘格残留，需继续自动去底';
      if(!reason&&edgeMatteEvidence(region).suspect)reason='边缘仍有灰色碎片和疑似底色残留，需继续去底，不能标为已完成';
      // A rectangular neutral matte can survive with transparent margins.
      let n=0,neutral=0,visible=0;const rw=region.width,rh=region.height,p=region.data;
      for(let y=0;y<rh;y++)for(let x=0;x<rw;x++)if(x===0||y===0||x===rw-1||y===rh-1){n++;const k=(y*rw+x)*4;if(p[k+3]>16){visible++;if(Math.max(p[k],p[k+1],p[k+2])-Math.min(p[k],p[k+1],p[k+2])<18)neutral++}}
      if(!reason&&visible/n>.9&&neutral/n>.75&&foreground/(rw*rh)>.85)reason='仍有疑似矩形底色，需精修确认';
    }
    return {version:MATTE_VERSION,status:reason?'pending':'complete',reason:reason||'真实透明通道、边缘和残留检查通过',transparentRatio:transparent/(w*h),checkedAt:new Date().toISOString()};
  }
  window.inspectRecruitTransparency=inspectTransparency;
  async function processMaterial(kind,raw,metadata={}){
    const {onProgress,...savedMetadata}=metadata,requested=raw;
    const progress=message=>{try{onProgress?.(message)}catch(e){}};
    let sourceInfo={src:raw,usedOriginal:false},attempts=0;
    if(['frame','qrframe'].includes(kind)&&typeof window.resolveRecruitMaterialSource==='function'){
      progress('正在从素材库恢复原图…');sourceInfo=await window.resolveRecruitMaterialSource(kind,raw);raw=sourceInfo.src;
    }
    metadata=savedMetadata;
    if(sourceInfo.manualEdit)metadata.manualEdit=true;
    if(kind==='background'){const report=await inspectTransparency(raw,kind);await window.saveRecruitLibrary?.(kind,raw,undefined,true,{...metadata,matting:report});return {src:raw,report}}
    const pending={version:MATTE_VERSION,status:'pending',reason:'等待自动去底与检查'};
    await window.saveRecruitLibrary?.(kind,raw,label(kind)+' · 原图',true,{...metadata,matting:pending,needsMatting:true});
    if(requested!==raw)await window.saveRecruitLibrary?.(kind,requested,undefined,true,{matting:pending,needsMatting:true});
    if(['qrframe','qrdecor'].includes(kind)){
      const content=await window.inspectRecruitQrArtwork(raw);
      if(content.present){const report={...pending,issue:'embedded-qr',reason:'装饰素材混入了二维码或疑似扫码图案，只能使用纯装饰。请重新生成纯装饰，或精修移除整块码图后再应用。'};await window.saveRecruitLibrary?.(kind,raw,undefined,true,{...metadata,matting:report,needsMatting:true});return {src:raw,report}}
    }
    let src,report;
    try{
      // Detect checker tones on the untouched original. Legacy single-color
      // cleanup can remove one tone first and strand the other in closed gaps.
      progress(sourceInfo.usedOriginal?'已恢复原图，正在重新去底…':'正在自动去底与检查…');
      src=kind==='frame'?await prepareFrame(raw,true):await prepareSmallAsset(raw,{clearInterior:kind==='qrframe',force:['qrframe','title'].includes(kind),preserveBounds:kind==='title'});
      attempts=1;report=await inspectTransparency(src,kind);
      // Bounded repair, never re-generation. Reinspect the newly encoded PNG,
      // since cropping and alpha compositing can expose additional small chips.
      while(['frame','qrframe'].includes(kind)&&report.status!=='complete'&&attempts<3&&/棋盘格|灰色碎片|底色残留|内部尚未清空/.test(report.reason||'')){
        progress('正在继续清理外框边缘（'+(attempts+1)+'/3）…');
        const before=src;src=kind==='frame'?await prepareFrame(src,true):await prepareSmallAsset(src,{clearInterior:true,force:true});attempts++;
        report=await inspectTransparency(src,kind);if(src===before)break;
      }
    }catch(e){report={...pending,reason:e.message};src=raw}
    if(['frame','qrframe'].includes(kind))report={...report,processing:{attempts,usedOriginal:sourceInfo.usedOriginal,manualEdit:!!sourceInfo.manualEdit}};
    if(report.status!=='complete'){
      smallAssets.delete((kind==='title'?'title:':kind==='qrframe'?'qrframe:':'')+raw);
      await window.saveRecruitLibrary?.(kind,raw,undefined,true,{...metadata,matting:report,needsMatting:true});
      if(requested!==raw)await window.saveRecruitLibrary?.(kind,requested,undefined,true,{matting:report,needsMatting:true});
      return {src:requested,report};
    }
    if(kind==='qrframe'){
      smallAssets.set('qrframe:'+raw,src);smallAssets.set('qrframe:'+src,src);while(smallAssets.size>12)smallAssets.delete(smallAssets.keys().next().value);
    }
    await window.saveRecruitLibrary?.(kind,src,label(kind)+' · 已完成',true,{...metadata,originalSrc:raw,matting:report,needsMatting:false});
    return {src,report,originalSrc:raw};
  }
  window.processRecruitMaterial=processMaterial;
  const titleSource=()=> (kind==='long'?blocks:templateStates.long||[]).find(b=>b.type==='hero'&&!b.hidden)?.assetSrc||state.background||aiVisual||assets.poster;
  window.getRecruitMainTitleSource=titleSource;
  async function selectTitleRegion(source){
    if(!source){toast('请先生成或应用含标题的头图');return null}
    const img=new Image();img.src=source;await img.decode();
    if(!img.naturalWidth||img.naturalWidth*img.naturalHeight>20000000)throw Error('头图尺寸异常，请使用不超过 2000 万像素的图片');
    const dialog=document.createElement('dialog');dialog.id='titleRegionDialog';dialog.className='title-region-dialog';
    dialog.innerHTML='<h2>提取标题＋紧贴配饰</h2><p>将月份、“热招岗位”和想保留的紧贴小花、枝叶等配饰一起框选，四周留少量余地。只去掉后面的树林、草地等场景背景；不要圈入无关人物或 Logo。只会把选中区域交给 AI，不会发送整张头图。可重新拖动或修改坐标。</p><canvas aria-label="框选月份、热招岗位和紧贴的小花配饰"></canvas><div class="title-region-fields">'+[['x','左侧'],['y','顶部'],['w','宽度'],['h','高度']].map(([key,name])=>'<label>'+name+'<input type="number" min="0" step="1" data-region="'+key+'" value="0"></label>').join('')+'</div><p data-region-status role="status">请把标题与紧贴配饰一起框选，或填写选区坐标。</p><div class="title-region-actions"><button type="button" data-region-cancel>取消 · 不生图</button><button type="button" data-region-confirm disabled>提取标题与配饰 · 1 次生图</button></div>';
    document.body.append(dialog);const c=dialog.querySelector('canvas'),ctx=c.getContext('2d'),scale=Math.min(1,1400/img.naturalWidth);c.width=Math.round(img.naturalWidth*scale);c.height=Math.round(img.naturalHeight*scale);
    let rect=null,start=null;const confirm=dialog.querySelector('[data-region-confirm]'),status=dialog.querySelector('[data-region-status]');
    const valid=()=>rect&&rect.w>=16&&rect.h>=16&&rect.x>=0&&rect.y>=0&&rect.x+rect.w<=img.naturalWidth&&rect.y+rect.h<=img.naturalHeight&&rect.w*rect.h<img.naturalWidth*img.naturalHeight*.8;
    function paint(sync=true){ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);if(rect){ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(0,0,c.width,c.height);const sx=rect.x*scale,sy=rect.y*scale,sw=rect.w*scale,sh=rect.h*scale;ctx.drawImage(img,rect.x,rect.y,rect.w,rect.h,sx,sy,sw,sh);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.strokeRect(sx,sy,sw,sh);if(sync)for(const input of dialog.querySelectorAll('[data-region]'))input.value=rect[input.dataset.region]}confirm.disabled=!valid();status.textContent=valid()?'保留选区里的标题和紧贴的小花配饰，去掉场景背景；请确认没有裁掉花瓣或枝叶。':'请圈选标题与紧贴配饰，不要选整张图；选区至少 16 × 16 像素。'}
    const point=e=>{const r=c.getBoundingClientRect();return {x:Math.round(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*img.naturalWidth),y:Math.round(Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))*img.naturalHeight)}};
    c.addEventListener('pointerdown',e=>{if(e.button!==0)return;start=point(e);c.setPointerCapture(e.pointerId);e.preventDefault()});
    const move=e=>{if(!start)return;const p=point(e);rect={x:Math.min(start.x,p.x),y:Math.min(start.y,p.y),w:Math.abs(p.x-start.x),h:Math.abs(p.y-start.y)};paint()};
    c.addEventListener('pointermove',move);c.addEventListener('pointerup',e=>{move(e);start=null});c.addEventListener('pointercancel',()=>{start=null});
    for(const input of dialog.querySelectorAll('[data-region]'))input.addEventListener('input',()=>{rect=Object.fromEntries([...dialog.querySelectorAll('[data-region]')].map(e=>[e.dataset.region,Math.max(0,Math.round(Number(e.value)||0))]));paint(false)});
    paint();dialog.showModal();
    return new Promise(resolve=>{const finish=value=>{dialog.close();dialog.remove();resolve(value)};dialog.querySelector('[data-region-cancel]').addEventListener('click',()=>finish(null));dialog.addEventListener('cancel',e=>{e.preventDefault();finish(null)});confirm.addEventListener('click',()=>{if(!valid())return;try{const out=document.createElement('canvas');out.width=rect.w;out.height=rect.h;out.getContext('2d').drawImage(img,rect.x,rect.y,rect.w,rect.h,0,0,rect.w,rect.h);finish(out.toDataURL('image/png'))}catch(e){status.textContent='选区读取失败：'+e.message+'。请取消后重试。'}})})
  }
  async function generate(kind,titleInput,titleOwner,referenceOverride,pairFlow){
    if(kind==='background'&&$('#headerTitleMode')?.value==='custom'&&!$('#headerCustomTitle').value.trim()){toast('请填写主图标题，或选择不加标题');return false}
    const source=kind==='category'&&window.RecruitStudio?.headingReference?RecruitStudio.headingReference():kind==='title'?titleInput:['highlight','category','qrframe','qrdecor'].includes(kind)?titleSource():kind==='frame'?(referenceOverride||blocks.find(b=>b.id==='hero')?.assetSrc||state.background||assets.poster):assets.poster;
    if(!source){toast('请先上传参考图或应用头图');return false}setState(kind,'正在生成…');
    let failureStage='准备请求（尚未发送）';
    try{
      const categoryRequest=kind==='category'?window.getRecruitCategoryDesignRequest?.({source}):null;
      const generationOptions=getRecruitGenerationOptions(kind),reference=await compressImageForRequest(source,generationOptions.referenceMax),hero=blocks.find(b=>b.id==='hero');
      const extra=kind==='background'?'只生成头图，目标区域宽 '+(hero?.w||540)+' 高 '+(hero?.h||384)+'。保留主体，不生成下方招聘框。':'严格匹配这张头图的材质、线条、明暗和配色，而不只是取色。生成简洁大方的竖向空招聘框，装饰仅限边缘。';
      const titleExtractionPrompt=[
        '输入图片已经裁剪到用户指定的标题组合范围，不是整张海报。本次是标题组合抠图：保留选区已有标题文字，连同紧贴标题、作为同一设计组合的小花、花瓣、枝叶、星点和小型配饰一起提取，作为一组透明 PNG 素材。不要只留下纯文字，也不要把这些紧贴配饰当背景删除。',
        '原有标题与紧贴配饰必须完整保留，不替换月份，不重新设计字体，不改变字形、配色、描边、字间距、配饰形状及其相对位置和比例；保留原有文字与配饰自身的细节及必要的边缘阴影，不新增花朵或其他元素，不补字、不重新构图。',
        '只去掉标题组合后面的场景背景，包括树林、树干、草地、天空、建筑、远景和无关人物、Logo；即使背景物体靠近或穿过字间，也不能把整块场景连带保留。按视觉归属区分：依附字边或专门点缀标题的小花枝叶属于前景，铺满背景的花草植被属于场景。去掉字间、花瓣和枝叶缝隙中的背景，保留精细边缘，不复制整张选区作为前景。',
        '输出真实 alpha 透明通道，禁止把灰白棋盘格画进图片。标题与配饰整体完整居中，四周仅留少量透明边距。'
      ].join('\n');
      const legacyPrompt=kind==='category'?'只提取当前头图的配色和简洁线条特征，不复制画面元素。为可编辑的大类标题设计一个极简几何底形，不设计插画边框。' + ($('#categoryPrompt').value.trim()||'极简下划线，仅一条细线。') + ' 只输出单个宽长条，宽高比约 12:1，居中完整呈现，四周少量透明留白。默认只画一条细下划线；也可根据用户指令改成左右细分隔线、简单短色块或细线圆角框。主体最多 1–2 条线或一个几何形状，不要任何端点装饰。禁止花边、云朵、花卉、星星、机器人、小道具、游戏元素、贴纸、复杂描边、发光粒子或背景场景。不要任何文字、字母、人物、Logo、海报或多个方案。输出真实 alpha 透明 PNG，不要棋盘格；无法输出 alpha 时用均匀纯白底。':kind==='highlight'?'以参考头图为唯一视觉风格来源，为重点招聘岗位设计一个独立的小图标。'+($('#highlightPrompt').value.trim()||'设计一个简洁醒目的星标。')+' 只输出一个图标，不要文字、人物场景、Logo、海报、图标集合或多个方案。图标用于 14–24 像素大小，保持清晰轮廓、简洁细节和足够对比度。真实 alpha 透明 PNG，禁止画入棋盘格；若无法输出透明通道，只能用均匀纯白底，不用渐变底。':kind==='title'?titleExtractionPrompt:kind==='background'?resolveHeaderPrompt():prompts.frame()+'\n'+extra;
      const qrRole=kind==='qrframe'?'本次输出类型：二维码空心外框。唯一主体是一圈沿四周围合的边框，中间大块透明，用于容纳之后放入的真实二维码；不要生成独立小角色贴图。':'本次输出类型：独立小贴图，不是二维码框。只画一枚紧凑的小猫、小机器人、花朵或小道具贴图，可少量搭配元素。不要生成边框、空心环、光圈、花环、围合丝带或环绕构图；不需要留容纳二维码的中间空洞。';
      const qrPrompt=['qrframe','qrdecor'].includes(kind)?(qrRole+' 这不是展示成品的使用场景。即使下方描述提到二维码或扫码，也只是在说明将来的摆放位置，绝不是让你把码画出来。用户设计要求：'+$('#'+kind+'Prompt').value.trim()+' 参考图仅用于匹配画风、材质、线条和配色，不复制参考图的构图、外框或版式。验收要求：禁止二维码、条码、黑白编码网格、三个定位方块、扫码图案、二维码占位图、文字、Logo、海报、使用效果图或多个方案。不要画入棋盘格。'+(kind==='qrframe'?'外框中心必须完全透明，无任何实体、光效或投影；外侧也透明。':'小贴图主体居中，四周少量透明留白，主体完整，不附带其他示意物；不是一整个装饰边框。应用时独立小尺寸摆放，不遮挡扫码区域。')):'';
      const prompt=qrPrompt||categoryRequest?.prompt||legacyPrompt;
      if(!prompt)throw Error('请填写主图提示词，或恢复默认模板');
      if(kind==='background')$('#resolvedHeaderPrompt').textContent=prompt;
      const outputPrompt=prompt+(kind==='background'?'':'\n素材交付规则：优先输出真实 alpha 透明 PNG；不支持透明通道时必须使用均匀纯白底，方便程序自动去底。禁止灰白或深灰棋盘格、渐变底、投影底板和透明效果示意底纹。')+(kind==='frame'?'招聘框的内部也必须为空或同样纯白，不要填入场景。':'');
      failureStage='生图请求未完成（请勿连续重试）';
      const r=await fetch('/api/ai-design',{method:'POST',headers:{'content-type':'application/json'},...(pairFlow?{recruitPairFlow:pairFlow}:{}),body:JSON.stringify({model:pairFlow?.selection?.model_id||$('#imageModel').value,size:generationOptions.size,resolution:generationOptions.resolution,prompt:outputPrompt,image:reference,part:kind,transparent:kind!=='background'})});
      failureStage='生图接口返回错误';
      const d=await r.json();if(!r.ok||!d.b64)throw Error(d.error||'未返回图片');const raw='data:image/png;base64,'+d.b64;
      failureStage='图片已返回，素材处理未完成';
      const actual=new Image();actual.src=raw;await actual.decode();
      const generationInfo={requestedSize:generationOptions.size,resolution:generationOptions.resolution,width:actual.naturalWidth,height:actual.naturalHeight};
      const expected=generationOptions.resolution==='4k'?4096:generationOptions.resolution==='2k'?2048:0;
      generationInfo.belowRequested=!!expected&&Math.max(generationInfo.width,generationInfo.height)<expected*.9;
      window.showRecruitGenerationDimensions?.(kind,generationInfo);
      if(kind==='frame')state.frameOriginal=raw;
      setState(kind,'正在自动去底并检查…');
      const metadata={...(categoryRequest?{categoryDesign:categoryRequest.design}:{}),generationInfo,...(kind==='background'?{generationReferenceSrc:source,generationOperation:'recruit-header'}:{}),...(kind==='title'?{titleReferenceFor:titleOwner}:{})};
      const processed=await processMaterial(kind,raw,metadata);state[kind]=processed.src;if(kind==='category'){state.categoryDesign=categoryRequest?.design||null;window.dispatchEvent(new CustomEvent('recruit-category-generated',{detail:{src:processed.src,design:state.categoryDesign,report:processed.report}}))}showPreview(kind);
      if(kind==='background'){state.backgroundReferenceSrc=source;state.backgroundReferenceFor=processed.src}
      if(processed.report.status!=='complete'){if(kind==='title')state.titleReady=false;setState(kind,processed.report.issue==='embedded-qr'?'不可应用 · 混入二维码':'待处理 · 检查未通过');$('#promptState').textContent=label(kind)+'已保留原图，素材检查未通过：'+processed.report.reason;
        if(processed.report.issue==='embedded-qr'){const card=getCard(kind);card.querySelector('[data-material-issue]')?.remove();const note=document.createElement('p');note.dataset.materialIssue='';note.className='hint material-issue';note.setAttribute('role','status');note.textContent=processed.report.reason;(card.querySelector('.studio-ai-fold-body')||card).append(note)}return false}
      if(kind==='title'){state.titleReady=true;state.titleReferenceFor=titleOwner||titleSource();const im=new Image();im.src=state.title;await im.decode();state.titleRatio=im.naturalWidth/im.naturalHeight}
      setState(kind,(kind==='background'?'已完成 · 背景图':'已完成 · 透明检查通过')+' · '+generationInfo.width+'×'+generationInfo.height+(generationInfo.belowRequested?' · 低于所选清晰度':''));return true;
    }catch(e){const reason=failureStage+'：'+(e.message||'未知错误');setState(kind,'生成失败：'+reason);$('#promptState').textContent=label(kind)+'生成失败：'+reason+'。已保留之前的画布；不会自动重试。';toast(label(kind)+'生成失败：'+reason);return false}
  }
  function wrapRender(){const base=renderCanvas;if(base.__aiPartsV2)return;base.__aiPartsV2=true;const wrapped=function(){base();const c=$('#canvas'),hero=blocks.find(x=>x.id==='hero');c.classList.toggle('ai-background-applied',!!hero?.backgroundApplied&&!!hero?.assetSrc);c.classList.toggle('ai-frame-applied',blocks.some(x=>x.type==='brand'&&x.frameSkin))};wrapped.__aiPartsV2=true;renderCanvas=wrapped}
  wrapRender();
  function sampleHeaderBottom(src){return new Promise(resolve=>{const img=new Image();img.onload=()=>{const c=document.createElement('canvas'),x=c.getContext('2d');c.width=48;c.height=10;x.drawImage(img,0,Math.max(0,img.naturalHeight-18),img.naturalWidth,18,0,0,48,10);const d=x.getImageData(0,0,48,10).data;let r=0,g=0,b=0,n=0;for(let i=0;i<d.length;i+=4){if(d[i+3]<20)continue;r+=d[i];g+=d[i+1];b+=d[i+2];n++}resolve(n?`rgb(${r/n|0},${g/n|0},${b/n|0})`:'#f4e2c4')};img.onerror=()=>resolve('#f4e2c4');img.src=src})}
  async function applyBackground(options={}){
    if(kind==='cover'){try{const source=options.source||state.background;if(!source)throw Error('请先选择一张封面图片');return await window.applyRecruitCoverBackground(source)}catch(e){toast('封面图片未应用：'+e.message);return false}}
    if(kind==='share'||kind==='share2'){toast('创意招聘海报没有长图头图区，请用「生成招聘海报」生成主图，或在右侧「替换已有素材」设置分享图背景');return false}
    if(!options.source&&!state.background){toast('请先生成主图背景');return false}
    const hero=blocks.find(x=>x.id==='hero');if(!hero){toast('当前版式没有长图头图区，请切换招聘长图');return false}
    try{
      const source=options.source||state.background,image=new Image();image.src=source;await image.decode();
      if(!image.naturalWidth||!image.naturalHeight)throw Error('图片尺寸无法识别');
      if(!blocks.includes(hero)||(!options.source&&source!==state.background))throw Error('头图已变更，请重新应用');
      const width=hero.w||540,naturalHeight=Math.max(1,Math.round(width*image.naturalHeight/image.naturalWidth));
      const view=options.full?{height:naturalHeight,position:0}:await window.chooseRecruitHeaderView(image,hero);
      if(!view)return false;
      const height=view.height,scale=Math.max(100,height/naturalHeight*100);
      const oldBottom=hero.y+hero.h,delta=height-hero.h;
      const first=blocks.filter(b=>b.type==='brand').sort((a,b)=>a.y-b.y)[0];
      const follows=b=>b!==hero&&b.type!=='config'&&(b.type==='brand'||b.type==='category'||b.type==='job'||b.type==='qr'||b.layoutFrame||b.y>=oldBottom-1||(b.id==='top-brand-logo'&&b.y>=hero.y+hero.h*.65)||(first&&b.type==='logo'&&b.y>=first.y));
      const downstream=blocks.filter(follows);
      if(hero.locked||delta&&downstream.some(b=>!b.hidden&&(b.locked||window.isRecruitGroupLocked?.(b))))throw Error('头图或下方组件已锁定，请先解锁，才能按新比例顺延');
      const color=await sampleHeaderBottom(source);
      if(!blocks.includes(hero)||(!options.source&&source!==state.background))throw Error('头图已变更，请重新应用');
      const origin=await window.resolveRecruitBackgroundReference?.(source);
      if(!blocks.includes(hero)||(!options.source&&source!==state.background))throw Error('头图已变更，请重新应用');
      saveHistory();const changed=hero.assetSrc!==source;
      if(typeof aiVisual!=='undefined')aiVisual='';
      for(const b of downstream)b.y+=delta;
      const extent=blocks.find(b=>b.id==='canvas-extent');if(extent?.minCanvasHeight)extent.minCanvasHeight=Math.max(740,extent.minCanvasHeight+delta);
      if(changed)delete hero.generationReferenceSrc;
      if(origin?.src)hero.generationReferenceSrc=origin.src;
      Object.assign(hero,{w:width,h:height,assetSrc:source,backgroundApplied:true,headerOnly:true,name:'头图',bgScale:scale,bgPosX:50,bgPosY:view.position,sourceWidth:image.naturalWidth,sourceHeight:image.naturalHeight});
      if(hero.jobHeroOnly){hero.jobHeroOnly=false;delete hero.jobHeroFrameView}
      blocks=blocks.filter(b=>!String(b.id).startsWith('ai-frame-'));
      for(const b of blocks)if(b.id==='headline'||b.id==='ai-title-asset')b.hidden=true;
      if(changed)setState('frame','待更新配套框');derivePosterTone(source);document.documentElement.style.setProperty('--header-solid',color);
      selectedId=hero.id;renderCanvas();selectBlock(hero.id);saveTemplate();setState('background','已作为头图 · '+width+' × '+height);
      $('#promptState').textContent='已应用选定头图区（'+width+' × '+height+' px），底边过渡同步更新，下方内容已整体顺延，可撤销。';toast('头图区已应用，下方内容同步顺延');return true;
    }catch(e){setState('background','应用未完成');toast('头图应用未完成：'+e.message+'。现有画布保留。');return false}
  }
  async function applyTitle(){
    if(!state.title)return toast('请先提取头图标题，或从素材库选择标题字效');
    state.titleReady=false;
    setState('title','正在自动去底并检查…');
    try{
      const processed=await processMaterial('title',state.title);if(processed.report.status!=='complete')throw Error('透明检查未通过：'+processed.report.reason);
      const src=processed.src,image=new Image();image.src=src;await image.decode();
      saveHistory();state.title=src;state.titleReady=true;state.titleRatio=image.naturalWidth/image.naturalHeight;const existing=blocks.find(x=>x.id==='ai-title-asset');
      const width=Math.min(kind==='cover'?310:245,Math.round((kind==='cover'?210:220)*image.naturalWidth/image.naturalHeight));
      const b=existing||{id:'ai-title-asset',type:'asset',name:'标题素材（可拖动、缩放）',x:28,y:kind==='cover'?48:68,w:width,h:Math.round(width*image.naturalHeight/image.naturalWidth),aiPart:'title'};
      b.assetSrc=src;b.hidden=false;
      for(const old of blocks)if(old.id==='headline'||old.id==='cover-title')old.hidden=true;
      if(!existing)blocks.push(b);selectedId=b.id;renderCanvas();selectBlock(b.id);setState('title','已加入当前画布');
      $('#promptState').textContent='标题已作为独立图片加入当前画布，可拖动、缩放；素材库中可重复使用。';toast('标题素材已加入当前画布');
    }catch(e){setState('title','待处理 · 未应用');$('#promptState').textContent='标题待处理：'+e.message+'。原图保留，画布未修改。';toast('标题加入失败：'+e.message);return false}
  }
  async function applyFrame(){
    if(!state.frame){toast('请先生成或从素材库选择招聘框');return false}
    setState('frame','正在自动去底并检查…');
    const checked=await processMaterial('frame',state.frame);
    if(checked.report.status!=='complete'){setState('frame','待处理 · 检查未通过');toast('招聘框待处理：'+checked.report.reason+'；原图已保留，画布未修改');return false}
    // Apply exactly the validated PNG, not an unchecked legacy repair after
    // the gate. Its original source remains available for non-destructive repair.
    state.frameOriginal=checked.originalSrc||state.frameOriginal||state.frame;state.frame=checked.src;
    const brands=blocks.filter(b=>b.type==='brand');if(!brands.length){toast('当前版式没有招聘框，请切换招聘长图');return false}
    let plan;try{plan=window.RecruitStudio?.planLinkedFrames?RecruitStudio.planLinkedFrames(blocks):blocks}catch(error){toast('配套招聘框未应用：'+error.message);return false}
    saveHistory();blocks=plan.filter(b=>!String(b.id).startsWith('ai-frame-'));for(const b of blocks.filter(b=>b.type==='brand')){b.frameSkin=state.frame;b.frameOriginal=state.frameOriginal||'';b.frameProcessed=state.frame;b.showFrameOriginal=false}
    renderCanvas();selectBlock(brands[0].id);showPreview('frame');setState('frame','已应用到 '+brands.length+' 个框');return true;
  }
  window.prepareRecruitSmallAsset=prepareSmallAsset;
  let busy=false;
  const applyingParts=new Set();
  async function applySmall(kind){
    if(applyingParts.has(kind)){toast(label(kind)+'正在处理，请稍候');return false}
    if(!state[kind]){toast('请先生成'+label(kind)+'或从素材库选择');return false}
    applyingParts.add(kind);
    const card=getCard(kind),button=card?.querySelector('[data-v2-apply]'),buttonText=button?.textContent;
    if(button){button.disabled=true;button.dataset.materialApplying='true';button.setAttribute('aria-busy','true');button.textContent='正在处理并放入…'}
    let status=card?.querySelector('[data-material-placement]');
    if(card&&!status){status=document.createElement('p');status.dataset.materialPlacement='';status.className='hint studio-material-placement';status.setAttribute('role','status');button?.closest('.ai-part-actions')?.after(status)}
    const progress=message=>{setState(kind,message);if(status)status.textContent=message};
    let prepared=false,failedReport=null,stage='自动去底与素材检查';
    try{
      getCard(kind)?.querySelector('[data-material-issue]')?.remove();
      progress('正在自动去底并检查，画布尚未修改…');
      const input=state[kind],processed=await processMaterial(kind,input,{...(kind==='category'?{categoryDesign:state.categoryDesign||null}:{}),onProgress:progress});
      if(state[kind]!==input)throw Error('处理期间选择的素材已变化，本次结果已保留，请应用当前选择的素材');
      failedReport=processed.report;
      if(processed.report.status!=='complete')throw Error('素材检查未通过：'+processed.report.reason);
      const src=processed.src;prepared=true;
      state[kind]=src;showPreview(kind,src);
      stage='放入画布';
      progress('素材检查通过，正在放入画布…');
      if(kind==='category'&&window.RecruitStudio?.stageHeadingMaterial){await RecruitStudio.stageHeadingMaterial(src,state.categoryDesign);setState(kind,'已准备 · 右侧预览后应用');$('#promptState').textContent='标题素材已准备，请在右侧选择范围、预览并确认应用；画布尚未修改。';if(status)status.textContent='素材已准备，请在右侧预览后确认应用，画布尚未修改。';return true}
      const apply=['qrframe','qrdecor'].includes(kind)?src=>window.applyRecruitQrMaterial(kind,src):kind==='highlight'?window.applyRecruitHighlight:window.applyRecruitCategorySkin;
      if(typeof apply!=='function')throw Error('编辑器尚未加载完成，请刷新页面后从素材库重新应用');
      const result=await apply(src,kind==='category'?state.categoryDesign:null);if(!result?.count)throw Error(kind==='highlight'?'当前画布没有重点岗位，请切换招聘长图或检查岗位数据':'当前画布没有大类标题，请切换招聘长图');
      delete window.recruitMaterialFailures?.[kind];
      try{await window.saveRecruitLibrary?.(kind,src,undefined,true,{lastFailure:null})}catch(saveError){}
      setState(kind,'已应用到 '+result.count+' 处');$('#promptState').textContent=label(kind)+'已应用到 '+result.count+' 处。';
      if(status)status.textContent=label(kind)+'已放入海报'+(result.id?'，组件已选中，可在右侧调整大小和位置':'')+'，可撤销。';
      return true;
    }catch(e){
      const failure={part:kind,stage,message:e.message||String(e),stack:e.stack||'',report:failedReport,view:document.querySelector('.tab.active')?.dataset.kind||null,at:new Date().toISOString(),appBuild:window.recruitAppBuild||'unknown',workbenchBuild:window.recruitWorkbenchBuild||'unknown'};
      (window.recruitMaterialFailures||(window.recruitMaterialFailures={}))[kind]=failure;
      try{await window.saveRecruitLibrary?.(kind,state[kind],undefined,true,{lastFailure:failure})}catch(saveError){}
      const msg=label(kind)+'应用失败：'+e.message;setState(kind,failedReport?.issue==='embedded-qr'?'不可应用 · 混入二维码':prepared?'应用未完成':'待处理 · 检查未通过');$('#promptState').textContent=msg;toast(msg);
      if(status)status.textContent=msg+'。原图保留，无需下载或重新生成。';
      const card=getCard(kind);if(card){let note=card.querySelector('[data-material-issue]');if(!note){note=document.createElement('p');note.dataset.materialIssue='';note.className='hint material-issue';note.setAttribute('role','status');(card.querySelector('.studio-ai-fold-body')||card).append(note)}note.textContent=failedReport?.issue==='embedded-qr'?failedReport.reason:prepared?'素材检查已通过，但应用未完成：'+e.message:'自动去底未完成：'+e.message+' 原图保留在素材库。可再次点击应用重试，或主动点击“精修抠底”。';window.revealRecruitAiCard?.(kind)}
      return false;
    }finally{applyingParts.delete(kind);if(button){delete button.dataset.materialApplying;button.removeAttribute('aria-busy');button.textContent=buttonText;button.disabled=false}}
  }
  const applyHighlight=()=>applySmall('highlight'),applyCategory=()=>applySmall('category');
  async function runGeneration(part,{previewOnly=false,frameReference:resumedReference,pairFlow:resumedPair}={}){
    if(busy)return false;busy=true;let pairFlow=resumedPair;$('#debugHeaderPrompt').disabled=true;const controls=[...panel.querySelectorAll('button'),...getCard('title').querySelectorAll('button')];controls.forEach(b=>b.disabled=true);
    try{
      if(previewOnly&&['background','background-only','frame'].includes(part)){
        const originalKind=kind,signature=JSON.stringify(blocks);let frameReference=resumedReference;
        if(part==='background'&&kind==='long')pairFlow=window.RecruitPosterPlugin?.beginPair?.();
        if(part!=='frame'){
          $('#promptState').textContent=(pairFlow?'1/2 ':'')+'正在生成头图…';
          if(!await generate('background',undefined,undefined,undefined,pairFlow))return false;
          if(kind!==originalKind||JSON.stringify(blocks)!==signature)throw Error('画布已变化，已保留头图结果，停止后续生图；请重新确认后再应用');
          if(part==='background-only'||kind!=='long'){$('#promptState').textContent='主图已生成并保存在素材库；当前画布未修改，请先预览结果，再点击应用。';return true}
          frameReference=state.background;
        }
        $('#promptState').textContent=(pairFlow?'2/2 ':'')+'正在根据头图设计配套招聘框…';
        if(!await generate('frame',undefined,undefined,frameReference,pairFlow))return false;
        if(frameReference)await window.linkRecruitDesign?.(frameReference,state.frame);
        $('#promptState').textContent=(frameReference?'头图与配套招聘框':'招聘框')+'已生成并保存在素材库；当前画布未修改，请分别确认应用，可撤销。';
        return true;
      }
      if(['highlight','category','qrframe','qrdecor'].includes(part)){const ok=await generate(part);if(ok){$('#promptState').textContent=label(part)+'已保存到素材库，确认预览后点击应用。';toast(label(part)+'已生成')}return ok}
      if(part==='title'){
        const owner=titleSource(),cropped=await selectTitleRegion(owner);if(!cropped)return;
        if(owner!==titleSource())throw Error('招聘主图已变化，请重新框选标题');
        if(await generate('title',cropped,owner)){renderCanvas();$('#promptState').textContent='已提取标题与紧贴配饰并检查透明。请确认文字、小花和枝叶完整、场景背景已去除，再预览放入封面。';toast('标题与配饰已提取，未改动现有头图')}return;
      }
      if(part==='background'||part==='background-only'){
        $('#promptState').textContent=(kind==='cover'?'1/1 正在生成封面图片…':(part==='background-only'?'1/1':'1/2')+' 正在生成含标题的头图…');if(!await generate('background'))return;
        if(!await applyBackground())return;
        if(kind==='cover'){$('#promptState').textContent='封面图片已应用，可在右侧调整铺满、完整显示和取景。未生成招聘框。';return}
        if(part==='background-only'){$('#promptState').textContent='主图调试完成并已应用；未生成招聘框，可按需单独更新。';return}
        $('#promptState').textContent='2/2 正在根据新头图设计配套招聘框…';
      }
      if(!await generate('frame'))return;
      if(await applyFrame()){await window.linkRecruitDesign?.(blocks.find(b=>b.id==='hero')?.assetSrc,state.frame);$('#promptState').textContent='已应用：头图含标题，招聘框使用配套皮肤。';toast('配套设计已应用')}
    }catch(e){$('#promptState').textContent='操作未完成：'+e.message+'。现有画布保留，可重试。';if(part==='title')setState('title','提取未完成：'+e.message);toast('操作未完成：'+e.message)}finally{busy=false;$('#debugHeaderPrompt').disabled=false;controls.forEach(b=>b.disabled=false);window.refreshRecruitMaterialDownloads?.();if(pairFlow)window.RecruitPosterPlugin?.finishPair?.(pairFlow)}
  }
  panel.querySelectorAll('[data-v2-generate]').forEach(b=>b.addEventListener('click',()=>runGeneration(b.dataset.v2Generate)));
  window.generateRecruitCategoryCandidate=()=>runGeneration('category');
  // Used only by the new workbench. Compatibility buttons retain their prior
  // behavior; generation, dimensions, matting and failure guards are shared.
  window.generateRecruitVisualPreview=part=>{if(!['background','background-only','frame'].includes(part))throw Error('不支持的主图预览任务');return runGeneration(part,{previewOnly:true})};
  window.continueRecruitPairPreview=(reference,pairFlow)=>{if(kind!=='long'||!reference||!pairFlow)throw Error('请在原招聘长图中确认续接');return runGeneration('frame',{previewOnly:true,frameReference:reference,pairFlow})};
  const applyQrFrame=()=>applySmall('qrframe'),applyQrDecor=()=>applySmall('qrdecor');
  panel.querySelectorAll('[data-v2-apply]').forEach(b=>b.addEventListener('click',()=>({background:applyBackground,title:applyTitle,frame:applyFrame,highlight:applyHighlight,category:applyCategory,qrframe:applyQrFrame,qrdecor:applyQrDecor}[b.dataset.v2Apply])()));
  panel.querySelector('[data-v2-all]').addEventListener('click',()=>runGeneration('background'));
  panel.querySelector('.hint').textContent='头图保留原有标题；需要用于封面或其他背景时，可单独提取并复用标题素材。';
  const baseTemplateBlocks=templateBlocks;templateBlocks=function(){const result=baseTemplateBlocks();if(kind==='cover'&&state.titleReady&&state.title){for(const b of result)if(b.id==='cover-title')b.hidden=true;result.push({id:'ai-title-asset',type:'asset',aiPart:'title',name:'标题素材（可拖动、缩放）',assetSrc:state.title,x:28,y:48,w:Math.min(310,Math.round(210*(state.titleRatio||2))),h:Math.min(210,Math.round(310/(state.titleRatio||2)))})}return result};
  window.applyRecruitPart=async (part,options)=>({background:applyBackground,title:applyTitle,frame:applyFrame,highlight:applyHighlight,category:applyCategory,qrframe:applyQrFrame,qrdecor:applyQrDecor}[part])(options);window.applyLegacyRecruitTitle=applyTitle;if(state.background)showPreview('background');if(state.frame)showPreview('frame');
})();

(()=>{
const DB='recruit-material-library', STORE='items';
const FIXED=['topbrand','xd','taptap','qr','poster'];
const AI=['background','title','frame','highlight','category','qrframe','qrdecor'];
const MAX={topbrand:2,xd:2,taptap:2,qr:2,poster:2,background:Infinity,title:Infinity,frame:Infinity,highlight:Infinity,category:Infinity,qrframe:Infinity,qrdecor:Infinity};
const LABEL={topbrand:'顶部 Logo',xd:'主品牌 Logo',taptap:'子品牌 Logo',qr:'二维码',poster:'招聘主图',background:'主图背景',title:'标题字效',frame:'招聘框',highlight:'Highlight 图标',category:'AI 岗位大类素材',qrframe:'二维码外框',qrdecor:'二维码小贴图'};
function openDb(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(STORE)){const s=db.createObjectStore(STORE,{keyPath:'id'});s.createIndex('kind','kind')}};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
function txDone(tx){return new Promise((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}
async function allItems(){const db=await openDb();return new Promise((resolve,reject)=>{const q=db.transaction(STORE).objectStore(STORE).getAll();q.onsuccess=()=>resolve(q.result||[]);q.onerror=()=>reject(q.error)})}
async function putItem(item){const db=await openDb();const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put(item);await txDone(tx)}
async function deleteItem(id){const db=await openDb();const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).delete(id);await txDone(tx)}
function sameImage(a,b){return typeof a==='string'&&a===b}
function originalRecord(items,item){const seen=new Set();let current=item;while(current?.originalSrc&&!seen.has(current.src)){seen.add(current.src);const previous=items.find(x=>x.kind===item.kind&&x.src===current.originalSrc);if(!previous)return {...current,src:current.originalSrc};if(seen.has(previous.src))break;current=previous}return current||item}
window.resolveRecruitMaterialSource=async function(kind,src){
  const items=await allItems(),seen=new Set();let item=items.find(x=>x.kind===kind&&x.src===src),current=src,manualEdit=false;
  while(item&&!seen.has(current)){
    seen.add(current);
    // Keep explicit brush/eraser edits, including older manually retouched
    // records that predate this metadata. Downloads still retain the true raw.
    if(item.manualEdit||/精修/.test(item.name||'')){manualEdit=true;break}
    if(!item.originalSrc||item.originalSrc===current||seen.has(item.originalSrc))break;
    current=item.originalSrc;item=items.find(x=>x.kind===kind&&x.src===current);
  }
  return {src:current,usedOriginal:current!==src,manualEdit};
};
window.resolveRecruitBackgroundReference=async function(src){
  const items=await allItems(),seen=new Set();let current=src;
  while(current&&!seen.has(current)){
    seen.add(current);const row=items.find(r=>r.kind==='background'&&r.src===current);
    if(row?.generationReferenceSrc)return {src:row.generationReferenceSrc,from:'generation-record'};
    const hero=(kind==='long'?blocks:templateStates.long||[]).find(b=>b.type==='hero'&&b.assetSrc===current);
    if(hero?.generationReferenceSrc)return {src:hero.generationReferenceSrc,from:'applied-main'};
    const state=window.__recruitAiParts;if(state?.backgroundReferenceFor===current&&state.backgroundReferenceSrc)return {src:state.backgroundReferenceSrc,from:'session-record'};
    if(row?.originalSrc&&row.originalSrc!==current){current=row.originalSrc;continue}break;
  }
  return {src:'',from:'missing'};
};
async function saveRecruitLibrary(kind,src,name,silent,metadata={}){
  if(!src||!MAX[kind])return;metadata={...metadata};const items=await allItems(),existing=items.find(x=>x.kind===kind&&sameImage(x.src,src));
  if(existing?.originalSrc&&existing.originalSrc!==src)metadata.originalSrc=originalRecord(items,existing).src;
  else if(metadata.originalSrc&&metadata.originalSrc!==src){const parent=items.find(x=>x.kind===kind&&x.src===metadata.originalSrc);if(parent)metadata.originalSrc=originalRecord(items,parent).src}
  if(existing){Object.assign(existing,metadata);if(metadata.matting&&[LABEL[kind]+' · 已完成',LABEL[kind]+' · 待处理'].includes(existing.name))existing.name=LABEL[kind]+(metadata.matting.status==='complete'?' · 已完成':' · 待处理');await putItem(existing);renderLibrary(items);return}
  const mine=items.filter(x=>x.kind===kind).sort((a,b)=>a.created-b.created);while(mine.length>=MAX[kind]){const old=mine.shift();await deleteItem(old.id)}
  const item={id:kind+'-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),kind,name:name||LABEL[kind]||kind,src,created:Date.now(),...metadata};if(metadata.matting&&[LABEL[kind]+' · 已完成',LABEL[kind]+' · 待处理'].includes(item.name))item.name=LABEL[kind]+(metadata.matting.status==='complete'?' · 已完成':' · 待处理');await putItem(item);renderLibrary(await allItems());if(!silent)toast((LABEL[kind]||kind)+'已存入素材库')
}
window.saveRecruitLibrary=saveRecruitLibrary;
window.getRecruitMaterialFile=async function(options={}){
  const items=await allItems(),item=options.id?items.find(x=>x.id===options.id):items.find(x=>x.kind===options.kind&&x.src===options.src)||{kind:options.kind,src:options.src};
  if(!item?.src)throw Error('没有可下载的素材，请先生成或从素材库选择图片');
  const label=LABEL[item.kind]||'素材',version=options.version||'current';
  if(version==='report'){
    const report={schema:1,createdAt:new Date().toISOString(),appBuild:window.recruitAppBuild||'unknown',workbenchBuild:window.recruitWorkbenchBuild||'unknown',mattingVersion:window.recruitMatteVersion,view:kind,material:{id:item.id||null,kind:item.kind,name:item.name||label,sourceLength:item.src.length},check:item.matting||null,failure:window.recruitMaterialFailures?.[item.kind]||item.lastFailure||null,qrComponents:blocks.filter(b=>b.type==='qr'||b.qrOwner).map(b=>({id:b.id,type:b.type,qrOwner:b.qrOwner||null,qrRole:b.qrRole||null,locked:!!b.locked,qrSeparated:!!b.qrSeparated,x:b.x,y:b.y,w:b.w,h:b.h}))};
    return {blob:new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),filename:label+'-检查信息.json'};
  }
  const src=version==='original'?originalRecord(items,item).src:item.src;
  if(!/^(data:image\/|blob:|https?:\/\/)/i.test(src))throw Error('素材地址无效，无法下载');
  const blob=await window.readRecruitDownloadBlob(src),extensions={'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/gif':'gif','image/svg+xml':'svg','image/avif':'avif'},ext=extensions[blob.type?.split(';')[0]]||'png';
  return {blob,filename:label+'-'+(version==='original'?'原图':'当前图片')+'.'+ext};
};
window.swapRecruitLogoLibrary=async(xd,taptap)=>{const items=await allItems();for(const item of items){if(item.kind==='xd'&&item.src===xd){item.kind='taptap';item.name=LABEL.taptap;await putItem(item)}else if(item.kind==='taptap'&&item.src===taptap){item.kind='xd';item.name=LABEL.xd;await putItem(item)}}renderLibrary(await allItems())};
function useFixed(kind,src,silent){assets[kind]=src;blocks.filter(b=>b.assetKey===kind).forEach(b=>b.hidden=false);if(kind==='poster'){$('#aiReferenceName').textContent='来自素材库';derivePosterTone(src);}const thumb=$('#thumb-'+kind);if(thumb)thumb.src=src;const name=$('#name-'+kind);if(name)name.textContent='素材库';renderCanvas();if(!silent)toast('已使用素材库里的'+(LABEL[kind]||kind))}
window.linkRecruitDesign=async(header,frame)=>{if(!header||!frame)return;const items=await allItems();const item=items.find(x=>x.kind==='background'&&x.src===header);if(item){item.frameSrc=frame;item.frameOriginal=window.__recruitAiParts?.frameOriginal||'';await putItem(item)}};
async function useAi(kind,src,linkedFrame,originalSrc,linkedFrameOriginal,categoryDesign){window.openRecruitStudioStep?.('ai');const state=window.__recruitAiParts||(window.__recruitAiParts={background:'',title:'',frame:''});state[kind]=src;if(kind==='category'){state.categoryDesign=categoryDesign||null;window.loadRecruitCategoryDesign?.(categoryDesign)}if(kind==='frame')state.frameOriginal=originalSrc||'';const card=document.querySelector('[data-v2-card="'+kind+'"]');const img=card?.querySelector('[data-v2-preview]');if(img){img.src=src;img.hidden=false}const st=card?.querySelector('[data-v2-state]');if(st)st.textContent='已从素材库载入';const applied=await window.applyRecruitPart?.(kind);if(applied===false)return false;if(kind==='background'&&linkedFrame){state.frame=linkedFrame;state.frameOriginal=linkedFrameOriginal||'';return window.applyRecruitPart('frame')}return applied}
function materialStatus(it){if(!AI.includes(it.kind))return "";const report=it.matting,done=report?.version===(window.recruitMatteVersion||2)&&report.status==="complete",background=it.kind==="background";const reason=(report?.version!==(window.recruitMatteVersion||2)&&!background?"旧版检查结果，需重新检查":report?.reason)||(background?"背景图无需去底":"尚未执行新的透明检查，点击自动处理");return (it.kind==='category'?'<span class="lib-reason">'+esc(it.categoryDesign?.mode==='title'?'完整标题 · '+it.categoryDesign.text:'可编辑标题底形')+'</span>':'')+'<span class="lib-status ' +(done||background?'complete':'pending')+'">'+(background?'背景图 · 无需去底':done?'已完成 · 透明素材':report?.issue==='embedded-qr'?'不可应用 · 混入二维码':'待处理 · 点击重试')+'</span><span class="lib-reason" title="'+esc(reason)+'">'+esc(reason)+'</span>'}
function renderLibrary(items){const box=$('#libraryPage');if(!box)return;const group=(kinds)=>kinds.map(kind=>{const list=items.filter(x=>x.kind===kind).sort((a,b)=>b.created-a.created);return '<section class="lib-card" data-lib-kind="'+kind+'" tabindex="-1"><div class="lib-name">'+LABEL[kind]+'<small>'+list.length+(Number.isFinite(MAX[kind])?' / '+MAX[kind]:' 张 · 不自动淘汰')+'</small></div><div class="lib-thumbs">'+(list.length?list.map(it=>'<div class="lib-item"><button type="button" class="lib-thumb" data-lib-use="'+it.id+'" title="检查透明并使用这张"><img src="'+it.src+'" alt=""><i data-lib-del="'+it.id+'" title="删除">×</i></button>'+materialStatus(it)+'</div>').join(''):'<span class="lib-empty">还没有</span>')+'</div></section>'}).join('');box.innerHTML='<div class="lib-page-head"><div><span class="kicker">MATERIAL LIBRARY</span><h2>素材库</h2><p>保存在这台电脑的浏览器里。点选后会先自动去底和检查，通过后才能套到画布。</p></div><button type="button" class="dark-btn" id="backToCanvas">返回画布</button></div><h3>固定素材</h3><p class="lib-help">每个 Logo、二维码、主图最多留 2 张。</p><div class="lib-grid">'+group(FIXED)+'</div><h3>已生成的 AI 素材</h3><p class="lib-help">生成历史不再按数量自动淘汰。已完成表示自动检查通过；待处理素材可点击重新处理，不会重新生图。当前仍保存在此浏览器，尚未迁移到云端；存储空间不足时会提示。</p><div class="lib-grid">'+group(AI)+'</div>'}
function mount(){if($('#libraryPage'))return;const host=document.querySelector('main');if(!host)return;const el=document.createElement('section');el.id='libraryPage';el.className='library-page';el.hidden=true;host.appendChild(el);const css=document.createElement('style');css.textContent='.library-page{min-height:calc(100vh - 80px)}.library-page[hidden]{display:none}.lib-page-head{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;margin-bottom:22px}.lib-page-head h2{margin:6px 0 4px;font-size:28px}.lib-page-head p,.lib-help,.lib-empty,.lib-name small{color:var(--muted)}.library-page h3{margin:22px 0 4px;font-size:16px}.lib-help{margin:0 0 12px;font-size:12px}.lib-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px}.lib-card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:14px}.lib-name{display:flex;justify-content:space-between;align-items:center;font-weight:700;margin-bottom:10px}.lib-thumbs{display:flex;gap:8px;flex-wrap:wrap;min-height:92px}.lib-thumb{position:relative;width:92px;height:92px;padding:0;border:1px solid var(--line);border-radius:12px;background:repeating-conic-gradient(#eef0f2 0 25%,#fff 0 50%) 50%/12px 12px;overflow:hidden;cursor:pointer}.lib-thumb img{width:100%;height:100%;object-fit:cover;display:block}.lib-thumb i{position:absolute;top:4px;right:4px;width:18px;height:18px;border-radius:50%;background:#1d2532;color:#fff;font-style:normal;font-size:12px;line-height:18px;text-align:center}.lib-empty{align-self:center;font-size:12px}';document.head.appendChild(css);el.addEventListener('click',async e=>{if(e.target.closest('#backToCanvas')){document.querySelector('.nav[data-go="canvas"]')?.click();return}const del=e.target.closest('[data-lib-del]');if(del){e.stopPropagation();await deleteItem(del.dataset.libDel);renderLibrary(await allItems());toast('已从素材库删除');return}const use=e.target.closest('[data-lib-use]');if(!use)return;const items=await allItems();const it=items.find(x=>x.id===use.dataset.libUse);if(!it)return;use.disabled=true;try{if(AI.includes(it.kind))await useAi(it.kind,it.src,it.frameSrc,it.originalSrc,it.frameOriginal,it.categoryDesign);else useFixed(it.kind,it.src);document.querySelector('.nav[data-go="canvas"]')?.click();if(it.kind==='category')document.querySelector('#studioHeadingEditor')?.scrollIntoView({block:'start',behavior:'smooth'})}catch(error){toast('素材处理未完成：'+error.message+'。原图保留，可再次点击重试')}finally{use.disabled=false}})}
window.openRecruitLibrary=async function(materialKind=''){
  if(materialKind&&![...FIXED,...AI].includes(materialKind))throw Error('没有这个素材分类');
  await window.recruitLibraryReady;mount();const items=await allItems();renderLibrary(items);
  const nav=document.querySelector('.nav[data-go="library"]');if(!nav)throw Error('素材库入口尚未就绪，请稍后再试');nav.click();
  await new Promise(resolve=>requestAnimationFrame(resolve));
  const page=$('#libraryPage'),target=materialKind?page.querySelector('[data-lib-kind="'+materialKind+'"]'):page;
  if(!target)throw Error('素材分类尚未加载，请重新打开素材库');
  target.dataset.libFocused='true';target.setAttribute('tabindex','-1');target.scrollIntoView({block:'start',behavior:'instant'});target.focus({preventScroll:true});
  return {kind:materialKind,count:items.filter(item=>!materialKind||item.kind===materialKind).length};
};
async function boot(){try{mount();let items=await allItems();const state=window.__recruitAiParts;if(state){for(const kind of AI){if(state[kind])await saveRecruitLibrary(kind,state[kind],'',true)}}for(const kind of FIXED){if(assets[kind])await saveRecruitLibrary(kind,assets[kind],'当前使用',true)}items=await allItems();for(const kind of FIXED){if(!assets[kind]){const hit=items.filter(x=>x.kind===kind).sort((a,b)=>b.created-a.created)[0];if(hit)useFixed(kind,hit.src,true)}}renderLibrary(await allItems())}catch(e){console.warn(e)}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{window.recruitLibraryReady=boot()});else window.recruitLibraryReady=boot();
})();

(()=>{
function go(name){
  const page=document.querySelector('#libraryPage');
  const editor=document.querySelector('.workspace');
  document.querySelectorAll('.nav').forEach(a=>a.classList.toggle('active',a.dataset.go===name));
  document.querySelectorAll('.nav-target').forEach(x=>x.classList.remove('nav-target'));
  if(name==='library'){if(!page){toast('素材库还在加载，请稍后再点');return}if(editor)editor.hidden=true;page.hidden=false;page.scrollIntoView({behavior:'smooth',block:'start'});return}
  if(page)page.hidden=true;if(editor)editor.hidden=false;
  const el=document.querySelector(name==='jobs'?'#panel-jobs':'#canvas');
  if(!el)return;el.classList.add('nav-target');el.scrollIntoView({behavior:'smooth',block:'start'});
}
document.querySelectorAll('.nav[data-go]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();go(a.dataset.go)}));
})();

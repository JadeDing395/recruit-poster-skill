window.recruitWorkbenchBuild='2026-11-12-category-independent-resize-2';
// Brand moves carry their frame, jobs and logo together; asset swaps are undoable.
(()=>{
  let bindingRevision=null,startupLogoRepair=false;
  const long=()=>kind==='long'?blocks:templateStates.long||[],binding=()=>long().find(b=>b.id==='brand-logo-bindings');
  window.correctRecruitBrandOrder=function(){
    if(!window.planRecruitBrandOrder)return false;try{const plan=window.planRecruitBrandOrder(long());if(!plan.changed)return false;if(kind==='long'){saveHistory();blocks=plan.blocks}else templateStates.long=plan.blocks;renderCanvas();saveTemplate();toast('已调整为默认品牌顺序，岗位与 Logo 一起移动');return true}catch(error){toast('品牌顺序未调整：'+error.message);return false}
  };
  window.swapRecruitBrandLogos=async function(){
    if(kind!=='long')throw Error('请先切换到招聘长图，再交换品牌 Logo');
    if(!assets.xd||!assets.taptap)throw Error('请先提供两张品牌 Logo');
    const old={xd:assets.xd,taptap:assets.taptap},targets=blocks.filter(b=>b.type==='logo'&&['XD','子品牌'].includes(recruitBrandKey(b.brandLogo))||b.type==='asset'&&['xd','taptap'].includes(b.assetKey));
    if(targets.some(b=>b.locked||blocks.find(f=>f.id===b.layoutFrame)?.locked||window.isRecruitGroupLocked?.(b)))throw Error('Logo 或所属组已锁定，请先解锁再交换');
    let config=binding();if(!config){config={id:'brand-logo-bindings',type:'config',hidden:true,x:0,y:0,w:0,h:0,revision:crypto.randomUUID(),values:{...old}};blocks.push(config)}else config.values={...old};bindingRevision=config.revision;saveHistory();
    config.revision=crypto.randomUUID();config.values={xd:old.taptap,taptap:old.xd};
    for(const b of targets){const key=b.assetKey||(recruitBrandKey(b.brandLogo)==='XD'?'xd':'taptap');for(const property of ['assetSrc','logoOriginalSrc'])if(b[property]===old[key])b[property]=config.values[key]}
    renderCanvas();renderAssets();saveTemplate();
    try{await window.swapRecruitLogoLibrary?.(old.xd,old.taptap)}catch(error){toast('画布 Logo 已交换，但素材库归类保存失败，请稍后重试');return true}
    toast('品牌 Logo 已交换，位置和尺寸保留，可撤销');return true;
  };
  window.repairRecruitBrandLogos=async function(){
    if(binding()||!assets.xd||!assets.taptap||kind!=='long')return false;const expected={xd:assets.xd,taptap:assets.taptap};
    const color=async src=>{const img=new Image();img.src=src;await img.decode();const c=document.createElement('canvas');c.width=c.height=48;const ctx=c.getContext('2d');ctx.drawImage(img,0,0,48,48);const p=ctx.getImageData(0,0,48,48).data;let orange=0,teal=0;for(let i=0;i<p.length;i+=4){if(p[i+3]<128)continue;const [r,g,b]=p.slice(i,i+3);if(r>160&&g>35&&g<190&&b<100&&r>g*1.25)orange++;if(g>110&&g>r*1.35&&b>65&&b>r*1.15)teal++}return {orange,teal}};
    try{const [xd,tap]=await Promise.all([color(expected.xd),color(expected.taptap)]);if(assets.xd!==expected.xd||assets.taptap!==expected.taptap||binding()||kind!=='long')return false;if(xd.teal>8&&xd.teal>xd.orange*4&&tap.orange>8&&tap.orange>tap.teal*4)return await window.swapRecruitBrandLogos();return false}catch(error){toast('Logo 自动核对未完成，可在素材区点击“交换品牌 Logo”');return false}
  };
  const base=renderCanvas;renderCanvas=function(){const config=binding();if(config){if(config.revision!==bindingRevision){Object.assign(assets,config.values);bindingRevision=config.revision;for(const key of ['xd','taptap']){const thumb=$('#thumb-'+key);if(thumb)thumb.src=assets[key]||''}}else config.values={xd:assets.xd,taptap:assets.taptap}}else bindingRevision=null;const result=base();if(startupLogoRepair&&kind==='long'){startupLogoRepair=false;queueMicrotask(()=>repairRecruitBrandLogos())}return result};
  window.addEventListener('DOMContentLoaded',()=>{
    const box=document.createElement('div');box.className='brand-order-tools';box.hidden=true;$('#assets').after(box);
    $('#swapBrandLogos').addEventListener('click',async e=>{e.target.disabled=true;try{await swapRecruitBrandLogos()}catch(error){toast('Logo 未交换：'+error.message)}finally{e.target.disabled=false}});$('#fixBrandOrder').addEventListener('click',()=>correctRecruitBrandOrder());
    Promise.all([window.recruitDraftReady,window.recruitLibraryReady]).then(()=>{correctRecruitBrandOrder();startupLogoRepair=true;renderCanvas()});
  });
})();
// Canvas workspace: interaction coordinates stay in poster pixels, independent of zoom.
(() => {
  const canvas = document.querySelector('#canvas');
  const shell = document.querySelector('.editor-shell');
  const stage = document.createElement('div');stage.className='canvas-stage';
  shell.append(stage);stage.append(canvas);
  const toolbar=document.createElement('div');toolbar.className='zoom-toolbar';
  toolbar.innerHTML='<button type="button" data-zoom="fit">适应宽度</button><button type="button" data-zoom="out" aria-label="缩小">−</button><output id="zoomValue">100%</output><button type="button" data-zoom="in" aria-label="放大">＋</button><button type="button" data-zoom="actual">100%</button><span id="draftStatus">本地画布</span>';
  document.querySelector('.canvas-toolbar').after(toolbar);
  const extentTools=document.createElement('details');extentTools.className='canvas-extent-tools';
  extentTools.innerHTML='<summary>加长海报</summary><div class="extent-fields"><label>海报高度（px）<input id="canvasExtentHeight" type="number" min="720" max="16000"></label><button id="canvasExtentSet" type="button">设置高度</button><label>底部留白（px）<input id="canvasBottomPadding" type="number" min="0" max="5000" value="20"></label><button id="canvasExtentGrow" type="button">向下加长 300 px</button><button id="canvasExtentFit" type="button">按内容收短 / 加长</button></div><p class="hint" id="canvasExtentNote">导出尺寸为画布像素的 2 倍。</p>';
  toolbar.after(extentTools);
  const endTools=document.createElement('div');endTools.className='canvas-end-tools';endTools.innerHTML='<button type="button" id="canvasBottomGrow">＋ 向下加长 300 px</button><button type="button" id="canvasBottomDrag" aria-label="向下拖动延长画布">↕ 拖动底边加长</button>';shell.append(endTools);
  const extentStyle=document.createElement('style');extentStyle.textContent='.canvas-extent-tools{margin:0 0 8px;font-size:12px}.canvas-extent-tools summary{cursor:pointer;padding:7px 0}.extent-fields{display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end}.extent-fields label{display:flex;flex-direction:column;gap:4px;font-size:11px}.extent-fields input{width:120px;min-height:32px}.canvas-extent-tools button,.canvas-end-tools button{min-height:34px;border:1px solid var(--line);border-radius:7px;background:var(--paper);color:var(--ink);padding:6px 10px;cursor:pointer}.canvas-end-tools{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;padding:14px 0 24px}.canvas-end-tools #canvasBottomDrag{cursor:ns-resize;touch-action:none}.canvas-extent-tools :is(button,input,summary):focus-visible,.canvas-end-tools button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.canvas-extent-tools button:hover,.canvas-end-tools button:hover{border-color:var(--accent)}';document.head.append(extentStyle);
  const extentConfig=()=>blocks.find(b=>b.id==='canvas-extent');
  window.getRecruitCanvasHeight=function(list=blocks){const config=list.find(b=>b.id==='canvas-extent'),bottom=Math.max(0,...list.filter(b=>!b.hidden&&b.type!=='config').map(b=>b.y+b.h));return Math.ceil(Math.max(740,bottom+(config?.bottomPadding??20),config?.minCanvasHeight||0))};
  function changeExtent(patch){if(kind!=='long')return;saveHistory();let config=extentConfig();if(!config){config={id:'canvas-extent',type:'config',hidden:true,x:0,y:0,w:0,h:0};blocks.push(config)}Object.assign(config,patch);renderCanvas();saveTemplate()}
  function growExtent(){if(kind==='long')changeExtent({minCanvasHeight:canvas.offsetHeight+300})}
  $('#canvasExtentGrow').addEventListener('click',growExtent);$('#canvasBottomGrow').addEventListener('click',growExtent);
  $('#canvasExtentFit').addEventListener('click',()=>changeExtent({minCanvasHeight:0}));
  $('#canvasExtentSet').addEventListener('click',()=>{const n=Number($('#canvasExtentHeight').value);if(!Number.isFinite(n)||n<720||n>16000)return toast('画布高度请填写 720–16000 px');changeExtent({minCanvasHeight:Math.round(n)});if(canvas.offsetHeight>n)toast('为避免裁掉组件，画布已保留容纳全部内容所需的高度')});
  $('#canvasBottomPadding').addEventListener('change',e=>{const n=Number(e.target.value);if(!Number.isFinite(n)||n<0||n>5000)return toast('底部留白请填写 0–5000 px');changeExtent({bottomPadding:Math.round(n)})});
  function updateExtent(){extentTools.hidden=endTools.hidden=kind!=='long';if(kind!=='long')return;canvas.style.height=window.getRecruitCanvasHeight()+'px';if(document.activeElement!==$('#canvasExtentHeight'))$('#canvasExtentHeight').value=canvas.offsetHeight;if(document.activeElement!==$('#canvasBottomPadding'))$('#canvasBottomPadding').value=extentConfig()?.bottomPadding??20;$('#canvasSize').textContent='1080 × '+Math.round(canvas.offsetHeight*2)+' px · 可加长'}
  const layers=document.createElement('section');layers.className='layers';layers.innerHTML='<h3>图层</h3><div id="layerList"></div>';
  document.querySelector('.inspector').prepend(layers);
  const frameTools=document.createElement('section');frameTools.className='frame-tools';frameTools.hidden=true;
  frameTools.innerHTML='<h3>招聘框尺寸 · 不锁定比例</h3><div class="two"><label>宽度（画布 px）<input id="frameWidth" type="number" min="24"></label><label>高度（画布 px）<input id="frameHeight" type="number" min="24"></label></div><p class="hint">拖右边手柄只改宽度；拖底边只改高度。不移动岗位文字。</p><p id="frameResolution" class="hint"></p><button id="toggleFrameOriginal" type="button" class="outline-btn">对比未抠底原图</button>';
  layers.after(frameTools);
  for(const [id,key] of [['frameWidth','w'],['frameHeight','h']]){
    frameTools.querySelector('#'+id).addEventListener('input',e=>{const b=blocks.find(x=>x.id===selectedId);const value=Number(e.target.value);if(b?.type!=='brand'||!Number.isFinite(value)||value<24)return;saveHistory();b[key]=value;$('#block'+key.toUpperCase()).value=value;renderCanvas()});
  }
  $('#toggleFrameOriginal').addEventListener('click',()=>{const b=blocks.find(x=>x.id===selectedId);if(!b?.frameOriginal)return;saveHistory();if(b.showFrameOriginal){b.frameSkin=b.frameProcessed;b.showFrameOriginal=false}else{b.frameProcessed=b.frameSkin;b.frameSkin=b.frameOriginal;b.showFrameOriginal=true}renderCanvas()});
  function updateFrameTools(){
    const b=blocks.find(x=>x.id===selectedId);frameTools.hidden=b?.type!=='brand';if(frameTools.hidden)return;
    if(document.activeElement!==$('#frameWidth'))$('#frameWidth').value=b.w;
    if(document.activeElement!==$('#frameHeight'))$('#frameHeight').value=b.h;
    $('#toggleFrameOriginal').disabled=!b.frameOriginal;$('#toggleFrameOriginal').textContent=b.showFrameOriginal?'返回处理后的框':'对比未抠底原图';
    $('#frameResolution').textContent=b.frameOriginal?'正在读取原图尺寸…':'旧素材未保留原图，不能还原抠底前的细节。';
    if(b.frameSkin){const img=new Image();img.onload=()=>{if(selectedId!==b.id)return;const skin=canvas.querySelector('[data-id="'+CSS.escape(b.id)+'"] .frame-skin');if(skin?.dataset.frameSizing==='nine-slice')return;$('#frameResolution').textContent=b.showFrameOriginal?'原图对比：这里显示整张原图，返回处理后的框可查看保形延展。':'素材 '+img.naturalWidth+' × '+img.naturalHeight+' px；正在按统一线宽与装饰大小延展边线。'};img.src=b.frameSkin}
    const el=canvas.querySelector('[data-id="'+CSS.escape(b.id)+'"]');if(el){el.insertAdjacentHTML('beforeend','<i class="resize resize-width" data-axis="x" title="仅调整宽度"></i><i class="resize resize-height" data-axis="y" title="仅调整高度"></i>')}
  }
  let zoom=1,autoFit=true,loading=true,saveTimer;
  function updateZoom(){
    if(autoFit)zoom=Math.min(1,Math.max(.2,(shell.clientWidth-48)/canvas.offsetWidth));
    canvas.style.transform='scale('+zoom+')';canvas.style.transformOrigin='top left';
    stage.style.width=canvas.offsetWidth*zoom+'px';stage.style.height=canvas.offsetHeight*zoom+'px';
    document.querySelector('#zoomValue').textContent=Math.round(zoom*100)+'%';
    window.recruitGuides?.refresh();
    window.refreshRecruitImageResizeHandles?.();
  }
  toolbar.addEventListener('click',e=>{const action=e.target.dataset.zoom;if(!action)return;autoFit=action==='fit';if(action==='actual')zoom=1;if(action==='in')zoom=Math.min(2,zoom+.1);if(action==='out')zoom=Math.max(.2,zoom-.1);updateZoom()});
  new ResizeObserver(updateZoom).observe(shell);
  function listLayers(){
    document.querySelector('#layerList').innerHTML=visibleRecruitBlocks().reverse().map(b=>'<button type="button" data-layer="'+esc(b.id)+'" class="'+(b.id===selectedId?'active':'')+'">'+esc(b.name||b.type)+'</button>').join('');
    for(const b of blocks.filter(b=>!b.hidden&&b.type==='job'&&(b.urgent||b.assetSrc))){const parent=$('#layerList').querySelector('[data-layer="'+CSS.escape(b.id)+'"]');parent?.insertAdjacentHTML('afterend','<button type="button" class="highlight-layer" data-layer-highlight="'+esc(b.id)+'">↳ 重点图标 · '+esc(b.text||b.name||'岗位')+'</button>')}
  }
  layers.addEventListener('click',e=>{const id=e.target.dataset.layer;if(id)selectBlock(id)});
  layers.addEventListener('click',e=>{const id=e.target.closest('[data-layer-highlight]')?.dataset.layerHighlight;if(id)window.selectRecruitHighlight?.(id)});
  const baseRender=renderCanvas;
  renderCanvas=function(){baseRender();updateExtent();updateZoom();listLayers();updateFrameTools();
    const selected=blocks.find(b=>b.id===selectedId),el=selected&&canvas.querySelector('[data-id="'+CSS.escape(selected.id)+'"]');
    if(el&&!selected.locked)el.insertAdjacentHTML('beforeend','<i class="resize resize-left" data-axis="x" data-edge="left" title="向左拉宽，右边保持不动"></i><i class="resize resize-top" data-axis="y" data-edge="top" title="向上拉高，底边保持不动"></i>');
    if(el&&selected.type==='category'&&!selected.locked)el.insertAdjacentHTML('beforeend','<i class="resize resize-width" data-axis="x" title="调整大类外框宽度，不改变字号"></i><i class="resize resize-height" data-axis="y" title="调整大类外框高度，不改变字号"></i>');
    if(el&&selected.type==='category'&&selected.categoryAspectLocked===true)for(const handle of el.querySelectorAll('.resize'))handle.title='等比例缩放外框，不改变文字';
    scheduleSave()};
  const edgeStyle=document.createElement('style');edgeStyle.textContent='.block .resize.resize-left{left:0;right:auto;top:50%;bottom:auto;width:8px;height:24px;transform:translateY(-50%);cursor:ew-resize;touch-action:none}.block .resize.resize-top{left:50%;right:auto;top:0;bottom:auto;width:24px;height:8px;transform:translateX(-50%);cursor:ns-resize;touch-action:none}';document.head.append(edgeStyle);
  $('#canvasBottomDrag').addEventListener('pointerdown',e=>{if(e.button!==0||kind!=='long')return;e.preventDefault();const handle=e.currentTarget,sy=e.clientY,height=canvas.offsetHeight;let changed=false;handle.setPointerCapture(e.pointerId);
    const move=ev=>{if(ev.pointerId!==e.pointerId)return;const h=Math.max(740,Math.min(16000,Math.round(height+(ev.clientY-sy)/zoom)));if(!changed&&Math.abs(ev.clientY-sy)<2)return;if(!changed){saveHistory();changed=true}let config=extentConfig();if(!config){config={id:'canvas-extent',type:'config',hidden:true,x:0,y:0,w:0,h:0};blocks.push(config)}config.minCanvasHeight=h;updateExtent();updateZoom()};
    const end=ev=>{if(ev.pointerId!==e.pointerId)return;handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',end);handle.removeEventListener('pointercancel',end);if(changed){renderCanvas();saveTemplate()}};handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',end);handle.addEventListener('pointercancel',end);
  });
  // Capture before historical element handlers so only one drag/resize handler runs.
  canvas.addEventListener('pointerdown',e=>{
    if(window.beginRecruitRotation?.(e))return;
    if(window.beginRecruitImageResize?.(e))return;
    if(kind==='cover'&&window.beginRecruitCoverPan?.(e))return;
    const el=e.target.closest('.block');if(!el||e.button!==0)return;
    const b=blocks.find(x=>x.id===el.dataset.id);if(!b)return;
    if(e.target.closest('[data-highlight-job]')&&window.selectRecruitHighlight){e.preventDefault();e.stopImmediatePropagation();window.selectRecruitHighlight(b.id);return}
    window.clearRecruitHighlightSelection?.();
    if(b.locked||window.isRecruitGroupLocked?.(b)){e.preventDefault();e.stopImmediatePropagation();selectBlock(b.id);return}
    e.preventDefault();e.stopImmediatePropagation();canvas.focus({preventScroll:true});selectedId=b.id;
    canvas.querySelectorAll('.selected').forEach(n=>n.classList.remove('selected'));el.classList.add('selected');
    const resizing=e.target.classList.contains('resize'),axis=e.target.dataset.axis,edge=e.target.dataset.edge,sx=e.clientX,sy=e.clientY;
    const origin={x:b.x,y:b.y,w:b.w,h:b.h},horizontalBaseline=JSON.parse(JSON.stringify(blocks));
    const members=resizing?[b]:(window.getRecruitDragMembers?.(b,e)||[b]);
    const origins=members.map(obj=>({obj,x:obj.x,y:obj.y}));let moved=false;
    el.setPointerCapture(e.pointerId);
    function move(ev){
      if(ev.pointerId!==e.pointerId)return;
      let dx=(ev.clientX-sx)/zoom,dy=(ev.clientY-sy)/zoom;
      if(!moved&&(Math.abs(dx)+Math.abs(dy)>1)){saveHistory();moved=true}
      if(!moved)return;
      if(!resizing&&window.recruitGuides){const snap=window.recruitGuides.move(origins,dx,dy,ev.altKey);dx=snap.dx;dy=snap.dy}
      if(resizing){if(b.type==='category'&&window.planRecruitCategoryResize){Object.assign(b,window.planRecruitCategoryResize(b,origin,dx,dy,axis,edge));if(b.categoryAspectLocked===false)b.categoryLook={...b.categoryLook,categoryFit:'fill'}}else if(window.canRecruitImageResize?.(b))Object.assign(b,window.planRecruitImageResize(b,origin,dx,dy,axis==='y'?0:edge==='left'?-1:1,axis==='x'?0:edge==='top'?-1:1));else if(b.rotation&&window.resizeRecruitRotatedBlock)window.resizeRecruitRotatedBlock(b,origin,dx,dy,axis,edge);else{if(axis!=='y')b.w=Math.max(24,Math.round(origin.w+(edge==='left'?-dx:dx)));if(axis!=='x')b.h=Math.max(24,Math.round(origin.h+(edge==='top'?-dy:dy)));if(edge==='left')b.x=origin.x+origin.w-b.w;if(edge==='top')b.y=origin.y+origin.h-b.h}el.style.left=b.x+'px';el.style.top=b.y+'px';el.style.width=b.w+'px';el.style.height=b.h+'px';if(b.type==='brand')window.refreshRecruitFrameSkin?.(b,el)?.catch(e=>console.warn('Frame resize:',e))}
      else{for(const o of origins){o.obj.x=Math.round(o.x+dx);o.obj.y=Math.round(o.y+dy);const node=canvas.querySelector('[data-id="'+CSS.escape(o.obj.id)+'"]');if(node){node.style.left=o.obj.x+'px';node.style.top=o.obj.y+'px'}}}
      if(resizing&&b.type==='category')window.rememberRecruitCategoryBoxSize?.(b);
      if(resizing&&b.type==='category'&&b.categoryAspectLocked===false){const skin=el.querySelector('.category-skin');if(skin)skin.style.objectFit='fill'}
      if(kind==='long'&&b.type==='category'&&!window.RecruitStudio?.finishAnchorGesture&&window.RecruitStudio?.planHeadingAxis){try{const plan=RecruitStudio.planHeadingAxis(blocks);for(const title of blocks.filter(n=>n.type==='category')){title.x=plan.find(n=>n.id===title.id).x;const node=canvas.querySelector('[data-id="'+CSS.escape(title.id)+'"]');if(node)node.style.left=title.x+'px'}}catch{/* The final drop rejects the whole edit if a follower is locked. */}}
      window.refreshRecruitRotationControl?.();
      if(kind==='long'){updateExtent();updateZoom()}
    }
    function end(ev){
      if(ev.pointerId!==e.pointerId)return;
      el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',end);el.removeEventListener('pointercancel',end);window.recruitGuides?.clear();
      if(moved&&kind==='long'&&window.RecruitStudio?.finishAnchorGesture){
        try{if(ev.type==='pointercancel')blocks=horizontalBaseline;else RecruitStudio.finishAnchorGesture(horizontalBaseline,b.id,{resize:resizing});renderCanvas()}
        catch(error){blocks=horizontalBaseline;renderCanvas();toast('未调整：'+error.message)}
      }else if(moved&&b.type==='brand'&&window.RecruitStudio?.planLinkedFrames){
        try{blocks=RecruitStudio.planLinkedFrames(horizontalBaseline,b.id,{x:b.x,y:b.y,w:b.w,h:b.h});renderCanvas()}
        catch(error){blocks=horizontalBaseline;renderCanvas();toast('招聘框未调整：'+error.message)}
      }
      if(moved&&kind==='long'&&b.type==='category'){RecruitStudio.followHeadingAxis?.(horizontalBaseline);renderCanvas()}
      selectBlock(b.id);if(moved){saveTemplate();if(kind==='long'&&ev.type!=='pointercancel')RecruitStudio.reportAnchorResult?.(b.id)}
    }
    el.addEventListener('pointermove',move);el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
  },true);
  // Save large image data in IndexedDB, not quota-limited localStorage.
  const dbReady=new Promise((resolve,reject)=>{const r=indexedDB.open('recruit-canvas-drafts',1);r.onupgradeneeded=()=>r.result.createObjectStore('drafts');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  async function persist(){
    try{const db=await dbReady;const tx=db.transaction('drafts','readwrite');
      tx.objectStore('drafts').put({blocks,jobs,assets,kind,templateStates,posterTheme,promptStyle,aiVisual,titleAsset:window.__recruitAiParts?.titleReady?window.__recruitAiParts.title:'',titleRatio:window.__recruitAiParts?.titleRatio,month:$('#month').value,headline:$('#headline').value,solid:document.documentElement.style.getPropertyValue('--header-solid'),studio:window.RecruitStudio?.draftExtras?.()},'current');
      tx.oncomplete=()=>$('#draftStatus').textContent='已保存到本机';tx.onerror=()=>$('#draftStatus').textContent='保存失败，请先导出';
      await new Promise((resolve,reject)=>{tx.addEventListener('complete',resolve);tx.addEventListener('error',()=>reject(tx.error));tx.addEventListener('abort',()=>reject(tx.error||Error('草稿保存被中断'))) });
    }catch(e){$('#draftStatus').textContent='本地保存不可用，请先导出';throw e}
  }
  window.flushRecruitDraft=()=>{clearTimeout(saveTimer);return persist()};
  function scheduleSave(){if(loading)return;clearTimeout(saveTimer);saveTimer=setTimeout(()=>persist().catch(()=>{}),600)}
  document.querySelector('.left-panel').addEventListener('change',scheduleSave);
  window.recruitDraftReady=dbReady.then(db=>new Promise((resolve,reject)=>{const r=db.transaction('drafts').objectStore('drafts').get('current');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})).then(d=>{
    if(d){blocks=d.blocks;jobs=d.jobs;assets={...assets,...d.assets};kind=d.kind;Object.assign(templateStates,d.templateStates);window.restoreRecruitVisibleView();if(d.posterTheme)posterTheme=d.posterTheme;if(d.promptStyle)promptStyle=d.promptStyle;if(typeof d.aiVisual==='string')aiVisual=d.aiVisual;$('#month').value=d.month;$('#headline').value=d.headline;
      document.documentElement.style.setProperty('--header-solid',d.solid||'');
      const hero=blocks.find(b=>b.id==='hero');if(hero?.assetSrc){if(!d.studio?.css&&!d.posterTheme)derivePosterTone(hero.assetSrc);window.__recruitAiParts.background=hero.assetSrc}
      const frame=blocks.find(b=>b.frameSkin);if(frame){window.__recruitAiParts.frame=frame.frameProcessed||frame.frameSkin;window.__recruitAiParts.frameOriginal=frame.frameOriginal||''}
      if(d.titleAsset){window.__recruitAiParts.title=d.titleAsset;window.__recruitAiParts.titleReady=true;window.__recruitAiParts.titleRatio=d.titleRatio||2;const img=document.querySelector('[data-v2-card="title"] [data-v2-preview]');if(img){img.src=d.titleAsset;img.hidden=false}}
      if(hero?.posterLook?.highlightSrc){window.__recruitAiParts.highlight=hero.posterLook.highlightSrc;const img=document.querySelector('[data-v2-card="highlight"] [data-v2-preview]');if(img){img.src=hero.posterLook.highlightSrc;img.hidden=false}}
      if(hero?.posterLook?.categorySkin){window.__recruitAiParts.category=hero.posterLook.categorySkin;const img=document.querySelector('[data-v2-card="category"] [data-v2-preview]');if(img){img.src=hero.posterLook.categorySkin;img.hidden=false}}
      window.recruitRestoredStudioState=d.studio||{project:{id:crypto.randomUUID(),name:(d.month||'本期')+'招聘海报'},source:{status:'restored',count:jobs.length,stale:false}};window.RecruitStudio?.restoreDraftExtras?.(window.recruitRestoredStudioState);document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.kind===kind));renderAssets();
    }else $('#month').value=(new Date().getMonth()+1)+'月';
  }).catch(()=>{$('#draftStatus').textContent='本地草稿读取失败'}).finally(()=>{loading=false;window.correctRecruitBrandOrder?.();renderCanvas()});
  renderCanvas();
})();

// Logo matting is explicit and reversible; never remove white from QR codes or artwork.
(()=>{
  const box=document.createElement('section');box.id='logoMatteTools';box.hidden=true;
  box.innerHTML='<h3>Logo 透明背景</h3><p class="hint">图片自带白底不会自动透明。只去掉与图片边缘相连的白底，保留 Logo 内部白色细节。不调用 AI。</p><div class="two"><button id="logoRemoveWhite" type="button">去除图片白底</button><button id="logoRestoreOriginal" type="button">恢复原图</button></div><p class="hint" id="logoMatteStatus" role="status"></p>';
  document.querySelector('#assetInspector').after(box);
  const css=document.createElement('style');css.textContent='#logoMatteTools{margin:12px 0;padding:12px 0;border-top:1px solid var(--line)}#logoMatteTools h3{font-size:13px;margin:0 0 8px}#logoMatteTools button{min-height:34px;border:1px solid var(--line);border-radius:7px;background:var(--paper);color:var(--ink);cursor:pointer}#logoMatteTools button:focus-visible{outline:2px solid var(--accent)}#logoMatteTools button:disabled{opacity:.5;cursor:not-allowed}';document.head.append(css);
  const keyFor=b=>b?.assetKey||({XD:'xd',子品牌:'taptap'}[b?.brandLogo])||'company';
  const eligible=b=>!!b&&(b.type==='logo'||b.type==='asset'&&['xd','taptap','topbrand','company'].includes(b.assetKey));
  const source=b=>b?.assetSrc||assets[keyFor(b)];
  let busy=false;
  window.removeRecruitLogoWhite=async function(src){
    const image=new Image();image.src=src;try{await image.decode()}catch(e){throw Error('无法读取 Logo 图片，请重新上传原图')}
    const w=image.naturalWidth,h=image.naturalHeight;if(w*h>16000000)throw Error('Logo 图片过大，请使用不超过 1600 万像素的原图');
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);const pixels=ctx.getImageData(0,0,w,h),d=pixels.data;
    const seen=new Uint8Array(w*h),queue=new Uint32Array(w*h);let head=0,tail=0,removed=0;
    const push=k=>{if(seen[k])return;const i=k*4;if(d[i+3]>8&&Math.min(d[i],d[i+1],d[i+2])<245)return;seen[k]=1;queue[tail++]=k};
    for(let x=0;x<w;x++){push(x);push((h-1)*w+x)}for(let y=0;y<h;y++){push(y*w);push(y*w+w-1)}
    while(head<tail){const k=queue[head++],x=k%w,y=Math.floor(k/w),i=k*4;if(d[i+3]>0){removed++;d[i+3]=0}if(x)push(k-1);if(x+1<w)push(k+1);if(y)push(k-w);if(y+1<h)push(k+w)}
    if(!removed)return {src,removed:0};
    // Remove white contamination from the one-pixel matte boundary, without changing solid colors.
    for(let k=0;k<w*h;k++){const i=k*4;if(seen[k]||d[i+3]===0)continue;const x=k%w,y=Math.floor(k/w),near=(x&&seen[k-1])||(x+1<w&&seen[k+1])||(y&&seen[k-w])||(y+1<h&&seen[k+w]);if(!near)continue;
      const min=Math.min(d[i],d[i+1],d[i+2]);if(min<180)continue;const coverage=1-min/255;if(coverage<=.01){d[i+3]=0;continue}for(let c=0;c<3;c++)d[i+c]=Math.max(0,Math.min(255,Math.round((d[i+c]-255*(1-coverage))/coverage)));d[i+3]=Math.round(d[i+3]*coverage);
    }
    ctx.putImageData(pixels,0,0);return {src:canvas.toDataURL('image/png'),removed};
  };
  function sync(){const b=blocks.find(b=>b.id===selectedId);box.hidden=!eligible(b);if(box.hidden)return;$('#logoRemoveWhite').disabled=busy||!source(b)||b.locked;$('#logoRestoreOriginal').disabled=busy||!b.logoOriginalSrc||b.locked;$('#logoMatteStatus').textContent=b.logoWhiteRemoved?'已去白底 · 原图已保留，可恢复或撤销':source(b)?'选中 Logo 后点击去白底；位置、尺寸保持不变。':'请先上传 Logo 图片。'}
  const base=renderCanvas;renderCanvas=function(){base();sync()};
  $('#logoRemoveWhite').addEventListener('click',async()=>{const b=blocks.find(b=>b.id===selectedId);if(!eligible(b)||!source(b)||b.locked||busy)return;const src=source(b);busy=true;sync();
    try{const result=await window.removeRecruitLogoWhite(src);if(!result.removed){toast('未找到与边缘相连的白底，图片未改动');return}if(!blocks.includes(b)||source(b)!==src)throw Error('Logo 已变化，请重新选择后再处理');
      const original=b.logoOriginalSrc||src,kind=keyFor(b),libraryKind=['xd','taptap','topbrand'].includes(kind)?kind:'topbrand';
      if(typeof window.saveRecruitLibrary!=='function')throw Error('素材库尚未就绪，请稍后重试');
      await window.saveRecruitLibrary(libraryKind,result.src,(b.name||'Logo')+' · 透明版',true,{originalSrc:original,whiteRemoved:true});
      if(!blocks.includes(b)||source(b)!==src)throw Error('Logo 已变化，透明版已保存在素材库，请重新选择后应用');
      saveHistory();b.logoOriginalSrc=original;b.assetSrc=result.src;b.logoWhiteRemoved=true;renderCanvas();saveTemplate();toast('Logo 白底已去除，透明版已保存，原图可恢复');
    }catch(e){toast('Logo 去白底失败：'+e.message)}finally{busy=false;sync()}
  });
  $('#logoRestoreOriginal').addEventListener('click',()=>{const b=blocks.find(b=>b.id===selectedId);if(!b?.logoOriginalSrc||b.locked)return;saveHistory();b.assetSrc=b.logoOriginalSrc;b.logoWhiteRemoved=false;renderCanvas();saveTemplate()});
  renderCanvas();
})();

// Category layout is deterministic and preview-first. Membership persists in the draft.
window.addEventListener('DOMContentLoaded',()=>{
  const choices='<option value="standard">标准 · 原生默认尺寸</option><option value="2k">高清 · 2K 请求</option><option value="4k">超清 · 4K 请求</option>';
  const panel=document.createElement('section');panel.id='aiResolutionPanel';panel.className='studio-message';
  panel.innerHTML='<h3>AI 生图清晰度</h3><label>默认清晰度<select id="aiDefaultResolution">'+choices+'</select></label><p class="hint">高清和超清用于 Nano Banana / Nano Flash，请求更高原生像素，不是放大旧图。耗时和费用可能增加；实际分辨率取决于代理与模型支持，不支持时保留原稿、不自动降档重试。</p>';
  document.querySelector('.ai-card').prepend(panel);
  for(const [part,name]of [['background','头图'],['frame','招聘框']]){
    const card=document.querySelector('[data-v2-card="'+part+'"]'),label=document.createElement('label');label.className='ai-resolution-choice';
    label.innerHTML=name+'清晰度<select id="'+part+'GenerationResolution"><option value="inherit">沿用默认清晰度</option>'+choices+'</select>';
    card.querySelector('[data-v2-preview]').before(label);
    const status=document.createElement('p');status.id=part+'GenerationDimensions';status.className='hint';status.setAttribute('role','status');label.after(status);
  }
  window.showRecruitGenerationDimensions=function(part,info){
    const card=document.querySelector('[data-v2-card="'+part+'"]');if(!card)return;
    let status=document.getElementById(part+'GenerationDimensions');if(!status){status=document.createElement('p');status.id=part+'GenerationDimensions';status.className='hint';status.setAttribute('role','status');card.querySelector('[data-v2-preview]').after(status)}
    status.textContent='本次实际原图：'+info.width+' × '+info.height+' px。'+(info.belowRequested?'低于所选 '+info.resolution.toUpperCase()+'，代理或模型未按期望输出；已保留结果，不会放大冒充或自动重试。':'原图像素信息已保存到素材库。');
  };
});
(()=>{
  const canvas=$('#canvas'),panel=document.createElement('section');panel.className='layout-panel';
  panel.innerHTML=[
    '<h3>岗位排版与大类组</h3><p class="hint">自动建组，不调用 AI。岗位区整体居中，文字左对齐。先预览，再应用。</p>',
    '<label>当前大类组<select id="layoutGroup"></select></label>',
    '<div class="two"><label>拖动方式<select id="layoutDrag"><option value="group">整组移动</option><option value="single">单项微调</option></select></label><label>当前组<button id="layoutLock" type="button">锁定组</button></label></div>',
    '<details><summary>整组位置 · 精确调整</summary><div class="two"><label>整组 X<input id="layoutGroupX" type="number"></label><label>整组 Y<input id="layoutGroupY" type="number"></label></div><button id="layoutMove" type="button">移动整组到此位置</button><p class="hint">X、Y 可为负数，移出画布的部分会被裁切；完全移出后可从图层列表选回。</p></details><hr>',
    '<label>排版范围<select id="layoutScope"><option value="all">全部招聘框</option><option value="frame">当前招聘框</option><option value="group">当前大类组</option></select></label>',
    '<label>岗位列数<select id="layoutColumns"><option value="smart">智能判断 · 名称不换行</option><option value="1">单列</option><option value="2">两列 · 放不下则用单列</option></select></label><details><summary>间距、宽度与 Logo 留白</summary>',
    '<div class="two"><label>行间距（px）<input id="layoutRowGap" type="number" min="0" max="60" value="6"></label><label>列间距（px）<input id="layoutColumnGap" type="number" min="8" max="100" value="20"></label></div>',
    '<label>文字区域宽度（px，0 为自动）<input id="layoutWidth" type="number" min="0" max="2000" value="0"></label>',
    '<label>框内顶部留白 · 含 Logo 区（px）<input id="layoutLogoSpace" type="number" min="60" max="400" value="100"></label>',
    '<label>上下招聘框间距（px）<input id="layoutFrameGap" type="number" min="16" max="240" value="36"></label>',
    '<p class="hint">顶部留白调整后，大类与岗位一起顺排；框高及后面的框、二维码顺延。锁定组保留原位，空间冲突时会提示。</p></details>',
    '<div class="two"><button id="layoutPreview" type="button">预览自动排版</button><button id="layoutUndo" type="button">撤销上一步</button></div><p id="layoutStatus" class="hint" role="status"></p>'
  ].join('');
  document.querySelector('.inspector').prepend(panel);
  const style=document.createElement('style');style.textContent='.layout-panel{padding:14px 0;border-bottom:1px solid var(--line)}.layout-panel h3{font-size:14px;margin:0 0 8px}.layout-panel label{display:block;font-size:12px;margin:8px 0}.layout-panel input,.layout-panel select,.layout-panel button{width:100%;min-width:0;box-sizing:border-box;min-height:34px}.layout-panel button,.layout-preview-dialog button{border:1px solid var(--line);border-radius:7px;background:var(--paper);color:var(--ink);padding:6px 9px;cursor:pointer}.layout-panel :is(button,input,select):focus-visible,.layout-preview-dialog button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.layout-panel button:hover:not(:disabled){border-color:var(--accent)}.layout-panel button:disabled{opacity:.5;cursor:not-allowed}.layout-panel hr{border:0;border-top:1px solid var(--line);margin:14px 0}.layout-preview-dialog{width:min(760px,calc(100vw - 32px));max-height:90vh;box-sizing:border-box;border:1px solid var(--line);border-radius:14px;padding:16px;color:var(--ink);background:var(--paper)}.layout-preview-dialog::backdrop{background:rgba(0,0,0,.35)}.layout-preview-actions{display:flex;gap:8px;justify-content:flex-end;margin:12px 0}.layout-preview-scroll{max-height:60vh;overflow:auto;background:var(--bg);padding:12px}.layout-preview-dialog h3{margin:0 0 8px}.layout-preview-scroll .canvas{margin:0;pointer-events:none}.layout-preview-scroll .resize{display:none!important}.canvas .layout-group-selected{outline:1px dashed var(--accent);outline-offset:1px}.canvas .layout-group-locked{cursor:not-allowed}.layout-preview-dialog .primary,#layoutPreview{background:var(--ink);color:var(--paper)}@media(max-width:600px){.layout-preview-dialog{padding:12px}.layout-preview-scroll{padding:4px}}';document.head.append(style);
  const dialog=document.createElement('dialog');dialog.className='layout-preview-dialog';dialog.innerHTML='<h3>自动排版预览</h3><p class="hint" id="layoutPreviewSummary"></p><div class="layout-preview-scroll"></div><div class="layout-preview-actions"><button type="button" id="layoutCancel">取消 · 保持原样</button><button type="button" id="layoutApply" class="primary">应用此排版</button></div>';document.body.append(dialog);
  style.textContent+='.canvas:not(:has(.selected)) .layout-group-selected{outline:none}.layout-panel summary{cursor:pointer;font-size:12px;padding:8px 0;color:var(--muted)}.layout-panel summary:focus-visible{outline:2px solid var(--accent)}';
  let chosen='',pending=null;
  const numeric=(id,min,max)=>{const v=Number($('#'+id).value);if(!Number.isFinite(v)||v<min||v>max)throw Error('请填写有效的 '+$('#'+id).parentElement.firstChild.textContent.trim());return v};
  // Migrate by structural order, never split IDs: brand and category names can contain hyphens.
  function groups(list=blocks){let frame=null,cat=null;for(const b of list){if(b.type==='brand'){frame=b;cat=null}else if(b.type==='category'){b.layoutFrame=b.layoutFrame||frame?.id;b.layoutGroup=b.id;cat=b}else if(b.type==='job'){b.layoutFrame=b.layoutFrame||frame?.id;b.layoutGroup=b.layoutGroup||cat?.id}else if(b.type==='logo'&&b.brandLogo)b.layoutFrame=b.layoutFrame||frame?.id}
    return list.filter(b=>b.type==='category'&&!b.hidden).map(c=>({id:c.id,cat:c,frame:list.find(b=>b.id===c.layoutFrame),members:list.filter(b=>!b.hidden&&(b.id===c.id||b.type==='job'&&b.layoutGroup===c.id))}));
  }
  const bounds=members=>({x:Math.min(...members.map(b=>b.x)),y:Math.min(...members.map(b=>b.y)),right:Math.max(...members.map(b=>b.x+b.w)),bottom:Math.max(...members.map(b=>b.y+b.h))});
  function current(){const gs=groups(),b=blocks.find(b=>b.id===selectedId);return gs.find(g=>g.id===b?.layoutGroup)||gs.find(g=>g.frame?.id===(b?.type==='brand'?b.id:b?.layoutFrame))||gs.find(g=>g.id===chosen)||gs[0]}
  const isLocked=g=>!!g&&(g.cat.layoutLocked||g.frame?.locked||g.members.some(b=>b.locked));
  window.isRecruitGroupLocked=b=>!!b&&isLocked(groups().find(g=>g.id===b.layoutGroup));
  window.getRecruitDragMembers=(b,e)=>{const g=groups().find(g=>g.id===b.layoutGroup);return g&&$('#layoutDrag').value==='group'&&!e.altKey?g.members:[b]};
  function sync(){const gs=groups(),g=current();chosen=g?.id||'';const picker=$('#layoutGroup');picker.innerHTML=gs.map(g=>'<option value="'+esc(g.id)+'">'+esc((g.frame?.name||'')+' / '+(g.cat.text||g.cat.name)+(isLocked(g)?' · 已锁定':''))+'</option>').join('');picker.value=chosen;
    const bb=g?bounds(g.members):null;for(const [id,value] of [['layoutGroupX',bb?.x??0],['layoutGroupY',bb?.y??0]])if(document.activeElement!==$('#'+id))$('#'+id).value=Math.round(value);
    for(const [id,value] of [['categoryGroupGap',g?.frame?.categoryGroupGap??24],['categoryTitleGap',g?.frame?.categoryTitleGap??8]]){const input=$('#'+id);if(input&&document.activeElement!==input)input.value=value}
    $('#layoutLock').textContent=g?.cat.layoutLocked?'解锁组':'锁定组';$('#layoutLock').disabled=!g;$('#layoutMove').disabled=!g||isLocked(g);$('#layoutPreview').disabled=kind!=='long'||!gs.length;
    const selected=blocks.find(b=>b.id===selectedId),locked=selected&&window.isRecruitGroupLocked(selected);$('#inspectorForm').querySelectorAll('input,select,textarea,button').forEach(el=>{if(locked){if(!el.disabled){el.dataset.layoutDisabled='1';el.disabled=true}}else if(el.dataset.layoutDisabled){el.disabled=false;delete el.dataset.layoutDisabled}});
    for(const el of canvas.querySelectorAll('.block')){const b=blocks.find(b=>b.id===el.dataset.id);el.classList.toggle('layout-group-selected',$('#layoutDrag').value==='group'&&!!g&&g.members.includes(b)&&!!selected?.layoutGroup);el.classList.toggle('layout-group-locked',!!b&&window.isRecruitGroupLocked(b))}
    if(!gs.length)$('#layoutStatus').textContent='请切换到有岗位数据的招聘长图。';
  }
  const baseRender=renderCanvas;renderCanvas=function(){groups();baseRender();sync()};
  $('#layoutGroup').addEventListener('change',e=>{chosen=e.target.value;selectBlock(chosen)});$('#layoutDrag').addEventListener('change',sync);
  $('#layoutLock').addEventListener('click',()=>{const g=current();if(!g)return;saveHistory();g.cat.layoutLocked=!g.cat.layoutLocked;renderCanvas();toast(g.cat.layoutLocked?'大类组已锁定':'大类组已解锁')});
  function moveGroup(g,x,y){if(!g||isLocked(g))throw Error('请先解锁当前大类组');const bb=bounds(g.members),dx=x-bb.x,dy=y-bb.y;saveHistory();for(const b of g.members){b.x+=dx;b.y+=dy}renderCanvas();selectBlock(g.cat.id)}
  $('#layoutMove').addEventListener('click',()=>{try{moveGroup(current(),numeric('layoutGroupX',-10000,10000),numeric('layoutGroupY',-100000,100000))}catch(e){toast(e.message)}});
  for(const [id,key] of [['blockX','x'],['blockY','y']])$('#'+id).addEventListener('input',e=>{const b=blocks.find(b=>b.id===selectedId),g=groups().find(g=>g.id===b?.layoutGroup);if(!g||$('#layoutDrag').value!=='group')return;e.stopImmediatePropagation();if(isLocked(g))return;const n=Number(e.target.value);if(!Number.isFinite(n))return;const delta=n-b[key];if(!delta)return;saveHistory();for(const m of g.members)m[key]+=delta;renderCanvas()},true);
  const ctx=document.createElement('canvas').getContext('2d');
  function fontFor(b){const el=canvas.querySelector('[data-id="'+CSS.escape(b.id)+'"] .job-label'),cs=el&&getComputedStyle(el);return {size:b.fontSize||13,family:window.getRecruitTextFontFamily?.(b)||cs?.fontFamily||'sans-serif',weight:b.fontWeight||500}}
  function measure(b){const f=fontFor(b);ctx.font=f.weight+' '+f.size+'px '+f.family;return ctx.measureText(b.text||'').width}
  function lineCount(b,width){const f=fontFor(b);ctx.font=f.weight+' '+f.size+'px '+f.family;let lines=1,line='';for(const c of Array.from(b.text||'')){if(c.charCodeAt(0)===10){lines++;line='';continue}if(line&&ctx.measureText(line+c).width>width){lines++;line=c}else line+=c}return lines}
  // Fixed marker slot: changing icon size must never move a text anchor.
  function jobGeometry(jobs,mode,safe,gap,preferred=0){
    const overhead=59,max=Math.max(0,...jobs.map(measure)),need=Math.ceil(max+overhead+2);
    const limit=Math.min(safe,preferred||safe),fits=jobs.every(b=>!/[\r\n]/.test(b.text||''))&&need<=(limit-gap)/2;
    const fixedTwo=mode==='2-fixed',wantsTwo=fixedTwo||String(mode)==='2'||mode==='smart'&&jobs.length>=4;
    if(fixedTwo){
      if(jobs.some(b=>/[\r\n]/.test(b.text||'')))throw Error('两列要求岗位名称单行，请先移除名称中的手动换行');
      const width=limit,colW=(width-gap)/2,needs=jobs.map(b=>Math.ceil(measure(b)+overhead+2)),rows=[],warnings=[];let fullRows=0;
      for(let i=0;i<jobs.length;){
        if(needs[i]<=colW&&i+1<jobs.length&&needs[i+1]<=colW){rows.push([{job:jobs[i],x:0,w:colW},{job:jobs[i+1],x:colW+gap,w:colW}]);i+=2}
        else {const full=needs[i]>colW,w=full?Math.max(width,needs[i]):colW;rows.push([{job:jobs[i],x:0,w}]);if(full)fullRows++;if(needs[i]>width)warnings.push('“'+jobs[i].text+'”需 '+needs[i]+' px，超出岗位区 '+Math.ceil(needs[i]-width)+' px；已保留单行，应用后可手动调整');i++}
      }
      return {columns:2,width,colW,overhead,rows,fullRows,warnings,fallback:false};
    }
    const columns=wantsTwo&&fits?2:1,width=Math.min(safe,Math.max(preferred||160,columns*need+(columns-1)*gap)),colW=(width-(columns-1)*gap)/columns;
    const rows=[];for(let i=0;i<jobs.length;i+=columns)rows.push(jobs.slice(i,i+columns).map((job,j)=>({job,x:j*(colW+gap),w:colW})));
    return {columns,width,colW,overhead,rows,fullRows:0,warnings:[],fallback:wantsTwo&&!fits};
  }
  window.resolveRecruitJobGeometry=jobGeometry;
  // Titles provide an alignment axis, not a width constraint for job columns.
  function categoryArea(cat,frame){const center=cat.x+cat.w/2;return {center,width:frame?Math.max(24,Math.min(frame.w-64,2*Math.min(center-frame.x-32,frame.x+frame.w-32-center))):Math.max(24,cat.w)}}
  const textSystem=list=>list.find(b=>b.id==='recruit-text-system')?.settings;
  window.rememberRecruitCategoryBoxSize=function(b){const look={...window.getRecruitPosterLook?.(),...b.categoryLook};if(['ai','outline','pill','tag'].includes(look.categoryStyle)&&look.categoryMode!=='title')b.categoryBoxHeight=b.h};
  window.getRecruitCategoryBoxHeight=function(b,size=b.fontSize||16){const minimum=Math.ceil(size*1.5+8),look={...window.getRecruitPosterLook?.(),...b.categoryLook};return look.categoryMode!=='title'&&(b.categoryBoxHeight>0||look.categoryStyle==='ai')?Math.max(minimum,b.categoryBoxHeight||b.h||minimum):minimum};
  function applyTextSystem(g,settings){
    if(!settings)return;
    for(const b of g.members){const title=b.type==='category',role=title?'title':'job';b.fontSize=settings[role+'Size'];b.fontWeight=settings[role+'Weight'];b.textFont=settings[role+'Font'];b.textFontCustom=settings[role+'Custom']||'';b.textEffect=settings[role+'Effect'];b.color=settings[role+'Color'];if(title){b.categoryFont=b.textFont;b.h=window.getRecruitCategoryBoxHeight(b,b.fontSize)}}
  }
  window.getRecruitTextSystem=()=>textSystem(blocks);
  window.flowRecruitCategoryHeight=function(cat,previousBottom){
    const gs=groups(),g=gs.find(g=>g.cat===cat),delta=cat.y+cat.h-previousBottom;if(!g?.frame||Math.abs(delta)<.01)return;
    const targets=gs.filter(other=>other.frame===g.frame&&(other===g||other.cat.y>=previousBottom-.5)),moving=targets.flatMap(other=>other.members.filter(b=>b!==cat));
    if(targets.some(isLocked))throw Error('下方大类组已锁定，请先解锁后调整标题高度');
    const bottom=Math.max(cat.y+cat.h,...gs.filter(other=>other.frame===g.frame).flatMap(other=>other.members).map(b=>b.y+b.h+(moving.includes(b)?delta:0))),oldBottom=g.frame.y+g.frame.h,growth=Math.max(0,Math.ceil(bottom+24-oldBottom)),later=growth?blocks.filter(b=>b!==g.frame&&b.type!=='config'&&b.layoutFrame!==g.frame.id&&b.y>=oldBottom-.5):[];
    if(later.some(b=>b.locked||window.isRecruitGroupLocked?.(b)))throw Error('下方组件已锁定，请先解锁后调整标题高度');
    for(const b of moving)b.y+=delta;if(growth){g.frame.h+=growth;for(const b of later)b.y+=growth}
  };
  window.planRecruitTextSystem=function(settings){
    if(kind!=='long')throw Error('请切换到招聘长图');
    const fonts=['system','sans','serif','kai','round','heavy','mono','custom'],effects=['plain','outline','shadow','glow','gradient'];
    for(const [key,min,max] of [['titleSize',10,48],['jobSize',10,40],['titleGap',0,100],['groupGap',0,240],['rowGap',0,60]])if(!Number.isFinite(settings[key])||settings[key]<min||settings[key]>max)throw Error('请检查字号与间距的有效范围');
    for(const role of ['title','job'])if(!fonts.includes(settings[role+'Font'])||!effects.includes(settings[role+'Effect'])||!['400','500','600','700','800'].includes(String(settings[role+'Weight']))||!/^#[a-f0-9]{6}$/i.test(settings[role+'Color'])||settings[role+'Font']==='custom'&&(!settings[role+'Custom']||/[;{}<>]/.test(settings[role+'Custom'])))throw Error('请选择有效的字体、字重和颜色');
    const original=blocks;let plan,count=0;const layoutWarnings=[];
    try{
      blocks=JSON.parse(JSON.stringify(original));const gs=groups(),frames=blocks.filter(b=>b.type==='brand'&&!b.hidden).sort((a,b)=>a.y-b.y);if(!gs.length)throw Error('请先导入岗位');
      if(gs.some(g=>!g.frame))throw Error('部分大类没有所属招聘框，请重新导入岗位');
      if(gs.some(isLocked))throw Error('招聘框或大类组已锁定，请先解锁后统一整张海报');
      if(gs.some(g=>{const look={...window.getRecruitPosterLook?.(),...g.cat.categoryLook};return look.categoryMode==='title'&&look.categoryStyle==='ai'&&look.categoryArtText===g.cat.text}))throw Error('部分大类使用的是完整艺术字图片，无法统一字号；请先切回可编辑文字');
      for(const frame of frames){
        const cats=gs.filter(g=>g.frame===frame).sort((a,b)=>a.cat.y-b.cat.y);if(!cats.length)continue;const oldBottom=frame.y+frame.h,logos=blocks.filter(b=>!b.hidden&&b.type==='logo'&&(b.layoutFrame===frame.id||b.x>=frame.x&&b.x<frame.x+frame.w&&b.y>=frame.y&&b.y<oldBottom));
        // Uniform rhythm must not reset a manually positioned content region.
        let cursor=Math.max(cats[0].cat.y,frame.y+(frame.logoSpace||100),...logos.map(b=>b.y+b.h+16));
        for(const g of cats){
          applyTextSystem(g,settings);const jobs=g.members.filter(b=>b.type==='job'),options=g.cat.layoutOptions||{},sameRow=jobs.some((b,i)=>jobs.some((other,j)=>i!==j&&Math.abs(b.y-other.y)<1)),priorColumns=Number(g.cat.layoutResolvedColumns)||(['1','2'].includes(String(options.columns))?Number(options.columns):sameRow?2:1);
          const safe=frame.w-96;if(safe<96)throw Error('招聘框太窄，请先加宽');g.cat.w=Math.min(g.cat.w,safe);g.cat.x=frame.x+(frame.w-g.cat.w)/2;g.cat.y=cursor;g.cat.align='center';
          const area=categoryArea(g.cat,frame),columnGap=options.columnGap??20,icon=Math.max(window.getRecruitPosterLook?.().highlightSize||14,...jobs.map(b=>b.highlightSize||0)),{columns,width,rows,overhead,warnings}=jobGeometry(jobs,options.columns||String(priorColumns),area.width,columnGap,options.width);layoutWarnings.push(...warnings);
          if(rows.some(row=>row.some(item=>item.w-overhead<24)))throw Error('岗位空间不足，请加宽招聘框或减小列间距');cursor+=g.cat.h+settings.titleGap;
          for(const row of rows){const height=Math.ceil(Math.max(34,...row.map(({job:b,w})=>Math.max((b.highlightSize||icon)+12,lineCount(b,w-overhead)*settings.jobSize*1.55+8))));row.forEach(({job:b,x,w})=>Object.assign(b,{x:area.center-width/2+x,y:cursor,w,h:height,align:'left'}));cursor+=height+settings.rowGap}
          if(jobs.length)cursor-=settings.rowGap;else cursor-=settings.titleGap;cursor+=settings.groupGap;
          g.cat.layoutOptions={...options,columns:options.columns||String(columns),rowGap:settings.rowGap};g.cat.layoutResolvedColumns=columns;count++;
        }
        frame.categoryTitleGap=settings.titleGap;frame.categoryGroupGap=settings.groupGap;
        const growth=Math.max(0,Math.ceil(cursor-settings.groupGap+24-oldBottom));if(growth){const later=blocks.filter(b=>b!==frame&&b.type!=='config'&&b.layoutFrame!==frame.id&&b.y>=oldBottom-.5);if(later.some(b=>b.locked||window.isRecruitGroupLocked?.(b)))throw Error('文字需要更多空间，但下方有锁定组件，请先解锁');frame.h+=growth;for(const b of later)b.y+=growth}
      }
      let config=blocks.find(b=>b.id==='recruit-text-system');if(!config){config={id:'recruit-text-system',type:'config',hidden:true,x:0,y:0,w:0,h:0};blocks.push(config)}config.settings={...settings};plan=blocks;
    }finally{blocks=original}
    return {blocks:plan,summary:'全部 '+count+' 个大类：标题 '+settings.titleSize+' px，岗位 '+settings.jobSize+' px；标题到岗位 '+settings.titleGap+' px，大类之间 '+settings.groupGap+' px，岗位行距 '+settings.rowGap+' px。保留各框首个标题的当前起排位置与 Logo 留白，下面按统一间距顺排。手动两列保留短岗位并排、长岗位独占整行；自动模式可整类改单列，不缩小字号。'+(layoutWarnings.length?'注意：'+layoutWarnings.join('；')+'。':'')};
  };
  window.alignRecruitCategoryJobs=function(cat,options={}){
    const g=groups().find(g=>g.cat===cat);if(!g||isLocked(g))return;
    const list=g.members.filter(b=>b.type==='job');if(!list.length)return;
    const bb=bounds(list),dx=cat.x+cat.w/2-(bb.x+bb.right)/2;
    for(const b of list)b.x+=dx;
    if(options.syncDom!==false)for(const b of blocks){const el=canvas.querySelector('[data-id="'+CSS.escape(b.id)+'"]');if(el)Object.assign(el.style,{left:b.x+'px',top:b.y+'px',width:b.w+'px',height:b.h+'px'})}
  };
  window.unifyRecruitCategoryWidths=function(id=selectedId){
    const original=blocks;let plan,summary;
    try{
      blocks=JSON.parse(JSON.stringify(original));const gs=groups(),source=gs.find(g=>g.id===id);
      if(!source?.frame)throw Error('请先选中要作为样板的大类标题');if(isLocked(source))throw Error('请先解锁样板大类组');
      const frame=source.frame,safe=frame.w-96;if(safe<96)throw Error('招聘框太窄，请先加宽外框');
      const width=Math.min(source.cat.w,safe);if(width<96)throw Error('样板标题过窄，请先拉宽到至少 96 px');
      const targets=gs.filter(g=>g.frame===frame&&!isLocked(g)),skipped=gs.filter(g=>g.frame===frame&&isLocked(g)).length;
      for(const g of targets){g.cat.w=width;g.cat.x=frame.x+(frame.w-width)/2}
      for(const g of targets)window.alignRecruitCategoryJobs(g.cat,{syncDom:false});
      frame.categoryTitleWidth=width;plan=blocks;summary='本框 '+targets.length+' 个标题与底形已统一为 '+Math.round(width)+' px；岗位仅居中，宽度、列数和行距保持不变'+(skipped?'；跳过 '+skipped+' 个锁定组':'')+'，可撤销';
    }finally{blocks=original}
    saveHistory();blocks=plan;renderCanvas();selectBlock(id);saveTemplate();toast(summary);return summary;
  };
  window.unifyRecruitCategorySpacing=function(id=selectedId,groupGap=24,titleGap=8){
    if(!Number.isFinite(groupGap)||groupGap<0||groupGap>240||!Number.isFinite(titleGap)||titleGap<0||titleGap>100)throw Error('大类间距请填写 0–240 px，标题到岗位请填写 0–100 px');
    const original=blocks;let plan,count,grown=0;
    try{
      blocks=JSON.parse(JSON.stringify(original));const gs=groups(),source=gs.find(g=>g.id===id);if(!source?.frame)throw Error('请先选中本框的一个大类标题');
      const frame=source.frame,targets=gs.filter(g=>g.frame===frame).sort((a,b)=>a.cat.y-b.cat.y);if(targets.some(isLocked))throw Error('本框有锁定的大类组，请先解锁再统一上下间距');
      const logos=blocks.filter(b=>!b.hidden&&b.type==='logo'&&(b.layoutFrame===frame.id||b.x>=frame.x&&b.x<frame.x+frame.w&&b.y>=frame.y&&b.y<frame.y+frame.h));
      let cursor=Math.max(targets[0].cat.y,frame.y+(frame.logoSpace||100),...logos.map(b=>b.y+b.h+16));
      for(const g of targets){const jobs=g.members.filter(b=>b.type==='job');g.cat.y=cursor;if(jobs.length){const delta=cursor+g.cat.h+titleGap-Math.min(...jobs.map(b=>b.y));for(const b of jobs)b.y+=delta;cursor=Math.max(...jobs.map(b=>b.y+b.h))+groupGap}else cursor+=g.cat.h+groupGap}
      const bottom=cursor-groupGap,oldBottom=frame.y+frame.h;grown=Math.max(0,Math.ceil(bottom+24-oldBottom));
      if(grown){const later=blocks.filter(b=>b!==frame&&b.type!=='config'&&b.layoutFrame!==frame.id&&b.y>=oldBottom-.5);if(later.some(b=>b.locked||window.isRecruitGroupLocked?.(b)))throw Error('统一间距需要增加框高，但下方有锁定组件，请先解锁后重试');frame.h+=grown;for(const b of later)b.y+=grown}
      frame.categoryGroupGap=groupGap;frame.categoryTitleGap=titleGap;plan=blocks;count=targets.length;
    }finally{blocks=original}
    saveHistory();blocks=plan;renderCanvas();selectBlock(id);saveTemplate();toast('本框 '+count+' 个大类上下间距已统一'+(grown?'，招聘框已加高 '+grown+' px':'')+'，可撤销');return {count,grown};
  };
  window.addEventListener('DOMContentLoaded',()=>{const panel=$('#categoryTypePanel');if(!panel)return;const wrap=document.createElement('div');wrap.innerHTML='<div class="two"><label>大类之间（px）<input id="categoryGroupGap" type="number" min="0" max="240" value="24"></label><label>标题到岗位（px）<input id="categoryTitleGap" type="number" min="0" max="100" value="8"></label></div><button id="categoryUnifySpacing" type="button" class="studio-secondary">统一本框上下间距</button><p class="hint">统一上一类末行到下一标题、标题到首行岗位的距离。保留每类的列数、字体和岗位内部行距，可撤销。</p>';wrap.querySelector('button').addEventListener('click',()=>{try{window.unifyRecruitCategorySpacing(selectedId,Number($('#categoryGroupGap').value),Number($('#categoryTitleGap').value))}catch(e){toast('上下间距未统一：'+e.message)}});panel.prepend(wrap)});
  window.addEventListener('DOMContentLoaded',()=>{const panel=$('#categoryTypePanel');if(!panel)return;const wrap=document.createElement('div'),button=document.createElement('button'),note=document.createElement('p');button.type='button';button.id='categoryUnifyWidths';button.className='studio-secondary';button.textContent='统一标题与外框宽度';note.className='hint';note.textContent='仅统一大类标题及底形的宽度。岗位只跟随中心线，保留各自宽度、列数和行距；锁定组跳过。';button.addEventListener('click',()=>{try{window.unifyRecruitCategoryWidths()}catch(e){toast('宽度未统一：'+e.message)}});wrap.append(button,note);panel.prepend(wrap)});
  window.addEventListener('DOMContentLoaded',()=>{const panel=$('#categoryTypePanel');if(!panel)return;const button=document.createElement('button');button.type='button';button.id='categoryAlignJobs';button.className='studio-secondary';button.textContent='按当前标题对齐岗位';button.addEventListener('click',()=>{const b=blocks.find(b=>b.id===selectedId);if(b?.type!=='category')return toast('请先选中一个大类标题');if(window.isRecruitGroupLocked?.(b))return toast('请先解锁当前大类组');saveHistory();window.alignRecruitCategoryJobs(b);renderCanvas();saveTemplate();toast('岗位区已按当前标题居中，可撤销')});panel.prepend(button)});
  for(const [id,key] of [['blockW','w'],['blockX','x']])$('#'+id).addEventListener('input',e=>{const b=blocks.find(b=>b.id===selectedId);if(b?.type!=='category'||key==='x'&&$('#layoutDrag').value==='group')return;e.stopImmediatePropagation();if(window.isRecruitGroupLocked?.(b))return;const value=Number(e.target.value);if(!Number.isFinite(value)||key==='w'&&value<24)return;try{let next=JSON.parse(JSON.stringify(blocks));next.find(n=>n.id===b.id)[key]=value;if(kind==='long'&&window.RecruitStudio?.planHeadingAxis)next=RecruitStudio.planHeadingAxis(next);saveHistory();blocks=next;renderCanvas();saveTemplate()}catch(error){toast(error.message)}},true);
  $('#blockH').addEventListener('input',e=>{const b=blocks.find(b=>b.id===selectedId);if(b?.type!=='category')return;e.stopImmediatePropagation();if(window.isRecruitGroupLocked?.(b))return;const height=Number(e.target.value);if(!Number.isFinite(height)||height<24)return;saveHistory();b.h=height;window.rememberRecruitCategoryBoxSize?.(b);renderCanvas()},true);
  function makePlan(options){
    const next=blocks.map(b=>({...b})),gs=groups(next),active=options.activeId?gs.find(g=>g.id===options.activeId):current();if(!active)throw Error('画布中没有可排版的大类组');
    const frames=next.filter(b=>b.type==='brand'&&!b.hidden).sort((a,b)=>a.y-b.y),target=g=>options.scope==='all'||(options.scope==='frame'?g.frame?.id===active.frame?.id:g.id===active.id);
    let changed=0,skipped=0,one=0,two=0;const fallbacks=[],mixed=[],warnings=[];
    function translate(g,dy){if(!dy)return;if(isLocked(g))throw Error('“'+g.cat.text+'”已锁定，与顺排空间冲突，请解锁后重试');for(const b of g.members)b.y+=dy}
    function layout(g,y){const jobs=g.members.filter(b=>b.type==='job'),frame=g.frame;if(!frame)throw Error('大类缺少所属招聘框，请重新载入岗位');
      const system=textSystem(next);if(!options.preserveFrameGeometry&&!options.preserveTextStyle)applyTextSystem(g,system);
      const area=categoryArea(g.cat,frame),safe=area.width;
      const priorColumns=g.cat.layoutResolvedColumns||(['1','2'].includes(String(g.cat.layoutOptions?.columns))?Number(g.cat.layoutOptions.columns):jobs.some((b,i)=>jobs.some((other,j)=>i!==j&&Math.abs(b.y-other.y)<1))?2:1);
      const mode=options.columns==='keep'?(g.cat.layoutOptions?.columns==='2-fixed'?'2-fixed':options.preserveFrameGeometry?String(priorColumns):g.cat.layoutOptions?.columns||String(priorColumns)):options.columns;
      const {columns,width,rows,overhead,fallback,fullRows,warnings:rowWarnings}=jobGeometry(jobs,mode,safe,options.columnGap,options.width),rowGap=options.rowGap;
      if(fallback)fallbacks.push(g.cat.text);if(fullRows)mixed.push(g.cat.text+'：'+fullRows+' 个长岗位独占整行');warnings.push(...rowWarnings);if(rows.some(row=>row.some(item=>item.w-overhead<24)))throw Error('岗位区太窄，请加宽岗位区或减小列间距');
      const x=area.center-width/2;g.cat.y=y;g.cat.align='center';
      let cursor=y+g.cat.h+(frame.categoryTitleGap??8);for(const row of rows){const height=Math.ceil(Math.max(34,...row.map(({job:b,w})=>Math.max((b.highlightSize||0)+12,lineCount(b,w-overhead)*(b.fontSize||13)*1.55+8))));
        row.forEach(({job:b,x:offset,w})=>{b.x=x+offset;b.y=cursor;b.w=w;b.h=height;b.align='left'});cursor+=height+rowGap}
      g.cat.layoutOptions={columns:mode,rowGap,columnGap:options.columnGap,width:options.width};g.cat.layoutResolvedColumns=columns;changed++;columns===2?two++:one++;return (jobs.length?cursor-rowGap:y+g.cat.h)+(frame.categoryGroupGap??20);
    }
    for(let fi=0;fi<frames.length;fi++){const frame=frames[fi],cats=gs.filter(g=>g.frame===frame);if(!cats.some(target))continue;if(frame.locked){skipped+=cats.filter(target).length;continue}
      const editable=cats.filter(g=>target(g)&&!isLocked(g));skipped+=cats.filter(g=>target(g)&&isLocked(g)).length;if(!editable.length)continue;
      const oldBottom=frame.y+frame.h,logos=next.filter(b=>b.layoutFrame===frame.id&&b.type==='logo'&&!b.hidden);
      const full=options.scope!=='group'&&!options.preserveFrameGeometry;if(full){frame.logoSpace=options.logoSpace;for(const logo of logos)if(!logo.locked&&logo.y<frame.y+36)logo.y=frame.y+36}
      let cursor=Math.max(frame.y+(full?options.logoSpace:(frame.logoSpace||100)),...logos.map(b=>b.y+b.h+16)),flow=false;
      if(options.preserveFrameGeometry)cursor=Math.max(cursor,cats[0]?.cat.y||0);
      for(const g of cats){const bb=bounds(g.members);if(full&&g===cats[0]&&isLocked(g)&&bb.y<cursor-.5)throw Error('首个大类组已锁定，新的 Logo 留白会与它重叠；请解锁后重试');if(target(g)&&!isLocked(g)){flow=true;cursor=layout(g,cursor)}else if(flow){if(isLocked(g)){if(cursor>bb.y+.5)throw Error('“'+g.cat.text+'”已锁定，新的排版会与它重叠；请解锁或缩小前面组的间距');cursor=bb.bottom+20}else{translate(g,cursor-bb.y);cursor=bounds(g.members).bottom+20}}else cursor=Math.max(cursor,bb.bottom+20)}
      frame.h=Math.max(options.preserveFrameGeometry?frame.h:120,cursor-frame.y+20);
      // Carry following sections by one common delta; never move a locked group.
      const following=frames[fi+1],oldNext=following?.y??Math.min(...next.filter(b=>b.type==='qr'&&b.y>=oldBottom-1).map(b=>b.y));
      const desired=frame.y+frame.h+options.frameGap,delta=options.preserveFrameGeometry?frame.y+frame.h-oldBottom:Number.isFinite(oldNext)?desired-oldNext:frame.y+frame.h-oldBottom;
      if(delta){const later=next.filter(b=>b!==frame&&b.y>=oldNext-.5&&b.layoutFrame!==frame.id),locked=later.some(b=>b.locked||isLocked(gs.find(g=>g.id===b.layoutGroup)));
        if(locked){if(desired>oldNext+.5)throw Error('新排版需要更大空间，但后方存在锁定组件。请先解锁后重试')}else for(const b of later)b.y+=delta}
    }
    if(!changed)throw Error('没有可排版的组，请先解锁目标组');
    return {blocks:next,summary:changed+' 个大类：单列 '+one+' 组，两列 '+two+' 组'+(skipped?'；跳过 '+skipped+' 个锁定组':'')+'。'+(mixed.length?mixed.join('；')+'，短岗位保留两列。':'')+(warnings.length?'注意：'+warnings.join('；')+'。':'')+(fallbacks.length?'「'+fallbacks.join('、')+'」两列无法保证名称单行，已改用单列。':'')+'Logo 顶部预留 '+options.logoSpace+' px，框间距 '+options.frameGap+' px。'};
  }
  window.restoreRecruitJobWidths=function(id=selectedId){
    if(kind!=='long')throw Error('请切换到招聘长图');
    const source=groups().find(g=>g.id===id||g.members.some(b=>b.id===id));if(!source?.frame)throw Error('请先选中本框的一个大类或岗位');if(isLocked(source))throw Error('请先解锁当前大类组');
    const options=source.cat.layoutOptions||{},plan=makePlan({scope:'frame',activeId:source.id,columns:'keep',width:0,rowGap:textSystem(blocks)?.rowGap??options.rowGap??6,columnGap:options.columnGap??20,logoSpace:source.frame.logoSpace||100,frameGap:36,preserveFrameGeometry:true});
    saveHistory();blocks=plan.blocks;renderCanvas();selectBlock(id);saveTemplate();toast('本框岗位已重新排布：两列放不下时用单列，字号和标题宽度不变，可撤销');return plan;
  };
  window.addEventListener('DOMContentLoaded',()=>{const panel=$('#categoryTypePanel');if(!panel)return;const button=document.createElement('button');button.id='categoryRestoreJobWidths';button.type='button';button.className='studio-secondary';button.textContent='按招聘框恢复岗位排版';button.addEventListener('click',()=>{try{window.restoreRecruitJobWidths()}catch(e){toast('岗位排版未恢复：'+e.message)}});$('#categoryUnifyWidths').after(button)});
  function settings(){return {scope:$('#layoutScope').value,preserveTextStyle:!!window.RecruitStudio?.openLayoutTask,columns:$('#layoutColumns').value,rowGap:numeric('layoutRowGap',0,60),columnGap:numeric('layoutColumnGap',8,100),width:numeric('layoutWidth',0,2000),logoSpace:numeric('layoutLogoSpace',60,400),frameGap:numeric('layoutFrameGap',16,240)}}
  async function preview(){try{groups();const source=JSON.stringify(blocks),plan=makePlan(settings());pending={...plan,source,kind};
      $('#layoutPreviewSummary').textContent=plan.summary+' 当前画布尚未更改。';const clone=canvas.cloneNode(true);clone.removeAttribute('id');clone.style.transform='none';clone.querySelectorAll('.resize').forEach(el=>el.remove());clone.querySelectorAll('.selected,.layout-group-selected').forEach(el=>el.classList.remove('selected','layout-group-selected'));
      for(const b of plan.blocks){const el=clone.querySelector('[data-id="'+CSS.escape(b.id)+'"]');if(el)Object.assign(el.style,{left:b.x+'px',top:b.y+'px',width:b.w+'px',height:b.h+'px'})}
      clone.style.height=window.getRecruitCanvasHeight(plan.blocks)+'px';const viewport=dialog.querySelector('.layout-preview-scroll');viewport.replaceChildren();const stage=document.createElement('div');stage.append(clone);viewport.append(stage);dialog.showModal();
      const scale=Math.min(1,(viewport.clientWidth-24)/canvas.offsetWidth);clone.style.transformOrigin='top left';clone.style.transform='scale('+scale+')';stage.style.height=clone.offsetHeight*scale+'px';stage.style.width=canvas.offsetWidth*scale+'px';stage.style.margin='0 auto';
      viewport.scrollTop=Math.max(0,(plan.blocks.find(b=>b.type==='brand'&&!b.hidden)?.y||0)*scale-16);
      await Promise.all(plan.blocks.filter(b=>b.type==='brand'&&b.frameSkin).map(b=>window.refreshRecruitFrameSkin(b,clone.querySelector('[data-id="'+CSS.escape(b.id)+'"]'))));
    }catch(e){pending=null;$('#layoutStatus').textContent='无法预览：'+e.message;toast('排版预览失败：'+e.message)}}
  $('#layoutPreview').addEventListener('click',preview);$('#layoutCancel').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>{if(!dialog.open)pending=null});
  $('#layoutApply').addEventListener('click',()=>{if(!pending)return;if(kind!==pending.kind||JSON.stringify(blocks)!==pending.source){dialog.close();toast('画布已变化，请重新预览后应用');return}saveHistory();blocks=pending.blocks;const summary=pending.summary;dialog.close();renderCanvas();saveTemplate();$('#layoutStatus').textContent='已应用：'+summary;toast('排版已应用，可撤销；切换单项微调可独立编辑')});
  $('#layoutUndo').addEventListener('click',()=>$('#undo').click());
  // Import replaces only data layers. Geometry and uploaded artwork belong to the user.
  window.planRecruitJobImport=function(generated,previous,{expandFrames=false}={}){
    const old=JSON.parse(JSON.stringify(previous)),oldGroups=groups(old),oldById=new Map(old.map(b=>[b.id,b]));
    const data=b=>b.type==='category'||b.type==='job';
    const next=old.filter(b=>!data(b));
    const generatedGroups=groups(generated);
    let newFrameY=Math.max(390,generated.find(b=>b.type==='brand')?.y||0,...old.filter(b=>b.type==='brand').map(b=>b.y+b.h+36));
    for(const b of generated.filter(b=>!data(b))){
      if(oldById.has(b.id))continue;
      if(old.length&&b.type!=='brand'&&!(b.type==='logo'&&b.layoutFrame&&!oldById.has(b.layoutFrame)))continue;
      const copy={...b};if(b.type==='brand'&&old.length){copy.y=newFrameY;newFrameY=copy.y+copy.h+36}
      if(b.type==='logo'&&b.layoutFrame){const frame=next.find(f=>f.id===b.layoutFrame),original=generated.find(f=>f.id===b.layoutFrame);if(frame&&original){copy.x+=frame.x-original.x;copy.y+=frame.y-original.y}}
      next.push(copy);
    }
    for(const g of generatedGroups){
      const previousGroup=oldGroups.find(o=>o.id===g.id),oldJobs=previousGroup?.members.filter(b=>b.type==='job')||[];
      const pool=oldJobs.slice();
      for(const b of g.members){
        const match=b.type==='category'?previousGroup?.cat:pool.find(o=>o.text===b.text);
        if(match&&b.type==='job')pool.splice(pool.indexOf(match),1);
        next.push({...b,...match,id:b.id,text:b.text,name:b.name,urgent:b.urgent,layoutFrame:g.frame.id,layoutGroup:g.id});
      }
    }
    const gs=groups(next),signature=g=>JSON.stringify(g.members.filter(b=>b.type==='job').map(b=>[b.text,!!b.urgent]));
    // Reject locked content changes atomically instead of silently losing a locked group.
    for(const g of oldGroups){if(!isLocked(g))continue;const updated=gs.find(n=>n.id===g.id);if(!updated||signature(g)!==signature(updated))throw Error('“'+g.cat.text+'”已锁定且岗位有变化，请先解锁后再导入');if(updated)for(const member of updated.members){const original=g.members.find(b=>b.type===member.type&&b.text===member.text);if(original)Object.assign(member,original)}}
    for(const frame of next.filter(b=>b.type==='brand')){
      const cats=gs.filter(g=>g.frame===frame);if(!cats.length)continue;
      const policy=textSystem(next);if(policy&&!frame.locked){frame.categoryTitleGap=policy.titleGap;frame.categoryGroupGap=policy.groupGap}
      const existing=oldById.has(frame.id),logos=next.filter(b=>!b.hidden&&(b.layoutFrame===frame.id&&(b.type==='logo'||b.assetKey&&b.type==='asset')||b.type==='logo'&&b.x>=frame.x&&b.x<frame.x+frame.w&&b.y>=frame.y&&b.y<frame.y+frame.h));
      const start=Math.max(frame.y+(frame.logoSpace||100),...logos.map(b=>b.y+b.h+16));
      const initial=cats.flatMap(g=>g.members).map(b=>({...b}));
      let bottom=start,fit=false;
      for(const compact of [0,1,2]){
        for(const g of cats)for(const b of g.members)Object.assign(b,initial.find(o=>o.id===b.id));
        let cursor=start;
        for(const g of cats){
          if(isLocked(g)){const bb=bounds(g.members);if(cursor>bb.y+.5)throw Error('“'+g.cat.text+'”已锁定，导入排版与它重叠；请解锁后再导入');cursor=bb.bottom+20;continue}
          if(!window.RecruitStudio?.inheritLayoutTextStyles?.(g,oldGroups))applyTextSystem(g,textSystem(next));
          if(!oldById.has(g.id)){g.cat.w=frame.categoryTitleWidth?Math.min(frame.categoryTitleWidth,frame.w-96):frame.w-64;g.cat.x=frame.x+(frame.w-g.cat.w)/2}
          const area=categoryArea(g.cat,frame),options=g.cat.layoutOptions||{},jobs=g.members.filter(b=>b.type==='job'),safe=area.width;
          if(safe<90)throw Error(frame.name+' 太窄，请先加宽招聘框');
          const columnGap=options.columnGap??20,mode=options.columns||'smart';
          const {columns,width,rows,overhead}=jobGeometry(jobs,mode,safe,columnGap,options.width);
          if(rows.some(row=>row.some(item=>item.w-overhead<24)))throw Error(frame.name+' 的岗位列太窄，请加宽框或改为单列');
          g.cat.y=cursor;g.cat.align='center';g.cat.layoutResolvedColumns=columns;
          cursor+=g.cat.h+(frame.categoryTitleGap??Math.max(4,8-compact*2));
          const system=textSystem(next),gap=system?.rowGap??Math.max(0,(options.rowGap??6)-compact*3),rowMin=system?34:34-compact*5;
          for(const row of rows){const height=Math.ceil(Math.max(rowMin,...row.map(({job:b,w})=>Math.max((b.highlightSize||0)+12,lineCount(b,w-overhead)*(b.fontSize||13)*1.55+8))));
            row.forEach(({job:b,x,w})=>{b.x=area.center-width/2+x;b.y=cursor;b.w=w;b.h=height;b.align='left'});cursor+=height+gap}
          if(jobs.length)cursor-=gap;cursor+=frame.categoryGroupGap??Math.max(8,20-compact*6);
        }
        bottom=cursor+20;if(!existing||bottom<=frame.y+frame.h+.5){fit=true;break}
      }
      if(!fit&&!expandFrames)throw Error(frame.name+' 空间不足，至少再加高 '+Math.ceil(bottom-frame.y-frame.h)+' px，或调整大类列数后重试；原画布和 Logo 未更改');
      if(!fit&&expandFrames){if(frame.locked)throw Error(frame.name+' 已锁定，无法自动扩框，请先解锁');frame.h=Math.ceil(bottom-frame.y)}
      if(!existing)frame.h=Math.max(frame.h,bottom-frame.y);
    }
    if(expandFrames&&window.RecruitStudio?.planLinkedFrames){const linked=window.RecruitStudio.planLinkedFrames(next,null,null,old);next.splice(0,next.length,...linked)}
    const created=next.filter(b=>b.type==='brand'&&!oldById.has(b.id)).sort((a,b)=>a.y-b.y);
    let cursor=Math.max(0,...next.filter(b=>b.type==='brand'&&oldById.has(b.id)).map(b=>b.y+b.h+36));
    for(const frame of created){const dy=Math.max(0,cursor-frame.y);if(dy){frame.y+=dy;for(const b of next)if(b.layoutFrame===frame.id)b.y+=dy}cursor=frame.y+frame.h+36}
    if(created.length)for(const b of next.filter(b=>b.type==='qr'&&b.y>=created[0].y&&b.y<cursor)){const parts=next.filter(p=>p.qrOwner===b.id);if(b.locked||parts.some(p=>p.locked))throw Error('新增招聘框与锁定二维码组件重叠，请先移动或解锁');const dy=cursor-b.y;b.y=cursor;for(const part of parts)part.y+=dy}
    return window.planRecruitBrandOrder?window.planRecruitBrandOrder(next).blocks:next;
  };
  window.planRecruitBrandOrder=function(list=blocks){
    const next=JSON.parse(JSON.stringify(list)),gs=groups(next),frames=next.filter(b=>b.type==='brand'&&!b.hidden);
    const brand=f=>recruitBrandKey(f.brand||f.group||(f.id.startsWith('brand-')?f.id.slice(6):'')||next.find(b=>b.type==='logo'&&b.layoutFrame===f.id&&b.brandLogo)?.brandLogo);
    const xd=frames.find(f=>brand(f)==='XD'),tap=frames.find(f=>brand(f)==='子品牌');if(!xd||!tap||xd.y<=tap.y)return {blocks:next,changed:false};
    const members=frame=>next.filter(b=>{const role=b.type==='logo'&&b.brandLogo?recruitBrandKey(b.brandLogo):b.type==='asset'&&['xd','taptap'].includes(b.assetKey)?b.assetKey==='xd'?'XD':'子品牌':null;if(['XD','子品牌'].includes(role)){if(role!==brand(frame))return false;b.layoutFrame=frame.id;return true}return b===frame||b.layoutFrame===frame.id||gs.some(g=>g.frame===frame&&g.members.includes(b))});
    const top=members(tap),bottom=members(xd);if([...top,...bottom].some(b=>b.locked||b.layoutLocked))throw Error('品牌框或组已锁定，请先解锁，再调整品牌顺序');
    const y=tap.y,gap=Math.max(0,xd.y-tap.y-tap.h),xdY=xd.y,tapY=tap.y,xdHeight=xd.h;
    for(const b of bottom)b.y+=y-xdY;for(const b of top)b.y+=y+xdHeight+gap-tapY;
    xd.name='主品牌 招聘框';tap.name='子品牌 招聘框';return {blocks:next,changed:true};
  };
  window.recruitLayout={groups,makePlan,preview};
  renderCanvas();
})();

// Nine-slice skins: use a shared pixel scale for all frames, only extend quiet border sections.
(()=>{
  const sources=new Map(),rasters=new Map();
  function quietBand(pixels,w,h,axis){
    const length=axis==='x'?w:h,span=axis==='x'?h:w,scores=new Float64Array(length);
    function at(a,b){return (axis==='x'?b*w+a:a*w+b)*4}
    for(let a=1;a<length;a++){let delta=0;for(let b=0;b<span;b++){const i=at(a,b),j=at(a-1,b),alpha=pixels[i+3]/255,prev=pixels[j+3]/255;
      for(let k=0;k<3;k++)delta+=Math.abs(pixels[i+k]*alpha-pixels[j+k]*prev);delta+=Math.abs(pixels[i+3]-pixels[j+3])}
      scores[a]=delta/(span*4);
    }
    const start=Math.ceil(length*.15),end=Math.floor(length*.85),sorted=Array.from(scores.slice(start,end)).sort((a,b)=>a-b);
    const threshold=sorted[Math.floor(sorted.length*.22)]+1.2;let best=[start,start],run=start;
    for(let a=start;a<=end;a++){if(a<end&&scores[a]<=threshold)continue;
      if(a-run>best[1]-best[0])best=[run,a];run=a+1;
    }
    if(best[1]-best[0]<Math.max(3,length*.04)){
      const band=Math.max(3,Math.round(length*.06));let bestScore=Infinity;
      for(let a=start;a+band<=end;a++){let score=0;for(let b=a;b<a+band;b++)score+=scores[b];if(score<bestScore){bestScore=score;best=[a,a+band]}}
    }
    // Leave two source pixels beside discontinuities, keeping anti-aliased decoration in the caps.
    return [Math.min(best[1]-1,best[0]+1)/length,Math.max(best[0]+2,best[1]-1)/length];
  }
  async function sourceInfo(src){
    if(sources.has(src))return sources.get(src);
    const promise=(async()=>{const image=new Image();image.src=src;await image.decode();
      const c=document.createElement('canvas');c.width=Math.min(256,image.naturalWidth);c.height=Math.min(512,Math.max(32,Math.round(c.width*image.naturalHeight/image.naturalWidth)));
      const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(image,0,0,c.width,c.height);const pixels=x.getImageData(0,0,c.width,c.height).data;
      return {image,x:quietBand(pixels,c.width,c.height,'x'),y:quietBand(pixels,c.width,c.height,'y')};
    })();sources.set(src,promise);if(sources.size>4)sources.delete(sources.keys().next().value);
    try{return await promise}catch(e){sources.delete(src);throw e}
  }
  async function raster(src,w,h,baseWidth){
    const info=await sourceInfo(src),image=info.image,iw=image.naturalWidth,ih=image.naturalHeight;
    const key=[w,h,baseWidth].join(':');let group=rasters.get(src);if(group?.has(key))return group.get(key);
    const scale=baseWidth/iw,sx=[0,Math.round(info.x[0]*iw),Math.round(info.x[1]*iw),iw],sy=[0,Math.round(info.y[0]*ih),Math.round(info.y[1]*ih),ih];
    const left=sx[1]*scale,right=(iw-sx[2])*scale,top=sy[1]*scale,bottom=(ih-sy[2])*scale;
    const shrink=Math.min(1,(w-1)/(left+right),(h-1)/(top+bottom));
    const dx=[0,left*shrink,w-right*shrink,w],dy=[0,top*shrink,h-bottom*shrink,h];
    const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*2));c.height=Math.max(1,Math.round(h*2));
    if(c.width*c.height>40000000)throw Error('招聘框尺寸过大，请缩小后再导出');
    const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    // Round shared boundaries once, so adjacent slices cannot leave transparent hairline seams.
    const xx=dx.map(v=>Math.round(v*2)),yy=dy.map(v=>Math.round(v*2));
    for(let y=0;y<3;y++)for(let x=0;x<3;x++)if(xx[x+1]>xx[x]&&yy[y+1]>yy[y])ctx.drawImage(image,sx[x],sy[y],sx[x+1]-sx[x],sy[y+1]-sy[y],xx[x],yy[y],xx[x+1]-xx[x],yy[y+1]-yy[y]);
    const result={png:c.toDataURL('image/png'),scale:shrink,minimum:[Math.ceil(left+right+1),Math.ceil(top+bottom+1)],cuts:{x:info.x,y:info.y}};
    if(!group){group=new Map();rasters.set(src,group)}group.set(key,result);while(group.size>6)group.delete(group.keys().next().value);
    if(rasters.size>4)rasters.delete(rasters.keys().next().value);return result;
  }
  let serial=0;
  window.refreshRecruitFrameSkin=async function(b,element){
    const el=element||document.querySelector('#canvas [data-id="'+CSS.escape(b.id)+'"]'),img=el?.querySelector('.frame-skin');if(!img||!b.frameSkin)return;
    if(b.showFrameOriginal){img.style.visibility='';img.src=b.frameSkin;return}
    const token=String(++serial);img.dataset.sliceRequest=token;const src=b.frameSkin,w=b.w,h=b.h;
    try{const result=await raster(src,w,h,b.frameBaseWidth||490);
      if(!img.isConnected||img.dataset.sliceRequest!==token||b.frameSkin!==src||b.w!==w||b.h!==h)return;
      img.src=result.png;img.style.visibility='';img.dataset.frameSizing='nine-slice';
      img.dataset.fixedScale=String(result.scale);img.dataset.minimumSize=result.minimum.join(' × ');
      if(selectedId===b.id){const note=document.querySelector('#frameResolution');if(note)note.textContent='保形延展：线宽与装饰按统一基准保持大小；仅延长平直边线。'+(result.scale<.999?'当前框过小，装饰已适度缩小以免重叠；建议不小于 '+result.minimum.join(' × ')+' px。':'')}
    }catch(e){img.style.visibility='';throw e}
  };
  window.ensureRecruitFrameSkins=()=>Promise.all(blocks.filter(b=>b.type==='brand'&&b.frameSkin&&!b.hidden).map(b=>window.refreshRecruitFrameSkin(b)));
  const base=renderCanvas;renderCanvas=function(){base();window.ensureRecruitFrameSkins().catch(e=>toast('招聘框保形处理失败：'+e.message+'，原图已保留。'))};
  const hint=document.querySelector('.frame-tools .hint');if(hint)hint.textContent='宽、高可分别调整；线条和装饰保持大小，只延伸平直边线。框过小时会适度缩小装饰以免重叠。';
  renderCanvas();
})();

// Blend the visible header edge, rather than the uncropped source image, into the body.
(()=>{
  const style=document.createElement('style');
  style.textContent='.canvas.header-transition-ready .hero-block:after{display:none!important}.header-edge-extension{position:absolute;pointer-events:none;z-index:0;display:block}.header-bottom-blend{position:absolute;pointer-events:none;z-index:1;display:block}';
  document.head.appendChild(style);
  let cache=null,pending=null,revision=0;
  function signature(b){return [b.id,b.x,b.y,b.w,b.h,b.bgScale??100,b.bgPosX??50,b.bgPosY??0,b.transitionHeight??120,b.posterLook?.bodyColor||''].join(':')}
  async function build(b,src,key){
    const image=new Image();image.src=src;await image.decode();
    return raster(b,image,src,key);
  }
  function raster(b,image,src,key){
    const w=Math.max(1,Math.round(b.w)),h=Math.max(1,Math.round(b.h));
    const drawnW=b.w*(b.bgScale||100)/100,drawnH=image.naturalHeight*drawnW/image.naturalWidth;
    const dx=(b.w-drawnW)*(b.bgPosX??50)/100,dy=(b.h-drawnH)*(b.bgPosY??0)/100;
    const edge=Math.max(1,Math.min(h,Math.floor(dy+drawnH)));
    const sample=document.createElement('canvas');sample.width=w;sample.height=1;
    const ctx=sample.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,dx,dy-(edge-1),drawnW,drawnH);
    const row=ctx.getImageData(0,0,w,1).data,average=[0,0,0];let count=0;
    for(let x=0;x<w;x++)if(row[x*4+3]>0){for(let j=0;j<3;j++)average[j]+=row[x*4+j];count++}
    if(!count)return null;for(let j=0;j<3;j++)average[j]=Math.round(average[j]/count);
    if(/^#[0-9a-f]{6}$/i.test(b.posterLook?.bodyColor||'')){const hex=b.posterLook.bodyColor;for(let j=0;j<3;j++)average[j]=parseInt(hex.slice(1+j*2,3+j*2),16)}
    // Prefix sums progressively soften lateral detail without stretching the characters.
    const sums=Array.from({length:3},()=>new Float64Array(w+1));
    for(let x=0;x<w;x++)for(let j=0;j<3;j++)sums[j][x+1]=sums[j][x]+(row[x*4+3]?row[x*4+j]:average[j]);
    const height=Math.max(30,Math.min(240,b.transitionHeight??120));
    const c=document.createElement('canvas');c.width=w;c.height=height;const cx=c.getContext('2d'),data=cx.createImageData(w,height);
    // Most of the fade belongs INSIDE the visible header. A frame beginning just
    // below it may obscure the extension, but can no longer obscure the transition.
    const overlap=Math.max(1,Math.min(edge,Math.round(Math.min(height*.8,h*.32,112))));
    const inside=document.createElement('canvas');inside.width=w;inside.height=overlap;
    const ix=inside.getContext('2d',{willReadFrequently:true});ix.drawImage(image,dx,dy-edge+overlap,drawnW,drawnH);
    const pixels=ix.getImageData(0,0,w,overlap),lastBlend=.9;
    for(let y=0;y<overlap;y++){
      const t=overlap===1?1:y/(overlap-1),blend=lastBlend*t*t*(3-2*t),radius=Math.floor(t*t*w*.22);
      const line=Array.from({length:3},()=>new Float64Array(w+1));
      for(let x=0;x<w;x++)for(let j=0;j<3;j++)line[j][x+1]=line[j][x]+(pixels.data[(y*w+x)*4+3]?pixels.data[(y*w+x)*4+j]:average[j]);
      for(let x=0;x<w;x++){const l=Math.max(0,x-radius),r=Math.min(w,x+radius+1),i=(y*w+x)*4;
        for(let j=0;j<3;j++)pixels.data[i+j]=Math.round((line[j][r]-line[j][l])/(r-l)*(1-blend)+average[j]*blend);
        pixels.data[i+3]=255;
      }
    }
    ix.putImageData(pixels,0,0);
    for(let y=0;y<height;y++){const t=y/(height-1),blend=lastBlend+(1-lastBlend)*t*t*(3-2*t),radius=Math.floor(w*.22);
      for(let x=0;x<w;x++){const left=Math.max(0,x-radius),right=Math.min(w,x+radius+1),i=(y*w+x)*4;
        for(let j=0;j<3;j++)data.data[i+j]=Math.round((sums[j][right]-sums[j][left])/(right-left)*(1-blend)+average[j]*blend);
        data.data[i+3]=255;
      }
    }
    cx.putImageData(data,0,0);return {src,key,png:c.toDataURL('image/png'),inside:inside.toDataURL('image/png'),insideCanvas:inside,extensionCanvas:c,overlap,solid:'rgb('+average.join(',')+')',left:b.x,top:b.y+edge,width:b.w,height,heroId:b.id,insideTop:edge-overlap};
  }
  window.paintRecruitHeaderTransitionPreview=function(ctx,image,b){const result=raster(b,image,'','');if(result){ctx.drawImage(result.insideCanvas,0,result.insideTop);ctx.drawImage(result.extensionCanvas,0,result.top-b.y)}};
  function install(result){if(!result)return;const canvas=document.querySelector('#canvas');canvas.querySelector('.header-edge-extension')?.remove();
    const img=document.createElement('img');img.className='header-edge-extension';img.alt='头图底边柔和延展';img.src=result.png;
    Object.assign(img.style,{left:result.left+'px',top:result.top+'px',width:result.width+'px',height:result.height+'px'});
    const hero=canvas.querySelector('[data-id="'+CSS.escape(result.heroId)+'"]');
    hero?.querySelector('.header-bottom-blend')?.remove();
    if(hero){const blend=document.createElement('img');blend.className='header-bottom-blend';blend.alt='头图底部柔和过渡';blend.src=result.inside;Object.assign(blend.style,{left:'0px',top:result.insideTop+'px',width:result.width+'px',height:result.overlap+'px'});hero.append(blend)}
    canvas.prepend(img);canvas.classList.add('header-transition-ready');document.documentElement.style.setProperty('--header-solid',result.solid);canvas.style.backgroundColor=result.solid;
  }
  window.ensureRecruitHeaderTransition=async function(){
    const turn=++revision,canvas=document.querySelector('#canvas');
    const b=kind==='long'?blocks.find(x=>x.type==='hero'&&!x.hidden):null;
    // Use exactly the same source precedence as the hero renderer. Uploads and
    // replacements do not necessarily carry the historical backgroundApplied flag.
    const src=b&&(b.assetSrc||aiVisual||assets.poster);
    if(!src||b.jobHeroOnly){canvas.querySelectorAll('.header-edge-extension,.header-bottom-blend').forEach(el=>el.remove());canvas.classList.remove('header-transition-ready');return}
    const key=signature(b);
    if(cache?.src===src&&cache.key===key){install(cache);return}
    if(!pending||pending.src!==src||pending.key!==key)pending={src,key,promise:build({...b},src,key)};
    const request=pending;
    try{const result=await request.promise;if(turn!==revision)return;cache=result;install(result)}
    finally{if(pending===request)pending=null}
  };
  const checked=new Set(),inFlight=new Set();
  async function repairExistingFrames(){
    for(const b of blocks.filter(x=>x.type==='brand'&&x.frameSkin&&!x.showFrameOriginal)){
      const before=b.frameSkin;if(checked.has(before)||inFlight.has(before))continue;inFlight.add(before);
      try{const result=await window.clearRecruitFrameInterior(before);checked.add(before);if(!result.changed)continue;
        const targets=blocks.filter(x=>x.type==='brand'&&x.frameSkin===before&&!x.showFrameOriginal);if(!targets.length)continue;
        const original=b.frameOriginal||before;
        await window.saveRecruitLibrary('frame',before,'招聘框 · 自动清理前',true,{originalSrc:original});
        await window.saveRecruitLibrary('frame',result.src,'招聘框 · 灰白底纹已清理',true,{originalSrc:original});
        const current=targets.filter(target=>blocks.includes(target)&&target.frameSkin===before&&!target.showFrameOriginal);if(!current.length)continue;
        saveHistory();for(const target of current){target.frameOriginal=original;target.frameSkin=result.src;target.frameProcessed=result.src}
        checked.add(result.src);if(window.__recruitAiParts?.frame===before){window.__recruitAiParts.frame=result.src;const preview=document.querySelector('[data-v2-card="frame"] [data-v2-preview]');if(preview)preview.src=result.src}
        renderCanvas();toast('已清理框内外灰白底纹，旧版本保留在素材库');
      }catch(e){checked.add(before);toast('招聘框自动清理未完成：'+e.message+'。原图已保留，可用精修工具重试。')}finally{inFlight.delete(before)}
    }
  }
  const baseRender=renderCanvas;renderCanvas=function(){baseRender();window.ensureRecruitHeaderTransition().catch(e=>console.warn('Header transition:',e));repairExistingFrames()};
  renderCanvas();
})();

// Non-destructive local matte repair. Transparent pixels elsewhere do not skip cleanup.
(() => {
  const tools=document.querySelector('.frame-tools');if(!tools)return;
  const clearInside=document.createElement('button');clearInside.type='button';clearInside.className='outline-btn';clearInside.id='clearFrameInterior';clearInside.textContent='清理框内外灰白底纹';tools.append(clearInside);
  clearInside.addEventListener('click',async()=>{
    const b=blocks.find(x=>x.id===selectedId);if(b?.type!=='brand'||!b.frameSkin)return toast('请先选择有皮肤的招聘框');
    const before=b.frameSkin;clearInside.disabled=true;
    try{
      const repair=await window.clearRecruitFrameInterior(before);
      if(!repair.changed){toast('未识别出可安全清理的灰白底纹，可用精修抠底局部清理');return}
      const source=b.frameOriginal||before;
      await window.saveRecruitLibrary('frame',before,'招聘框 · 内部修复前',true,{originalSrc:source});
      await window.saveRecruitLibrary('frame',repair.src,'招聘框 · 内部已透明',true,{originalSrc:source});
      if(!blocks.includes(b)||b.frameSkin!==before)throw Error('招聘框已变化，请重新选择后修复');
      saveHistory();b.frameOriginal=source;b.frameProcessed=repair.src;b.frameSkin=repair.src;b.showFrameOriginal=false;
      window.__recruitAiParts.frame=repair.src;window.__recruitAiParts.frameOriginal=source;
      const preview=document.querySelector('[data-v2-card="frame"] [data-v2-preview]');if(preview){preview.src=repair.src;preview.hidden=false}
      renderCanvas();toast('框内棋盘格已清理，已另存新版本');
    }catch(e){toast('内部修复失败：'+e.message)}finally{clearInside.disabled=false}
  });
  const launch=document.createElement('button');launch.type='button';launch.className='outline-btn';launch.textContent='精修抠底 · 去除残留';launch.id='retouchFrame';tools.append(launch);
  const dialog=document.createElement('dialog');dialog.id='frameRetouch';
  dialog.innerHTML='<header><h2>精修招聘框</h2><button type="button" data-rt="cancel">取消</button></header><p>先放大查看。框内的灰白棋盘格可以自动清理；紧贴光效的残留可局部擦除。确认前不改变画布。</p><div class="rt-controls"><button type="button" data-rt="interior">清理框内棋盘格</button><label>工具<select id="rtMode"><option value="fill">点选相连底色</option><option value="erase">局部橡皮擦</option></select></label><label>颜色容差 <input id="rtTolerance" type="range" min="0" max="100" value="18"><output id="rtToleranceValue">18</output></label><label>擦除直径（原图 px）<input id="rtBrush" type="number" min="1" max="120" value="8"></label><label>放大<select id="rtZoom"><option value="fit">适应窗口</option><option value="1">100%</option><option value="2">200%</option><option value="4">400%</option></select></label><label>检查底色<select id="rtBackdrop"><option value="#0d1037">深蓝</option><option value="#ffffff">白色</option><option value="#444444">灰色</option></select></label><button type="button" data-rt="undo">撤销一步</button><button type="button" data-rt="reset">还原本次修改</button></div><div class="rt-viewport"><canvas id="rtCanvas"></canvas></div><p id="rtStatus" role="status">请选择残留底色，而不是发光框线。</p><footer><span>当前仍为浏览器素材库，尚未连接云端。</span><button type="button" data-rt="save">保存新版本并应用到当前框</button></footer>';
  document.body.append(dialog);
  const style=document.createElement('style');style.textContent='#frameRetouch{width:min(1100px,95vw);max-height:94dvh;padding:18px;border:1px solid #ccd1dc;border-radius:12px;color:#1d2532;background:#fff}#frameRetouch::backdrop{background:#0008}#frameRetouch header,#frameRetouch footer{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}#frameRetouch h2{margin:0;font-size:18px}#frameRetouch p,#frameRetouch footer span{font-size:12px;color:#647080}#frameRetouch button,#frameRetouch select,#frameRetouch input{font:inherit;padding:5px;border:1px solid #cbd1dc;border-radius:5px}#frameRetouch button{cursor:pointer;background:#f2f5f9}#frameRetouch button:disabled{opacity:.4;cursor:not-allowed}.rt-controls{display:flex;gap:12px;align-items:end;flex-wrap:wrap;margin:12px 0}.rt-controls label{display:grid;gap:3px;font-size:12px}.rt-controls input[type=number]{width:90px}.rt-viewport{height:55dvh;overflow:auto;background:#0d1037;border:1px solid #ccd1dc}#rtCanvas{display:block;max-width:none;touch-action:none;cursor:crosshair}#frameRetouch [data-rt=save]{background:#244c91;color:#fff;border-color:#244c91}';document.head.append(style);
  const c=dialog.querySelector('canvas'),ctx=c.getContext('2d',{willReadFrequently:true});
  const status=dialog.querySelector('#rtStatus'),viewport=dialog.querySelector('.rt-viewport');
  let target=null,targetKind='frame',openedSrc='',original=null,undo=[],drawing=false,last=null,dirty=false,saving=false,previewTarget=null;
  function controls(){dialog.querySelector('[data-rt=undo]').disabled=!undo.length||saving;dialog.querySelector('[data-rt=save]').disabled=!dirty||saving}
  function snapshot(){undo.push(ctx.getImageData(0,0,c.width,c.height));const max=Math.max(1,Math.min(8,Math.floor(64*1024*1024/(c.width*c.height*4))));while(undo.length>max)undo.shift();dirty=true;controls()}
  function scale(){const z=dialog.querySelector('#rtZoom').value;const n=z==='fit'?Math.min(1,(viewport.clientWidth-2)/c.width):Number(z);c.style.width=c.width*n+'px';c.style.height=c.height*n+'px';c.style.imageRendering=n>1?'pixelated':'auto'}
  function point(e){const r=c.getBoundingClientRect();return {x:Math.max(0,Math.min(c.width-1,(e.clientX-r.left)*c.width/r.width)),y:Math.max(0,Math.min(c.height-1,(e.clientY-r.top)*c.height/r.height))}}
  function removeRegion(p){
    const im=ctx.getImageData(0,0,c.width,c.height),d=im.data,w=c.width,h=c.height;
    const seed=Math.floor(p.y)*w+Math.floor(p.x),base=seed*4;
    if(d[base+3]===0){status.textContent='这里已经透明。请点仍有颜色的残留，或切换橡皮擦。';return}
    const rgb=[d[base],d[base+1],d[base+2]],t=Number(dialog.querySelector('#rtTolerance').value);
    const seen=new Uint8Array(w*h),queue=new Int32Array(w*h);let end=0;
    const add=k=>{if(k<0||k>=w*h||seen[k])return;seen[k]=1;const i=k*4;if(!d[i+3]||Math.max(...rgb.map((v,j)=>Math.abs(d[i+j]-v)))>t)return;queue[end++]=k};
    add(seed);
    for(let n=0;n<end;n++){const k=queue[n],x=k%w;if(x>0)add(k-1);if(x<w-1)add(k+1);add(k-w);add(k+w)}
    if(!end)return;snapshot();for(let n=0;n<end;n++)d[queue[n]*4+3]=0;
    ctx.putImageData(im,0,0);status.textContent='已清理 '+end+' 个相连像素。若误伤框线，请撤销并降低容差。';
  }
  function erase(p){const size=Math.max(1,Math.min(120,Number(dialog.querySelector('#rtBrush').value)||8));ctx.save();ctx.globalCompositeOperation='destination-out';ctx.lineWidth=size;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(last?.x??p.x,last?.y??p.y);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.beginPath();ctx.arc(p.x,p.y,size/2,0,Math.PI*2);ctx.fill();ctx.restore();last=p}
  c.addEventListener('pointerdown',e=>{if(saving||e.button!==0)return;e.preventDefault();const p=point(e);if(dialog.querySelector('#rtMode').value==='fill'){removeRegion(p);return}snapshot();drawing=true;last=null;c.setPointerCapture(e.pointerId);erase(p)});
  c.addEventListener('pointermove',e=>{if(drawing)erase(point(e))});
  function finish(){if(drawing)status.textContent='已局部擦除，可撤销；保存前请检查框线是否完整。';drawing=false;last=null}
  c.addEventListener('pointerup',finish);c.addEventListener('pointercancel',finish);
  dialog.querySelector('#rtZoom').addEventListener('change',scale);
  dialog.querySelector('#rtTolerance').addEventListener('input',e=>dialog.querySelector('#rtToleranceValue').textContent=e.target.value);
  dialog.querySelector('#rtBackdrop').addEventListener('change',e=>viewport.style.background=e.target.value);
  dialog.addEventListener('cancel',e=>{if(saving){e.preventDefault();return}if(dirty&&!confirm('放弃本次精修？原素材不会改变。'))e.preventDefault()});
  // Product-facing repair can edit an unapplied material. Saving this mode
  // creates a checked library derivative, never applies to a poster implicitly.
  window.openRecruitMaterialRetouch=async function(options){
    const {kind,src}=options||{};if(!['frame','title','category','highlight','qrframe','qrdecor'].includes(kind)||!src)throw Error('请先选择需要修复的素材');
    if(dialog.open||saving)throw Error('请先完成或关闭当前精修窗口');
    const img=new Image();img.src=src;await img.decode();if(!img.naturalWidth||img.naturalWidth*img.naturalHeight>20000000)throw Error('图片过大，请先使用较小版本');
    previewTarget={...options};target=null;targetKind=kind;openedSrc=src;c.width=img.naturalWidth;c.height=img.naturalHeight;ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(img,0,0);original=ctx.getImageData(0,0,c.width,c.height);undo=[];dirty=false;saving=false;controls();
    dialog.querySelector('h2').textContent='局部精修透明背景';dialog.querySelector('header').nextElementSibling.textContent='点选相连底色，或用橡皮擦清除残留。可以撤销；只有检查通过才保存为已完成，不会自动应用或调用 AI。';
    dialog.querySelector('[data-rt=save]').textContent='保存并检查透明';status.textContent='仅编辑已有素材，当前画布不会变化。';dialog.showModal();scale();return true;
  };
  for(const kind of ['category','highlight','qrframe','qrdecor']){const card=document.querySelector('[data-v2-card="'+kind+'"]'),button=document.createElement('button');button.type='button';button.textContent='精修抠底';button.dataset.smallRetouch=kind;card.querySelector('.ai-part-actions').append(button);button.addEventListener('click',async()=>{
    const src=window.__recruitAiParts?.[kind];if(!src)return toast('请先从素材库选择已有素材，或生成一张素材');button.disabled=true;
    try{const img=new Image();img.src=src;await img.decode();if(img.naturalWidth*img.naturalHeight>20000000)throw Error('图片过大，请先使用较小版本');target=null;targetKind=kind;openedSrc=src;c.width=img.naturalWidth;c.height=img.naturalHeight;ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(img,0,0);original=ctx.getImageData(0,0,c.width,c.height);undo=[];dirty=false;saving=false;controls();
      previewTarget=null;dialog.querySelector('h2').textContent='精修'+({category:'大类分隔条',highlight:' Highlight 图标',qrframe:'二维码外框',qrdecor:'二维码小贴图'})[kind];
      dialog.querySelector('header').nextElementSibling.textContent='先放大查看素材。可点选相连底色或局部擦除残留；保存并检查通过后才会应用到画布。';
      dialog.querySelector('[data-rt=save]').textContent='保存新版本并应用';status.textContent='点选背景色清理相连区域；渐变或杂色底可调高容差，或用橡皮擦。确认前不改画布。';dialog.showModal();scale()}catch(e){toast('无法打开素材精修：'+e.message)}finally{button.disabled=false}
  })}
  launch.addEventListener('click',async()=>{
    const b=blocks.find(x=>x.id===selectedId);if(b?.type!=='brand'||!b.frameSkin)return toast('请先选择带图片皮肤的招聘框');
    launch.disabled=true;
    try{const img=new Image();img.src=b.frameSkin;await img.decode();if(img.naturalWidth*img.naturalHeight>20000000)throw Error('图片过大，请先使用较小版本');
      previewTarget=null;targetKind='frame';target=b;openedSrc=b.frameSkin;c.width=img.naturalWidth;c.height=img.naturalHeight;ctx.drawImage(img,0,0);original=ctx.getImageData(0,0,c.width,c.height);undo=[];dirty=false;saving=false;controls();dialog.querySelector('h2').textContent='精修招聘框';dialog.querySelector('[data-rt=save]').textContent='保存新版本并应用到当前框';status.textContent='原图尺寸 '+c.width+' × '+c.height+'。请选择残留底色，避免点击发光框线。';dialog.showModal();scale();
    }catch(e){toast('无法打开精修：'+e.message)}finally{launch.disabled=false}
  });
  dialog.addEventListener('click',async e=>{
    const action=e.target.dataset.rt;if(!action||saving)return;
    if(action==='cancel'){if(!dirty||confirm('放弃本次精修？原素材不会改变。'))dialog.close();return}
    if(action==='undo'){const im=undo.pop();if(im){ctx.putImageData(im,0,0);dirty=true}controls();return}
    if(action==='reset'){ctx.putImageData(original,0,0);undo=[];dirty=false;controls();status.textContent='已恢复打开精修时的图片。';return}
    if(action==='interior'){
      saving=true;controls();
      try{const repair=await window.clearRecruitFrameInterior(c.toDataURL('image/png'));
        if(repair.changed){const img=new Image();img.src=repair.src;await img.decode();snapshot();ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(img,0,0);status.textContent='已清理框内灰白棋盘格，请检查光效边缘后保存。'}
        else status.textContent='未识别出规则棋盘格，可调节容差点选底色或使用橡皮擦。';
      }catch(e){status.textContent='内部清理失败：'+e.message}finally{saving=false;controls()}return;
    }
    if(action!=='save'||!dirty)return;
    saving=true;controls();
    try{
      if(previewTarget){
        const request=previewTarget,edited=c.toDataURL('image/png'),result=await window.processRecruitMaterial(targetKind,edited,{...(request.metadata||{}),manualEdit:true,originalSrc:request.originalSrc||openedSrc});
        if(result.report.status!=='complete')throw Error(result.report.reason+'。精修版本已保留，请继续清理后再保存');
        dirty=false;dialog.close();await request.onSaved?.(result);toast('精修版已保存并通过检查，画布未修改');return;
      }
      if(targetKind!=='frame'){
        if(window.__recruitAiParts[targetKind]!==openedSrc)throw Error('当前素材已变化，请重新打开精修');
        const result=await window.prepareRecruitSmallAsset(c.toDataURL('image/png'),{clearInterior:targetKind==='qrframe'}),label=({category:'大类分隔条',highlight:'Highlight 图标',qrframe:'二维码外框',qrdecor:'二维码小贴图'})[targetKind];
        await window.saveRecruitLibrary(targetKind,openedSrc,label+' · 精修前',true);
        await window.saveRecruitLibrary(targetKind,result,label+' · 透明精修版',true,{originalSrc:openedSrc,manualEdit:true,...(targetKind==='category'?{categoryDesign:window.__recruitAiParts.categoryDesign||null}:{})});
        window.__recruitAiParts[targetKind]=result;const card=document.querySelector('[data-v2-card="'+targetKind+'"]');card.querySelector('[data-v2-preview]').src=result;card.querySelector('[data-v2-preview]').hidden=false;
        if(!await window.applyRecruitPart(targetKind))throw Error('精修版已存入素材库，但应用未完成；请切换有大类和岗位的招聘长图再应用');dirty=false;dialog.close();toast(label+'已保存为新版本并应用，原图保留');return;
      }
      if(!blocks.includes(target))throw Error('当前招聘框已被移除，请重新选择');
      const result=c.toDataURL('image/png'),source=target.frameOriginal||openedSrc;
      const report=await window.inspectRecruitTransparency(result,'frame');
      if(report.status!=='complete'){
        await window.saveRecruitLibrary('frame',result,'招聘框 · 待处理',true,{originalSrc:source,matting:report,needsMatting:true});
        throw Error('透明检查未通过：'+report.reason+'。当前画布未修改，精修版本已保留');
      }
      // Both versions must be saved before mutating the poster.
      await window.saveRecruitLibrary('frame',openedSrc,'招聘框 · 精修前',true,{originalSrc:source});
      await window.saveRecruitLibrary('frame',result,'招聘框 · 精修 '+new Date().toLocaleString(),true,{originalSrc:source,matting:report,needsMatting:false});
      saveHistory();target.frameOriginal=source;target.frameSkin=result;target.frameProcessed=result;target.showFrameOriginal=false;
      window.__recruitAiParts.frame=result;window.__recruitAiParts.frameOriginal=source;
      dirty=false;dialog.close();renderCanvas();toast('精修已保存为新版本，旧图保留在素材库');
    }catch(e){status.textContent='保存失败：'+e.message+'。画布未修改，请保留窗口并重试。'}finally{saving=false;controls()}
  });
})();

// Appearance is stored on the layout, alongside the editable blocks and undo history.
(()=>{
  const owner=()=>blocks.find(b=>b.type==='hero')||blocks.find(b=>b.id==='poster-look');
  window.getRecruitPosterLook=()=>owner()?.posterLook||{};
  function change(patch){saveHistory();let b=owner();if(!b){b={id:'poster-look',type:'config',hidden:true,x:0,y:0,w:0,h:0};blocks.push(b)}b.posterLook={...b.posterLook,...patch};if('categoryText' in patch)for(const item of blocks)if(item.type==='category')item.color=patch.categoryText;if('bodyColor' in patch&&!patch.bodyColor)document.documentElement.style.removeProperty('--header-solid');renderCanvas()}
  function hex(color,fallback='#6aaaba'){const x=document.createElement('canvas').getContext('2d');x.fillStyle=fallback;try{x.fillStyle=color}catch(e){}return /^#[0-9a-f]{6}$/i.test(x.fillStyle)?x.fillStyle:fallback}
  function contrast(color){const h=hex(color),v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(n=>n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4));return v[0]*.2126+v[1]*.7152+v[2]*.0722>.179?'#202b35':'#ffffff'}
  const panel=document.createElement('section');panel.className='card poster-look-panel';panel.id='posterLookPanel';
  panel.innerHTML='<div class="card-title"><h2>底色与大类样式</h2></div><p class="hint">即时调整，不调用 AI；不改变头图、岗位数据或招聘框尺寸。</p><label for="posterBodyColor">岗位区域底色</label><div class="look-color-row"><input id="posterBodyColor" type="color" aria-label="岗位区域底色"><button id="posterBodyAuto" type="button">跟随头图</button></div><div class="look-presets"><button type="button" data-body="#ffffff">纯白</button><button type="button" data-body="#fff9ee">奶油白</button><button type="button" data-body="#f4f8fb">浅雾蓝</button><button type="button" data-body="#fff3f6">浅粉</button><button type="button" data-body="#10152c">深蓝</button></div><label for="posterTransition">头图过渡长度 <output id="posterTransitionValue">120 px</output></label><input id="posterTransition" type="range" min="30" max="240" step="10" value="120"><label for="posterCategoryStyle">大类分隔样式</label><select id="posterCategoryStyle"><option value="plain">仅文字 · 原样</option><option value="tag">标签式 · 类似图 2</option><option value="pill">圆角分隔条 · 类似图 3</option></select><div class="two"><label>标签底色<input id="posterCategoryColor" type="color" value="#6aaaba"></label><label>标签字色<input id="posterCategoryText" type="color" value="#ffffff"></label></div><div class="two"><label>大类文字对齐<select id="posterCategoryAlign"><option value="center">居中</option><option value="left">靠左</option><option value="right">靠右</option></select></label><label>图标大小（px）<input id="posterHighlightSize" type="number" min="10" max="24" value="14"></label></div><button id="posterHighlightReset" type="button">重点岗位恢复菱形标记</button><p class="hint" id="posterLookStatus" role="status"></p>';
  document.querySelector('.ai-card').before(panel);
  panel.querySelector('.hint').textContent='底色与内置样式即时调整，不调用 AI；也可在创作区设计海报同款分隔条。';
  $('#posterCategoryStyle').insertAdjacentHTML('beforeend','<option value="ai">AI 设计 · 跟随当前海报</option>');
  $('#posterCategoryStyle').insertAdjacentHTML('beforeend','<option value="underline">极简下划线</option><option value="rule">左右细分隔线</option><option value="outline">细线圆角框</option>');
  $('#posterCategoryStyle').insertAdjacentHTML('afterend','<button id="openAiCategory" type="button">前往 AI 设计分隔条</button>');
  $('#openAiCategory').addEventListener('click',()=>{document.querySelector('[data-v2-card="category"]').scrollIntoView({behavior:'smooth',block:'center'});$('#categoryPrompt').focus({preventScroll:true})});
  const css=document.createElement('style');css.textContent='.poster-look-panel h2{font-size:14px;margin:0}.poster-look-panel label{display:block;font-size:12px;margin-top:12px}.poster-look-panel input,.poster-look-panel select{max-width:100%;width:100%}.poster-look-panel input[type=color]{height:34px;padding:3px;cursor:pointer}.look-color-row{display:flex;gap:8px;align-items:center}.look-color-row input{flex:1;min-width:0}.look-color-row button{flex-shrink:0}.look-presets{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}.poster-look-panel button{min-height:32px;border:1px solid var(--line);border-radius:7px;background:var(--paper);color:var(--ink);font-size:11px;padding:5px 8px;cursor:pointer}.poster-look-panel button:hover{border-color:var(--accent)}.poster-look-panel button:active{transform:translateY(1px)}.poster-look-panel button:focus-visible,.poster-look-panel input:focus-visible,.poster-look-panel select:focus-visible{outline:2px solid var(--accent);outline-offset:2px}#posterHighlightReset{width:100%;margin-top:12px}.canvas .category-block:has(.category-designed){padding:0!important;background:transparent!important;border:0!important;box-shadow:none!important}.category-designed{width:100%;height:100%;display:flex;align-items:center}.category-badge{display:flex;align-items:center;box-sizing:border-box;max-width:100%;height:100%;overflow:hidden;padding:0 12px;gap:5px}.category-check{border:1px solid currentColor;border-radius:50%;width:14px;height:14px;flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;font-size:10px}.category-title{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.canvas .job-label .urgent-slot{flex-shrink:0}.canvas .job-block:has(.urgent-slot){padding-top:0;padding-bottom:0;display:flex;align-items:center}.ai-parts-panel-v2 textarea{width:100%;box-sizing:border-box}.ai-parts-panel-v2 button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}';document.head.append(css);
  $('#posterBodyColor').addEventListener('input',e=>change({bodyColor:e.target.value}));$('#posterBodyAuto').addEventListener('click',()=>change({bodyColor:''}));panel.querySelectorAll('[data-body]').forEach(b=>b.addEventListener('click',()=>change({bodyColor:b.dataset.body})));
  $('#posterCategoryStyle').addEventListener('change',e=>{change({categoryStyle:e.target.value});if(e.target.value==='ai'&&!getRecruitPosterLook().categorySkin){toast('请先在 AI 创作区设计一张分隔条，再应用到大类标题');$('#openAiCategory').click()}});$('#posterCategoryColor').addEventListener('input',e=>change({categoryColor:e.target.value}));$('#posterCategoryText').addEventListener('input',e=>change({categoryText:e.target.value}));
  $('#posterCategoryAlign').addEventListener('change',e=>{saveHistory();for(const b of blocks)if(b.type==='category')b.align=e.target.value;renderCanvas()});
  $('#posterHighlightSize').addEventListener('input',e=>{const n=+e.target.value;if(n>=10&&n<=24)change({highlightSize:n})});$('#posterHighlightReset').addEventListener('click',()=>change({highlightSrc:''}));
  $('#posterTransition').addEventListener('input',e=>{const b=blocks.find(x=>x.type==='hero');if(!b)return;saveHistory();b.transitionHeight=+e.target.value;renderCanvas()});
  window.applyRecruitHighlight=src=>{const count=blocks.filter(b=>b.type==='job'&&b.urgent&&!b.hidden).length;if(!count)throw Error('当前画布没有重点岗位，请切换招聘长图或检查岗位数据');change({highlightSrc:src});toast('图标已应用到 '+count+' 个重点岗位');return {count}};
  window.applyRecruitCategorySkin=async (src,design)=>{if(design?.mode==='title')return window.applyRecruitCategoryTitleArt(src,design);const list=blocks.filter(b=>b.type==='category'&&!b.hidden&&!window.isRecruitGroupLocked?.(b));if(!list.length)throw Error('没有可应用的大类标题，请切换招聘长图或解锁大类组');saveHistory();for(const b of blocks.filter(b=>b.type==='category'&&!list.includes(b))){const previous={...getRecruitPosterLook(),...b.categoryLook};b.categoryLook={...b.categoryLook,categoryStyle:previous.categoryStyle||'plain',categorySkin:previous.categorySkin||'',categoryColor:previous.categoryColor,categoryText:previous.categoryText}}let root=owner();if(!root){root={id:'poster-look',type:'config',hidden:true,x:0,y:0,w:0,h:0};blocks.push(root)}root.posterLook={...root.posterLook,categorySkin:src,categoryStyle:'ai'};for(const b of list){b.categoryLook={...b.categoryLook,categoryStyle:'ai',categorySkin:src,categoryMode:'background',categoryArtText:''};if(!b.color)b.color='#202b35'}renderCanvas();await window.ensureRecruitCategorySkins();toast('分隔条已应用到 '+list.length+' 个大类标题，锁定组未改动');return {count:list.length}};
  window.renderRecruitCategory=function(b){const look={...getRecruitPosterLook(),...b.categoryLook};
    const offset=n=>Number.isFinite(n)?Math.max(-1000,Math.min(1000,n)):0;
    const editableText='<span class="category-editable-text" style="display:inline-block;transform:translate('+offset(b.categoryTextX)+'px,'+offset(b.categoryTextY)+'px)">'+esc(b.text)+'</span>';
    if(look.categoryStyle==='ai'&&look.categoryMode==='title'&&look.categorySkin){if(look.categoryArtText===b.text)return '<div class="category-art-title"><img src="'+esc(look.categorySkin)+'" alt="'+esc(b.text)+'" style="width:100%;height:100%;object-fit:contain;display:block;pointer-events:none"></div>';look.categoryStyle='plain'}
    const style=look.categoryStyle||'plain';
    if(['underline','rule','outline'].includes(style)){
      const ink=b.color||look.categoryText||(look.bodyColor?contrast(look.bodyColor):'var(--poster-fg)'),line=look.categoryColor||'var(--poster-accent)',align=b.align||'center',justify=align==='left'?'flex-start':align==='right'?'flex-end':'center';
      const text='<span class="category-title" style="flex-shrink:0;box-sizing:border-box;'+(style!=='rule'?'width:100%;text-align:'+align+';':'')+'padding:0 12px;'+(style==='underline'?'border-bottom:'+Math.max(1,look.categoryLineWidth||2)+'px solid '+line+';padding-bottom:4px;':style==='outline'?'border:'+Math.max(1,look.categoryLineWidth||1)+'px solid '+line+';border-radius:6px;padding:3px 18px;':'')+'">'+editableText+'</span>',rule='<span aria-hidden="true" style="height:'+Math.max(1,look.categoryLineWidth||1)+'px;background:'+line+';flex:1;min-width:12px"></span>';
      return '<div class="category-designed" style="justify-content:'+justify+';font-size:'+(b.fontSize||16)+'px;font-weight:'+(b.fontWeight||700)+';color:'+ink+'">'+(style==='rule'?(align==='left'?rule.replace('flex:1','flex:0'):rule):'')+text+(style==='rule'?(align==='right'?rule.replace('flex:1','flex:0'):rule):'')+'</div>';
    }
    if(style==='plain'||(style==='ai'&&!look.categorySkin))return '<div class="category-label" style="font-size:'+(b.fontSize||16)+'px;color:'+(b.color||(look.bodyColor?contrast(look.bodyColor):'inherit'))+';font-weight:'+(b.fontWeight||700)+';text-align:'+(b.align||'center')+'">'+editableText+'</div>';
    if(style==='ai')return '<div class="category-designed category-ai-designed"><div class="category-badge" style="position:relative;width:100%;height:100%;padding:0 24px;justify-content:'+(b.align==='left'?'flex-start':b.align==='right'?'flex-end':'center')+';font-size:'+(b.fontSize||16)+'px;font-weight:'+(b.fontWeight||700)+';color:'+(b.color||look.categoryText||'#202b35')+'"><img class="category-skin" src="'+esc(look.categorySkin)+'" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:'+(look.categoryFit==='fill'?'fill':'contain')+';z-index:0;pointer-events:none"><span class="category-title" style="position:relative;z-index:1">'+editableText+'</span></div></div>';
    const bg=look.categoryColor||getComputedStyle(document.documentElement).getPropertyValue('--poster-accent').trim()||'#6aaaba',fg=b.color||look.categoryText||contrast(bg),align=b.align||'center',justify=align==='left'?'flex-start':align==='right'?'flex-end':'center';
    return '<div class="category-designed" style="justify-content:'+justify+'"><div class="category-badge" style="width:'+(style==='pill'?'100%':'56%')+';justify-content:'+justify+';background:'+bg+';color:'+fg+';font-size:'+(b.fontSize||16)+'px;font-weight:'+(b.fontWeight||700)+';'+(style==='pill'?'border-radius:999px;':'clip-path:polygon(2% 8%,96% 0,100% 88%,0 100%);')+'">'+(style==='pill'?'<span class="category-check" aria-hidden="true">✓</span>':'')+'<span class="category-title">'+editableText+'</span></div></div>';
  };
  window.renderRecruitJob=function(b){const look=getRecruitPosterLook(),size=b.highlightSize||look.highlightSize||14,src=b.urgent?(look.highlightSrc||b.assetSrc||''):(b.assetSrc||'');
    const mark=src?'<img src="'+esc(src)+'" alt="重点岗位" style="width:'+size+'px;height:'+size+'px;object-fit:contain;max-width:none;max-height:none">':b.urgent?'<span style="font-size:'+size+'px;line-height:1">✦</span>':'';
    const manual=kind==='long',align=manual?'left':b.align||'left',lineHeight=Number.isFinite(b.jobLineHeight)?Math.min(4,Math.max(.8,b.jobLineHeight)):1.55;
    return '<div class="job-label'+(manual?' job-single-line':'')+'" style="align-items:center;font-size:'+(b.fontSize||13)+'px;color:'+(b.color||(look.bodyColor?contrast(look.bodyColor):'inherit'))+';font-weight:'+(b.fontWeight||500)+';text-align:'+align+';line-height:'+lineHeight+'"><span class="urgent-slot" '+(b.urgent||src?'data-highlight-job="'+esc(b.id)+'" role="button" tabindex="0" aria-label="编辑重点岗位图标" title="点击单独调整图标大小"':'')+' style="position:relative;flex:0 0 20px;width:20px;min-width:20px;height:'+size+'px;display:inline-flex;align-items:center;justify-content:flex-end"><span class="highlight-artwork" style="position:absolute;right:0;top:50%;transform:translateY(-50%);width:'+size+'px;height:'+size+'px;display:flex;align-items:center;justify-content:center">'+mark+'</span></span><span>'+esc(b.text)+'</span></div>';
  };
  function sync(){const look=getRecruitPosterLook(),active=document.activeElement,root=getComputedStyle(document.documentElement),values={posterBodyColor:look.bodyColor||hex(root.getPropertyValue('--header-solid')||root.getPropertyValue('--poster-bg')),posterCategoryStyle:look.categoryStyle||'plain',posterCategoryColor:look.categoryColor||hex(root.getPropertyValue('--poster-accent')),posterCategoryText:look.categoryText||contrast(look.categoryColor||root.getPropertyValue('--poster-accent')),posterHighlightSize:look.highlightSize||14,posterCategoryAlign:blocks.find(b=>b.type==='category')?.align||'center',posterTransition:blocks.find(b=>b.type==='hero')?.transitionHeight||120};
    for(const [id,value] of Object.entries(values)){const el=$('#'+id);if(el!==active)el.value=value}$('#posterTransitionValue').textContent=values.posterTransition+' px';$('#posterLookStatus').textContent=(look.bodyColor?'自定义底色':'底色跟随头图')+' · '+(look.highlightSrc?'已使用海报风格图标':'重点岗位使用菱形标记');
  }
  window.ensureRecruitCategorySkins=async()=>{}; // Badges are bounded images, not nine-slice recruitment frames.
  const base=renderCanvas;renderCanvas=function(){const look=getRecruitPosterLook();if(look.bodyColor)document.documentElement.style.setProperty('--header-solid',look.bodyColor);else if(!blocks.some(b=>b.type==='hero'&&b.backgroundApplied))document.documentElement.style.removeProperty('--header-solid');base();const c=$('#canvas');if(look.bodyColor)c.style.setProperty('--poster-fg',contrast(look.bodyColor));else c.style.removeProperty('--poster-fg');sync();window.ensureRecruitCategorySkins().catch(e=>toast('分隔条显示失败：'+e.message+'，素材已保留。'))};
  const baseSelect=selectBlock;selectBlock=function(id){baseSelect(id);const b=blocks.find(x=>x.id===id);if(b?.type==='category'||b?.type==='job'){const el=document.querySelector('#canvas [data-id="'+CSS.escape(id)+'"]'),label=el?.querySelector(b.type==='job'?'.job-label':'.category-badge,.category-label');if(label)$('#blockColor').value=hex(getComputedStyle(label).color)}};
  renderCanvas();
})();

// A category heading is one movable component, with editable type over a simple shape.
(()=>{
  const fonts={system:'system-ui, sans-serif',sans:'"PingFang SC", "Microsoft YaHei", sans-serif',serif:'"Songti SC", "SimSun", serif',kai:'"Kaiti SC", "KaiTi", serif',round:'"Yuanti SC", "YouYuan", sans-serif',heavy:'"Heiti SC", "SimHei", sans-serif',mono:'"SFMono-Regular", Consolas, monospace',custom:'system-ui, sans-serif'};
  const panel=document.createElement('details');panel.className='category-type-panel';panel.id='categoryTypePanel';
  panel.innerHTML=[
    '<summary>大类标题 · 底形 + 文字</summary><p class="hint">两者是同一个组件，一起移动。文字保持可编辑；内置形状无需 AI 或透明图片。</p>',
    '<label>选择大类<select id="categoryTypeTarget"></select></label>',
    '<label>应用范围<select id="categoryTypeScope"><option value="current">仅当前大类</option><option value="frame">当前招聘框内所有大类</option><option value="all">全部大类统一</option></select></label>',
    '<div class="two"><label>底形<select id="categoryTypeShape"><option value="underline">极简下划线</option><option value="rule">左右细分隔线</option><option value="outline">细线圆角框</option><option value="plain">仅文字</option><option value="pill">圆角长条</option><option value="tag">短标签</option><option value="ai">使用已生成的 AI 底图</option></select></label><label>字体<select id="categoryTypeFont"><option value="system">系统字体</option><option value="sans">黑体 · 清晰</option><option value="serif">宋体 · 典雅</option><option value="kai">楷体 · 手写感</option><option value="round">圆体 · 柔和</option></select></label></div>',
    '<div class="two"><label>字号<input id="categoryTypeSize" type="number" min="10" max="48" value="16"></label><label>字重<select id="categoryTypeWeight"><option value="400">常规</option><option value="500">中等</option><option value="700">粗体</option><option value="900">特粗</option></select></label></div>',
    '<div class="two"><label>文字颜色<input id="categoryTypeTextColor" type="color" value="#202b35"></label><label>线条 / 底形颜色<input id="categoryTypeShapeColor" type="color" value="#6aaaba"></label></div>',
    '<div class="two"><label>对齐<select id="categoryTypeAlign"><option value="center">居中</option><option value="left">靠左</option><option value="right">靠右</option></select></label><label>线宽（px）<input id="categoryTypeLine" type="number" min="1" max="6" value="2"></label></div>',
    '<div id="categoryTypePreview" aria-label="标题样式预览"></div><button id="categoryTypeApply" type="button">应用标题样式</button><button id="categoryTypeReset" type="button">所选范围恢复全局样式</button><p class="hint" id="categoryTypeStatus" role="status">可先统一全部大类，再单独改某个大类。字体以本机已安装字体为准。</p>'
  ].join('');
  document.querySelector('.layout-panel').after(panel);
  const css=document.createElement('style');css.textContent='.category-type-panel{border-bottom:1px solid var(--line);padding:14px 0}.category-type-panel h3{font-size:14px;margin:0 0 8px}.category-type-panel label{display:block;font-size:12px;margin:8px 0}.category-type-panel input,.category-type-panel select,.category-type-panel button{width:100%;min-width:0;min-height:34px;box-sizing:border-box}.category-type-panel button{border:1px solid var(--line);border-radius:7px;background:var(--paper);color:var(--ink);cursor:pointer;margin-top:8px}.category-type-panel :is(button,input,select):focus-visible{outline:2px solid var(--accent);outline-offset:2px}.category-type-panel button:disabled{opacity:.5;cursor:not-allowed}#categoryTypePreview{min-height:56px;display:flex;align-items:center;padding:8px;background:var(--bg);border-radius:6px}#categoryTypePreview>div{width:100%}.category-typography .category-label,.category-typography .category-badge,.category-typography .category-title{font-family:inherit!important}';document.head.append(css);
  $('#categoryTypePreview').classList.add('category-typography');
  const extraStyle=document.createElement('style');extraStyle.textContent='.category-type-panel>summary{font-size:14px;font-weight:700;cursor:pointer;padding:4px 0}.category-type-panel .category-designed{min-height:40px}';document.head.append(extraStyle);
  $('#categoryPrompt').insertAdjacentHTML('afterend','<div class="ai-part-actions"><button type="button" data-category-prompt="underline">极简下划线</button><button type="button" data-category-prompt="rule">左右细线</button><button type="button" data-category-prompt="outline">细线圆角框</button></div>');
  const promptTemplates={underline:'只参考当前海报的配色，画一条极简下划线，细线或轻微弧线即可。不要任何装饰、人物、小道具、场景或文字。真实透明背景。',rule:'只参考当前海报的配色，画左右两段极简细横线，中间完全留空供编辑器放文字。不要端点装饰、图标、人物或场景。真实透明背景。',outline:'只参考当前海报的配色，画一个极简细线圆角长方框。单层细线，内部完全留空。不要花边、图标、人物、光效或场景。真实透明背景。'};
  try{const saved=localStorage.getItem('recruit-category-prompt-v2');if(saved)$('#categoryPrompt').value=saved}catch(e){}
  $('#categoryPrompt').addEventListener('input',()=>{try{localStorage.setItem('recruit-category-prompt-v2',$('#categoryPrompt').value)}catch(e){}});
  document.querySelectorAll('[data-category-prompt]').forEach(button=>button.addEventListener('click',()=>{$('#categoryPrompt').value=promptTemplates[button.dataset.categoryPrompt];$('#categoryPrompt').dispatchEvent(new Event('input'))}));
  let chosen='',syncing=false,lastSelected='';
  function selected(){const cats=blocks.filter(b=>b.type==='category'&&!b.hidden),b=blocks.find(b=>b.id===selectedId);return cats.find(c=>c.id===(b?.type==='category'?b.id:b?.layoutGroup))||cats.find(c=>c.id===chosen)||cats[0]}
  function effective(b){return {...getRecruitPosterLook(),...b?.categoryLook}}
  function toHex(value,fallback){const ctx=document.createElement('canvas').getContext('2d');ctx.fillStyle=fallback;try{ctx.fillStyle=value}catch(e){}return /^#[a-f0-9]{6}$/i.test(ctx.fillStyle)?ctx.fillStyle:fallback}
  function form(){const font=$('#categoryTypeFont').value,shape=$('#categoryTypeShape').value,size=Number($('#categoryTypeSize').value),line=Number($('#categoryTypeLine').value);if(!fonts[font]||!Number.isFinite(size)||size<10||size>48||!Number.isFinite(line)||line<1||line>6)throw Error('字号请填写 10–48，线宽请填写 1–6');return {font,shape,size,line,weight:$('#categoryTypeWeight').value,textColor:$('#categoryTypeTextColor').value,shapeColor:$('#categoryTypeShapeColor').value,align:$('#categoryTypeAlign').value}}
  function preview(){if(syncing)return;try{const f=form(),b=selected(),look=effective(b),skin=look.categorySkin||window.__recruitAiParts?.category;const sample={id:'category-type-preview',type:'category',text:b?.text||'技术大类',fontSize:f.size,fontWeight:f.weight,color:f.textColor,align:f.align,categoryLook:{categoryStyle:f.shape,categoryColor:f.shapeColor,categoryLineWidth:f.line,categorySkin:skin}};const viewport=$('#categoryTypePreview');viewport.style.fontFamily=fonts[f.font];viewport.innerHTML='<div>'+window.renderRecruitCategory(sample)+'</div>'}catch(e){}}
  function sync(){const cats=blocks.filter(b=>b.type==='category'&&!b.hidden),b=selected();syncing=true;chosen=b?.id||'';panel.hidden=kind!=='long'||!cats.length;if(selectedId!==lastSelected&&blocks.find(b=>b.id===selectedId)?.type==='category')panel.open=true;lastSelected=selectedId;$('#categoryTypeTarget').innerHTML=cats.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name||c.text)+'</option>').join('');$('#categoryTypeTarget').value=chosen;
    if(b){const look=effective(b),values={categoryTypeShape:look.categoryStyle||'underline',categoryTypeFont:b.categoryFont||'system',categoryTypeSize:b.fontSize||16,categoryTypeWeight:String(b.fontWeight||700),categoryTypeTextColor:toHex(b.color||look.categoryText,'#202b35'),categoryTypeShapeColor:toHex(look.categoryColor||getComputedStyle(document.documentElement).getPropertyValue('--poster-accent'),'#6aaaba'),categoryTypeAlign:b.align||'center',categoryTypeLine:look.categoryLineWidth||2};for(const [id,value] of Object.entries(values))if(document.activeElement!==$('#'+id))$('#'+id).value=value}
    syncing=false;preview();
  }
  const base=renderCanvas;renderCanvas=function(){base();for(const b of blocks.filter(b=>b.type==='category'&&b.categoryFont)){const el=document.querySelector('#canvas [data-id="'+CSS.escape(b.id)+'"]');if(el){el.classList.add('category-typography');el.style.fontFamily=fonts[b.categoryFont]||fonts.system}}sync()};
  $('#categoryTypeTarget').addEventListener('change',e=>{chosen=e.target.value;selectBlock(chosen)});
  for(const el of panel.querySelectorAll('input,select'))if(!['categoryTypeTarget','categoryTypeScope'].includes(el.id))el.addEventListener('input',preview);
  function targets(){const b=selected();if(!b)return [];const scope=$('#categoryTypeScope').value;return blocks.filter(c=>c.type==='category'&&!c.hidden&&(scope==='all'||scope==='frame'&&c.layoutFrame===b.layoutFrame||c.id===b.id))}
  $('#categoryTypeApply').addEventListener('click',()=>{try{const f=form(),list=targets().filter(b=>!window.isRecruitGroupLocked(b));if(!list.length)throw Error('目标大类已锁定，请先解锁');const skin=window.__recruitAiParts?.category||effective(selected()).categorySkin;if(f.shape==='ai'&&!skin)throw Error('请先从素材库选择一张已处理的分隔条，或改用内置形状');if(f.shape==='ai'&&skin!==effective(selected()).categorySkin)throw Error('请先在 AI 素材卡完成抠底并应用，再选择该 AI 底图');
      const original=blocks;let plan;try{blocks=JSON.parse(JSON.stringify(original));for(const source of list.slice().sort((a,b)=>b.y-a.y)){const b=blocks.find(c=>c.id===source.id),previousBottom=b.y+b.h;b.categoryLook={...b.categoryLook,categoryStyle:f.shape,categoryColor:f.shapeColor,categoryLineWidth:f.line};if(f.shape==='ai')b.categoryLook.categorySkin=skin;b.categoryFont=f.font;b.fontSize=f.size;b.fontWeight=f.weight;b.color=f.textColor;b.align=f.align;b.h=window.getRecruitCategoryBoxHeight(b,f.size);window.flowRecruitCategoryHeight?.(b,previousBottom)}plan=blocks}finally{blocks=original}saveHistory();blocks=plan;renderCanvas();saveTemplate();$('#categoryTypeStatus').textContent='已应用 '+list.length+' 个大类；文字样式已更新，手动设置的外框高度保留，下方岗位同步顺排。锁定组不改动。';toast('大类标题样式已应用，可撤销')
    }catch(e){toast('标题样式未应用：'+e.message)}});
  $('#categoryTypeReset').addEventListener('click',()=>{const list=targets().filter(b=>!window.isRecruitGroupLocked(b));if(!list.length)return toast('请先选择并解锁大类');saveHistory();for(const b of list){delete b.categoryLook;delete b.categoryFont;delete b.textFont;delete b.textFontCustom;delete b.textEffect;delete b.fontSize;delete b.fontWeight;delete b.color;b.align='center'}renderCanvas();saveTemplate();toast('已恢复全局标题样式')});
  renderCanvas();
})();
// Recheck previously applied small assets too; old green badges are not trusted.
(()=>{
  const checked=new Set(),pending=new Set();
  function bindings(){const list=[];for(const b of blocks){for(const target of [b.posterLook,b.categoryLook])if(target){if(target.highlightSrc)list.push({b,target,key:'highlightSrc',kind:'highlight',src:target.highlightSrc});if(target.categorySkin)list.push({b,target,key:'categorySkin',kind:'category',src:target.categorySkin})}if(b.type==='job'&&b.assetSrc)list.push({b,target:b,key:'assetSrc',kind:'highlight',src:b.assetSrc})}return list}
  async function repair(){for(const binding of bindings()){
    const {src,kind}=binding,key=kind+':'+src;if(checked.has(key)||pending.has(key))continue;pending.add(key);
    try{const result=await window.processRecruitMaterial(kind,src);checked.add(key);if(result.report.status==='complete')checked.add(kind+':'+result.src);
      const targets=bindings().filter(x=>x.kind===kind&&x.src===src);if(!targets.length)continue;
      if(result.report.status==='complete'&&result.src===src)continue;
      saveHistory();for(const item of targets){item.target[item.key+'Original']=src;item.target[item.key]=result.report.status==='complete'?result.src:'';if(kind==='category'&&result.report.status!=='complete')item.target.categoryStyle='plain'}
      if(window.__recruitAiParts?.[kind]===src)window.__recruitAiParts[kind]=result.src;
      renderCanvas();saveTemplate();toast(result.report.status==='complete'?'已重新清理旧素材并更新画布':'旧素材仍有底纹，已保留原图并标记待处理；画布暂用文字或菱形标记');
    }catch(e){checked.add(key);toast('旧素材检查未完成：'+e.message+'，请在素材库点击重试')}finally{pending.delete(key)}
  }}
  const base=renderCanvas;renderCanvas=function(){const result=base();repair();return result};
})();
// Visible, per-format undo/redo. Native text-field undo remains native.
(()=>{
  let owner=kind,editing=false,editOwner=null;const stacks=new Map(),redos=new Map();let dataHistory=new WeakMap();
  const dataFor=stack=>{if(!dataHistory.has(stack))dataHistory.set(stack,Array(stack.length).fill(null));return dataHistory.get(stack)};
  const captureData=()=>({jobs:JSON.parse(JSON.stringify(jobs)),source:window.RecruitStudio?JSON.parse(JSON.stringify(window.RecruitStudio.source)):null,official:$('#officialOnly').checked});
  $('#canvas').tabIndex=0;$('#canvas').setAttribute('aria-label','海报画布，可使用撤销和重做快捷键');
  function sync(){if(owner!==kind){stacks.set(owner,history);owner=kind;history=stacks.get(kind)||[]}stacks.set(owner,history);if(!redos.has(kind))redos.set(kind,[])}
  const toolbar=$('.zoom-toolbar'),undo=document.createElement('button'),redo=document.createElement('button');
  undo.type=redo.type='button';undo.id='canvasUndo';redo.id='canvasRedo';undo.textContent='↶ 撤销';redo.textContent='↷ 重做';undo.title='撤销上一步（⌘Z / Ctrl+Z）';redo.title='恢复已撤销的操作（⌘⇧Z / Ctrl+Shift+Z）';toolbar.prepend(undo,redo);
  $('#undo').textContent='↶ 撤销';$('#undo').title=undo.title;$('#undo').style.width='auto';
  function buttons(){sync();undo.disabled=$('#undo').disabled=!history.length;redo.disabled=!redos.get(kind).length}
  saveHistory=function(){sync();const snapshot=JSON.stringify(blocks),data=captureData(),meta=dataFor(history);if(history.at(-1)!==snapshot||JSON.stringify(meta.at(-1))!==JSON.stringify(data)){history.push(snapshot);meta.push(data)}if(history.length>20){history.shift();meta.shift()}redos.set(kind,[]);buttons()};
  function restore(redoing=false){sync();editing=false;editOwner=null;const from=redoing?redos.get(kind):history,to=redoing?history:redos.get(kind),meta=dataFor(from);const snapshot=from.pop();if(!snapshot)return;const data=meta.pop();dataFor(to).push(captureData());to.push(JSON.stringify(blocks));blocks=JSON.parse(snapshot);if(data){jobs=data.jobs;$('#officialOnly').checked=data.official;if(window.RecruitStudio&&data.source)window.RecruitStudio.source=data.source}if(!blocks.some(b=>b.id===selectedId))selectedId=null;renderCanvas();selectBlock(selectedId);saveTemplate();buttons();toast(redoing?'已重做':'已撤销上一步')}
  $('#undo').addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();restore()},true);undo.addEventListener('click',()=>restore());redo.addEventListener('click',()=>restore(true));
  document.addEventListener('keydown',e=>{if(!(e.metaKey||e.ctrlKey)||e.altKey||document.querySelector('dialog[open]'))return;if(e.target.closest('input,textarea,select,[contenteditable=true]'))return;const key=e.key.toLowerCase();if(key==='z'||key==='y'&&!e.metaKey){e.preventDefault();restore(key==='y'||e.shiftKey)}});
  const form=$('#inspectorForm');form.addEventListener('focusin',()=>{editing=false});form.addEventListener('input',e=>{if(e.target.closest('#studioHeadingEditor'))return;if(!editing||editOwner!==selectedId){saveHistory();editing=true;editOwner=selectedId}},true);form.addEventListener('focusout',()=>{editing=false});
  window.resetRecruitUndoHistory=function(){history=[];stacks.clear();redos.clear();dataHistory=new WeakMap();owner=kind;editing=false;editOwner=null;buttons()};
  const base=renderCanvas;renderCanvas=function(){const result=base();buttons();return result};buttons();
})();
// Rulers and magnetic guides live outside the exportable poster.
(()=>{
  const stage=$('.canvas-stage'),canvas=$('#canvas'),toolbar=$('.zoom-toolbar');
  const toggle=document.createElement('button');toggle.type='button';toggle.id='canvasRulersToggle';toggle.textContent='标尺与对齐：开';toggle.setAttribute('aria-pressed','true');toggle.title='拖动接近边缘或中心线时吸附；按住 Alt 临时关闭吸附';toolbar.append(toggle);
  const top=document.createElement('div'),left=document.createElement('div'),overlay=document.createElement('div');top.className='canvas-ruler ruler-top';left.className='canvas-ruler ruler-left';overlay.className='canvas-alignment-overlay';top.setAttribute('aria-label','水平标尺，单位画布像素');left.setAttribute('aria-label','垂直标尺，单位画布像素');overlay.setAttribute('aria-hidden','true');stage.append(top,left,overlay);
  let enabled=true,key='',lines=[];
  const zoom=()=>canvas.getBoundingClientRect().width/canvas.offsetWidth||1;
  function refresh(){const z=zoom(),w=canvas.offsetWidth,h=canvas.offsetHeight,newKey=[z,w,h,enabled].join(':');top.hidden=left.hidden=overlay.hidden=!enabled;if(newKey===key){draw();return}key=newKey;
    const ticks=(el,size)=>{el.replaceChildren();const step=z<.45?100:50;for(let n=0;n<=size;n+=step){const tick=document.createElement('span');tick.style[el===top?'left':'top']=n*z+'px';tick.textContent=n;el.append(tick)}};top.style.width=w*z+'px';left.style.height=h*z+'px';overlay.style.width=w*z+'px';overlay.style.height=h*z+'px';ticks(top,w);ticks(left,h);draw()}
  function draw(){overlay.replaceChildren();if(!enabled)return;const z=zoom();for(const line of lines){const el=document.createElement('i');el.className='alignment-line '+line.axis;el.style[line.axis==='x'?'left':'top']=line.value*z+'px';overlay.append(el)}}
  function candidates(excluded){const x=[0,canvas.offsetWidth/2,canvas.offsetWidth],y=[0,canvas.offsetHeight/2,canvas.offsetHeight];for(const b of blocks){if(excluded.has(b)||b.hidden||b.type==='config')continue;x.push(b.x,b.x+b.w/2,b.x+b.w);y.push(b.y,b.y+b.h/2,b.y+b.h)}return {x,y}}
  function nearest(anchors,targets){let best=null;const tolerance=4;for(const a of anchors)for(const t of targets){const delta=t-a;if(Math.abs(delta)<=tolerance&&(!best||Math.abs(delta)<Math.abs(best.delta)))best={delta,value:t}}return best}
  function clear(){lines=[];draw()}
  window.recruitGuides={refresh,clear,move(origins,dx,dy,bypass){if(!enabled||bypass){clear();return {dx,dy}}const excluded=new Set(origins.map(o=>o.obj)),targets=candidates(excluded),x=Math.min(...origins.map(o=>o.x))+dx,y=Math.min(...origins.map(o=>o.y))+dy,right=Math.max(...origins.map(o=>o.x+o.obj.w))+dx,bottom=Math.max(...origins.map(o=>o.y+o.obj.h))+dy;
      const sx=nearest([x,(x+right)/2,right],targets.x),sy=nearest([y,(y+bottom)/2,bottom],targets.y);lines=[];if(sx)lines.push({axis:'x',value:sx.value});if(sy)lines.push({axis:'y',value:sy.value});draw();return {dx:dx+(sx?.delta||0),dy:dy+(sy?.delta||0)}}};
  toggle.addEventListener('click',()=>{enabled=!enabled;toggle.textContent='标尺与对齐：'+(enabled?'开':'关');toggle.setAttribute('aria-pressed',String(enabled));clear();refresh()});
  const base=renderCanvas;renderCanvas=function(){const result=base();refresh();return result};refresh();
})();
// Preview header cropping without mutating the document until the user applies it.
(()=>{
  let active=false;
  window.chooseRecruitHeaderView=async function(image,hero){
    if(active){toast('请先完成当前头图取景');return null}active=true;
    const width=hero.w||540,natural=width*image.naturalHeight/image.naturalWidth;
    const same=hero.assetSrc===image.src&&hero.backgroundApplied;
    const dialog=document.createElement('dialog');dialog.id='headerViewDialog';
    dialog.innerHTML='<header><h2>选择头图显示区域</h2><button type="button" data-hv="cancel" aria-label="关闭头图取景">关闭</button></header><p>先决定头图区高度，再上下取景。仅裁切显示，不修改原图；应用后下方内容整体顺延。</p><div class="hv-preview"><canvas aria-label="头图区与底边过渡预览"></canvas></div><label>头图区高度 <output id="hvHeightValue"></output><input id="hvHeight" type="range" min="80" step="1"></label><label>上下取景 <output id="hvPositionValue"></output><input id="hvPosition" type="range" min="0" max="100" step="1"></label><small>0% 保留上方，100% 保留下方。完整显示时无需上下取景。下方为柔和过渡预览，不会给原图加黑色阴影。</small><footer><button type="button" data-hv="full">恢复完整图片比例</button><button type="button" data-hv="cancel">取消</button><button type="button" data-hv="apply">应用头图区</button></footer>';
    document.body.append(dialog);
    const height=dialog.querySelector('#hvHeight'),position=dialog.querySelector('#hvPosition'),canvas=dialog.querySelector('canvas');
    height.max=Math.ceil(Math.max(natural,width*2,same?hero.h:0));height.value=Math.round(same?hero.h:natural);position.value=same?(hero.bgPosY??0):0;
    function preview(){
      const h=+height.value,drawW=Math.max(width,h*image.naturalWidth/image.naturalHeight),drawH=drawW*image.naturalHeight/image.naturalWidth,dx=(width-drawW)/2,dy=(h-drawH)*position.value/100;
      const transition=Math.max(30,Math.min(240,hero.transitionHeight??120));
      canvas.width=Math.round(width);canvas.height=h+transition;const ctx=canvas.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(image,dx,dy,drawW,drawH);
      window.paintRecruitHeaderTransitionPreview(ctx,image,{...hero,x:0,y:0,w:width,h,bgScale:drawW/width*100,bgPosX:50,bgPosY:+position.value});
      dialog.querySelector('#hvHeightValue').textContent=width+' × '+h+' px';dialog.querySelector('#hvPositionValue').textContent=position.value+'%';position.disabled=Math.abs(drawH-h)<1;
    }
    height.addEventListener('input',preview);position.addEventListener('input',preview);
    dialog.querySelector('[data-hv="full"]').addEventListener('click',()=>{height.value=Math.round(natural);position.value=0;preview()});
    try{preview();dialog.showModal();return await new Promise(resolve=>{dialog.addEventListener('cancel',e=>{e.preventDefault();resolve(null)});dialog.querySelectorAll('[data-hv="cancel"]').forEach(b=>b.addEventListener('click',()=>resolve(null)));dialog.querySelector('[data-hv="apply"]').addEventListener('click',()=>resolve({height:+height.value,position:+position.value}))})}finally{dialog.close();dialog.remove();active=false}
  };
  const button=document.createElement('button');button.type='button';button.textContent='调整头图区 · 高度与上下取景';button.className='studio-secondary';
  button.addEventListener('click',()=>{const hero=blocks.find(b=>b.id===selectedId&&b.type==='hero')||blocks.find(b=>b.id==='hero'),source=hero?.assetSrc||aiVisual||assets.poster;if(!source)return toast('请先应用一张头图');window.applyRecruitPart('background',{source})});
  document.querySelector('#heroOptions')?.prepend(button);
})();
// Organize existing controls without replacing their nodes or event listeners.
// Installed after every editor extension has mounted.
window.addEventListener('DOMContentLoaded',()=>{
  const left=document.querySelector('.left-panel'),right=document.querySelector('.inspector');
  if(!left||!right||document.querySelector('#studioSteps'))return;
  document.body.classList.add('studio-organized');
  const make=(tag,className,html)=>{const el=document.createElement(tag);el.className=className;if(html)el.innerHTML=html;return el};
  const leftHead=make('div','studio-panel-heading','<span class="studio-eyebrow">准备与创作</span><h2>从这里开始</h2><p>先准备内容，再设计海报。</p>');
  const steps=make('div','studio-tabs');steps.id='studioSteps';steps.setAttribute('role','tablist');steps.setAttribute('aria-label','制作步骤');
  const descriptions={jobs:'导入岗位，设置本期月份和标题。',assets:'上传参考图、Logo 和二维码，或复用素材库。',ai:'根据参考图创作，先看预览，再应用。'};
  const panes={};
  for(const [key,label] of [['jobs','1 岗位'],['assets','2 素材'],['ai','3 AI 设计']]){
    const button=make('button','',label);button.type='button';button.id='studio-step-'+key;button.dataset.studioStep=key;button.setAttribute('role','tab');button.setAttribute('aria-controls','studio-pane-'+key);steps.append(button);
    const pane=make('div','studio-left-pane');pane.id='studio-pane-'+key;pane.setAttribute('role','tabpanel');pane.setAttribute('aria-labelledby',button.id);panes[key]=pane;
  }
  panes.jobs.append(document.querySelector('#panel-jobs'));
  panes.assets.append(document.querySelector('.asset-card'));
  panes.ai.append(document.querySelector('.ai-card'));
  const progress=make('p','studio-step-help');progress.id='studioStepHelp';progress.setAttribute('role','status');
  left.prepend(leftHead,steps,progress);left.append(...Object.values(panes));
  const title=(selector,text)=>{const node=document.querySelector(selector);if(node)node.textContent=text};
  title('#panel-jobs h2','本期岗位');title('#loadBase','导入岗位');title('#refreshBase','刷新最新岗位');
  const sourceLink=make('a','studio-source-link','打开职位多维表格 ↗');sourceLink.id='jobSourceLink';sourceLink.target='_blank';sourceLink.rel='noopener noreferrer';
  const sourceInput=document.querySelector('#baseUrl');sourceInput.closest('.field').after(sourceLink);
  function syncJobSource(){try{const url=new URL(sourceInput.value.trim());if(!['https:','http:'].includes(url.protocol))throw Error('invalid');sourceLink.href=url.href;sourceLink.title='在新标签页打开当前岗位数据源';sourceLink.removeAttribute('aria-disabled');sourceLink.textContent='打开职位多维表格 ↗'}catch(e){sourceLink.removeAttribute('href');sourceLink.setAttribute('aria-disabled','true');sourceLink.textContent='填写有效链接后可打开源表'}}
  sourceInput.addEventListener('input',syncJobSource);sourceInput.addEventListener('change',syncJobSource);syncJobSource();
  const importHint=make('p','hint','导入和刷新只更新岗位：沿用当前招聘框大小、Logo 位置与大类列数。框内空间不足时会提示，不会重置画布。');
  document.querySelector('#jobStats').before(importHint);
  title('.asset-card h2','参考图与常用素材');title('.asset-card .hint','参考图决定画风；Logo 和二维码用于画布。已上传的素材也可以从素材库复用。');
  title('.ai-card h2','AI 创作');title('.ai-card > .hint','参考图用于设计头图。先生成预览，再决定应用；不会替换岗位文字。');
  document.querySelectorAll('.left-panel .card-title em').forEach(el=>el.hidden=true);
  title('.asset-card .status','可复用');
  const browse=make('button','studio-secondary','打开素材库 · 使用已有图片');browse.type='button';browse.addEventListener('click',()=>document.querySelector('.nav[data-go="library"]').click());panes.assets.prepend(browse);
  function step(key){if(!panes[key])return;for(const [k,pane] of Object.entries(panes))pane.hidden=k!==key;for(const button of steps.children){const active=button.dataset.studioStep===key;button.classList.toggle('active',active);button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1}progress.textContent=descriptions[key];left.scrollTop=0;}
  steps.addEventListener('click',e=>{const key=e.target.closest('[data-studio-step]')?.dataset.studioStep;if(key)step(key)});
  function tabKeys(list,attr,activate){list.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;const buttons=[...list.querySelectorAll('[role="tab"]')],current=buttons.indexOf(document.activeElement);if(current<0)return;e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?buttons.length-1:(current+(e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;activate(buttons[n].dataset[attr]);buttons[n].focus()})}
  tabKeys(steps,'studioStep',step);
  for(const [key,next,text] of [['jobs','assets','下一步：准备图片素材 →'],['assets','ai','下一步：AI 设计 →']]){const button=make('button','studio-next',text);button.type='button';button.addEventListener('click',()=>step(next));panes[key].append(button)}
  // The large prompt and model options stay editable, but do not obscure the first action.
  const ai=document.querySelector('.ai-card'),model=document.querySelector('#imageModel')?.closest('.two'),prompt=document.querySelector('#aiPrompt');
  const advanced=make('details','studio-advanced','<summary>主图提示词与生成设置 <small>可编辑、自动保存</small></summary>');
  if(prompt){const tools=prompt.previousElementSibling,actions=prompt.nextElementSibling;if(model)advanced.append(model);if(tools)advanced.append(tools);advanced.append(prompt);if(actions)advanced.append(actions);ai.insertBefore(advanced,document.querySelector('.ai-parts-panel-v2'));}
  const aiParts=document.querySelector('.ai-parts-panel-v2');
  const essential=make('details','studio-ai-primary studio-ai-fold','<summary><span>主图与配套招聘框</span><small id="mainVisualFoldState"></small></summary><div class="studio-ai-fold-body"><p class="hint">头图包含月份与标题，配套框承载岗位。</p></div>');
  essential.id='mainVisualFold';const mainBody=essential.querySelector('.studio-ai-fold-body');mainBody.append(advanced);
  const optional=make('details','studio-optional','<summary>标题与重点图标</summary><p class="hint">岗位大类样式与重点岗位 Highlight 图标；主图上的月份标题在公众号封面中提取。</p>');
  for(const key of ['background','frame']){const card=document.querySelector('[data-v2-card="'+key+'"]');if(card)mainBody.append(card)}
  for(const key of ['title','highlight','category']){const card=document.querySelector('[data-v2-card="'+key+'"]');if(card)optional.append(card)}
  const all=aiParts?.querySelector('[data-v2-all]');if(all){all.textContent='生成头图＋招聘框 · 2 次生图';mainBody.insertBefore(all,mainBody.querySelector('[data-v2-card]'))}
  if(aiParts){for(const node of [...aiParts.children])if(node.matches('strong,.hint'))node.hidden=true;aiParts.append(essential,optional)}
  document.querySelector('[data-v2-generate="background"]').hidden=true;title('[data-v2-generate="frame"]','仅生成招聘框 · 1 次');
  title('[data-v2-card="background"] .ai-part-title','① 头图 · 含月份与标题');title('[data-v2-card="frame"] .ai-part-title','② 配套招聘框');
  const qrVisual=make('details','studio-ai-fold','<summary><span class="heading-fold-title">二维码周边</span><small>外框与小贴图 · 都不生成二维码</small></summary><div class="studio-ai-fold-body"><p class="hint">外框围住二维码、中间留空；小贴图是独立装饰。按需要分别生成与应用。</p></div>');qrVisual.id='qrVisualFold';
  aiParts.append(qrVisual);
  const folds=[essential,optional,qrVisual];
  for(const part of ['qrframe','qrdecor']){
    const card=document.querySelector('[data-v2-card="'+part+'"]');if(!card)continue;
    qrVisual.querySelector('.studio-ai-fold-body').append(card);
  }
  for(const fold of folds){try{fold.open=localStorage.getItem('recruit-ai-fold-'+fold.id)==='open'}catch(e){}fold.addEventListener('toggle',()=>{try{localStorage.setItem('recruit-ai-fold-'+fold.id,fold.open?'open':'closed')}catch(e){}})}
  function foldStatus(){const states=['background','frame'].map(part=>document.querySelector('[data-v2-card="'+part+'"] [data-v2-state]')?.textContent||'未生成'),text='头图：'+states[0]+' · 框：'+states[1],node=$('#mainVisualFoldState');if(node.textContent!==text)node.textContent=text}
  foldStatus();new MutationObserver(foldStatus).observe(aiParts,{subtree:true,childList:true,characterData:true});
  window.revealRecruitAiCard=function(part){const card=document.querySelector('[data-v2-card="'+part+'"]');if(!card)return;card.querySelector(':scope > details')?.setAttribute('open','');for(let parent=card.parentElement;parent&&parent!==ai;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true;card.scrollIntoView({block:'nearest'})};
  const aiNext=make('button','studio-next','视觉准备好，去调整排版 →');aiNext.type='button';panes.ai.append(aiNext);
  // Right sidebar: only one family of controls is shown at a time.
  const rHead=make('div','studio-panel-heading','<span class="studio-eyebrow">编辑与整理</span><h2>调整画布</h2><p id="studioSelection">点击画布中的文字、图片或招聘框。</p>');
  const rTabs=make('div','studio-tabs');rTabs.setAttribute('role','tablist');rTabs.setAttribute('aria-label','画布编辑工具');const rPanes={};
  for(const [key,name] of [['component','组件'],['layout','排版'],['appearance','外观'],['layers','图层']]){const b=make('button','',name);b.type='button';b.dataset.studioRight=key;b.id='studio-tool-'+key;b.setAttribute('role','tab');b.setAttribute('aria-controls','studio-tools-'+key);rTabs.append(b);const pane=make('div','studio-right-pane');pane.id='studio-tools-'+key;pane.setAttribute('role','tabpanel');pane.setAttribute('aria-labelledby',b.id);rPanes[key]=pane;}
  const oldHead=document.querySelector('.inspector-head');if(oldHead)oldHead.hidden=true;
  for(const el of [document.querySelector('#emptyInspector'),document.querySelector('.frame-tools'),document.querySelector('#inspectorForm'),document.querySelector('#categoryTypePanel')])if(el)rPanes.component.append(el);
  const layout=document.querySelector('.layout-panel');if(layout)rPanes.layout.append(layout);
  const extent=document.querySelector('.canvas-extent-tools');if(extent)rPanes.layout.append(extent);
  const look=document.querySelector('#posterLookPanel');if(look)rPanes.appearance.append(look);
  const layers=document.querySelector('.layers');if(layers)rPanes.layers.append(layers);
  rPanes.layers.prepend(make('p','studio-step-help','找不到组件时，在这里选择。隐藏在其他组件下面的内容也能选中。'));
  right.prepend(rHead,rTabs);right.append(...Object.values(rPanes));
  function tool(key){for(const [k,pane] of Object.entries(rPanes))pane.hidden=k!==key;for(const button of rTabs.children){const active=button.dataset.studioRight===key;button.classList.toggle('active',active);button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1}right.scrollTop=0;}
  rTabs.addEventListener('click',e=>{const key=e.target.closest('[data-studio-right]')?.dataset.studioRight;if(key)tool(key)});tabKeys(rTabs,'studioRight',tool);
  aiNext.addEventListener('click',()=>{tool('layout');right.scrollIntoView({block:'nearest',behavior:'smooth'})});
  // Keep frequently used text controls ahead of precision positioning.
  const form=document.querySelector('#inspectorForm'),geometry=make('details','studio-advanced','<summary>位置与尺寸 <small>精确调整</small></summary>');
  for(const id of ['blockX','blockW']){const row=document.querySelector('#'+id)?.closest('.two');if(row)geometry.append(row)}
  if(form){const del=document.querySelector('#deleteBlock');form.insertBefore(geometry,del);}
  for(const option of document.querySelectorAll('#blockAlign option')){const value=option.value;option.value=value;option.textContent=({left:'靠左',center:'居中',right:'靠右'})[value]||option.textContent;}
  const baseSelect=selectBlock;selectBlock=function(id){const result=baseSelect(id);selection();return result};
  function selection(){const selected=blocks.find(b=>b.id===selectedId&&!b.hidden);document.querySelector('#studioSelection').textContent=selected?'正在编辑：'+(selected.name||selected.text||selected.type):'点击画布中的文字、图片或招聘框。';const category=document.querySelector('#categoryTypePanel');if(category)category.hidden=selected?.type!=='category';}
  document.querySelector('.canvas-panel').addEventListener('pointerdown',e=>{if(e.target.closest('#canvas .block'))tool('component')},true);
  const baseRender=renderCanvas;renderCanvas=function(){const result=baseRender();selection();return result};
  document.querySelector('.nav[data-go="jobs"]').addEventListener('click',()=>step('jobs'));
  document.querySelector('#openAiCategory')?.addEventListener('click',()=>{step('ai');optional.open=true;document.querySelector('[data-v2-card="category"]').scrollIntoView({block:'nearest'})});
  window.openRecruitStudioStep=step;window.openRecruitStudioTool=tool;
  step('jobs');tool('component');selection();
  title('.top h1','招聘海报工作台');title('.rail .brand small','内容 → 设计 → 排版 → 导出');
  document.querySelector('.rail-tip')?.remove();
  const headerHint=make('p','studio-top-hint','准备内容 · 设计视觉 · 调整排版 · 导出图片');document.querySelector('.top h1').after(headerHint);
});

// The inspector describes the selected object, not a generic union of every field.
window.addEventListener('DOMContentLoaded',()=>{
  const form=$('#inspectorForm'),canvas=$('#canvas');let highlightId=null,mediaStatusBlock=null,mediaStatusSource='';
  const preview=document.createElement('section');preview.id='componentMediaPreview';preview.hidden=true;
  preview.innerHTML='<div class="component-media-image"><img alt="当前已应用素材"></div><p id="componentMediaSource" role="status"></p><div class="component-media-actions"><button id="componentReplaceMedia" class="studio-secondary" type="button">替换本地图片</button><button id="componentReplaceLibrary" class="studio-secondary" type="button">替换已有素材</button></div><p id="componentReplaceStatus" class="hint" role="status"></p>';
  form.prepend(preview);
  const editIcon=document.createElement('button');editIcon.id='jobEditHighlight';editIcon.type='button';editIcon.className='studio-secondary';editIcon.textContent='单独编辑重点图标';form.append(editIcon);editIcon.addEventListener('click',()=>window.selectRecruitHighlight(selectedId));
  const highlight=document.createElement('section');highlight.id='highlightInspector';highlight.hidden=true;
  highlight.innerHTML='<h3>重点岗位图标</h3><div class="component-media-image"><img id="highlightCurrentImage" alt="当前重点图标"><span id="highlightCurrentMark">✦</span></div><p id="highlightCurrentSource" class="hint"></p><p id="highlightCurrentJob" class="hint"></p><label>图标大小（画布 px）<input id="highlightComponentSize" type="number" min="8" max="96" step="1"></label><label>应用范围<select id="highlightComponentScope"><option value="current">仅当前岗位图标</option><option value="all">全部重点岗位图标</option></select></label><button id="highlightApplySize" type="button" class="studio-secondary">应用图标大小</button><button id="highlightSelectJob" type="button" class="studio-secondary">编辑这条岗位文字</button><p class="hint">图标与岗位一起排版。放大后会为所在行留出空间，下方内容顺移；支持撤销。</p>';
  form.before(highlight);
  highlight.querySelector('.hint:last-child').textContent='图标向左放大，不挤动岗位文字；同行文字起点保持一致。较大图标会增加行高，下方内容顺移；支持撤销。';
  const labelFor=id=>$('#'+id)?.closest('label');
  const textIds=['blockText','blockAlign','blockFontSize','blockColor','blockWeight'];
  const srcFor=b=>b.type==='hero'?(b.assetSrc||aiVisual||assets.poster||''):b.type==='brand'?(b.frameSkin||b.assetSrc||''):b.type==='category'?({...getRecruitPosterLook(),...b.categoryLook}.categorySkin||''):b.assetSrc||assets[b.assetKey||({XD:'xd',子品牌:'taptap'}[b.brandLogo])||(b.type==='qr'?'qr':'company')]||'';
  function sourceLabel(b,src){
    if(b.assetName)return '来源：上传图片 · '+b.assetName+' · 已应用';
    if(b.assetLibraryId)return '来源：素材库 · '+(b.assetLibraryName||'已有素材')+' · 已应用';
    const parts=window.__recruitAiParts||{};
    if(b.backgroundApplied||b.aiPart||Object.values(parts).some(v=>typeof v==='string'&&v===src))return '来源：AI 素材 · 已应用';
    return '来源：当前画布素材 · 已应用';
  }
  function sync(){
    const b=blocks.find(b=>b.id===selectedId&&!b.hidden),isHighlight=!!b&&b.type==='job'&&b.id===highlightId&&(b.urgent||b.assetSrc);
    if(!isHighlight)highlightId=null;
    highlight.hidden=!isHighlight;
    if(!b){preview.hidden=true;document.querySelector('.inspector .studio-panel-heading h2').textContent='调整画布';return}
    form.hidden=isHighlight;
    editIcon.hidden=b.type!=='job'||!(b.urgent||b.assetSrc);
    const typeName=({hero:'头图',person:'图片',logo:'Logo',asset:b.aiPart==='title'?'标题图片':'图片素材',brand:'招聘框',category:'大类标题',job:'岗位文字',qr:'二维码',title:'文字标题',text:'文字'})[b.type]||'组件';
    document.querySelector('.inspector .studio-panel-heading h2').textContent=typeName+'设置';$('#studioSelection').textContent='正在编辑：'+typeName+(b.type==='job'||b.type==='category'?' · '+b.text:'');
    const text=['title','category','job','qr','text'].includes(b.type)||!['hero','person','logo','asset','brand','config'].includes(b.type);
    for(const id of textIds)labelFor(id).hidden=!text;
    // Hide the grid too: hidden labels must not leave empty rows on image panels.
    labelFor('blockFontSize').parentElement.hidden=!text;
    labelFor('blockName').hidden=b.type==='hero';
    const geometry=$('#blockX')?.closest('details');if(geometry)geometry.hidden=b.type==='hero';
    $('#titleOptions').hidden=b.type!=='title';$('#heroOptions').hidden=b.type!=='hero';
    if(b.type==='hero')for(const el of $('#heroOptions').querySelectorAll('label,.two,small'))el.hidden=true;
    const canReplace=['hero','person','logo','asset','qr','brand'].includes(b.type);
    $('#assetInspector').hidden=true;
    const categoryLook=b.type==='category'?{...getRecruitPosterLook(),...b.categoryLook}:null,staleTitle=categoryLook?.categoryMode==='title'&&categoryLook.categoryArtText!==b.text;
    const src=staleTitle?'':srcFor(b),hasPreview=canReplace||b.type==='category'&&categoryLook.categoryStyle==='ai';
    if(b!==mediaStatusBlock||src!==mediaStatusSource){$('#componentReplaceStatus').textContent='';mediaStatusBlock=b;mediaStatusSource=src}
    preview.hidden=!hasPreview||isHighlight;
    const image=preview.querySelector('img');image.hidden=!src;if(src&&image.getAttribute('src')!==src)image.src=src;if(!src)image.removeAttribute('src');
    $('#componentMediaSource').textContent=staleTitle?'大类名称已变化，旧艺术字已停用。请为当前名称重新生成。':src?sourceLabel(b,src):'尚未应用图片，可从左侧素材库应用或上传。';
    $('#componentReplaceMedia').textContent='替换本地图片';
    for(const id of ['componentReplaceMedia','componentReplaceLibrary']){$('#'+id).hidden=!canReplace;$('#'+id).disabled=!!b.locked||!!window.isRecruitGroupLocked?.(b)}
    if(b.type==='hero')$('#heroOptions button').disabled=!src||!!b.locked;
    if(isHighlight){
      const look=getRecruitPosterLook(),source=b.urgent?(look.highlightSrc||b.assetSrc||''):(b.assetSrc||'');
      const img=$('#highlightCurrentImage');img.hidden=!source;$('#highlightCurrentMark').hidden=!!source;if(source&&img.getAttribute('src')!==source)img.src=source;if(!source)img.removeAttribute('src');
      $('#highlightCurrentSource').textContent=source?'当前已应用图标':'内置菱形标记';$('#highlightCurrentJob').textContent='所属岗位：'+b.text;
      if(document.activeElement!==$('#highlightComponentSize'))$('#highlightComponentSize').value=b.highlightSize||look.highlightSize||14;
      $('#highlightApplySize').disabled=!!b.locked||!!window.isRecruitGroupLocked?.(b);
      $('#categoryTypePanel').hidden=true;$('#studioSelection').textContent='正在编辑：重点岗位图标';
      document.querySelector('.inspector .studio-panel-heading h2').textContent='重点图标设置';
      const slot=canvas.querySelector('[data-highlight-job="'+CSS.escape(b.id)+'"]');slot?.classList.add('highlight-selected');
      canvas.querySelector('[data-id="'+CSS.escape(b.id)+'"]')?.classList.remove('selected');for(const el of canvas.querySelectorAll('.layout-group-selected'))el.classList.remove('layout-group-selected');
      for(const el of $('#layerList').querySelectorAll('.active'))el.classList.remove('active');$('#layerList').querySelector('[data-layer-highlight="'+CSS.escape(b.id)+'"]')?.classList.add('active');
    }
  }
  window.clearRecruitHighlightSelection=()=>{highlightId=null};
  const baseSelect=selectBlock;selectBlock=function(id){highlightId=null;const result=baseSelect(id);sync();return result};
  window.selectRecruitHighlight=function(id){const b=blocks.find(b=>b.id===id&&b.type==='job');if(!b)return;selectBlock(id);highlightId=id;window.openRecruitStudioTool?.('component');sync()};
  window.getRecruitHighlightSelection=()=>highlightId;
  const baseRender=renderCanvas;renderCanvas=function(){const result=baseRender();sync();return result};
  canvas.addEventListener('click',e=>{const slot=e.target.closest('[data-highlight-job]');if(!slot)return;e.preventDefault();e.stopImmediatePropagation();if(highlightId!==slot.dataset.highlightJob)window.selectRecruitHighlight(slot.dataset.highlightJob)},true);
  canvas.addEventListener('keydown',e=>{const slot=e.target.closest('[data-highlight-job]');if(slot&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopImmediatePropagation();window.selectRecruitHighlight(slot.dataset.highlightJob)}},true);
  $('#highlightSelectJob').addEventListener('click',()=>selectBlock(selectedId));
  $('#componentReplaceMedia').addEventListener('click',()=>$('#blockAssetUpload').click());
  // Library replacement targets this exact component, not the library item's
  // default "apply" action (which might update every frame or create a new layer).
  let replacement=null;
  const kindsFor=b=>b.type==='hero'?['background','poster']:b.type==='brand'?['frame']:b.type==='logo'?['topbrand','xd','taptap']:b.type==='qr'?['qr']:b.qrRole==='frame'?['qrframe']:b.qrRole==='decor'?['qrdecor','highlight']:b.aiPart&&['title','highlight','category','qrframe','qrdecor'].includes(b.aiPart)?[b.aiPart]:['qrdecor','highlight','title','category','frame','qrframe','poster','background','topbrand','xd','taptap'];
  function closeReplacement(){
    const request=replacement;replacement=null;request?.observer?.disconnect();
    const page=$('#libraryPage');page?.querySelector('#componentLibraryReplacement')?.remove();page?.removeAttribute('data-replacing');
    for(const section of page?.querySelectorAll('[data-lib-kind]')||[])section.hidden=false;
    if(request)for(const button of page?.querySelectorAll('[data-lib-use]')||[])button.disabled=false;
  }
  const assertTarget=request=>{
    if(replacement!==request||kind!==request.view||blocks!==request.list||!blocks.includes(request.target)||selectedId!==request.target.id||JSON.stringify(request.target)!==request.signature)throw Error('选中组件或画布已变化，请取消后重新选择要替换的组件');
    if(request.target.locked||window.isRecruitGroupLocked?.(request.target))throw Error('当前组件已锁定，请先解锁');
  };
  function replacementBanner(request){
    if(replacement!==request)return;const page=$('#libraryPage');page.dataset.replacing='true';
    let banner=page.querySelector('#componentLibraryReplacement');
    if(!banner){banner=document.createElement('section');banner.id='componentLibraryReplacement';banner.className='studio-message';
      const title=document.createElement('strong');title.textContent='替换已有素材 · '+(request.target.name||request.target.text||'当前图片组件');
      const help=document.createElement('p');help.textContent='选择下面的图片，只替换当前组件，保留位置、大小和旋转。不会新增组件或更改其他素材。';
      const status=document.createElement('p');status.id='componentLibraryReplacementStatus';status.setAttribute('role','status');status.textContent=request.message||'请选择一张素材。';
      const cancel=document.createElement('button');cancel.type='button';cancel.id='componentLibraryReplacementCancel';cancel.textContent='取消 · 返回画布';cancel.onclick=()=>{closeReplacement();document.querySelector('.nav[data-go="canvas"]')?.click()};
      banner.append(title,help,status,cancel);page.querySelector('.lib-page-head')?.after(banner);
    }
    const status=page.querySelector('#componentLibraryReplacementStatus');if(status&&request.message&&status.textContent!==request.message)status.textContent=request.message;
    for(const section of page.querySelectorAll('[data-lib-kind]'))section.hidden=!request.kinds.includes(section.dataset.libKind);
    for(const button of page.querySelectorAll('[data-lib-use]'))button.disabled=!!request.busy;
  }
  async function replaceWithItem(request,item){
    assertTarget(request);if(!request.kinds.includes(item.kind))throw Error('这类素材不适合当前组件，请选择下方对应类型的图片');
    let src=item.src;const target=request.target;
    const processKind=target.type==='brand'?'frame':target.qrRole==='frame'?'qrframe':target.qrRole==='decor'?'qrdecor':['highlight','category','title','qrframe','qrdecor','frame'].includes(item.kind)?item.kind:null;
    if(processKind){const result=await window.processRecruitMaterial(processKind,src,{onProgress:message=>{request.message=message;replacementBanner(request);const status=$('#componentLibraryReplacementStatus');if(status)status.textContent=message}});if(result.report.status!=='complete')throw Error(result.report.reason);src=result.src}
    const image=new Image();image.src=src;await image.decode();assertTarget(request);
    saveHistory();
    if(target.type==='brand')Object.assign(target,{frameSkin:src,frameOriginal:item.originalSrc||item.src,frameProcessed:src,showFrameOriginal:false});
    else target.assetSrc=src;
    if(target.type==='hero'){target.sourceWidth=image.naturalWidth;target.sourceHeight=image.naturalHeight;if(kind==='cover')target.coverFollowMain=false}
    Object.assign(target,{assetName:'',assetLibraryId:item.id,assetLibraryName:item.name||'已有素材',hidden:false});
    closeReplacement();document.querySelector('.nav[data-go="canvas"]')?.click();renderCanvas();selectBlock(target.id);window.openRecruitStudioTool?.('component');saveTemplate();
    $('#componentReplaceStatus').textContent='已替换当前组件，位置、大小和旋转保持不变，可撤销。';toast('当前组件已替换，可撤销');
  }
  $('#componentReplaceLibrary').addEventListener('click',async()=>{
    const button=$('#componentReplaceLibrary');button.disabled=true;
    try{
      const target=blocks.find(b=>b.id===selectedId&&!b.hidden);if(!target)throw Error('请先选中需要替换的图片组件');if(target.locked||window.isRecruitGroupLocked?.(target))throw Error('当前组件已锁定，请先解锁');
      closeReplacement();const request={target,view:kind,list:blocks,signature:JSON.stringify(target),kinds:kindsFor(target),busy:false};
      await window.openRecruitLibrary(request.kinds[0]);
      // Opening the library does not change selection or document geometry.
      replacement=request;assertTarget(request);replacementBanner(request);
      request.observer=new MutationObserver(()=>replacementBanner(request));request.observer.observe($('#libraryPage'),{childList:true,subtree:true});
      $('#componentLibraryReplacement').scrollIntoView({block:'start',behavior:'instant'});
    }catch(error){closeReplacement();$('#componentReplaceStatus').textContent='素材库未打开：'+error.message;toast('素材库未打开：'+error.message)}finally{button.disabled=false;sync()}
  });
  document.addEventListener('click',e=>{if(!replacement)return;if(e.target.closest('.nav[data-go],#backToCanvas'))closeReplacement()},true);
  // Capture before the ordinary library handler so replacement cannot turn
  // into "apply this kind everywhere" or append a new QR frame/sticker.
  document.addEventListener('click',e=>{
    const use=e.target.closest('#libraryPage [data-lib-use]');if(!replacement||!use||e.target.closest('[data-lib-del]'))return;
    e.preventDefault();e.stopImmediatePropagation();const request=replacement;if(request.busy)return;request.busy=true;request.message='正在读取素材并检查…';replacementBanner(request);
    (async()=>{try{const item=(await RecruitStudio.readLibrary()).find(row=>row.id===use.dataset.libUse);if(!item)throw Error('这张素材已不存在，请重新选择');await replaceWithItem(request,item)}catch(error){if(replacement!==request)return;request.message='未替换：'+error.message+'。画布保持原样，可换一张素材或取消。';replacementBanner(request);$('#componentLibraryReplacementStatus').textContent=request.message;toast('素材未替换：'+error.message)}finally{if(replacement===request){request.busy=false;replacementBanner(request)}}})();
  },true);
  window.resizeRecruitHighlights=function(id,size,all=false){
    if(!Number.isFinite(size)||size<8||size>96)throw Error('图标大小请填写 8–96 px');
    const original=blocks;let plan;
    try{
      blocks=JSON.parse(JSON.stringify(original));const targets=blocks.filter(b=>!b.hidden&&b.type==='job'&&(all?b.urgent:b.id===id));if(!targets.length)throw Error('请先选中一个重点岗位图标');
      if(targets.some(b=>b.locked||window.isRecruitGroupLocked?.(b)))throw Error('目标岗位组已锁定，请先解锁');
      const rows=[];for(const b of targets){let row=rows.find(r=>r.frame===b.layoutFrame&&Math.abs(r.y-b.y)<1);if(!row){row={frame:b.layoutFrame,y:b.y,jobs:blocks.filter(j=>!j.hidden&&j.type==='job'&&j.layoutFrame===b.layoutFrame&&Math.abs(j.y-b.y)<1)};rows.push(row)}b.highlightSize=size}
      const ctx=document.createElement('canvas').getContext('2d');
      function requiredHeight(b){const icon=b.highlightSize||getRecruitPosterLook().highlightSize||14,available=b.w-59;if(available<24)throw Error('岗位文字空间不足，请先加宽岗位区或改为单列');const label=canvas.querySelector('[data-id="'+CSS.escape(b.id)+'"] .job-label'),family=label?getComputedStyle(label).fontFamily:'sans-serif',font=b.fontSize||13;ctx.font=(b.fontWeight||500)+' '+font+'px '+family;let line='',lines=1;for(const ch of b.text||''){if(ch.charCodeAt(0)===10){lines++;line='';continue}if(line&&ctx.measureText(line+ch).width>available){lines++;line=ch}else line+=ch}return Math.max(b.h,icon+12,Math.ceil(lines*font*1.55+8))}
      for(const row of rows.sort((a,b)=>b.y-a.y)){
        const oldBottom=Math.max(...row.jobs.map(b=>b.y+b.h)),height=Math.max(...row.jobs.map(requiredHeight)),extra=Math.max(0,row.y+height-oldBottom);
        if(!extra)continue;
        const frame=blocks.find(b=>b.id===row.frame),later=blocks.filter(b=>!b.hidden&&b!==frame&&!row.jobs.includes(b)&&b.type!=='config'&&b.y>=oldBottom-.5);
        if(frame?.locked||row.jobs.some(b=>b.locked||window.isRecruitGroupLocked?.(b))||later.some(b=>b.locked||window.isRecruitGroupLocked?.(b)))throw Error('放大图标需要顺移下方内容，请先解锁受影响的组件');
        for(const b of row.jobs)b.h=height;for(const b of later)b.y+=extra;if(frame)frame.h+=extra;
      }
      plan=blocks;
    }finally{blocks=original}
    saveHistory();blocks=plan;renderCanvas();saveTemplate();toast(all?'全部重点图标大小已统一，可撤销':'当前重点图标大小已更新，可撤销');
  };
  $('#highlightApplySize').addEventListener('click',()=>{try{window.resizeRecruitHighlights(selectedId,Number($('#highlightComponentSize').value),$('#highlightComponentScope').value==='all')}catch(e){toast('图标未调整：'+e.message)}});
  sync();
});

// Category design requests carry their meaning with the image, including library reuse.
window.addEventListener('DOMContentLoaded',()=>{
  const card=document.querySelector('[data-v2-card="category"]'),prompt=$('#categoryPrompt');
  card.querySelector('.ai-part-title').textContent='AI 岗位大类 · 底形与艺术字';
  card.querySelector('.ai-part-desc').textContent='参考当前头图的风格设计。可生成配可编辑文字的底形，也可生成包含大类名称的完整透明艺术字。先预览，再应用。';
  card.querySelector('label[for="categoryPrompt"]').textContent='标题设计指令';card.querySelector('[data-v2-preview]').alt='大类标题素材预览';
  const controls=document.createElement('div');controls.className='category-design-controls';
  controls.innerHTML='<label>创作类型<select id="categoryDesignMode"><option value="background">风格底形＋可编辑文字</option><option value="title">完整艺术字标题（含文字）</option></select></label><label id="categoryDesignTargetLabel" hidden>要设计的大类<select id="categoryDesignTarget"></select></label><p id="categoryDesignModeHint" class="hint"></p><button id="categoryStylePrompt" type="button" class="studio-secondary">按当前海报风格设计</button>';
  prompt.previousElementSibling.before(controls);
  const mode=$('#categoryDesignMode'),target=$('#categoryDesignTarget'),drafts={background:prompt.value,title:'参考当前海报的材质、配色和视觉语言，为大类名称设计清晰、有辨识度的艺术字。可以适度加入描边、立体感或同风格小底形，以字为主、装饰克制；不要复制头图的人物或场景。'};
  let lastMode='background',lastSelection='';
  function update(){const categories=blocks.filter(b=>!b.hidden&&b.type==='category'),old=target.value,selected=selectedId!==lastSelection?categories.find(b=>b.id===selectedId):null;lastSelection=selectedId;target.innerHTML=categories.map(b=>'<option value="'+esc(b.id)+'">'+esc(b.text)+' · '+esc(blocks.find(f=>f.id===b.layoutFrame)?.name||'当前框')+'</option>').join('');target.value=selected?.id||(categories.some(b=>b.id===old)?old:categories[0]?.id||'');$('#categoryDesignTargetLabel').hidden=mode.value!=='title';$('#categoryDesignModeHint').textContent=mode.value==='title'?'只为所选大类生成字效图片，不会套用到其他名称。图片内的字不能直接换字体或改字，需要重新生成。':'底形中不包含文字。应用后在右侧选择字体和字效，文字仍然可编辑。'}
  window.loadRecruitCategoryDesign=function(design){mode.value=design?.mode==='title'?'title':'background';lastMode=mode.value;if(design?.instruction)prompt.value=design.instruction;update();const cat=blocks.find(b=>b.id===design?.targetId&&b.type==='category')||blocks.find(b=>b.type==='category'&&b.text===design?.text);if(cat)target.value=cat.id;actionLabels()};
  function actionLabels(){card.querySelector('[data-v2-generate]').textContent=mode.value==='title'?'AI 设计艺术字 · 1 次生图':'AI 设计标题底形 · 1 次生图';card.querySelector('[data-v2-apply]').textContent=mode.value==='title'?'应用到对应大类':'应用底形到大类标题'}
  mode.addEventListener('change',()=>{drafts[lastMode]=prompt.value;lastMode=mode.value;prompt.value=drafts[lastMode];update();actionLabels()});
  $('#categoryStylePrompt').addEventListener('click',()=>{prompt.value=mode.value==='title'?drafts.title:'根据当前海报的材质、配色、线条和视觉语言，设计一个与页面协调的大类标题底形。形态不限于边框或条纹，可用简洁的短标签、色块或轻量装饰；保持克制、以文字区域为主，中间留空。不要人物、Logo或场景。';prompt.dispatchEvent(new Event('input'))});
  document.querySelectorAll('[data-category-prompt]').forEach(button=>button.addEventListener('click',()=>{mode.value='background';lastMode='background';update();actionLabels()}));
  const baseRender=renderCanvas;renderCanvas=function(){const result=baseRender();update();return result};
  window.getRecruitCategoryDesignRequest=function(){
    const isTitle=mode.value==='title',cat=blocks.find(b=>b.id===target.value&&b.type==='category'&&!b.hidden);if(isTitle&&!cat)throw Error('请先导入岗位并选择要设计的大类');
    const design={mode:isTitle?'title':'background',...(isTitle?{text:cat.text,targetId:cat.id}:{}),instruction:prompt.value.trim()};
    const brief=isTitle?'以当前海报头图为风格参考，只为大类名称 '+JSON.stringify(cat.text)+' 设计一张完整艺术字标题素材。必须准确写出这段中文，不得增字、漏字或更换名称。根据参考图的字体气质、材质、配色、线条设计字形，可配简洁底形；字本身是主体，不是留空的边框。只输出这一条标题，不出现其他标题、英文、Logo、人物、角色或背景场景。宽高比约 5:1，文字完整清晰、四周少量留白。':'以当前海报头图为风格参考，设计一个与页面整体协调的大类标题装饰底形。形态不限于细线或边框，可根据指令使用短标签、简洁色块或轻量装饰，不要复刻完整插画。中间为可编辑文字留空，不要任何文字、字母、Logo、人物或背景场景。只输出一个横向标题底形，宽高比约 12:1，主体完整、装饰克制。';
    const look=getRecruitPosterLook(),root=getComputedStyle(document.documentElement),body=look.bodyColor||root.getPropertyValue('--header-solid').trim()||root.getPropertyValue('--poster-bg').trim(),accent=look.categoryColor||root.getPropertyValue('--poster-accent').trim();
    return {design,prompt:brief+' 当前页面正文底色为 '+body+'，点缀色为 '+accent+'。须与正文底色有足够对比度，小尺寸下也清晰，不要设计整张海报。用户设计指令：'+design.instruction+' 输出真实 alpha 透明 PNG，不画棋盘格、渐变背景或透明示意底纹。不支持透明时使用均匀纯白底。'};
  };
  window.applyRecruitCategoryTitleArt=async function(src,design){
    if(!design.text)throw Error('标题素材缺少大类名称，不能作为完整艺术字应用');
    const matching=blocks.filter(b=>b.type==='category'&&!b.hidden&&b.text===design.text),chosen=matching.find(b=>b.id===design.targetId)||matching.find(b=>b.id===selectedId)||(matching.length===1?matching[0]:null);
    if(!chosen)throw Error('请选择名称为“'+design.text+'”的大类后再应用；不会把同一文字图片套到其他大类');
    if(chosen.locked||window.isRecruitGroupLocked?.(chosen))throw Error('目标大类已锁定，请先解锁');
    saveHistory();chosen.categoryLook={...chosen.categoryLook,categoryStyle:'ai',categoryMode:'title',categoryArtText:design.text,categorySkin:src};renderCanvas();selectBlock(chosen.id);saveTemplate();toast('已应用“'+design.text+'”艺术字，可撤销');return {count:1};
  };
  update();actionLabels();
});

// Native text stays editable; AI lettering is explicitly presented as an image.
window.addEventListener('DOMContentLoaded',()=>{
  for(const [value,label] of [['heavy','黑体 · 厚重'],['mono','等宽 · 科技感'],['custom','自定义 · 见字体与花样字']])$('#categoryTypeFont').add(new Option(label,value));
  const fonts={system:'system-ui, sans-serif',sans:'"PingFang SC", "Microsoft YaHei", sans-serif',serif:'"Songti SC", "SimSun", serif',kai:'"Kaiti SC", "KaiTi", serif',round:'"Yuanti SC", "YouYuan", sans-serif',heavy:'"Heiti SC", "SimHei", sans-serif',mono:'"SFMono-Regular", Consolas, monospace'};
  const panel=document.createElement('section');panel.id='textTypographyPanel';panel.hidden=true;
  panel.innerHTML='<h3>字体与花样字</h3><label>字体<select id="textFontFamily"><option value="system">系统字体</option><option value="sans">黑体 · 清晰</option><option value="serif">宋体 · 典雅</option><option value="kai">楷体 · 手写感</option><option value="round">圆体 · 柔和</option><option value="heavy">黑体 · 厚重</option><option value="mono">等宽 · 科技感</option><option value="custom">自定义本机字体</option></select></label><label id="textCustomFontLabel" hidden>本机字体名称<input id="textCustomFont" placeholder="输入电脑中已安装的字体名" maxlength="80"></label><label>可编辑字效<select id="textEffect"><option value="plain">无字效</option><option value="outline">描边字</option><option value="shadow">立体投影</option><option value="glow">柔和发光</option><option value="gradient">渐变字</option></select></label><label>字号<input id="textTypographySize" type="number" min="6" max="200" step="1"></label><label>文字颜色<input id="textTypographyColor" type="color" value="#f4e0c5"></label><label>字重<select id="textTypographyWeight"><option value="400">常规</option><option value="500">中等</option><option value="600">半粗</option><option value="700">粗体</option><option value="800">更粗</option><option value="900">特粗</option></select></label><div id="textTypographyPreview" aria-label="字体字效预览"></div><label>应用范围<select id="textTypographyScope"><option value="current">仅当前文字</option><option value="group">当前大类组内文字</option><option value="frame">当前招聘框内文字</option><option value="all">全海报可编辑文字</option></select></label><button id="textTypographyApply" class="studio-secondary" type="button">应用字体与字效</button><p class="hint">字体使用本机已安装字体，缺少时会回退。这里的文字仍可编辑，不会改变图片中已画好的字。字号与颜色沿用各组件设置。</p>';
  $('#blockText').closest('label').after(panel);
  const art=document.createElement('section');art.id='categoryArtNotice';art.hidden=true;art.innerHTML='<p class="hint">当前为 AI 完整艺术字图片，字形已画在图片中。换字形请到左侧重新生成；要直接改字体，可切回可编辑文字。</p><button id="categoryArtToText" class="studio-secondary" type="button">切回可编辑文字</button>';$('#componentMediaPreview').after(art);
  const supported=b=>b&&!b.hidden&&['text','title','category','job','qr'].includes(b.type),isArt=b=>b?.type==='category'&&({...getRecruitPosterLook(),...b.categoryLook}.categoryMode==='title')&&({...getRecruitPosterLook(),...b.categoryLook}.categoryStyle==='ai')&&({...getRecruitPosterLook(),...b.categoryLook}.categoryArtText===b.text);
  function family(b){const key=b.type==='category'?(b.categoryFont||b.textFont):b.textFont;return key==='custom'&&b.textFontCustom?JSON.stringify(b.textFontCustom)+', sans-serif':fonts[key]||fonts.system}
  window.getRecruitTextFontFamily=b=>b.textFont||b.categoryFont?family(b):null;
  function decorate(el,effect,color){el.style.textShadow='';el.style.webkitTextStroke='';el.style.backgroundImage='';el.style.backgroundClip='';el.style.webkitTextFillColor='';if(effect==='outline')el.style.webkitTextStroke='0.6px '+(color||'currentColor');if(effect==='shadow')el.style.textShadow='1px 1px 0 var(--poster-accent), 2px 2px 0 var(--poster-line)';if(effect==='glow')el.style.textShadow='0 0 3px currentColor, 0 0 8px var(--poster-accent)';if(effect==='gradient'){el.style.backgroundImage='linear-gradient(110deg, '+(color||'var(--poster-fg)')+', var(--poster-accent))';el.style.backgroundClip='text';el.style.webkitTextFillColor='transparent'}}
  function paint(){for(const b of blocks.filter(supported)){
    if(isArt(b))continue;const el=$('#canvas').querySelector('[data-id="'+CSS.escape(b.id)+'"]');if(!el)continue;
    const glyphs=b.type==='job'?el.querySelectorAll('.job-label>span:last-child'):b.type==='category'?el.querySelectorAll('.category-title,.category-label'):b.type==='title'?el.querySelectorAll('.title-line'):b.type==='qr'?el.querySelectorAll('.qr-caption'):el.querySelectorAll(':scope>div');
    const hasFont=!!(b.textFont||b.categoryFont);if(hasFont){el.style.fontFamily=family(b);const label=el.querySelector('.job-label');if(label)label.style.fontFamily=family(b)}
    for(const glyph of glyphs){if(hasFont)glyph.style.fontFamily=family(b);if(b.textEffect)decorate(glyph,b.textEffect,b.color)}
  }}
  function preview(){const b=blocks.find(b=>b.id===selectedId),sample=$('#textTypographyPreview');sample.textContent=b?.text||'技术大类 · 热招岗位';sample.style.fontFamily=family({type:'text',textFont:$('#textFontFamily').value,textFontCustom:$('#textCustomFont').value.trim()});sample.style.fontSize=($('#textTypographySize').value||13)+'px';sample.style.fontWeight=$('#textTypographyWeight').value||'500';const color=$('#textTypographyColor').value||b?.color||'var(--ink)';sample.style.color=color;decorate(sample,$('#textEffect').value,color);$('#textCustomFontLabel').hidden=$('#textFontFamily').value!=='custom'}
  function sync(){const b=blocks.find(b=>b.id===selectedId),active=document.activeElement,artSelected=isArt(b)&&!window.getRecruitHighlightSelection?.();panel.hidden=!supported(b)||!!window.getRecruitHighlightSelection?.()||artSelected;art.hidden=!artSelected;
    if(artSelected){for(const id of ['blockText','blockAlign','blockFontSize','blockColor','blockWeight'])$('#'+id).closest('label').hidden=true;$('#blockFontSize').closest('.two').hidden=true;$('#categoryTypePanel').hidden=true;$('#categoryArtToText').disabled=!!b.locked||!!window.isRecruitGroupLocked?.(b)}
    if(panel.hidden)return;
    const values={textFontFamily:(b.type==='category'?b.categoryFont:b.textFont)||b.textFont||'system',textCustomFont:b.textFontCustom||'',textEffect:b.textEffect||'plain',textTypographySize:b.fontSize||13,textTypographyColor:/^#[a-f\d]{6}$/i.test(b.color||'')?b.color:'#f4e0c5',textTypographyWeight:String(b.fontWeight||(b.type==='category'?700:500))};for(const [id,value] of Object.entries(values))if($('#'+id)!==active)$('#'+id).value=value;
    $('#textTypographyApply').disabled=!!b.locked||!!window.isRecruitGroupLocked?.(b);preview();
  }
  window.applyRecruitTextTypography=function(id,settings,scope='current'){
    const b=blocks.find(b=>b.id===id);if(!supported(b)||isArt(b))throw Error('请选择可编辑的文字组件，而不是图片中的文字');
    if(!fonts[settings.font]&&settings.font!=='custom')throw Error('请选择有效字体');
    if(!['plain','outline','shadow','glow','gradient'].includes(settings.effect))throw Error('请选择有效字效');
    const size=settings.size===''||settings.size==null?null:Number(settings.size);if(size!==null&&(!Number.isFinite(size)||size<6||size>200))throw Error('请填写有效的字号');
    const weight=settings.weight==null?null:String(settings.weight);if(weight!==null&&!['400','500','600','700','800','900'].includes(weight))throw Error('请选择有效字重');
    const color=settings.color==null?null:String(settings.color);if(color!==null&&!/^#[a-f\d]{6}$/i.test(color))throw Error('请选择有效文字颜色');
    const custom=String(settings.custom||'').trim();if(settings.font==='custom'&&(!custom||custom.length>80||/[;{}<>]/.test(custom)))throw Error('请输入有效的本机字体名称');
    const list=blocks.filter(c=>supported(c)&&!isArt(c)&&(scope==='headings'?c.type==='category':scope==='all'||scope==='group'&&b.layoutGroup&&c.layoutGroup===b.layoutGroup||scope==='frame'&&b.layoutFrame&&c.layoutFrame===b.layoutFrame||c.id===id));
    const editable=list.filter(c=>!c.locked&&!window.isRecruitGroupLocked?.(c));if(!editable.length)throw Error('目标文字已锁定，请先解锁');
    const original=blocks;let plan;
    try{
      blocks=JSON.parse(JSON.stringify(original));const changed=blocks.filter(c=>editable.some(old=>old.id===c.id));
      for(const c of changed){c.textFont=settings.font;c.textFontCustom=custom;c.textEffect=settings.effect;if(c.type==='category')c.categoryFont=settings.font;if(size!==null)c.fontSize=size;if(weight!==null)c.fontWeight=weight;if(color!==null)c.color=color}
      const rows=[],ctx=document.createElement('canvas').getContext('2d');
      for(const c of changed.filter(c=>c.type==='job'&&kind!=='long'))if(!rows.some(row=>row.frame===c.layoutFrame&&Math.abs(row.y-c.y)<1))rows.push({frame:c.layoutFrame,y:c.y,jobs:blocks.filter(j=>!j.hidden&&j.type==='job'&&j.layoutFrame===c.layoutFrame&&Math.abs(j.y-c.y)<1)});
      function height(c){const font=c.fontSize||13,icon=c.highlightSize||getRecruitPosterLook().highlightSize||14,width=c.w-30-Math.max(20,icon+6)-9;if(width<24)throw Error('岗位文字空间过窄，请先加宽岗位区');ctx.font=(c.fontWeight||500)+' '+font+'px '+family(c);let lines=1,line='';for(const ch of c.text||''){if(ch.charCodeAt(0)===10){lines++;line='';continue}if(line&&ctx.measureText(line+ch).width>width){lines++;line=ch}else line+=ch}return Math.max(c.h,Math.ceil(lines*font*1.55+8),icon+12)}
      for(const row of rows.sort((a,b)=>b.y-a.y)){const bottom=Math.max(...row.jobs.map(c=>c.y+c.h)),h=Math.max(...row.jobs.map(height)),delta=Math.max(0,row.y+h-bottom);if(!delta)continue;const frame=blocks.find(c=>c.id===row.frame),later=blocks.filter(c=>!c.hidden&&c!==frame&&!row.jobs.includes(c)&&c.type!=='config'&&c.y>=bottom-.5);if(frame?.locked||[...row.jobs,...later].some(c=>c.locked||window.isRecruitGroupLocked?.(c)))throw Error('换字体后文字需要换行，下方有锁定组件，请先解锁或加宽岗位区');for(const c of row.jobs)c.h=h;for(const c of later)c.y+=delta;if(frame)frame.h+=delta}
      plan=blocks;
    }finally{blocks=original}
    saveHistory();blocks=plan;renderCanvas();saveTemplate();toast('已更新 '+editable.length+' 处文字'+(editable.length<list.length?'，已跳过锁定组件':'')+'，可撤销');return editable.length;
  };
  $('#textTypographyApply').addEventListener('click',()=>{try{window.applyRecruitTextTypography(selectedId,{font:$('#textFontFamily').value,custom:$('#textCustomFont').value,effect:$('#textEffect').value,size:$('#textTypographySize').value,weight:$('#textTypographyWeight').value,color:$('#textTypographyColor').value},$('#textTypographyScope').value)}catch(e){toast('文字样式未应用：'+e.message)}});
  for(const id of ['textFontFamily','textCustomFont','textEffect','textTypographySize','textTypographyColor','textTypographyWeight'])$('#'+id).addEventListener('input',preview);
  $('#categoryArtToText').addEventListener('click',()=>{const b=blocks.find(b=>b.id===selectedId);if(!isArt(b)||b.locked||window.isRecruitGroupLocked?.(b))return;saveHistory();b.categoryLook={...b.categoryLook,categoryMode:'background',categoryStyle:'plain'};renderCanvas();selectBlock(b.id);saveTemplate();toast('已切回可编辑文字，艺术字仍保存在素材库，可撤销')});
  const baseRender=renderCanvas;renderCanvas=function(){const result=baseRender();paint();sync();return result};
  const baseSelect=selectBlock;selectBlock=function(id){const result=baseSelect(id);sync();return result};
  const baseHighlight=window.selectRecruitHighlight;window.selectRecruitHighlight=function(id){baseHighlight(id);sync()};
  paint();sync();
});

// A cover is a fixed viewport; dragging pans its picture, not the viewport.
// One visible entry owns the text rhythm across every recruitment frame.
window.addEventListener('DOMContentLoaded',()=>{
  const pane=$('#studio-tools-layout'),panel=document.createElement('section');panel.id='textSystemPanel';panel.className='text-system-panel';
  const fonts='<option value="system">系统字体</option><option value="sans">黑体</option><option value="serif">宋体</option><option value="kai">楷体</option><option value="round">圆体</option><option value="heavy">厚重黑体</option><option value="mono">等宽字体</option><option value="custom">本机自定义字体</option>',weights=['400','500','600','700','800'].map(v=>'<option value="'+v+'">'+v+'</option>').join(''),effects=['plain','outline','shadow','glow','gradient'].map((v,i)=>'<option value="'+v+'">'+['无字效','描边','投影','发光','渐变'][i]+'</option>').join('');
  panel.innerHTML='<h3>统一整张海报 · 文字与间距</h3><p class="hint">统一上下框的字体与间距；保留每个框首个标题的手动起点，下面依次顺排。不重置为默认顶部留白，保留单列／两列、居中与 Logo 位置。</p><div class="two"><label>大类标题字号<input id="systemTitleSize" type="number" min="10" max="48" value="16"></label><label>岗位字号<input id="systemJobSize" type="number" min="10" max="40" value="13"></label></div><div class="two"><label>标题 → 首行岗位<input id="systemTitleGap" type="number" min="0" max="100" value="8"></label><label>末行岗位 → 下一大类<input id="systemGroupGap" type="number" min="0" max="240" value="24"></label></div><label>岗位行间距<input id="systemRowGap" type="number" min="0" max="60" value="6"></label><details><summary>统一字体、字重与颜色</summary>'+['title','job'].map((role,i)=>{const prefix='system'+(i?'Job':'Title');return '<h4>'+['所有大类标题','所有岗位'][i]+'</h4><label>字体<select id="'+prefix+'Font">'+fonts+'</select></label><label>本机自定义字体名称<input id="'+prefix+'Custom" maxlength="80" placeholder="仅自定义字体需要填写"></label><div class="two"><label>字重<select id="'+prefix+'Weight">'+weights+'</select></label><label>颜色<input id="'+prefix+'Color" type="color"></label></div><label>字效<select id="'+prefix+'Effect">'+effects+'</select></label>'}).join('')+'</details><button id="textSystemPreview" type="button" class="studio-primary">预览 · 统一所有文字与间距</button><p id="textSystemStatus" class="hint" role="status">标题高度自动贴合字号。预览后再应用，一次撤销即可恢复。只统一大类和岗位，不改头图中的字。</p>';pane.prepend(panel);
  const shortcut=document.createElement('button');shortcut.id='openTextSystem';shortcut.type='button';shortcut.textContent='统一文字与间距';$('.zoom-toolbar').prepend(shortcut);shortcut.addEventListener('click',()=>{openRecruitStudioTool('layout');panel.scrollIntoView({block:'nearest'});$('#textSystemPreview').focus({preventScroll:true})});
  const columns=$('#layoutColumns');columns.add(new Option('保留各大类现有列数','keep'),0);columns.value='keep';
  columns.options[0].textContent='沿用各大类的列数设置';
  columns.add(new Option('两列','2-fixed'),columns.querySelector('option[value="2"]'));
  const columnHelp=document.createElement('p');columnHelp.className='hint';columnHelp.hidden=true;columnHelp.textContent='短岗位两列，长岗位独占整行。';columns.closest('label').after(columnHelp);
  columns.addEventListener('change',()=>{columnHelp.hidden=columns.value!=='2-fixed'});
  panel.querySelector('p.hint').textContent='';
  const dialog=document.createElement('dialog');dialog.className='layout-preview-dialog';dialog.id='textSystemDialog';dialog.innerHTML='<h3>统一文字与间距 · 预览</h3><p id="textSystemSummary" class="hint"></p><div class="layout-preview-scroll"></div><div class="layout-preview-actions"><button id="textSystemCancel" type="button">取消 · 保留原样</button><button id="textSystemApply" type="button" class="primary">应用到所有招聘框</button></div>';document.body.append(dialog);let pending=null,lastKind='',lastConfig='',renderingPreview=false;
  const keys=['titleSize','jobSize','titleGap','groupGap','rowGap',...['title','job'].flatMap(role=>['Font','Custom','Weight','Color','Effect'].map(k=>role+k))],input=key=>$('#system'+key[0].toUpperCase()+key.slice(1));
  function read(){return Object.fromEntries(keys.map(key=>[key,['titleSize','jobSize','titleGap','groupGap','rowGap'].includes(key)?Number(input(key).value):input(key).value]))}
  function sync(){if(renderingPreview)return;const enabled=kind==='long'&&blocks.some(b=>b.type==='category'&&!b.hidden);shortcut.hidden=kind!=='long';shortcut.disabled=!enabled;$('#textSystemPreview').disabled=!enabled;const config=getRecruitTextSystem(),signature=JSON.stringify(config);if(kind===lastKind&&signature===lastConfig)return;lastKind=kind;lastConfig=signature;
    const cat=blocks.find(b=>b.type==='category'&&!b.hidden),job=blocks.find(b=>b.type==='job'&&!b.hidden),values={titleSize:cat?.fontSize||16,jobSize:job?.fontSize||13,titleGap:8,groupGap:24,rowGap:6};
    for(const [role,b] of [['title',cat],['job',job]]){const el=b&&canvas.querySelector('[data-id="'+CSS.escape(b.id)+'"]'),glyph=el?.querySelector(role==='title'?'.category-title,.category-label':'.job-label'),color=document.createElement('canvas').getContext('2d');color.fillStyle='#202b35';if(glyph)color.fillStyle=getComputedStyle(glyph).color;values[role+'Color']=/^#[a-f0-9]{6}$/i.test(color.fillStyle)?color.fillStyle:'#202b35';values[role+'Font']=b?.textFont||b?.categoryFont||'system';values[role+'Custom']=b?.textFontCustom||'';values[role+'Effect']=b?.textEffect||'plain';values[role+'Weight']=String(b?.fontWeight||(role==='title'?700:500))}
    Object.assign(values,config);for(const key of keys)if(document.activeElement!==input(key))input(key).value=values[key];
  }
  const base=renderCanvas;renderCanvas=function(){const result=base();sync();return result};
  $('#textSystemPreview').addEventListener('click',()=>{const original=blocks,selection=selectedId;try{const source=JSON.stringify(blocks),plan=planRecruitTextSystem(read());pending={...plan,source,kind};let clone;renderingPreview=true;try{blocks=plan.blocks;renderCanvas();clone=canvas.cloneNode(true)}finally{blocks=original;selectedId=selection;try{renderCanvas()}finally{renderingPreview=false}}clone.removeAttribute('id');clone.style.transform='none';clone.style.margin='0';clone.querySelectorAll('.resize,.selected,.layout-group-selected').forEach(el=>el.classList.contains('resize')?el.remove():el.classList.remove('selected','layout-group-selected'));$('#textSystemSummary').textContent=plan.summary+' 当前画布尚未修改。';const viewport=dialog.querySelector('.layout-preview-scroll'),stage=document.createElement('div');stage.append(clone);viewport.replaceChildren(stage);dialog.showModal();const scale=Math.min(1,(viewport.clientWidth-24)/canvas.offsetWidth);clone.style.transformOrigin='top left';clone.style.transform='scale('+scale+')';stage.style.width=canvas.offsetWidth*scale+'px';stage.style.height=clone.offsetHeight*scale+'px';stage.style.margin='0 auto';viewport.scrollTop=Math.max(0,(plan.blocks.find(b=>b.type==='brand')?.y||0)*scale-16)}catch(error){pending=null;$('#textSystemStatus').textContent='无法预览：'+error.message;toast('排版未修改：'+error.message)}});
  $('#textSystemCancel').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>{if(!dialog.open)pending=null});
  $('#textSystemApply').addEventListener('click',()=>{if(!pending)return;if(pending.kind!==kind||pending.source!==JSON.stringify(blocks)){dialog.close();toast('画布已变化，请重新预览');return}saveHistory();blocks=pending.blocks;dialog.close();renderCanvas();selectBlock(selectedId);saveTemplate();$('#layoutRowGap').value=getRecruitTextSystem().rowGap;$('#textSystemStatus').textContent='已统一所有招聘框；居中与各大类列数保留。可以撤销，也可继续单独微调。';toast('已统一所有标题、岗位和上下间距，可撤销')});
  sync();
});
window.addEventListener('DOMContentLoaded',()=>{
  const canvas=$('#canvas'),cache=new Map();let panMode=false,controlSession=false;
  const background=()=>blocks.find(b=>b.type==='hero'&&!b.hidden),source=b=>b?.assetSrc||aiVisual||assets.poster||'',clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const bottom=document.createElement('div');bottom.className='cover-view-tools';bottom.hidden=true;
  bottom.innerHTML='<button id="coverPanMode" type="button" aria-pressed="false">拖动图片取景</button><button id="coverOpenSettings" type="button">封面适配设置</button><button id="coverResetView" type="button">重置取景</button><span>固定横版 · 导出 900 × 383 px</span>';
  document.querySelector('.editor-shell').append(bottom);
  const panel=document.createElement('section');panel.id='coverViewPanel';panel.hidden=true;
  panel.innerHTML='<h3>封面适配与取景</h3><label>图片显示方式<select id="coverFit"><option value="contain">完整显示 · 不裁图</option><option value="cover">铺满封面 · 裁切边缘</option></select></label><label>图片缩放 <output id="coverZoomValue">100%</output><input id="coverImageZoom" type="range" min="100" max="400" step="1"></label><label>左右位置<input id="coverImageX" type="range" min="0" max="100" step="1"></label><label>上下位置<input id="coverImageY" type="range" min="0" max="100" step="1"></label><label>留白底色<input id="coverFill" type="color"></label><p id="coverViewHint" class="hint"></p><button id="coverViewLock" type="button" class="studio-secondary">锁定取景</button><p class="hint">完整显示保留整张图片，空余位置用底色填充。铺满会裁切边缘，可拖动取景或用滑杆调整。不会移动标题和 Logo，支持撤销。</p>';
  $('#componentMediaPreview').after(panel);
  const followLabel=document.createElement('label');followLabel.textContent='封面图片来源';
  const follow=document.createElement('select');follow.id='coverSourceMode';follow.innerHTML='<option value=main>跟随当前主图 · 换主图后自动同步</option><option value=independent>独立使用封面图片</option>';followLabel.append(follow);panel.prepend(followLabel);
  const sourceNote=document.createElement('p');sourceNote.className='hint';sourceNote.textContent='当前仅适配图片，不会重新 AI 生图。主图自带的标题会保留在图片中；重新横向构图需另行生成。';panel.append(sourceNote);
  const mainSource=()=>{const list=kind==='long'?blocks:templateStates.long;return list?.find(b=>b.type==='hero'&&!b.hidden)?.assetSrc||aiVisual||assets.poster||''};
  const foot=document.querySelector('.canvas-foot>span'),originalFoot=foot.textContent;
  const aiAll=document.querySelector('[data-v2-all]'),aiBackground=document.querySelector('[data-v2-generate=background]'),aiFrame=document.querySelector('[data-v2-card=frame]'),allLabel=aiAll?.textContent,backgroundLabel=aiBackground?.textContent;
  function normalize(){if(kind!=='cover')return;const b=background();if(!b)return;
    if(!b.coverEditVersion){if(b.id==='cover-bg'&&b.name==='主图（锁定）')b.locked=false;b.coverEditVersion=1;b.coverZoom=1;b.coverX=50;b.coverY=50;if(!b.name||b.name==='主图（锁定）')b.name='封面图片'}
    if(b.coverFollowMain===undefined)b.coverFollowMain=true;
    const main=mainSource();
    if(b.coverFollowMain&&main&&b.assetSrc!==main&&!b.locked){
      // Store the resolved source on the block so preview, export and inspector agree.
      Object.assign(b,{assetSrc:main,assetName:'',coverZoom:1,coverX:50,coverY:50});if(b.coverMethod==='main')b.coverFit='cover';else delete b.coverFit;
    }
    Object.assign(b,{x:0,y:0,w:700,h:298});const info=cache.get(source(b));if(info?.ready&&!b.coverFit)b.coverFit=info.width<info.height?'contain':'cover';
  }
  async function load(src){if(!src)throw Error('请先上传或选择封面图片');if(cache.has(src))return cache.get(src).promise;
    const item={ready:false};cache.set(src,item);item.promise=(async()=>{const image=new Image();image.src=src;await image.decode();if(!image.naturalWidth||!image.naturalHeight)throw Error('图片尺寸无法识别');item.width=image.naturalWidth;item.height=image.naturalHeight;item.color='#f7f5ef';
      try{const c=document.createElement('canvas');c.width=c.height=16;const ctx=c.getContext('2d');ctx.drawImage(image,0,0,16,16);const p=ctx.getImageData(0,0,16,16).data,sum=[0,0,0];let count=0;for(let y=0;y<16;y++)for(let x=0;x<16;x++)if(x===0||x===15||y===0||y===15){const i=(y*16+x)*4;if(p[i+3]<128)continue;for(let k=0;k<3;k++)sum[k]+=p[i+k];count++}if(count)item.color='#'+sum.map(v=>Math.round(v/count).toString(16).padStart(2,'0')).join('')}catch(e){}
      item.ready=true;return item;
    })().catch(e=>{item.error=e;throw e});return item.promise;
  }
  window.loadRecruitCoverSource=load;
  window.getRecruitCoverMetrics=function(b=background()){
    const info=cache.get(source(b));if(!info?.ready)return null;const fit=b.coverFit||(info.width<info.height?'contain':'cover'),scale=(fit==='cover'?Math.max(700/info.width,298/info.height):Math.min(700/info.width,298/info.height))*(b.coverZoom||1),w=info.width*scale,h=info.height*scale;
    return {width:w,height:h,freeX:700-w,freeY:298-h,left:(700-w)*(b.coverX??50)/100+(b.coverOffsetX||0),top:(298-h)*(b.coverY??50)/100+(b.coverOffsetY||0),fill:b.coverFill||info.color,fit};
  };
  window.getRecruitCoverBackgroundStyle=function(b){const src=source(b),m=window.getRecruitCoverMetrics(b),quote=String.fromCharCode(39),safe=src.replace(/['<>]/g,ch=>'%'+ch.charCodeAt(0).toString(16)).replaceAll(String.fromCharCode(34),'%22');return 'background-image:'+(src?'url('+quote+safe+quote+')':'none')+';background-size:'+(m?m.width+'px '+m.height+'px':'contain')+';background-position:'+(m?m.left+'px '+m.top+'px':(b.coverX??50)+'% '+(b.coverY??50)+'%')+';background-repeat:no-repeat;background-color:'+(m?.fill||b.coverFill||'#f7f5ef')+';z-index:0;'};
  window.ensureRecruitCoverBackground=async function(){if(kind!=='cover')return;normalize();const b=background(),src=source(b);if(!src)return;await load(src);if(kind==='cover'&&background()===b&&source(b)===src){normalize();renderCanvas()}};
  window.setRecruitCoverView=function(patch,continuous=false){if(kind!=='cover')throw Error('请切换到公众号封面');const b=background();if(!b)throw Error('当前封面没有图片组件');if(b.locked)throw Error('封面取景已锁定，请先解锁');
    const allowed=['coverFit','coverZoom','coverX','coverY','coverFill'];for(const key of Object.keys(patch))if(!allowed.includes(key))throw Error('无效的封面设置');
    if(patch.coverFit&&!['contain','cover'].includes(patch.coverFit))throw Error('请选择铺满或完整显示');
    for(const key of ['coverZoom','coverX','coverY'])if(key in patch&&(!Number.isFinite(patch[key])||patch[key]<(key==='coverZoom'?0.25:0)||patch[key]>(key==='coverZoom'?4:100)))throw Error('取景数值超出范围');
    if('coverFill' in patch&&!/^#[a-f0-9]{6}$/i.test(patch.coverFill))throw Error('请选择有效底色');
    if(!continuous||!controlSession)saveHistory();if(continuous)controlSession=true;Object.assign(b,patch);renderCanvas();saveTemplate();
  };
  window.applyRecruitCoverBackground=async function(src){if(kind!=='cover')throw Error('请先切换到公众号封面');const info=await load(src);if(kind!=='cover')throw Error('页面已切换，请回到公众号封面后重试');let b=background();if(b?.coverEditVersion&&b.locked)throw Error('封面取景已锁定，请先解锁');saveHistory();if(!b){b={id:'cover-bg',type:'hero',x:0,y:0,w:700,h:298};blocks.unshift(b)}Object.assign(b,{assetSrc:src,name:'封面图片',assetName:'',coverFollowMain:src===mainSource(),coverEditVersion:1,coverFit:info.width<info.height?'contain':'cover',coverZoom:1,coverX:50,coverY:50,locked:false});renderCanvas();selectBlock(b.id);saveTemplate();toast('封面图片已适配，可调整铺满、完整显示和取景');return true};
  follow.addEventListener('change',()=>{const b=background();if(kind!=='cover'||!b)return;if(b.locked){follow.value=b.coverFollowMain?'main':'independent';toast('封面取景已锁定，请先解锁再更换来源');return}if(follow.value==='main'&&!mainSource()){follow.value=b.coverFollowMain?'main':'independent';toast('还没有可同步的主图，请先在招聘长图中应用主图');return}saveHistory();b.coverFollowMain=follow.value==='main';renderCanvas();saveTemplate()});
  function sync(){const cover=kind==='cover',b=background();bottom.hidden=!cover;if(!cover)panMode=false;canvas.classList.toggle('cover-pan-mode',cover&&panMode);$('#coverPanMode').setAttribute('aria-pressed',String(panMode));$('#coverPanMode').textContent=panMode?'完成取景 · 返回组件编辑':'拖动图片取景';foot.textContent=cover?'拖动背景调整取景 · 文字和 Logo 单独编辑 · 封面尺寸固定':originalFoot;
    if(aiAll)aiAll.textContent=cover?'生成封面图片 · 1 次生图':allLabel;if(aiBackground)aiBackground.textContent=cover?'生成封面图片':backgroundLabel;if(aiFrame)aiFrame.hidden=cover;
    if(kind==='share'||kind==='share2')foot.textContent=blocks.some(b=>b.shortPosterArt&&!b.hidden)?'短图成品 · 图内文字会随图片导出':'文字仅供排版预览 · PNG / JPG 导出不含文字组件，由上传系统添加文字';
    const selected=blocks.find(b=>b.id===selectedId),show=cover&&selected?.type==='hero';panel.hidden=!show;$('#deleteBlock').hidden=show;
    for(const button of bottom.querySelectorAll('button'))button.disabled=!b;$('#coverPanMode').disabled=!b||!!b.locked;$('#coverResetView').disabled=!b||!!b.locked;
    if(!show)return;follow.value=b.coverFollowMain?'main':'independent';$('#heroOptions').hidden=true;document.querySelector('.inspector .studio-panel-heading h2').textContent='封面图片设置';$('#studioSelection').textContent='正在编辑：封面图片 · '+(b.coverFollowMain?'跟随当前主图':'独立图片')+' · 固定横版取景';$('#componentReplaceMedia').textContent='替换封面图片';
    const m=window.getRecruitCoverMetrics(b),values={coverFit:b.coverFit||'contain',coverImageZoom:Math.round((b.coverZoom||1)*100),coverImageX:b.coverX??50,coverImageY:b.coverY??50,coverFill:m?.fill||b.coverFill||'#f7f5ef'};
    for(const [id,value] of Object.entries(values))if(document.activeElement!==$('#'+id))$('#'+id).value=value;$('#coverZoomValue').textContent=values.coverImageZoom+'%';
    for(const id of ['coverSourceMode','coverFit','coverImageZoom','coverImageX','coverImageY','coverFill'])$('#'+id).disabled=!!b.locked;$('#coverImageX').disabled=!!b.locked||!m||Math.abs(m.freeX)<.5;$('#coverImageY').disabled=!!b.locked||!m||Math.abs(m.freeY)<.5;$('#coverViewLock').textContent=b.locked?'解锁取景':'锁定取景';
    $('#coverViewHint').textContent=b.locked?'当前取景已锁定，解锁后可调整。':m?.fit==='contain'?'完整显示保留全图；要上下裁切取景，请切换“铺满封面”或增加缩放。':'已铺满横版封面，可拖动图片选择要保留的区域。';
  }
  function reset(){try{const b=background(),info=cache.get(source(b));window.setRecruitCoverView({coverFit:info?.width<info?.height?'contain':'cover',coverZoom:1,coverX:50,coverY:50});selectBlock(b.id)}catch(e){toast('取景未重置：'+e.message)}}
  $('#coverResetView').addEventListener('click',reset);$('#coverOpenSettings').addEventListener('click',()=>{const b=background();if(b){selectBlock(b.id);window.openRecruitStudioTool?.('component')}});
  $('#coverPanMode').addEventListener('click',()=>{panMode=!panMode;const b=background();if(b)selectBlock(b.id);renderCanvas()});
  $('#coverViewLock').addEventListener('click',()=>{const b=background();if(!b)return;saveHistory();b.locked=!b.locked;if(b.locked)panMode=false;renderCanvas();saveTemplate()});
  for(const [id,key] of [['coverImageZoom','coverZoom'],['coverImageX','coverX'],['coverImageY','coverY'],['coverFill','coverFill']]){
    $('#'+id).addEventListener('input',e=>{try{const value=key==='coverFill'?e.target.value:Number(e.target.value)/(key==='coverZoom'?100:1);window.setRecruitCoverView({[key]:value},true)}catch(error){toast('取景未调整：'+error.message)}});
    $('#'+id).addEventListener('change',()=>{controlSession=false;saveTemplate()});$('#'+id).addEventListener('blur',()=>{controlSession=false});
  }
  $('#coverFit').addEventListener('change',e=>{try{window.setRecruitCoverView({coverFit:e.target.value,coverZoom:1,coverX:50,coverY:50})}catch(error){toast('显示方式未更改：'+error.message)}});
  $('#blockAssetUpload').addEventListener('change',e=>{const b=blocks.find(b=>b.id===selectedId);if(kind!=='cover'||b?.type!=='hero')return;e.stopImmediatePropagation();const file=e.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=async()=>{try{if(kind!=='cover'||!blocks.includes(b))throw Error('编辑页面已变化，请重新选择封面');await window.applyRecruitCoverBackground(reader.result);b.assetName=file.name;renderCanvas();saveTemplate()}catch(error){toast('封面图片未替换：'+error.message)}};reader.onerror=()=>toast('封面图片读取失败，请重新选择文件');reader.readAsDataURL(file)},true);
  window.beginRecruitCoverPan=function(e){if(e.button!==0)return false;const b=background(),hit=e.target.closest('.block');if(!b||!panMode&&hit?.dataset.id!==b.id)return false;e.preventDefault();e.stopImmediatePropagation();if(b.locked){selectBlock(b.id);toast('封面取景已锁定，请先解锁');return true}const m=window.getRecruitCoverMetrics(b);if(!m){selectBlock(b.id);toast('请先选择图片，或等待图片载入后再调整');return true}
    selectedId=b.id;canvas.focus({preventScroll:true});const scale=canvas.getBoundingClientRect().width/canvas.offsetWidth,sx=e.clientX,sy=e.clientY,x=b.coverX??50,y=b.coverY??50,ox=b.coverOffsetX||0,oy=b.coverOffsetY||0,free=!!b.coverMethod||!!b.coverFreePan;let moved=false;canvas.setPointerCapture(e.pointerId);canvas.classList.add('cover-panning');
    const move=ev=>{if(ev.pointerId!==e.pointerId)return;const dx=(ev.clientX-sx)/scale,dy=(ev.clientY-sy)/scale,nx=Math.abs(m.freeX)<.5?x:clamp(x+dx/m.freeX*100,0,100),ny=Math.abs(m.freeY)<.5?y:clamp(y+dy/m.freeY*100,0,100);if(!moved&&(free?Math.abs(dx)+Math.abs(dy)<1:Math.abs(nx-x)+Math.abs(ny-y)<.05))return;if(!moved){saveHistory();moved=true}if(free){b.coverOffsetX=Math.round(ox+dx);b.coverOffsetY=Math.round(oy+dy);b.coverFreePan=true}else{b.coverX=nx;b.coverY=ny}const el=canvas.querySelector('[data-id="'+CSS.escape(b.id)+'"]'),next=window.getRecruitCoverMetrics(b);if(el&&next)el.style.backgroundPosition=next.left+'px '+next.top+'px';};
    const end=ev=>{if(ev.pointerId!==e.pointerId)return;canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',end);canvas.removeEventListener('pointercancel',end);canvas.classList.remove('cover-panning');selectBlock(b.id);if(moved)saveTemplate()};canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);return true;
  };
  canvas.addEventListener('click',e=>{if(kind!=='cover'||!panMode)return;e.preventDefault();e.stopImmediatePropagation();const b=background();if(b&&selectedId!==b.id)selectBlock(b.id)},true);
  const baseRender=renderCanvas;renderCanvas=function(){normalize();const result=baseRender();sync();const b=kind==='cover'?background():null,src=source(b);if(b&&src&&!cache.has(src))load(src).then(()=>{if(kind==='cover'&&source(background())===src)renderCanvas()}).catch(e=>toast('封面图片加载失败：'+e.message+'。请重新选择图片。'));return result};
  const baseSelect=selectBlock;selectBlock=function(id){const result=baseSelect(id);sync();return result};
  renderCanvas();
});

// QR code pixels remain original; caption, frame and ornaments are independent layers.
window.addEventListener('DOMContentLoaded',()=>{
  const canvas=$('#canvas'),panel=document.createElement('section');panel.id='qrPartsPanel';panel.hidden=true;
  panel.innerHTML='<h3>二维码与配套设计</h3><p class="hint">外框围住二维码，小贴图独立放在下方或侧边。文字、真实二维码、外框和小贴图可分别拖动、缩放；二维码不会交给 AI 重画。</p><button id="qrSplitParts" class="studio-secondary" type="button">启用独立组件 · 可撤销</button><div class="qr-part-buttons">'+[['caption','扫码文字'],['code','二维码'],['frame','外框'],['decor','小贴图']].map(([role,name])=>'<button type="button" class="studio-secondary" data-qr-select="'+role+'">'+name+'</button>').join('')+'</div><button id="qrOpenAi" class="studio-secondary" type="button">AI 设计外框 / 小贴图</button><p id="qrPartsStatus" class="hint" role="status"></p>';
  $('#inspectorForm').append(panel);
  const selectedQr=()=>{const b=blocks.find(b=>b.id===selectedId);return b?.type==='qr'?b:blocks.find(q=>q.id===b?.qrOwner&&q.type==='qr')};
  const targetQr=()=>selectedQr()||blocks.find(b=>b.type==='qr'&&!b.hidden);
  function unlocked(q){if(!q||q.hidden)throw Error('请先在招聘长图中添加或选中二维码');if(q.locked||window.isRecruitGroupLocked?.(q))throw Error('二维码已锁定，请先解锁')}
  function split(q,neededRoles=['caption','frame','decor']){
    unlocked(q);
    if(q.qrSeparated){
      // An independently editable child may have been deleted in a saved
      // draft. Restore only the requested missing role, not the code geometry
      // or any existing caption/frame/ornament positioning.
      for(const role of neededRoles){
        if(blocks.some(b=>b.qrOwner===q.id&&b.qrRole===role))continue;
        let id=q.id+'-'+role;while(blocks.some(b=>b.id===id))id+='-new';
        const common={id,qrOwner:q.id,qrRole:role};
        if(role==='decor')blocks.push({...common,type:'text',name:'二维码小贴图',text:'✦　✦　✦',x:q.x,y:q.y+q.h+12,w:q.w,h:24,fontSize:14,align:'center',color:q.color});
        if(role==='frame')blocks.push({...common,type:'asset',name:'二维码外框',x:q.x-8,y:q.y-8,w:q.w+16,h:q.h+16});
        if(role==='caption')blocks.push({...common,type:'text',name:'扫码说明文字',text:'扫码投递，查看职位详情',x:q.x,y:q.y-36,w:q.w,h:24,fontSize:14,align:'center',color:q.color});
      }
      return;
    }
    const el=canvas.querySelector('[data-id="'+CSS.escape(q.id)+'"]'),code=el?.querySelector('.qr'),caption=el?.querySelector('.qr-caption'),decor=el?.querySelector('.qr-decor'),scale=canvas.getBoundingClientRect().width/canvas.offsetWidth;
    const box=canvas.getBoundingClientRect(),position=(node,fallback)=>{if(!node||!scale)return fallback;const r=node.getBoundingClientRect();return {x:(r.left-box.left)/scale,y:(r.top-box.top)/scale,w:r.width/scale,h:r.height/scale}};
    const qr=position(code,{x:q.x+(q.w-70)/2,y:q.y+38,w:70,h:70}),label=position(caption,{x:q.x,y:q.y+12,w:q.w,h:24}),dots=position(decor,{x:qr.x,y:qr.y+qr.h+8,w:qr.w,h:24});
    const id=role=>{let key=q.id+'-'+role;while(blocks.some(b=>b.id===key))key+='-new';return key};
    blocks.push({id:id('caption'),type:'text',qrOwner:q.id,qrRole:'caption',name:'扫码说明文字',text:q.text||'扫码投递，查看职位详情',...label,h:Math.max(24,label.h),fontSize:q.fontSize||14,fontWeight:q.fontWeight||500,color:q.color,textFont:q.textFont,textFontCustom:q.textFontCustom,textEffect:q.textEffect,align:'center'},
      {id:id('frame'),type:'asset',qrOwner:q.id,qrRole:'frame',name:'二维码外框',x:qr.x-8,y:qr.y-8,w:qr.w+16,h:qr.h+16},
      {id:id('decor'),type:'text',qrOwner:q.id,qrRole:'decor',name:'二维码小贴图',text:'✦　✦　✦',...dots,h:Math.max(24,dots.h),fontSize:14,align:'center',color:q.color});
    Object.assign(q,qr,{qrSeparated:true,text:'',name:'二维码（原图）'});
  }
  window.splitRecruitQrParts=function(){const q=targetQr();unlocked(q);if(!q.qrSeparated||['caption','frame','decor'].some(role=>!blocks.some(b=>b.qrOwner===q.id&&b.qrRole===role))){saveHistory();split(q);renderCanvas();selectBlock(q.id);saveTemplate()}return q};
  window.applyRecruitQrMaterial=async function(part,src){
    if(!['qrframe','qrdecor'].includes(part))throw Error('不支持的二维码素材');
    if(kind!=='long')throw Error('请切换到招聘长图应用二维码设计');
    const q=targetQr();unlocked(q);const role=part==='qrframe'?'frame':'decor',target=blocks.find(b=>b.qrOwner===q.id&&b.qrRole===role);
    if(target&&(target.locked||window.isRecruitGroupLocked?.(target)))throw Error('对应装饰组件已锁定，请先解锁');
    // Recheck at the canvas boundary too: older library entries and direct
    // callers must not bypass the current transparency gate.
    const image=new Image();image.src=src;await image.decode();
    if((await window.inspectRecruitQrArtwork(src)).present)throw Error('素材含有二维码或疑似扫码图案，请使用纯装饰素材');
    const transparency=await window.inspectRecruitTransparency(src,part);
    if(transparency.status!=='complete')throw Error('素材透明检查未通过：'+transparency.reason+'；画布未修改');
    if(!blocks.includes(q)||q!==targetQr())throw Error('选中组件已变化，请重新应用');unlocked(q);
    if(target&&!blocks.includes(target)||target?.locked)throw Error('装饰组件已变化或锁定，请重新应用');
    saveHistory();split(q,[role]);const b=blocks.find(b=>b.qrOwner===q.id&&b.qrRole===role);
    if(role==='decor'&&(b.type!=='asset'||!b.assetSrc)){
      const ratio=image.naturalWidth/image.naturalHeight,maxWidth=Math.max(48,Math.min(120,q.w*1.2)),maxHeight=Math.max(40,Math.min(90,q.h*.9)),w=Math.min(maxWidth,maxHeight*ratio),h=w/ratio;
      Object.assign(b,{x:q.x+(q.w-w)/2,y:q.y+q.h+12,w,h});
    }
    Object.assign(b,{type:'asset',assetSrc:src,aiPart:part,text:'',hidden:false});
    renderCanvas();selectBlock(b.id);saveTemplate();
    // Placement must be observable even when the QR is far below the current view.
    document.querySelector('.nav[data-go="canvas"]')?.click();window.openRecruitStudioTool?.('component');
    const el=canvas.querySelector('[data-id="'+CSS.escape(b.id)+'"]');el?.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    return {count:1,id:b.id,ownerId:q.id};
  };
  $('#qrSplitParts').addEventListener('click',()=>{try{window.splitRecruitQrParts()}catch(e){toast('二维码未拆分：'+e.message)}});
  panel.querySelectorAll('[data-qr-select]').forEach(button=>button.addEventListener('click',()=>{try{const q=window.splitRecruitQrParts(),role=button.dataset.qrSelect,b=role==='code'?q:blocks.find(b=>b.qrOwner===q.id&&b.qrRole===role);if(b)selectBlock(b.id)}catch(e){toast('组件未选中：'+e.message)}}));
  $('#qrOpenAi').addEventListener('click',()=>{window.openRecruitStudioStep?.('ai');window.revealRecruitAiCard?.('qrframe')});
  function paint(){for(const b of blocks){const el=canvas.querySelector('[data-id="'+CSS.escape(b.id)+'"]');if(!el)continue;
    if(b.type==='qr'&&b.qrSeparated){el.classList.add('qr-code-separated');const src=b.assetSrc||assets.qr;el.innerHTML='<div class="qr-original">'+(src?'<img alt="原始二维码" src="'+esc(src)+'">':'<span>请上传二维码</span>')+'</div><i class="resize"></i>';el.style.zIndex='6'}
    if(b.qrRole){el.classList.add('qr-part-'+b.qrRole);if(b.qrRole==='frame')el.style.zIndex='1';if(b.qrRole==='decor')el.style.zIndex='5';if(b.qrRole==='caption')el.style.zIndex='6';if(b.qrRole==='frame'&&!b.assetSrc)el.innerHTML='<div class="qr-default-frame"></div><i class="resize"></i>'}
  }}
  function sync(){const q=selectedQr();panel.hidden=!q;if(!q)return;$('#qrSplitParts').hidden=!!q.qrSeparated;$('#qrSplitParts').disabled=!!q.locked;$('#qrPartsStatus').textContent=q.qrSeparated?'四个独立图层，点击上方按钮可精确选中。外框在二维码下层，原二维码保留白色安全边。':'启用后保留当前位置，拆成四个可单独调整的组件。';if(q.qrSeparated&&selectedId===q.id){for(const id of ['blockText','blockFontSize','blockAlign','blockColor','blockWeight'])$('#'+id).closest('label').hidden=true;$('#textTypographyPanel').hidden=true}}
  const baseRender=renderCanvas;renderCanvas=function(){const result=baseRender();paint();sync();return result};
  const baseSelect=selectBlock;selectBlock=function(id){const result=baseSelect(id);sync();return result};
  renderCanvas();
});

// Rotation is document geometry: it survives selection, undo, drafts and raster export.
window.addEventListener('DOMContentLoaded',()=>{
  const canvas=$('#canvas'),panel=document.createElement('section');panel.id='rotationPanel';panel.hidden=true;
  panel.innerHTML='<h3>旋转</h3><label>角度（°）<input id="blockRotation" type="number" min="-180" max="180" step="1" value="0"></label><input id="blockRotationRange" type="range" min="-180" max="180" step="1" value="0" aria-label="拖动调整旋转角度"><div class="rotation-actions"><button type="button" data-turn="-90">左转 90°</button><button type="button" data-turn="90">右转 90°</button><button type="button" data-turn="reset">归零</button></div><p class="hint">也可拖动选框旁的 ↻ 手柄。按住 Shift 按 15° 对齐。</p>';
  $('#componentMediaPreview').after(panel);
  const eligible=b=>b&&!b.hidden&&['logo','asset','person','title','text','job','category','qr'].includes(b.type);
  const locked=b=>!!b?.locked||!!window.isRecruitGroupLocked?.(b);
  const current=()=>blocks.find(b=>b.id===selectedId);
  const normalize=value=>Math.round((((value+180)%360+360)%360-180)*10)/10;
  const angle=b=>Number.isFinite(b?.rotation)?b.rotation:0;
  let session=null;
  function paint(){for(const b of blocks.filter(eligible)){const el=canvas.querySelector('[data-id="'+CSS.escape(b.id)+'"]');if(el){el.style.transform=angle(b)?'rotate('+angle(b)+'deg)':'';el.style.transformOrigin='50% 50%'}}}
  window.refreshRecruitRotationControl=function(){
    canvas.querySelector('.rotation-handle')?.remove();const b=current();
    if(!eligible(b)||locked(b)||window.getRecruitHighlightSelection?.())return;
    const rad=angle(b)*Math.PI/180,distance=b.h/2+24,handle=document.createElement('button');
    handle.className='resize rotation-handle';handle.type='button';handle.dataset.rotationFor=b.id;handle.textContent='↻';handle.title='拖动旋转 · Shift 按 15° 对齐';handle.setAttribute('aria-label','旋转当前组件');
    Object.assign(handle.style,{left:(b.x+b.w/2+Math.sin(rad)*distance-14)+'px',top:(b.y+b.h/2-Math.cos(rad)*distance-14)+'px'});
    canvas.append(handle);
  };
  function sync(){const b=current();panel.hidden=!eligible(b)||!!window.getRecruitHighlightSelection?.();if(!panel.hidden){if(document.activeElement!==$('#blockRotation'))$('#blockRotation').value=angle(b);if(document.activeElement!==$('#blockRotationRange'))$('#blockRotationRange').value=angle(b);for(const el of panel.querySelectorAll('input,button'))el.disabled=locked(b)}window.refreshRecruitRotationControl()};
  window.setRecruitBlockRotation=function(value,continuous=false){
    const b=current();if(!eligible(b))throw Error('请先选择 Logo、文字或图片组件');if(locked(b))throw Error('组件或所属组已锁定，请先解锁');if(!Number.isFinite(value))throw Error('请输入有效旋转角度');
    const next=normalize(value);if(next===angle(b))return;
    if(!continuous||session!==b.id){saveHistory();session=continuous?b.id:null}
    b.rotation=next;renderCanvas();saveTemplate();
  };
  $('#blockRotation').addEventListener('change',e=>{try{window.setRecruitBlockRotation(Number(e.target.value))}catch(error){toast('旋转未调整：'+error.message);sync()}});
  $('#blockRotationRange').addEventListener('input',e=>{try{window.setRecruitBlockRotation(Number(e.target.value),true)}catch(error){toast('旋转未调整：'+error.message);sync()}});
  for(const event of ['change','blur','pointerup','pointercancel'])$('#blockRotationRange').addEventListener(event,()=>{session=null});
  panel.querySelectorAll('[data-turn]').forEach(button=>button.addEventListener('click',()=>{try{window.setRecruitBlockRotation(button.dataset.turn==='reset'?0:angle(current())+Number(button.dataset.turn))}catch(error){toast('旋转未调整：'+error.message)}}));
  window.beginRecruitRotation=function(e){
    const handle=e.target.closest('[data-rotation-for]');if(!handle||e.button!==0)return false;
    e.preventDefault();e.stopImmediatePropagation();const b=current();if(!eligible(b)||b.id!==handle.dataset.rotationFor||locked(b))return true;
    canvas.focus({preventScroll:true});const rect=canvas.getBoundingClientRect(),scale=rect.width/canvas.offsetWidth,cx=rect.left+(b.x+b.w/2)*scale,cy=rect.top+(b.y+b.h/2)*scale;
    const start=Math.atan2(e.clientY-cy,e.clientX-cx),initial=angle(b);let moved=false;
    canvas.setPointerCapture(e.pointerId);
    const move=ev=>{if(ev.pointerId!==e.pointerId||!blocks.includes(b))return;const degrees=initial+(Math.atan2(ev.clientY-cy,ev.clientX-cx)-start)*180/Math.PI,value=normalize(ev.shiftKey?Math.round(degrees/15)*15:degrees);if(!moved&&Math.abs(value-initial)<.2)return;if(!moved){saveHistory();moved=true}b.rotation=value;paint();$('#blockRotation').value=value;$('#blockRotationRange').value=value;window.refreshRecruitRotationControl()};
    const end=ev=>{if(ev.pointerId!==e.pointerId)return;canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',end);canvas.removeEventListener('pointercancel',end);renderCanvas();if(moved)saveTemplate()};
    canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);return true;
  };
  window.resizeRecruitRotatedBlock=function(b,origin,dx,dy,axis,edge){
    const rad=angle(b)*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad),lx=dx*c+dy*s,ly=-dx*s+dy*c;
    const w=axis==='y'?origin.w:Math.max(24,Math.round(origin.w+(edge==='left'?-lx:lx))),h=axis==='x'?origin.h:Math.max(24,Math.round(origin.h+(edge==='top'?-ly:ly)));
    const ox=(w-origin.w)*(edge==='left'?-1:1)/2,oy=(h-origin.h)*(edge==='top'?-1:1)/2;
    Object.assign(b,{w,h,x:origin.x+origin.w/2+ox*c-oy*s-w/2,y:origin.y+origin.h/2+ox*s+oy*c-h/2});
  };
  const baseHeight=window.getRecruitCanvasHeight;window.getRecruitCanvasHeight=function(list=blocks){if(list.some(b=>(b.id==='hero'||b.id==='share-bg')&&b.jobHeroOnly))return jobHeroVisibleHeight(list);const bottom=Math.max(0,...visibleRecruitBlocks(list).filter(eligible).map(b=>{const r=angle(b)*Math.PI/180;return b.y+b.h/2+(Math.abs(b.w*Math.sin(r))+Math.abs(b.h*Math.cos(r)))/2})),padding=list.find(b=>b.id==='canvas-extent')?.bottomPadding??20;return Math.max(baseHeight(list),Math.ceil(bottom+padding))};
  const baseRender=renderCanvas;renderCanvas=function(){const result=baseRender();paint();sync();return result};
  const baseSelect=selectBlock;selectBlock=function(id){if(id!==selectedId)session=null;const result=baseSelect(id);sync();return result};
  renderCanvas();
});

// Downloading is independent of matting and applying: even rejected originals
// remain retrievable. A visible native save link survives a blocked auto-download.
window.addEventListener('DOMContentLoaded',()=>{
  let downloadUrl=null;
  const result=document.createElement('div');result.id='materialDownloadResult';result.setAttribute('role','status');result.hidden=true;
  function rowFor(part,id){
    const row=document.createElement('div');row.className='material-downloads';if(part)row.dataset.materialPart=part;if(id)row.dataset.materialId=id;
    for(const [version,label] of [['current','下载图片'],['original','下载原图'],['report','下载检查信息']]){
      const button=document.createElement('button');button.type='button';button.dataset.materialDownload=version;button.textContent=label;row.append(button);
    }return row;
  }
  const aiPanel=$('.ai-parts-panel-v2'),library=$('#libraryPage');
  function mount(){
    for(const card of aiPanel.querySelectorAll('[data-v2-card]'))if(!card.querySelector('.material-downloads'))(card.querySelector('.studio-ai-fold-body')||card).append(rowFor(card.dataset.v2Card));
    for(const item of library?.querySelectorAll('.lib-item')||[]){if(item.querySelector('.material-downloads'))continue;const id=item.querySelector('[data-lib-use]')?.dataset.libUse;if(id)item.append(rowFor(null,id))}
    window.refreshRecruitMaterialDownloads();
  }
  window.refreshRecruitMaterialDownloads=function(){for(const row of document.querySelectorAll('.material-downloads[data-material-part]')){const ready=!!window.__recruitAiParts?.[row.dataset.materialPart];for(const button of row.querySelectorAll('button'))if(!button.dataset.downloading)button.disabled=!ready}};
  window.downloadRecruitMaterial=async function(options={},parent){
    const file=await window.getRecruitMaterialFile(options);
    if(!file?.blob?.size)throw Error('素材文件为空，无法下载');
    const url=URL.createObjectURL(file.blob),previous=downloadUrl;downloadUrl=url;
    result.replaceChildren();result.hidden=false;result.append('文件已准备好，若未自动下载，请点击：');
    const link=document.createElement('a');link.href=url;link.download=file.filename;link.textContent='保存 '+file.filename;result.append(link);
    (parent?.isConnected?parent:aiPanel).append(result);
    if(previous)URL.revokeObjectURL(previous);
    link.click();return {...file,url};
  };
  document.addEventListener('click',async e=>{
    const button=e.target.closest('[data-material-download]');if(!button)return;e.preventDefault();e.stopPropagation();
    const row=button.closest('.material-downloads'),part=row.dataset.materialPart;
    const options={version:button.dataset.materialDownload,...(row.dataset.materialId?{id:row.dataset.materialId}:{kind:part,src:window.__recruitAiParts?.[part]})};
    button.dataset.downloading='true';button.disabled=true;
    try{await window.downloadRecruitMaterial(options,row);toast('文件已准备好，已请求下载')}
    catch(error){result.hidden=false;result.textContent='下载未完成：'+error.message+'。请重新点击下载，或在素材库选择对应图片。';row.append(result);toast('素材下载未完成：'+error.message)}
    finally{delete button.dataset.downloading;button.disabled=false;window.refreshRecruitMaterialDownloads()}
  });
  const observer=new MutationObserver(mount);observer.observe(aiPanel,{childList:true,subtree:true,attributes:true,attributeFilter:['src','hidden']});
  if(library)observer.observe(library,{childList:true,subtree:true});
  window.addEventListener('pagehide',()=>{if(downloadUrl)URL.revokeObjectURL(downloadUrl)});
  mount();
});

// Category artwork has its own box geometry; changing text never squeezes it.
window.addEventListener('DOMContentLoaded',()=>{
  window.planRecruitCategoryResize=function(b,origin,dx,dy,axis,edge){
    const rad=(Number(b.rotation)||0)*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad),lx=dx*c+dy*s,ly=-dx*s+dy*c,sx=axis==='y'?0:edge==='left'?-1:1,sy=axis==='x'?0:edge==='top'?-1:1;
    let w=origin.w,h=origin.h;
    if(b.categoryAspectLocked===true){
      const ratio=origin.w/origin.h,dw=sx?lx*sx/origin.w:0,dh=sy?ly*sy/origin.h:0,delta=!sx?dh:!sy?dw:Math.abs(dw)>=Math.abs(dh)?dw:dh;
      w=Math.min(Math.min(2000,1200*ratio),Math.max(Math.max(24,24*ratio),origin.w*(1+delta)));h=w/ratio;
    }else{if(sx)w=Math.max(24,Math.min(2000,origin.w+lx*sx));if(sy)h=Math.max(24,Math.min(1200,origin.h+ly*sy))}
    const ox=(w-origin.w)*sx/2,oy=(h-origin.h)*sy/2,round=n=>Math.round(n*1000)/1000;
    return {w:round(w),h:round(h),x:round(origin.x+origin.w/2+ox*c-oy*s-w/2),y:round(origin.y+origin.h/2+ox*s+oy*c-h/2)};
  };
  const panel=document.createElement('section');panel.id='categoryFrameGeometry';panel.hidden=true;
  panel.innerHTML='<h4>外框尺寸 · 不改变字号</h4><div class="two"><label>外框宽度（px）<input id="categoryFrameWidth" type="number" min="24" max="2000" step="1"></label><label>外框高度（px）<input id="categoryFrameHeight" type="number" min="24" max="1200" step="1"></label></div><label>图片显示方式<select id="categoryFrameFit"><option value="fill">铺满外框 · 宽高独立调整</option><option value="contain">完整显示 · 保持图片比例</option></select></label><button id="categoryFrameApply" type="button">应用外框尺寸</button><button id="categoryFrameNatural" type="button">按素材比例恢复外框</button><p class="hint">拖动选框右侧调宽、底部调高。框和标题仍可整组移动；字号、岗位宽度不变，框高变化后下方内容顺排。使用上方的“应用范围”可统一同框或全部大类，支持撤销。</p>';
  $('#componentMediaPreview').after(panel);
  const scopeLabel=document.createElement('label');scopeLabel.textContent='应用范围';
  const scopeSelect=$('#categoryTypeScope').cloneNode(true);scopeSelect.id='categoryFrameScope';scopeSelect.value='current';scopeLabel.append(scopeSelect);
  panel.querySelector('h4').after(scopeLabel);
  panel.querySelector('.hint').textContent='拖动选框右侧调宽、底部调高，仅改变标题外框；下方岗位的位置、宽度和行距保持不变。需要联动排列时，请使用对齐或自动排版。可统一同框或全部大类，支持撤销。';
  const effective=b=>({...getRecruitPosterLook(),...b?.categoryLook});
  const eligible=b=>b&&!b.hidden&&b.type==='category'&&effective(b).categoryMode!=='title'&&['ai','outline','pill','tag'].includes(effective(b).categoryStyle);
  document.addEventListener('input',event=>{
    const key={blockW:'w',blockH:'h'}[event.target.id],b=blocks.find(b=>b.id===selectedId);if(!key||!eligible(b)||b.categoryAspectLocked===undefined)return;
    event.stopImmediatePropagation();if(b.locked||window.isRecruitGroupLocked?.(b))return selectBlock(b.id);
    const value=Number(event.target.value),ratio=b.w/b.h,width=key==='w',other=b.categoryAspectLocked?(width?value/ratio:value*ratio):b[width?'h':'w'];
    if(!Number.isFinite(value)||value<24||value>(width?2000:1200)||other<24||other>(width?1200:2000))return;
    saveHistory();b[key]=value;if(b.categoryAspectLocked)b[width?'h':'w']=Math.round(other*1000)/1000;else b.categoryLook={...b.categoryLook,categoryFit:'fill'};b.categoryBoxHeight=b.h;renderCanvas();selectBlock(b.id);saveTemplate();
  },true);
  window.setRecruitCategoryFrameSize=function(id,settings,scope='current'){
    const selected=blocks.find(b=>b.id===id);if(!eligible(selected))throw Error('请先选择带外框的大类标题');
    if(!['current','frame','all'].includes(scope))throw Error('请选择有效的应用范围');
    const width=Number(settings.width),height=Number(settings.height),fit=settings.fit||'fill';
    if(!Number.isFinite(width)||width<24||width>2000||!Number.isFinite(height)||height<24||height>1200||!['fill','contain'].includes(fit))throw Error('外框宽度请填 24–2000，高度请填 24–1200');
    const targets=blocks.filter(b=>eligible(b)&&(scope==='all'||scope==='frame'&&b.layoutFrame===selected.layoutFrame||b.id===id));
    const unlocked=targets.filter(b=>!b.locked&&!window.isRecruitGroupLocked?.(b));if(!unlocked.length)throw Error('外框或大类组已锁定，请先解锁');
    const ids=new Set(unlocked.map(b=>b.id)),original=blocks;let plan;
    try{
      blocks=JSON.parse(JSON.stringify(original));
      for(const b of blocks.filter(b=>ids.has(b.id)).sort((a,b)=>b.y-a.y)){
        const center=b.x+b.w/2;
        b.x=center-width/2;b.w=width;b.h=height;b.categoryBoxHeight=height;b.categoryLook={...b.categoryLook,categoryFit:fit};
      }
      plan=blocks;
    }finally{blocks=original}
    saveHistory();blocks=plan;renderCanvas();selectBlock(id);saveTemplate();
    toast('已调整 '+ids.size+' 个外框，字号和岗位位置、尺寸不变，可撤销');return {count:ids.size};
  };
  window.restoreRecruitCategoryFrameRatio=async function(id=selectedId,scope='current'){
    const b=blocks.find(b=>b.id===id),src=effective(b).categorySkin;if(!eligible(b)||!src||effective(b).categoryStyle!=='ai')throw Error('请先选中使用 AI 底图的大类外框');
    const width=b.w,image=new Image();image.src=src;await image.decode();
    if(!blocks.includes(b)||b.w!==width||effective(b).categorySkin!==src)throw Error('外框已变化，请重新恢复比例');
    const height=Math.max(Math.ceil((b.fontSize||16)*1.5+8),Math.round(width*image.naturalHeight/image.naturalWidth));
    return window.setRecruitCategoryFrameSize(id,{width,height,fit:'fill'},scope);
  };
  function sync(){
    const b=blocks.find(b=>b.id===selectedId);panel.hidden=!eligible(b);if(panel.hidden)return;
    const values={categoryFrameWidth:b.w,categoryFrameHeight:b.h,categoryFrameFit:effective(b).categoryFit||'contain'};
    for(const [id,value]of Object.entries(values))if(document.activeElement!==$('#'+id))$('#'+id).value=value;
    const locked=b.locked||window.isRecruitGroupLocked?.(b);for(const control of panel.querySelectorAll('input,select,button'))control.disabled=!!locked;
    $('#categoryFrameFit').closest('label').hidden=effective(b).categoryStyle!=='ai';$('#categoryFrameNatural').hidden=effective(b).categoryStyle!=='ai';
  }
  $('#categoryFrameApply').addEventListener('click',()=>{try{window.setRecruitCategoryFrameSize(selectedId,{width:$('#categoryFrameWidth').value,height:$('#categoryFrameHeight').value,fit:$('#categoryFrameFit').value},scopeSelect.value)}catch(e){toast('外框尺寸未调整：'+e.message)}});
  $('#categoryFrameNatural').addEventListener('click',async()=>{const button=$('#categoryFrameNatural');button.disabled=true;try{await window.restoreRecruitCategoryFrameRatio(selectedId,scopeSelect.value)}catch(e){toast('外框比例未恢复：'+e.message)}finally{sync()}});
  const baseRender=renderCanvas;renderCanvas=function(){const result=baseRender();sync();return result};
  const baseSelect=selectBlock;selectBlock=function(id){const result=baseSelect(id);sync();return result};
  sync();
});

// Spacing-only editing uses visual positions, never the data/import array order.
window.addEventListener('DOMContentLoaded',()=>{
  const canvas=$('#canvas'),copy=value=>JSON.parse(JSON.stringify(value));
  const bottom=g=>Math.max(...g.members.map(b=>b.y+b.h));
  const locked=g=>g.cat.layoutLocked||g.frame?.locked||g.members.some(b=>b.locked);
  const median=(values,fallback)=>{const a=values.filter(n=>Number.isFinite(n)&&n>=0).sort((a,b)=>a-b);return a.length?Math.round(a[Math.floor(a.length/2)]):fallback};
  // Infer column bands, not exact x coordinates. Manual nudges are not new columns.
  // If bands are ambiguous, preserve existing visual rows rather than blocking preview.
  function visualRows(g){
    const jobs=g.members.filter(b=>b.type==='job').sort((a,b)=>a.y-b.y||a.x-b.x);
    if(!jobs.length)return [];
    const xs=jobs.map(b=>b.x).sort((a,b)=>a-b),width=Math.min(...jobs.map(b=>b.w));
    const tolerance=Math.max(24,Math.min(width*.4,(g.frame?.w||500)*.15));
    if(xs.at(-1)-xs[0]<=tolerance)return jobs.map(b=>[b]);
    let split=1;for(let i=2;i<xs.length;i++)if(xs[i]-xs[i-1]>xs[split]-xs[split-1])split=i;
    const gap=xs[split]-xs[split-1],right=xs[split],cut=(right+xs[split-1])/2;
    const spread=Math.max(xs[split-1]-xs[0],xs.at(-1)-right);
    if(gap<tolerance||spread>Math.max(tolerance,gap*.75)){
      const rows=[];
      for(const b of jobs){const row=rows.at(-1),sameRow=row&&Math.abs(b.y-row[0].y)<=Math.min(b.h,...row.map(j=>j.h))*.5&&row.every(j=>b.x>=j.x+j.w||j.x>=b.x+b.w);if(sameRow)row.push(b);else rows.push([b])}
      rows.conservative=true;return rows;
    }
    const spans=jobs.filter(b=>b.x<cut&&b.w>width*1.35&&b.x+b.w>right+8),rows=[];
    let remaining=jobs.filter(b=>!spans.includes(b));
    function section(list){const left=list.filter(b=>b.x<cut),rightJobs=list.filter(b=>b.x>=cut);for(let i=0;i<Math.max(left.length,rightJobs.length);i++)rows.push([left[i],rightJobs[i]].filter(Boolean))}
    for(const span of spans){section(remaining.filter(b=>b.y<span.y));remaining=remaining.filter(b=>b.y>=span.y);rows.push([span])}
    section(remaining);return rows;
  }
  function context(id=selectedId,list=blocks){const gs=recruitLayout.groups(copy(list)),b=list.find(b=>b.id===id);return {gs,active:gs.find(g=>g.id===id||g.members.some(m=>m.id===id))||gs.find(g=>g.frame?.id===(b?.layoutFrame||b?.id))}}
  function estimate(id=selectedId){
    const {gs,active}=context(id),targets=active?gs.filter(g=>g.frame?.id===active.frame?.id).sort((a,b)=>a.cat.y-b.cat.y):gs;
    const row=[],title=[],group=[];
    targets.forEach((g,i)=>{const rows=visualRows(g);if(rows.length)title.push(Math.min(...rows[0].map(b=>b.y))-g.cat.y-g.cat.h);for(let j=1;j<rows.length;j++)row.push(Math.min(...rows[j].map(b=>b.y))-Math.max(...rows[j-1].map(b=>b.y+b.h)));if(i&&targets[i-1].frame===g.frame)group.push(g.cat.y-bottom(targets[i-1]))});
    return {rowGap:Math.min(60,median(row,6)),titleGap:Math.min(100,median(title,8)),groupGap:Math.min(240,median(group,24))};
  }
  function plan(options={}){
    if(kind!=='long')throw Error('请切换到招聘长图');
    const next=copy(blocks),gs=recruitLayout.groups(next),active=context(options.activeId).active;
    if(!gs.length)throw Error('请先导入岗位');
    const scope=options.scope||'frame';if(!['all','frame','group'].includes(scope))throw Error('请选择整理范围');
    if(scope!=='all'&&!active?.frame)throw Error('请先选中一个大类或岗位');
    for(const [key,max]of [['rowGap',60],['titleGap',100],['groupGap',240]])if(!Number.isFinite(options[key])||options[key]<0||options[key]>max)throw Error('间距须为 0–'+max+' px 内的有效数值');
    const targets=gs.filter(g=>scope==='all'||scope==='frame'&&g.frame?.id===active.frame.id||scope==='group'&&g.id===active.id);
    if(targets.some(g=>!g.frame))throw Error('有大类尚未关联招聘框，请先确认分组');
    if(targets.some(locked))throw Error('整理范围内有锁定组，请先解锁或缩小范围');
    let count=0,grown=0;const conservative=[];
    const frames=[...new Set(targets.map(g=>g.frame))].sort((a,b)=>a.y-b.y);
    for(const frame of frames){
      const categories=gs.filter(g=>g.frame===frame).sort((a,b)=>a.cat.y-b.cat.y);
      let cursor=null;
      for(const g of categories){
        const target=targets.includes(g);
        if(!target&&cursor===null)continue;
        if(target){
          const rows=visualRows(g),newY=cursor??g.cat.y;g.cat.y=newY;if(rows.conservative)conservative.push(g.cat.text||g.id);
          let y=newY+g.cat.h+options.titleGap;
          for(const row of rows){for(const b of row)b.y=y;y+=Math.max(...row.map(b=>b.h))+options.rowGap}
          cursor=bottom(g)+options.groupGap;count++;
        }else{
          // Later categories follow as whole groups, without reordering their jobs.
          const dy=cursor-g.cat.y;if(Math.abs(dy)>.01&&locked(g))throw Error('下方“'+g.cat.text+'”已锁定，无法顺延；请先解锁');
          for(const b of g.members)b.y+=dy;cursor=bottom(g)+options.groupGap;
        }
      }
      const oldBottom=frame.y+frame.h,growth=Math.max(0,Math.ceil(Math.max(...categories.map(bottom))+24-oldBottom));
      if(growth){
        const later=next.filter(b=>b!==frame&&b.type!=='config'&&b.layoutFrame!==frame.id&&b.y>=oldBottom-.5);
        if(later.some(b=>b.locked||gs.some(g=>g.members.includes(b)&&locked(g))))throw Error('招聘框需要加高，但下方有锁定组件，请先解锁');
        frame.h+=growth;for(const b of later)b.y+=growth;grown+=growth;
      }
    }
    return {blocks:next,summary:'整理 '+count+' 个大类：岗位行距 '+options.rowGap+' px，标题到岗位 '+options.titleGap+' px，大类之间 '+options.groupGap+' px。保留手动顺序、左右位置、字号和列数；可识别的左右对应行对齐。'+(conservative.length?'“'+conservative.join('、')+'”有自由摆放的位置，按现有行整理，不重新分列。':'')+(grown?'为容纳内容，招聘框加高共 '+grown+' px，下方组件顺延。':'')};
  }
  window.planRecruitSpacingOnly=plan;
  window.estimateRecruitSpacingOnly=estimate;
  const panel=document.createElement('section');panel.id='spacingOnlyPanel';panel.className='layout-panel';
  panel.innerHTML='<h3>保留手动排法 · 只整理间距</h3><p class="hint">不重新排序、不重新分列，只对齐上下间距。先预览，再决定是否应用。</p><button id="spacingOnlyPreview" type="button" class="studio-primary">只整理上下间距 · 预览</button><button id="spacingOnlyUndo" type="button">↶ 撤销上一步</button><p id="spacingOnlyStatus" class="hint" role="status"></p>';
  $('.layout-panel').parentElement.prepend(panel);
  const shortcut=document.createElement('button');shortcut.id='categorySpacingOnly';shortcut.type='button';shortcut.className='studio-secondary';shortcut.textContent='只整理上下间距 · 保留顺序';$('#categoryTypePanel').prepend(shortcut);
  const dialog=document.createElement('dialog');dialog.id='spacingOnlyDialog';dialog.className='layout-preview-dialog';dialog.setAttribute('aria-labelledby','spacingOnlyHeading');
  dialog.innerHTML='<h3 id="spacingOnlyHeading">只整理上下间距 · 预览</h3><p class="hint">已按当前摆放位置估算间距，可改数值。保留各框首个标题的起点；不改左右位置和顺序。</p><label>应用范围<select id="spacingOnlyScope"><option value="group">当前大类</option><option value="frame" selected>当前招聘框</option><option value="all">整张海报</option></select></label><div class="two"><label>岗位行距（px）<input id="spacingOnlyRowGap" type="number" min="0" max="60"></label><label>标题到岗位（px）<input id="spacingOnlyTitleGap" type="number" min="0" max="100"></label></div><label>大类之间（px）<input id="spacingOnlyGroupGap" type="number" min="0" max="240"></label><p id="spacingOnlySummary" class="hint" role="status"></p><div class="layout-preview-scroll"></div><div class="layout-preview-actions"><button id="spacingOnlyCancel" type="button">取消 · 保留原样</button><button id="spacingOnlyApply" type="button" class="primary">应用间距</button></div>';
  document.body.append(dialog);let pending=null,origin=null,activeId=null;
  function update(){
    pending=null;$('#spacingOnlyApply').disabled=true;const viewport=dialog.querySelector('.layout-preview-scroll');viewport.replaceChildren();
    try{
      if(origin.kind!==kind||origin.source!==JSON.stringify(blocks))throw Error('画布已变化，请关闭后重新预览');
      const read=suffix=>{const input=$('#spacingOnly'+suffix);if(!input.value.trim())throw Error('请填写完整的间距数值');return Number(input.value)};
      const result=plan({activeId,scope:$('#spacingOnlyScope').value,rowGap:read('RowGap'),titleGap:read('TitleGap'),groupGap:read('GroupGap')});
      const clone=canvas.cloneNode(true);clone.removeAttribute('id');clone.style.transform='none';clone.style.margin='0';clone.setAttribute('aria-hidden','true');
      clone.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));clone.querySelectorAll('.resize').forEach(el=>el.remove());clone.querySelectorAll('.selected,.layout-group-selected').forEach(el=>el.classList.remove('selected','layout-group-selected'));
      for(const b of result.blocks){const el=clone.querySelector('[data-id="'+CSS.escape(b.id)+'"]');if(el)Object.assign(el.style,{left:b.x+'px',top:b.y+'px',width:b.w+'px',height:b.h+'px'})}
      clone.style.height=getRecruitCanvasHeight(result.blocks)+'px';const stage=document.createElement('div');stage.append(clone);viewport.append(stage);
      const scale=Math.max(.05,Math.min(1,(viewport.clientWidth-24)/canvas.offsetWidth));clone.style.transformOrigin='top left';clone.style.transform='scale('+scale+')';stage.style.width=canvas.offsetWidth*scale+'px';stage.style.height=clone.offsetHeight*scale+'px';stage.style.margin='0 auto';
      const start=result.blocks.find(b=>b.id===activeId);viewport.scrollTop=Math.max(0,(start?.y||0)*scale-16);
      for(const b of result.blocks.filter(b=>b.type==='brand'&&b.frameSkin))Promise.resolve(window.refreshRecruitFrameSkin?.(b,clone.querySelector('[data-id="'+CSS.escape(b.id)+'"]'))).catch(()=>{});
      pending=result;$('#spacingOnlySummary').textContent=result.summary+' 当前原稿尚未修改。';$('#spacingOnlyApply').disabled=false;
    }catch(e){$('#spacingOnlySummary').textContent='无法预览：'+e.message+'，画布未修改。'}
  }
  function open(){try{
    const values=estimate(),ctx=context();activeId=ctx.active?.id||null;origin={source:JSON.stringify(blocks),kind};
    $('#spacingOnlyScope').value=activeId?'frame':'all';for(const [id,key]of [['RowGap','rowGap'],['TitleGap','titleGap'],['GroupGap','groupGap']])$('#spacingOnly'+id).value=values[key];
    dialog.showModal();update();
  }catch(e){toast('无法预览间距：'+e.message+'，画布未修改。')}}
  $('#spacingOnlyPreview').onclick=shortcut.onclick=open;
  for(const id of ['Scope','RowGap','TitleGap','GroupGap'])$('#spacingOnly'+id).addEventListener(id==='Scope'?'change':'input',update);
  $('#spacingOnlyCancel').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{pending=null;origin=null});
  window.addEventListener('resize',()=>{if(dialog.open&&origin)update()});
  $('#spacingOnlyApply').onclick=()=>{
    if(!pending)return;if(origin.kind!==kind||origin.source!==JSON.stringify(blocks)){pending=null;$('#spacingOnlyApply').disabled=true;$('#spacingOnlySummary').textContent='画布已变化，请关闭后重新预览，未应用旧结果。';return}
    const result=pending;saveHistory();blocks=result.blocks;dialog.close();renderCanvas();selectBlock(selectedId);saveTemplate();$('#spacingOnlyStatus').textContent='已整理上下间距，手动顺序保留。可撤销上一步恢复原位置。';toast('上下间距已应用，可撤销');
  };
  $('#spacingOnlyUndo').onclick=()=>{$('#canvasUndo').click();$('#spacingOnlyStatus').textContent='已撤销上一步，可继续手动调整或重新预览间距。'};
  function sync(){const enabled=kind==='long'&&blocks.some(b=>b.type==='category'&&!b.hidden);$('#spacingOnlyPreview').disabled=!enabled;shortcut.disabled=!enabled;$('#spacingOnlyUndo').disabled=!history.length}
  const baseRender=renderCanvas;renderCanvas=function(){const result=baseRender();sync();return result};
  sync();
});

// Image handles are canvas chrome, not children of the artwork: image layers,
// clipping and rotation must never hide the controls or steal their gestures.
window.addEventListener('DOMContentLoaded',()=>{
  const canvas=$('#canvas'),round=n=>Math.round(n*100)/100;
  const eligible=b=>!!b&&!b.hidden&&['asset','logo','person'].includes(b.type);
  const locked=b=>!!b?.locked||!!window.isRecruitGroupLocked?.(b);
  const current=()=>blocks.find(b=>b.id===selectedId);
  const ratio=b=>Number.isFinite(b.resizeRatio)&&b.resizeRatio>0?b.resizeRatio:b.w/b.h;
  window.canRecruitImageResize=eligible;
  const panel=document.createElement('section');panel.id='imageResizePanel';panel.hidden=true;
  panel.innerHTML='<h3>图片尺寸</h3><label class="studio-inline"><input id="imageAspectLock" type="checkbox" checked>锁定宽高比例</label><p id="imageResizeHint" class="hint">拖动选框四角或四边拉大、缩小；锁定时修改宽高数字也会等比例变化。</p>';
  $('#componentMediaPreview').after(panel);
  let numericSession=null;
  window.planRecruitImageResize=function(b,origin,dx,dy,sx=1,sy=1){
    const rad=(Number(b.rotation)||0)*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad),lx=dx*c+dy*s,ly=-dx*s+dy*c;
    let w=origin.w,h=origin.h;
    if(b.aspectRatioLocked!==false){
      const r=ratio(b),dw=sx?lx*sx/origin.w:0,dh=sy?ly*sy/origin.h:0;
      const delta=!sx?dh:!sy?dw:Math.abs(dw)>=Math.abs(dh)?dw:dh;
      w=Math.min(Math.min(16000,16000*r),Math.max(Math.max(24,24*r),origin.w*(1+delta)));h=w/r;
    }else{if(sx)w=Math.max(24,Math.min(16000,origin.w+lx*sx));if(sy)h=Math.max(24,Math.min(16000,origin.h+ly*sy))}
    const ox=(w-origin.w)*sx/2,oy=(h-origin.h)*sy/2;
    return {w:round(w),h:round(h),x:round(origin.x+origin.w/2+ox*c-oy*s-w/2),y:round(origin.y+origin.h/2+ox*s+oy*c-h/2)};
  };
  function paintImage(b,el){if(b.imageResizeFit!=='fill'||!el)return;for(const img of el.querySelectorAll('img'))Object.assign(img.style,{width:'100%',height:'100%',maxWidth:'none',maxHeight:'none',objectFit:'fill'});if(b.type==='person')el.style.backgroundSize='100% 100%'}
  window.refreshRecruitImageResizeHandles=function(){
    canvas.querySelectorAll('[data-image-resize]').forEach(n=>n.remove());const b=current();
    if(!eligible(b)||locked(b)||window.getRecruitHighlightSelection?.())return;
    const node=canvas.querySelector('[data-id="'+CSS.escape(b.id)+'"]');if(!node)return;
    node.classList.add('image-resize-selected');
    const scale=canvas.getBoundingClientRect().width/canvas.offsetWidth||1,size=24/scale,rad=(Number(b.rotation)||0)*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);
    for(const [name,sx,sy,label]of [['nw',-1,-1,'左上角'],['n',0,-1,'上边'],['ne',1,-1,'右上角'],['e',1,0,'右边'],['se',1,1,'右下角'],['s',0,1,'下边'],['sw',-1,1,'左下角'],['w',-1,0,'左边']]){
      const handle=document.createElement('button'),x=sx*b.w/2,y=sy*b.h/2;handle.type='button';handle.className='resize image-resize-handle';handle.dataset.imageResize=name;handle.dataset.resizeX=sx;handle.dataset.resizeY=sy;
      handle.title='拖动'+label+'缩放图片';handle.setAttribute('aria-label',handle.title);
      const angle=((Math.atan2(sy,sx)*180/Math.PI+(Number(b.rotation)||0))%180+180)%180,index=Math.round(angle/45)%4;
      Object.assign(handle.style,{left:(b.x+b.w/2+x*c-y*s-size/2)+'px',top:(b.y+b.h/2+x*s+y*c-size/2)+'px',width:size+'px',height:size+'px',cursor:['ew-resize','nwse-resize','ns-resize','nesw-resize'][index],'--image-handle-scale':1/scale});canvas.append(handle);
    }
  };
  function sync(){const b=current();panel.hidden=!eligible(b)||!!window.getRecruitHighlightSelection?.();if(!panel.hidden){$('#imageAspectLock').checked=b.aspectRatioLocked!==false;$('#imageAspectLock').disabled=locked(b);$('#imageResizeHint').textContent=locked(b)?'组件或所属组已锁定，请先解锁。':b.aspectRatioLocked===false?'自由拉伸：拖动四角或四边；宽高数字可分别修改。':'等比例缩放：拖动四角或四边；修改宽度时高度同步，反之亦然。'}window.refreshRecruitImageResizeHandles()}
  $('#imageAspectLock').onchange=e=>{const b=current();if(!eligible(b)||locked(b))return sync();saveHistory();b.aspectRatioLocked=e.target.checked;if(e.target.checked)b.resizeRatio=b.w/b.h;numericSession=null;renderCanvas();saveTemplate()};
  window.setRecruitImageSize=function(id,key,value,continuous=false){
    const b=blocks.find(b=>b.id===id);if(!eligible(b)||!['w','h'].includes(key))throw Error('请先选择图片素材');if(locked(b))throw Error('组件或所属组已锁定，请先解锁');
    if(!Number.isFinite(value)||value<24||value>16000)throw Error('图片宽高请填写 24–16000 px');
    const r=ratio(b),patch={[key]:value};if(b.aspectRatioLocked!==false)patch[key==='w'?'h':'w']=round(key==='w'?value/r:value*r);
    if(Object.values(patch).some(n=>n<24||n>16000))throw Error('等比例后的宽高需保持在 24–16000 px 内');
    if(Object.keys(patch).every(k=>b[k]===patch[k]))return;
    if(!continuous||numericSession!==id+key){saveHistory();numericSession=continuous?id+key:null}
    if(b.aspectRatioLocked!==false)b.resizeRatio=r;else b.imageResizeFit='fill';Object.assign(b,patch);if(selectedId===id){$('#blockW').value=b.w;$('#blockH').value=b.h}renderCanvas();saveTemplate();
  };
  document.addEventListener('input',e=>{const key={blockW:'w',blockH:'h'}[e.target.id],b=current();if(!key||!eligible(b))return;e.stopImmediatePropagation();const value=Number(e.target.value);if(!Number.isFinite(value)||value<24||value>16000)return;try{window.setRecruitImageSize(b.id,key,value,true)}catch(error){toast('图片未缩放：'+error.message);sync()}},true);
  for(const id of ['blockW','blockH'])for(const event of ['change','blur'])$('#'+id).addEventListener(event,()=>{numericSession=null});
  window.beginRecruitImageResize=function(e){
    const handle=e.target.closest('[data-image-resize]');if(!handle||e.button!==0)return false;e.preventDefault();e.stopImmediatePropagation();const b=current();if(!eligible(b)||locked(b))return true;
    const scale=canvas.getBoundingClientRect().width/canvas.offsetWidth||1,origin={x:b.x,y:b.y,w:b.w,h:b.h},sx=Number(handle.dataset.resizeX),sy=Number(handle.dataset.resizeY),startX=e.clientX,startY=e.clientY;let moved=false;
    canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
    const move=ev=>{if(ev.pointerId!==e.pointerId||!blocks.includes(b)||locked(b))return;const dx=(ev.clientX-startX)/scale,dy=(ev.clientY-startY)/scale;if(!moved&&Math.abs(dx)+Math.abs(dy)<1)return;
      const next=window.planRecruitImageResize(b,origin,dx,dy,sx,sy);if(!moved&&next.w===b.w&&next.h===b.h)return;if(!moved){saveHistory();moved=true;if(b.aspectRatioLocked!==false)b.resizeRatio=ratio(b);else b.imageResizeFit='fill'}
      Object.assign(b,next);const el=canvas.querySelector('[data-id="'+CSS.escape(b.id)+'"]');if(el){Object.assign(el.style,{left:b.x+'px',top:b.y+'px',width:b.w+'px',height:b.h+'px'});paintImage(b,el)}$('#blockW').value=b.w;$('#blockH').value=b.h;$('#blockX').value=b.x;$('#blockY').value=b.y;window.refreshRecruitImageResizeHandles();window.refreshRecruitRotationControl?.();
    };
    const end=ev=>{if(ev.pointerId!==e.pointerId)return;canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',end);canvas.removeEventListener('pointercancel',end);if(canvas.hasPointerCapture?.(e.pointerId))canvas.releasePointerCapture(e.pointerId);if(moved){renderCanvas();selectBlock(b.id);saveTemplate()}};
    canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);return true;
  };
  const baseRender=renderCanvas;renderCanvas=function(){const result=baseRender();for(const b of blocks.filter(eligible))paintImage(b,canvas.querySelector('[data-id="'+CSS.escape(b.id)+'"]'));sync();return result};
  const baseSelect=selectBlock;selectBlock=function(id){if(id!==selectedId)numericSession=null;const result=baseSelect(id);sync();return result};
  new ResizeObserver(()=>window.refreshRecruitImageResizeHandles()).observe(canvas);renderCanvas();
});

// Migrate previously applied title cutouts in the user's own browser. No file
// download, generation request or layout reset is needed to repair old mattes.
window.addEventListener('DOMContentLoaded',()=>{
  const pending=new Map();
  window.repairRecruitAppliedTitles=async function(){
    if(pending.size)return Promise.all([...pending.values()]);
    const titles=blocks.filter(b=>!b.hidden&&b.assetSrc&&(b.aiPart==='title'||b.id==='ai-title-asset'));
    const sources=[...new Set(titles.map(b=>b.assetSrc))],results=[];
    for(const src of sources){
      const task=(async()=>{
        const before=await window.inspectRecruitTransparency(src,'title');
        if(before.status==='complete')return {changed:false,report:before};
        // Preserve original provenance in the library; do not crop a second
        // time or replace the current image with a differently aligned raw.
        const original=await window.resolveRecruitMaterialSource?.('title',src);
        const result=await window.processRecruitMaterial('title',src,original?.usedOriginal?{originalSrc:original.src}:{});
        const targets=blocks.filter(b=>!b.hidden&&b.assetSrc===src&&(b.aiPart==='title'||b.id==='ai-title-asset'));
        if(!targets.length)return {changed:false,report:result.report};
        if(result.report.status!=='complete'){toast('标题素材仍待处理：'+result.report.reason+'。原图和当前排版已保留。');return {changed:false,report:result.report}}
        if(result.src===src)return {changed:false,report:result.report};
        saveHistory();for(const b of new Set(targets)){b.assetSrc=result.src;b.titleMatteVersion=window.recruitMatteVersion}
        if(window.__recruitAiParts?.title===src){window.__recruitAiParts.title=result.src;window.__recruitAiParts.titleReady=true}
        renderCanvas();selectBlock(selectedId);saveTemplate();toast('已清理标题夹缝残留；位置、大小与旋转保留，可撤销');return {changed:true,report:result.report};
      })();pending.set(src,task);try{results.push(await task)}finally{pending.delete(src)}
    }
    return results;
  };
  const button=document.createElement('button');button.id='titleTransparencyRepair';button.type='button';button.textContent='重新检查标题透明';$('#imageResizePanel').append(button);
  button.onclick=async()=>{button.disabled=true;button.textContent='正在检查标题夹缝…';try{const result=await window.repairRecruitAppliedTitles();if(!result.some(r=>r.changed)&&result.every(r=>r.report.status==='complete'))toast('标题透明检查通过，未改动画布')}catch(error){toast('标题检查未完成：'+error.message+'。当前排版保留。')}finally{button.textContent='重新检查标题透明';sync()}};
  function sync(){const b=blocks.find(b=>b.id===selectedId);button.hidden=!(b?.aiPart==='title'||b?.id==='ai-title-asset');button.disabled=!!pending.size}
  const base=renderCanvas;renderCanvas=function(){const result=base();sync();return result};
  Promise.all([window.RecruitStudio?.ready,window.recruitDraftReady,window.recruitLibraryReady]).then(()=>window.repairRecruitAppliedTitles()).catch(error=>toast('旧标题透明检查未完成：'+error.message+'。素材和排版保留。'));sync();
});

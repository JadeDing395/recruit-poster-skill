/* Preview the exact raster bytes that will be downloaded, not an approximation. */
window.addEventListener('DOMContentLoaded',()=>{
  const S=window.RecruitStudio,canvas=$('#canvas');
  const rect=b=>{const a=(b.rotation||0)*Math.PI/180,w=Math.abs(b.w*Math.cos(a))+Math.abs(b.h*Math.sin(a)),h=Math.abs(b.h*Math.cos(a))+Math.abs(b.w*Math.sin(a));return {x:b.x+b.w/2-w/2,y:b.y+b.h/2-h/2,w,h}};
  const intersects=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  S.exportSignature=()=>JSON.stringify([kind,blocks,assets,S.draftExtras().css]);
  // Read-only viewing uses the same raster as export, never another AI request.
  // Opening the dialog is immediate even when a long poster takes time to render.
  S.openImageZoom=function(src,{title='放大预览',owned=false}={}){
    const existing=$('#studioImageZoom');
    if(existing?.open){if(owned)URL.revokeObjectURL(src);return existing}
    const d=S.openDialog('studioImageZoom',title,'<div class="studio-actions"><button type="button" data-view="fit">适应窗口</button><button type="button" data-view="width">适应宽度</button><button type="button" data-view="actual">100%</button><button type="button" data-view="out" aria-label="缩小预览">−</button><output aria-live="polite"></output><button type="button" data-view="in" aria-label="放大预览">＋</button></div><p role="status">正在读取图片…</p><div class="studio-image-viewport" tabindex="0" aria-label="海报预览，可滚动查看"><img alt="完整海报放大预览" hidden></div>');
    const viewport=d.querySelector('.studio-image-viewport'),img=d.querySelector('img'),message=d.querySelector('[role=status]'),output=d.querySelector('output');
    let mode='fit',scale=1,ready=false,observer;
    const render=()=>{
      if(!ready||!d.open)return;
      if(mode==='fit')scale=Math.min(1,(viewport.clientWidth-24)/img.naturalWidth,(viewport.clientHeight-24)/img.naturalHeight);
      else if(mode==='width')scale=Math.min(2,(viewport.clientWidth-24)/img.naturalWidth);
      scale=Math.max(.01,Math.min(4,scale));
      img.style.width=Math.max(1,Math.round(img.naturalWidth*scale))+'px';
      output.textContent=Math.round(scale*100)+'%';
    };
    d.querySelectorAll('[data-view]').forEach(button=>button.onclick=()=>{
      mode=button.dataset.view;
      if(mode==='actual')scale=1;
      else if(mode==='in')scale*=1.25;
      else if(mode==='out')scale/=1.25;
      render();
    });
    img.onclick=()=>{mode=mode==='fit'?'actual':'fit';scale=1;render()};
    const finish=()=>{if(!d.open)return;ready=true;img.hidden=false;message.textContent=img.naturalWidth+' × '+img.naturalHeight+' px · 只读预览，关闭后继续编辑';render()};
    d.loadImage=async(next,owns=false)=>{
      if(!d.open){if(owns)URL.revokeObjectURL(next);return}
      src=next;owned=owns;img.src=src;
      try{await img.decode();finish()}catch{if(d.open)message.textContent='图片暂时无法预览，请关闭后重试；原画布保留。'}
    };
    observer=new ResizeObserver(render);observer.observe(viewport);
    d.addEventListener('close',()=>{observer.disconnect();if(owned&&src)URL.revokeObjectURL(src)},{once:true});
    if(src)d.loadImage(src,owned);
    return d;
  };
  S.openCanvasPreview=async function(){
    if($('#studioImageZoom')?.open)return $('#studioImageZoom');
    const names={long:'招聘长图',share:'创意招聘海报',cover:'公众号封面'},d=S.openImageZoom('',{title:(names[kind]||'海报')+' · 放大预览'});
    const message=d.querySelector('[role=status]');message.textContent='正在生成完整画布预览…';
    try{
      // Await derived image/transition caches before taking the stale-view guard.
      for(const name of ['ensureRecruitCoverBackground','ensureRecruitCategorySkins','ensureRecruitFrameSkins','ensureRecruitHeaderTransition'])if(window[name])await window[name]();
      if(!d.open)return d;
      const signature=S.exportSignature(),built=await buildRecruitRaster('png');
      if(!d.open)return d;
      if(signature!==S.exportSignature())throw Error('画布已变化，请关闭后重新预览');
      await d.loadImage(URL.createObjectURL(built.blob),true);
    }catch(error){if(d.open)message.textContent='预览未完成：'+error.message+'。原画布保留。'}
    return d;
  };
  const zoomButton=document.createElement('button');zoomButton.id='studioCanvasPreview';zoomButton.type='button';zoomButton.textContent='放大预览';zoomButton.onclick=()=>S.openCanvasPreview();
  document.querySelector('.zoom-toolbar')?.append(zoomButton);
  // Double-click only an image layer; a single click still selects/edits it.
  canvas.addEventListener('dblclick',e=>{const el=e.target.closest('.block'),b=blocks.find(row=>row.id===el?.dataset.id);if(!b||e.target.closest('.resize')||!['hero','asset','logo','qr'].includes(b.type))return;e.preventDefault();S.openCanvasPreview()});
  document.addEventListener('click',e=>{const img=e.target.closest('.short-poster-preview,.studio-raster-preview img');if(img&&!img.hidden&&img.src&&img.id!=='studioImageZoom')S.openImageZoom(img.src)});
  S.preflight=async function(){
    await document.fonts.ready;const issues=[],add=(code,message,id,severity='warning')=>{if(!issues.some(x=>x.code===code&&x.id===id))issues.push({code,message,id,severity})},visible=visibleRecruitBlocks().filter(b=>b.type!=='config'),cw=canvas.offsetWidth,ch=canvas.offsetHeight;
    for(const b of visible){
      if(['share','share2'].includes(kind)&&(['text','title','category','job'].includes(b.type)||b.aiPart==='title'))continue;
      const r=rect(b),name=b.name||b.text?.split('\n')[0]||b.type;
      if(r.x<-.5||r.y<-.5||r.x+r.w>cw+.5||r.y+r.h>ch+.5)add('canvas-overflow','“'+name+'”有部分在画布外，导出时会裁掉。',b.id);
      const frame=visible.find(f=>f.type==='brand'&&f.id===b.layoutFrame);
      if(frame&&['category','job'].includes(b.type)&&(r.x<frame.x||r.x+r.w>frame.x+frame.w||r.y<frame.y||r.y+r.h>frame.y+frame.h))add('frame-overflow','“'+name+'”超出了所属招聘框。',b.id);
      const el=canvas.querySelector('[data-id="'+CSS.escape(b.id)+'"]');
      if(b.type==='job'&&el){const label=el.querySelector('.job-label>span:last-child');if(label){const range=document.createRange();range.selectNodeContents(label);const lines=Array.from(range.getClientRects()),ys=new Set(lines.map(r=>Math.round(r.top*2)/2));if(ys.size>1||String(b.text).includes('\n'))add('job-wrap','“'+name+'”出现换行，建议加宽岗位区或改为单列。',b.id)}}
      if(el)for(const image of el.querySelectorAll('img')){const src=image.getAttribute('src');if(!src)continue;if(image.complete&&!image.naturalWidth){add('missing-image','“'+name+'”的图片未能读取，请替换该素材。',b.id);continue}if(image.naturalWidth&&['hero','asset','person','logo'].includes(b.type)&&image.naturalWidth<b.w*1.4)add('low-resolution','“'+name+'”分辨率偏低，导出放大后可能模糊。',b.id)}
    }
    for(const q of visible.filter(b=>b.type==='qr')){
      const el=canvas.querySelector('[data-id="'+CSS.escape(q.id)+'"]'),img=el?.querySelector('.qr-original img,.qr img');
      if(!img){add('missing-qr','尚未放入真实二维码，请在添加图片中上传。',q.id);continue}
      const cr=canvas.getBoundingClientRect(),scale=cr.width/cw,ir=img.getBoundingClientRect(),pad=4;
      const safe={x:(ir.left-cr.left)/scale-pad,y:(ir.top-cr.top)/scale-pad,w:ir.width/scale+pad*2,h:ir.height/scale+pad*2};
      for(const b of visible)if(b!==q&&!['hero','brand','config'].includes(b.type)&&b.qrRole!=='frame'&&intersects(rect(b),safe))add('qr-overlap','“'+(b.name||b.text||'组件')+'”可能遮挡二维码或侵入留白区，请检查。',b.id);
    }
    if(S.source.stale&&kind==='long')add('stale-jobs','本期仍沿用上期岗位，建议先刷新岗位。',null);
    if(kind==='long'&&jobs.length&&(!S.source.validated||!S.source.complete||!S.source.tableId))add('unverified-source','岗位来源尚未校验，请到职位数据手动选表并确认更新，避免导出示例或旧表岗位。',null);
    if(visible.some(b=>b.shortPosterArt))add('short-text','短图中的标题与岗位已画入图片，会随图片导出。保存前请核对文案。',null,'info');
    else if(['share','share2'].includes(kind))add('share-text','此版式只导出图片；编辑器中的文字组件不导出，上传系统会叠字。图片中已画入的字仍会保留。',null,'info');
    return issues;
  };
  S.openExportPreview=async function(format='png'){
    const d=S.openDialog('studioExportDialog','成品预览与导出','<p>下方是实际生成的成品图片，不含选框、标尺和编辑手柄。检查提示不会擅自调整排版。</p><div class="studio-actions"><label>文件格式<select id="studioExportFormat"><option value="png">PNG · 清晰无损</option><option value="jpeg">JPG · 体积较小</option></select></label><button type="button" id="studioExportRetry">重新检查与预览</button><button type="button" id="studioExportDownload" class="studio-primary" disabled>保存成品图片</button></div><p id="studioExportMessage" class="studio-message" role="status">正在检查并生成成品预览…</p><details id="studioExportChecks"><summary>导出前检查</summary><div id="studioExportIssueList"></div><p class="hint">自动检查是边界、文字和几何安全区检查，不代替实际扫码与内容核对。</p></details><div class="studio-raster-preview"><img id="studioExportImage" alt="实际导出成品预览" hidden></div><div id="studioExportSaveLink"></div>');
    const select=d.querySelector('#studioExportFormat'),message=d.querySelector('#studioExportMessage'),download=d.querySelector('#studioExportDownload');select.value=format;let result=null,source='',url='',generation=0;
    d.addEventListener('close',()=>{generation++;if(url)URL.revokeObjectURL(url)});
    async function build(){const token=++generation;download.disabled=true;result=null;message.textContent='正在检查图片、文字与二维码区域…';d.querySelector('#studioExportImage').hidden=true;d.querySelector('#studioExportSaveLink').replaceChildren();
      try{for(const name of ['ensureRecruitCoverBackground','ensureRecruitCategorySkins','ensureRecruitFrameSkins','ensureRecruitHeaderTransition'])if(window[name])await window[name]();const signature=S.exportSignature(),issues=await S.preflight();if(token!==generation||!d.open)return;const list=d.querySelector('#studioExportIssueList');list.replaceChildren();for(const item of issues){const row=document.createElement(item.id?'button':'p');if(item.id){row.type='button';row.onclick=()=>{const target=blocks.find(b=>b.id===item.id);if(!target)return;d.close();selectBlock(item.id);openRecruitStudioTool('component');canvas.querySelector('[data-id="'+CSS.escape(item.id)+'"]')?.scrollIntoView({block:'center',inline:'nearest'})}}row.className='studio-check-item';row.textContent=(item.severity==='info'?'说明：':'请检查：')+item.message;list.append(row)}
        const warnings=issues.filter(i=>i.severity==='warning').length;d.querySelector('#studioExportChecks summary').textContent=warnings?'有 '+warnings+' 项建议检查 · 点击可定位':'未发现明显越界或换行';d.querySelector('#studioExportChecks').open=warnings>0;
        const built=await buildRecruitRaster(select.value);if(token!==generation||!d.open)return;if(signature!==S.exportSignature())throw Error('生成期间画布有变化，请重新检查与预览');
        if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(built.blob);result=built;source=signature;const image=d.querySelector('#studioExportImage');image.src=url;image.hidden=false;
        message.textContent=built.width+' × '+built.height+' px · '+(built.blob.size/1024/1024).toFixed(2)+' MB'+(warnings?' · 有 '+warnings+' 项提示，核对后可保存':' · 预览就绪，可保存');if(['share','share2'].includes(kind)&&built.blob.size>2*1024*1024)message.textContent+=' · 超过 2 MB，可尝试 JPG';download.disabled=false;
      }catch(error){if(token===generation&&d.open){S.report(message,error);message.append('。原画布未修改，请处理提示后点击“重新检查与预览”。')}}
    }
    select.onchange=build;d.querySelector('#studioExportRetry').onclick=build;download.onclick=()=>{if(!result)return;if(source!==S.exportSignature()){download.disabled=true;return S.report(message,Error('画布已变化，请重新检查与预览'))}const a=document.createElement('a');a.href=url;a.download=S.project.name.replace(/[\\/:*?"<>|]/g,'_')+'-'+kind+'.'+(select.value==='jpeg'?'jpg':'png');a.textContent='再次保存成品图片';d.querySelector('#studioExportSaveLink').replaceChildren(a);a.click();message.textContent='已请求保存。若未自动下载，请点击下方保存链接。'};
    await build();return d;
  };
  document.addEventListener('click',e=>{const button=e.target.closest('#export,#exportJpg');if(!button)return;e.preventDefault();e.stopImmediatePropagation();S.openExportPreview(button.id==='exportJpg'?'jpeg':'png')},true);
  $('#export').textContent='预览并导出 PNG';$('#exportJpg').textContent='预览并导出 JPG';
  // Processing state is separate from placement state, including retry guidance.
  const parts=['background','frame','title','highlight','category','qrframe','qrdecor'];
  document.addEventListener('click',e=>{const button=e.target.closest('[data-v2-generate],[data-v2-all]');if(!button)return;const kinds=button.hasAttribute('data-v2-all')?['background','frame']:[button.dataset.v2Generate];for(const part of kinds){document.querySelector('[data-v2-card="'+part+'"] [data-material-issue]')?.remove();if(window.recruitMaterialFailures)delete window.recruitMaterialFailures[part]}},true);
  for(const part of parts){const card=document.querySelector('[data-v2-card="'+part+'"]');if(!card)continue;
    const raw=card.querySelector('[data-v2-state]');raw.classList.add('studio-legacy-state');
    const state=document.createElement('span');state.className='studio-material-state';state.setAttribute('role','status');raw.after(state);
    const image=card.querySelector('[data-v2-preview]');if(image){const chooser=document.createElement('div');chooser.className='studio-preview-background';chooser.innerHTML='<span>预览底色</span><button type="button" data-preview-tone="light">浅色</button><button type="button" data-preview-tone="dark">深色</button><button type="button" data-preview-tone="checker">透明格</button>';image.after(chooser);chooser.onclick=e=>{const tone=e.target.dataset.previewTone;if(!tone)return;image.dataset.previewTone=tone;for(const b of chooser.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.previewTone===tone))};image.dataset.previewTone='checker'}
    const downloads=card.querySelector('.material-downloads');if(downloads){const more=document.createElement('details');more.className='studio-material-more';more.innerHTML='<summary>更多 · 下载与检查信息</summary>';downloads.after(more);more.append(downloads)}
    const place=card.querySelector('[data-v2-apply]');
    const sync=()=>{const text=raw.textContent,src=window.__recruitAiParts?.[part],failure=window.recruitMaterialFailures?.[part];let message;
      if(/生成失败/.test(text))message='生成未完成 · 可重试';else if(/正在|生成中|处理中/.test(text))message=/生成/.test(text)&&!/去底/.test(text)?'生成中':'自动处理中';else if(/混入二维码/.test(text))message='不可应用 · 混入二维码';else if(/待处理|检查未通过/.test(text))message='处理未完成 · 原图已保留';else if(/应用未完成/.test(text))message=failure?.stage==='放入画布'?'素材可用 · 放入海报未完成':'处理未完成 · 原图已保留';else if(/已应用/.test(text))message='已放入海报';else if(src&&/已完成/.test(text))message='可应用 · 点击放到海报上';else message=src?'已有素材 · 应用前自动检查':'尚未生成';
      if(state.textContent!==message)state.textContent=message;state.title=text;const chooser=card.querySelector('.studio-preview-background');if(chooser)chooser.hidden=!src||image.hidden;
      if(place){const busy=place.dataset.materialApplying==='true'||/生成中|自动处理中/.test(message);place.disabled=!src||busy;place.title=!src?'先生成素材，或从素材库选择已有图片':busy?'素材正在处理，请稍候':'检查素材后放到海报上'}
    };
    new MutationObserver(sync).observe(raw,{childList:true,subtree:true,characterData:true});if(image)new MutationObserver(sync).observe(image,{attributes:true,attributeFilter:['src','hidden']});if(place)new MutationObserver(sync).observe(place,{attributes:true,attributeFilter:['data-material-applying']});sync();
  }
  S.materialUsage=function(src){const uses=[];for(const [view,list]of Object.entries({...templateStates,[kind]:blocks})){const look=(list||[]).find(b=>b.type==='hero'||b.id==='poster-look')?.posterLook||{};for(const b of list||[]){if(b.hidden)continue;const key=b.assetKey||(b.type==='logo'?({XD:'xd',子品牌:'taptap'}[b.brandLogo]||'company'):b.type==='qr'?'qr':''),effective={...look,...b.categoryLook};const sources=[b.assetSrc,b.frameSkin,key?assets[key]:null,b.type==='category'?effective.categorySkin:null,b.type==='job'&&b.urgent?look.highlightSrc:null];if(sources.includes(src))uses.push(({long:'招聘长图',cover:'公众号封面',share:'创意招聘海报',share2:'历史分享图 B'}[view])+' · '+(b.name||b.text||b.type))}}return [...new Set(uses)]};
  const library=$('#libraryPage');let usageTimer;
  S.refreshMaterialCards=function(){for(const part of parts){const card=document.querySelector('[data-v2-card="'+part+'"]'),image=card?.querySelector('[data-v2-preview]'),raw=card?.querySelector('[data-v2-state]'),src=window.__recruitAiParts?.[part];if(!image||!raw)continue;if(typeof src==='string'&&src){image.src=src;image.hidden=false;raw.textContent=S.materialUsage(src).length?'已应用到当前项目':'已载入 · 待检查'}else{image.removeAttribute('src');image.hidden=true;raw.textContent='尚未生成'}}};
  S.ready.then(()=>S.refreshMaterialCards());
  if(library)new MutationObserver(()=>{clearTimeout(usageTimer);usageTimer=setTimeout(()=>{for(const card of library.querySelectorAll('.lib-item')){const image=card.querySelector('img'),src=image?.getAttribute('src');if(!src)continue;const uses=S.materialUsage(src);let note=card.querySelector('.studio-material-usage');if(!note){note=document.createElement('p');note.className='studio-material-usage';card.append(note)}const text=uses.length?'当前用于：'+uses.slice(0,3).join('；')+(uses.length>3?' 等 '+uses.length+' 处':''):'尚未用于当前项目';if(note.textContent!==text)note.textContent=text}},120)}).observe(library,{childList:true,subtree:true});
});

// A self-service recovery path for existing materials, independent of placement.
// No provider requests: repair and manual fallback both reuse local processing.
window.addEventListener('DOMContentLoaded',()=>{
  const S=window.RecruitStudio,parts=['frame','title','highlight','category','qrframe','qrdecor'];if(!S)return;
  const names={frame:'招聘框',title:'主图标题',highlight:'Highlight 图标',category:'岗位大类素材',qrframe:'二维码外框',qrdecor:'二维码小贴图'};
  const dialog=document.createElement('dialog');dialog.id='materialRepairDialog';dialog.className='studio-dialog';dialog.setAttribute('aria-labelledby','materialRepairTitle');
  dialog.innerHTML='<header class="studio-actions"><h2 id="materialRepairTitle">修复透明背景</h2><button type="button" data-repair-close>关闭</button></header><p class="hint">本地修复，不消耗 AI 额度。</p><p id="materialRepairStatus" role="status" aria-live="polite"></p><div class="studio-actions" aria-label="检查预览底色"><span>预览底色</span><button type="button" data-repair-tone="light" aria-pressed="true">浅色</button><button type="button" data-repair-tone="dark" aria-pressed="false">深色</button><button type="button" data-repair-tone="checker" aria-pressed="false">透明格</button></div><div class="material-repair-comparison"><figure><figcaption>修复前</figcaption><img id="materialRepairBefore" class="ai-part-preview" data-preview-tone="light" alt="修复前素材"></figure><figure><figcaption id="materialRepairResultLabel">处理中</figcaption><img id="materialRepairAfter" class="ai-part-preview" data-preview-tone="light" alt="修复结果" hidden></figure></div><footer class="studio-actions"><button type="button" id="materialRepairRetry" class="studio-primary">再次本地修复</button><button type="button" id="materialRepairManual">局部精修</button><button type="button" data-repair-close>完成，返回</button></footer>';
  document.body.append(dialog);
  const status=dialog.querySelector('#materialRepairStatus'),before=dialog.querySelector('#materialRepairBefore'),after=dialog.querySelector('#materialRepairAfter'),retry=dialog.querySelector('#materialRepairRetry'),manual=dialog.querySelector('#materialRepairManual');
  let active=null,opening=false;
  const busy=()=>opening||!!active?.busy;
  const card=part=>document.querySelector('[data-v2-card="'+part+'"]');
  function controls(){
    dialog.setAttribute('aria-busy',String(busy()));retry.disabled=busy();manual.disabled=busy();retry.hidden=active?.result?.report?.status==='complete';
    const complete=active?.result?.report?.status==='complete';manual.classList.toggle('studio-primary',!!active?.result&&!complete);retry.classList.toggle('studio-primary',!active?.result);
    for(const b of dialog.querySelectorAll('footer [data-repair-close]'))b.classList.toggle('studio-primary',complete);
    for(const b of dialog.querySelectorAll('[data-repair-close]'))b.disabled=busy();
    syncCards();for(const b of document.querySelectorAll('[data-material-repair-id]'))b.disabled=busy();
  }
  function syncCards(){for(const part of parts){const c=card(part),row=c?.querySelector('[data-material-recovery]'),b=row?.querySelector('button');if(!b)continue;
    const src=window.__recruitAiParts?.[part],text=c.querySelector('[data-v2-state]')?.textContent||'';
    row.hidden=!src;const processing=/正在|生成中|处理中/.test(text);b.disabled=busy()||processing||!!c.querySelector('[data-v2-apply]')?.dataset.materialApplying;
    const pending=/待处理|检查未通过|未完成/.test(text);b.classList.toggle('studio-primary',pending);b.textContent='一键修复透明背景';
  }}
  async function accept(request,result){
    request.result=result;after.src=result.src;after.hidden=false;
    const complete=result.report.status==='complete';dialog.querySelector('#materialRepairResultLabel').textContent=complete?'修复后 · 检查通过':'仍需局部精修';
    let current=window.__recruitAiParts?.[request.part]===request.selected;
    if(complete&&current){
      if(request.part==='title'){const im=new Image();im.src=result.src;await im.decode();if(window.__recruitAiParts?.title===request.selected){window.__recruitAiParts.titleReady=true;window.__recruitAiParts.titleRatio=im.naturalWidth/im.naturalHeight}}
      current=window.__recruitAiParts?.[request.part]===request.selected;if(current){
        window.__recruitAiParts[request.part]=result.src;request.selected=result.src;
        if(request.part==='frame')window.__recruitAiParts.frameOriginal=result.originalSrc||request.src;
        const c=card(request.part),im=c?.querySelector('[data-v2-preview]');if(im){im.src=result.src;im.hidden=false}
        const raw=c?.querySelector('[data-v2-state]');if(raw)raw.textContent='已完成 · 修复透明背景，可应用';
        c?.querySelector('[data-material-issue]')?.remove();const placement=c?.querySelector('[data-material-placement]');if(placement)placement.textContent='修复已完成，请点击放到海报上；当前画布未修改。';
      }
    }
    status.textContent=complete?'修复完成，透明检查通过，已保存为新的透明素材。'+(current?'返回素材卡后点击“放到海报上”。':'请在素材库选择已完成版本；当前选择未被替换。')+' 当前海报未修改。':'自动修复尚未通过：'+result.report.reason+'。原图已保留，可点击“局部精修”点选底色或擦除残留，不必下载或重新生成。';
    manual.textContent=complete?'继续局部精修':'局部精修';
  }
  async function run(request){
    if(request!==active||request.busy)return false;request.busy=true;request.result=null;controls();status.textContent='正在本地修复并检查透明背景，海报未修改…';
    dialog.querySelector('#materialRepairResultLabel').textContent='处理中';after.hidden=true;
    try{
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const result=await window.processRecruitMaterial(request.part,request.src,{...request.metadata,onProgress:message=>{if(active===request)status.textContent=message+'（本地处理，不调用 AI）'}});
      if(active!==request)return false;await accept(request,result);return result.report.status==='complete';
    }catch(error){status.textContent='修复未完成：'+error.message+'。海报未修改。原图保留，可重试或进入局部精修。';dialog.querySelector('#materialRepairResultLabel').textContent='未完成';return false}
    finally{request.busy=false;controls()}
  }
  S.openMaterialRepair=async function(options={}){
    if(busy()){S.notify('素材正在本地修复，请稍候，不会重复处理。');return false}
    if(dialog.open){dialog.focus();return false}
    if(document.querySelector('dialog[open]')){S.notify('请先关闭当前窗口，再修复素材。');return false}
    opening=true;controls();
    try{
      await S.ready;const records=await S.readLibrary(),record=options.id?records.find(r=>r.id===options.id):records.find(r=>r.kind===options.part&&r.src===window.__recruitAiParts?.[options.part]);
      const part=record?.kind||options.part,src=options.id?record?.src:window.__recruitAiParts?.[part];
      if(!parts.includes(part)||!src)throw Error('请先选择已有的透明素材；背景图片不需要去底');
      const request={part,src,originalSrc:record?.originalSrc||src,selected:src,result:null,busy:false,metadata:Object.fromEntries(['categoryDesign','generationInfo','titleReferenceFor','manualEdit'].filter(k=>record&&k in record).map(k=>[k,record[k]]))};
      if(part==='category'&&!request.metadata.categoryDesign)request.metadata.categoryDesign=window.__recruitAiParts?.categoryDesign;
      active=request;before.src=src;after.removeAttribute('src');after.hidden=true;dialog.querySelector('#materialRepairTitle').textContent=names[part]+' · 修复透明背景';dialog.showModal();
      opening=false;return await run(request);
    }catch(error){S.notify('无法开始修复：'+error.message);return false}finally{opening=false;controls()}
  };
  retry.onclick=()=>{if(active&&!busy())run(active)};
  manual.onclick=async()=>{
    const request=active;if(!request||busy())return;
    try{dialog.close();await window.openRecruitMaterialRetouch({kind:request.part,src:request.result?.src||request.src,originalSrc:request.originalSrc,metadata:request.metadata,onSaved:async result=>{if(active!==request)return;await accept(request,{...result,originalSrc:request.originalSrc});if(active!==request)return;controls();if(!dialog.open)dialog.showModal()}})}catch(error){status.textContent='无法打开局部精修：'+error.message;dialog.showModal()}
  };
  dialog.addEventListener('click',e=>{if(e.target.closest('[data-repair-close]')&&!busy())dialog.close();const tone=e.target.dataset.repairTone;if(tone){before.dataset.previewTone=after.dataset.previewTone=tone;for(const b of dialog.querySelectorAll('[data-repair-tone]'))b.setAttribute('aria-pressed',String(b.dataset.repairTone===tone))}});
  dialog.addEventListener('cancel',e=>{if(busy())e.preventDefault()});
  for(const part of parts){const c=card(part);if(!c)continue;const row=document.createElement('div');row.dataset.materialRecovery=part;row.className='studio-material-recovery';
    const b=document.createElement('button');b.type='button';b.dataset.materialRepair=part;b.textContent='一键修复透明背景';b.onclick=()=>S.openMaterialRepair({part});
    const help=document.createElement('small');help.textContent='';row.append(b,help);c.querySelector('[data-v2-state]').parentElement.after(row);
    const raw=c.querySelector('[data-v2-state]'),image=c.querySelector('[data-v2-preview]');new MutationObserver(syncCards).observe(raw,{childList:true,subtree:true,characterData:true});if(image)new MutationObserver(syncCards).observe(image,{attributes:true,attributeFilter:['src','hidden']});
  }
  const library=document.querySelector('#libraryPage');
  function mountLibrary(){for(const item of library?.querySelectorAll('.lib-item')||[]){if(!item.querySelector('.lib-status')||item.querySelector('[data-material-repair-id]'))continue;const id=item.querySelector('[data-lib-use]')?.dataset.libUse;if(!id)continue;const b=document.createElement('button');b.type='button';b.className='studio-library-repair';b.dataset.materialRepairId=id;b.textContent='修复透明背景';b.disabled=busy();b.onclick=()=>S.openMaterialRepair({id});item.querySelector('.lib-status').after(b)}}
  if(library)new MutationObserver(mountLibrary).observe(library,{childList:true,subtree:true});mountLibrary();syncCards();S.ready.then(syncCards);
});

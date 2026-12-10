/* Data changes are reviewed before applying; reusable styles are preview-first. */
window.addEventListener('DOMContentLoaded',()=>{
  const S=window.RecruitStudio,copy=v=>JSON.parse(JSON.stringify(v));
  S.diffJobs=function(previous,incoming){
    const key=j=>JSON.stringify([recruitBrandKey(j.brand),j.category||'',j.title]),attributes=j=>JSON.stringify([!!j.urgent,j.official!==false]);
    const old=new Map(),added=[],removed=[],changed=[],unchanged=[];
    for(const j of previous){const k=key(j);if(!old.has(k))old.set(k,[]);old.get(k).push(j)}
    for(const j of incoming){const list=old.get(key(j));if(!list?.length)added.push(j);else{const before=list.shift();if(attributes(before)!==attributes(j))changed.push({before,after:j});else unchanged.push(j)}}
    for(const list of old.values())removed.push(...list);return {added,removed,changed,unchanged};
  };
  const source=document.createElement('p');source.id='studioSourceStatus';source.className='hint';source.setAttribute('role','status');$('#jobStats').after(source);
  S.refreshSource=function(){
    const s=S.source,verified=s.status==='connected'&&s.validated&&s.complete&&s.tableId,official=s.origin==='official';
    source.textContent=s.status==='sample'?'当前是示例岗位，不代表已连接真实数据。':
      (official?'已确认加入官网岗位，原有岗位保留。 ':verified?'来源：'+s.tableName+' · '+s.viewName+' · '+s.tableId+'。 ':s.count||jobs.length?'已恢复岗位，但来源尚未校验；请重新选表。 ':'尚未导入真实岗位。 ')+
      (s.stale?'沿用上期数据，待刷新。 ':'')+
      (s.syncedAt?'上次确认：'+new Date(s.syncedAt).toLocaleString('zh-CN')+' · ':'')+
      (s.count!==undefined?s.count+' 条岗位。 ':'')+
      (s.excludedCount?'已确认本次不导入 '+s.excludedCount+' 条异常记录。 ':'')+
      '更新仅替换岗位，保留 Logo、招聘框和装饰。';

    const status=$('#dataStatus');
    if(!$('#loadBase').disabled){status.textContent=s.status==='sample'?'示例岗位':official?'官网已加入 · 共 '+s.count+' 条':verified?(s.stale?'待刷新 · 上期 '+s.count+' 条':'已同步 '+s.count+' 条'):jobs.length?'已恢复 · 来源待校验':'待选表';status.className=(official||verified)&&!s.stale?'status ready':'status'}
  };
  S.reviewJobImport=async function(incoming,{url='',sample=false,manual=false,sourceReceipt=null,issues=[],selectionGuard=null,sourceLabel='',sourceType='',prepareImport=null}={}){
    if(!incoming.length)throw Error('没有可导入的岗位');
    if($('#studioJobReview')?.open)return false;
    const diff=S.diffJobs(jobs,incoming),signature=JSON.stringify({blocks,jobs,kind,official:$('#officialOnly').checked}),d=S.openDialog('studioJobReview','确认本期岗位变化','<p>读取到 '+incoming.length+' 条岗位：新增 '+diff.added.length+'，移除 '+diff.removed.length+'，重点／官网属性变化 '+diff.changed.length+'，保留 '+diff.unchanged.length+'。</p><p class="hint">名称或大类变更会显示为移除旧项、加入新项，不擅自猜测是同一岗位。现在尚未修改画布。</p><div id="studioJobDiff"></div><p class="hint">应用后按当前招聘框与大类列数排入，保留 Logo 和装饰位置；空间冲突时会提示，可撤销。</p><p class="studio-message" role="status"></p><div class="studio-actions"><button type="button" id="studioJobCancel">取消，保留原岗位</button><button type="button" id="studioJobApply" class="studio-primary">确认更新这 '+incoming.length+' 条岗位</button></div>');
    if(manual)d.querySelector('#studioJobApply').textContent='确认添加 '+diff.added.length+' 个岗位';
    if(sourceType==='official'){
      d.querySelector('#studioJobApply').textContent=diff.added.length?'确认按分类加入长图（新增 '+diff.added.length+' 个）':'确认将现有岗位放回海报';
      const groups=new Map();for(const row of diff.added.length?diff.added:incoming){const label=(row.brand)+' / '+row.category;groups.set(label,(groups.get(label)||0)+1)}
      const summary=document.createElement('section');summary.dataset.officialGroups='';
      const heading=document.createElement('h3');heading.textContent=diff.added.length?'本次加入的分类':'现有岗位的分类';summary.append(heading);
      for(const [label,count]of groups){const line=document.createElement('p');line.textContent=label+' · '+count+' 个岗位';summary.append(line)}
      d.querySelector('#studioJobDiff').before(summary);
    }
    if(sourceLabel){const origin=document.createElement('p');origin.textContent=sourceLabel;d.querySelector('#studioJobDiff').before(origin)}
    const list=d.querySelector('#studioJobDiff');
    if(issues.length){const abnormal=document.createElement('details');abnormal.open=true;abnormal.innerHTML='<summary>源表有 '+issues.length+' 条异常记录，本次尚未导入</summary><ul>'+issues.map(r=>'<li>第 '+esc(r.row)+' 行 · '+esc(r.title)+'：'+esc(r.reason)+(r.recordId?' · '+esc(r.recordId):'')+'</li>').join('')+'</ul>';list.before(abnormal);const confirm=document.createElement('label');confirm.className='studio-inline';confirm.innerHTML='<input type="checkbox" id="baseConfirmIssues">我已检查以上异常，本次不导入这 '+issues.length+' 条；也可取消，修正源表后重新读取';abnormal.after(confirm);d.querySelector('#studioJobApply').disabled=true;confirm.querySelector('input').onchange=e=>d.querySelector('#studioJobApply').disabled=!e.target.checked;}
    const provenance=document.createElement('p');provenance.className='hint';provenance.textContent=sample?'这是示例数据，不是本地数据同步。':sourceType==='official'?'来源：招聘官网公开岗位；按官网品牌和大类分组。':sourceReceipt?'来源：'+sourceReceipt.tableName+' · '+sourceReceipt.viewName+' · '+sourceReceipt.tableId+'。'+sourceReceipt.officialPolicy+'。完整读取 '+sourceReceipt.totalRows+' 行，可导入 '+sourceReceipt.count+' 条岗位，异常 '+sourceReceipt.excludedCount+' 条。':'来源尚未校验；不会标记为已同步。';list.before(provenance);
    if(sourceReceipt){const fields=document.createElement('p');fields.className='hint';fields.textContent='字段对应：'+Object.entries(sourceReceipt.mapping).map(([k,v])=>({brand:'品牌',category:'大类',title:'岗位名称',official:'官网标记',urgent:'重点岗位'}[k]||k)+' → '+(v||'无此字段')).join('；');list.before(fields)}
    const expand=document.createElement('label');expand.className='studio-inline';expand.innerHTML='<input id="studioJobExpand" type="checkbox" checked>空间不足时自动加高上下招聘框，并向下顺移后续区域（保留 Logo 尺寸与相对位置）';list.before(expand);
    for(const [name,rows]of [['新增',diff.added],['移除',diff.removed],['属性变化',diff.changed.map(x=>x.after)]]){if(!rows.length)continue;const details=document.createElement('details');details.innerHTML='<summary>'+name+' · '+rows.length+' 条</summary><ul>'+rows.slice(0,100).map(j=>'<li>'+(manual&&sourceType!=='official'?'':esc(j.brand)+' / '+esc(j.category)+' · ')+esc(j.title)+'</li>').join('')+'</ul>'+(rows.length>100?'<p>这里只展示前 100 条；统计和应用包括全部岗位。</p>':'');list.append(details)}
    return new Promise(resolve=>{
      let settled=false,applying=false;
      const button=d.querySelector('#studioJobApply'),buttonText=button.textContent,message=d.querySelector('.studio-message');
      const finish=value=>{if(settled)return;settled=true;resolve(value);d.close()};
      const isCurrent=()=>!settled&&d.open&&(!selectionGuard||selectionGuard())&&signature===JSON.stringify({blocks,jobs,kind,official:$('#officialOnly').checked});
      const guard=()=>{if(settled||!d.open)throw Error('确认已取消');if(selectionGuard&&!selectionGuard())throw Error('所选来源或筛选条件已变化，请关闭后重新读取');if(signature!==JSON.stringify({blocks,jobs,kind,official:$('#officialOnly').checked}))throw Error('画布或岗位已变化，请关闭后重新读取')};
      d.addEventListener('close',()=>{if(!settled){settled=true;resolve(false)}});
      d.querySelector('#studioJobCancel').onclick=()=>finish(false);
      button.onclick=async()=>{
        if(applying||settled)return;applying=true;button.disabled=true;
        try{
          if(issues.length&&!d.querySelector('#baseConfirmIssues')?.checked)throw Error('请检查并明确确认异常记录，或取消后修正源表');
          guard();let prepared=incoming;
          if(prepareImport){
            prepared=await prepareImport({isCurrent,onProgress:(completed,total)=>{if(!isCurrent())return;const text='正在读取完整 JD · '+completed+' / '+total;message.textContent=text+'；读取完成后按分类加入，可取消。';button.textContent=text}});
            if(settled||!d.open)return;guard();
            const identity=rows=>JSON.stringify(rows.map(row=>{const {fullJd,...identity}=row;return identity}));
            if(!Array.isArray(prepared)||identity(prepared)!==identity(incoming))throw Error('岗位或分类与预览不一致，未导入，请重新确认');
          }
          guard();installRecruitJobs(copy(prepared),{expandFrames:d.querySelector('#studioJobExpand').checked});
          S.source={...(sourceReceipt||{}),status:sample?'sample':sourceReceipt?.validated&&sourceReceipt.complete?'connected':'unverified',url,syncedAt:new Date().toISOString(),count:prepared.length,stale:false};S.refreshSource();S.refreshFlow();saveTemplate();S.notify('岗位已更新；Logo 和装饰保留，可撤销');finish(true);
        }catch(error){if(!settled&&d.open)S.report(message,error)}finally{applying=false;if(!settled&&d.open){button.disabled=issues.length&&!d.querySelector('#baseConfirmIssues')?.checked;button.textContent=buttonText}}
      };
    });
  };
  document.addEventListener('click',e=>{if(!e.target.closest('#sample'))return;e.preventDefault();e.stopImmediatePropagation();S.reviewJobImport(copy(sample),{sample:true}).catch(error=>S.notify('示例岗位未载入：'+error.message))},true);
  // An explicit style contains appearance, never logo bindings or geometry.
  const textKeys=['titleSize','jobSize','titleGap','groupGap','rowGap',...['title','job'].flatMap(role=>['Font','Custom','Weight','Color','Effect'].map(k=>role+k))];
  S.captureStyle=function(){const settings=Object.fromEntries(textKeys.map(k=>{const input=$('#system'+k[0].toUpperCase()+k.slice(1));return [k,['titleSize','jobSize','titleGap','groupGap','rowGap'].includes(k)?Number(input.value):input.value]}));return {settings,look:copy(getRecruitPosterLook()),categories:blocks.filter(b=>b.type==='category').map(b=>({text:b.text,frame:b.layoutFrame,layoutOptions:copy(b.layoutOptions||{}),resolvedColumns:b.layoutResolvedColumns,look:copy(b.categoryLook||{}),highlightSize:b.highlightSize}))}};
  S.planStyle=function(style,keepGeometry=true){
    if(kind!=='long')throw Error('请先切到招聘长图应用文字风格');
    const original=blocks,settings=style.settings;let plan,count=0;
    for(const [key,min,max]of [['titleSize',10,48],['jobSize',10,40],['titleGap',0,100],['groupGap',0,240],['rowGap',0,60]])if(!Number.isFinite(settings?.[key])||settings[key]<min||settings[key]>max)throw Error('风格方案的字号或间距超出范围，请重新保存方案');
    for(const role of ['title','job'])if(!CSS.supports('color',settings[role+'Color'])||/[<>"';{}]/.test(settings[role+'Color'])||!Number.isFinite(Number(settings[role+'Weight'])))throw Error('风格方案的文字颜色或字重无效');
    try{blocks=copy(original);
      for(const b of blocks){if(b.hidden||S.locked(b))continue;if(['category','job'].includes(b.type)){const role=b.type==='category'?'title':'job';if(b.type==='category'){
          const matched=style.categories.find(x=>x.text===b.text&&x.frame===b.layoutFrame)||style.categories.find(x=>x.text===b.text),look=matched?.look||style.look;
          if(!keepGeometry&&matched?.layoutOptions){b.layoutOptions={...b.layoutOptions,...matched.layoutOptions};if(matched.resolvedColumns)b.layoutResolvedColumns=matched.resolvedColumns}
          if(look.categoryMode==='title'&&look.categoryArtText!==b.text)continue;
          b.categoryLook={...b.categoryLook,...Object.fromEntries(Object.entries(look).filter(([k])=>k.startsWith('category')))};
          if(b.categoryLook.categoryMode==='title')continue;b.categoryFont=settings.titleFont;
        }
        Object.assign(b,{fontSize:settings[role+'Size'],fontWeight:settings[role+'Weight'],color:settings[role+'Color'],textFont:settings[role+'Font'],textFontCustom:settings[role+'Custom'],textEffect:settings[role+'Effect']});
        if(b.type==='job'&&b.urgent&&style.look.highlightSrc)b.assetSrc=style.look.highlightSrc;count++;
      }}
      if(!count)throw Error('没有可修改的文字；请先导入岗位或解锁大类');
      if(!keepGeometry){plan=planRecruitTextSystem(settings).blocks}else plan=blocks;
    }finally{blocks=original}
    return {blocks:plan,count};
  };
  S.previewBlocks=function(list,container){const original=blocks,selection=selectedId;let clone;
    try{blocks=list;renderCanvas();clone=prepareRecruitExportCanvas($('#canvas'),kind,list)}finally{blocks=original;selectedId=selection;renderCanvas()}
    clone.removeAttribute('id');clone.style.transform='none';clone.style.margin='0';clone.querySelectorAll('.resize,.rotation-handle').forEach(x=>x.remove());clone.querySelectorAll('.selected,.highlight-selected,.layout-group-selected').forEach(x=>x.classList.remove('selected','highlight-selected','layout-group-selected'));
    const stage=document.createElement('div');stage.append(clone);container.replaceChildren(stage);const scale=Math.min(1,Math.max(.1,(container.clientWidth-16)/$('#canvas').offsetWidth));clone.style.transformOrigin='top left';clone.style.transform='scale('+scale+')';stage.style.width=$('#canvas').offsetWidth*scale+'px';stage.style.height=clone.offsetHeight*scale+'px';stage.style.margin='0 auto';return clone;
  };
  const stylePanel=document.createElement('section');stylePanel.id='studioStylePanel';stylePanel.innerHTML='<h3>复用满意的风格</h3><p class="hint">保存字体、字号、间距、大类样式和重点图标。不会替换岗位名称或 Logo。</p><div class="studio-actions"><button id="studioSaveStyle" type="button">保存当前风格</button><button id="studioUseStyle" type="button">选择已有风格</button></div>';$('#studio-tools-appearance').prepend(stylePanel);
  $('#studioSaveStyle').onclick=()=>{if(kind!=='long')return S.notify('请先切到招聘长图保存文字风格');const d=S.openDialog('studioSaveStyleDialog','保存风格方案','<form><label>风格名称<input name="name" required maxlength="100" placeholder="例如：蓝金简洁版"></label><p class="hint">保存当前文字与装饰样式，不保存岗位内容、Logo 或位置。</p><p class="studio-message" role="status"></p><button type="submit" class="studio-primary">保存风格</button></form>');const f=d.querySelector('form');f.onsubmit=async e=>{e.preventDefault();try{await S.putRecord({id:crypto.randomUUID(),type:'style',name:f.elements.name.value.trim(),createdAt:new Date().toISOString(),style:S.captureStyle()});d.close();S.notify('风格已保存，可用于下一期')}catch(error){S.report(f.querySelector('.studio-message'),error)}}};
  $('#studioUseStyle').onclick=async()=>{
    const d=S.openDialog('studioUseStyleDialog','选择风格方案','<label>已保存的风格<select id="studioStyleChoice"></select></label><label class="studio-inline"><input id="studioStyleKeep" type="checkbox" checked>保留现有位置、尺寸和列数，仅替换样式</label><p class="hint">取消勾选会按方案的字号与间距重新排版。锁定项不会被修改；需要顺排时有锁定冲突会提示。</p><div class="studio-actions"><button id="studioStylePreview" type="button">预览风格效果</button><button id="studioStyleApply" type="button" class="studio-primary" disabled>应用此风格</button></div><p class="studio-message" role="status"></p><div id="studioStylePreviewArea" class="studio-preview-scroll"></div>');const message=d.querySelector('.studio-message');let rows=[],pending=null;
    try{rows=(await S.records()).filter(x=>x.type==='style');const choice=d.querySelector('#studioStyleChoice');choice.replaceChildren(...rows.map(x=>new Option(x.name,x.id)));if(!rows.length){message.textContent='还没有保存风格。先在整体外观中点击“保存当前风格”。';d.querySelector('#studioStylePreview').disabled=true}}
    catch(error){S.report(message,error)}
    for(const id of ['studioStyleChoice','studioStyleKeep'])d.querySelector('#'+id).onchange=()=>{pending=null;d.querySelector('#studioStyleApply').disabled=true};
    d.querySelector('#studioStylePreview').onclick=()=>{try{const selected=rows.find(x=>x.id===d.querySelector('#studioStyleChoice').value);if(!selected)throw Error('请先选择风格');const source=JSON.stringify(blocks),plan=S.planStyle(selected.style,d.querySelector('#studioStyleKeep').checked);pending={...plan,source,kind};S.previewBlocks(plan.blocks,d.querySelector('#studioStylePreviewArea'));message.textContent='将更新 '+plan.count+' 项文字样式；当前画布尚未修改。';d.querySelector('#studioStyleApply').disabled=false}catch(error){pending=null;S.report(message,error)}};
    d.querySelector('#studioStyleApply').onclick=()=>{if(!pending)return;try{if(kind!==pending.kind||JSON.stringify(blocks)!==pending.source)throw Error('画布已变化，请重新预览');saveHistory();blocks=pending.blocks;renderCanvas();saveTemplate();d.close();S.notify('风格已应用，可撤销')}catch(error){S.report(message,error)}};
  };
  S.refreshSource();
});

// Keep bulk heading edits explicit and atomic: jobs are never heading-style targets.
window.addEventListener('DOMContentLoaded',()=>{
  const S=RecruitStudio,copy=v=>JSON.parse(JSON.stringify(v));
  // Content coordinates come first. Job editor tails are not visible content;
  // measure text runs and Highlight, while keeping title/material display boxes.
  S.frameContentOwners=function(list){const frames=list.filter(b=>b.type==='brand'&&!b.hidden),owners=new Map();for(const b of list){if(b.layoutFrame){owners.set(b.id,b.layoutFrame);continue}if(b.hidden||!['job','category','logo','asset','qr','text'].includes(b.type))continue;const matches=frames.filter(f=>b.x+b.w/2>=f.x&&b.x+b.w/2<=f.x+f.w&&b.y+b.h/2>=f.y&&b.y+b.h/2<=f.y+f.h);if(matches.length===1)owners.set(b.id,matches[0].id)}return owners};
  S.measureFrameContents=function(list,owners=S.frameContentOwners(list)){
    const canvas=$('#canvas'),scale=canvas.getBoundingClientRect().width/canvas.offsetWidth||1,bounds=new Map();
    const pixel=document.createElement('canvas');pixel.width=pixel.height=1;const paint=pixel.getContext('2d');const hasColor=value=>{paint.clearRect(0,0,1,1);paint.fillStyle='transparent';paint.fillStyle=value;paint.fillRect(0,0,1,1);return paint.getImageData(0,0,1,1).data[3]>0};
    const jobParts=S.measureJobContentParts?.(list,canvas)||[];
    for(const b of list.filter(b=>!b.hidden&&owners.has(b.id)&&b.type!=='config')){
      const node=canvas.querySelector('[data-id="'+CSS.escape(b.id)+'"]');let rect={left:b.x,top:b.y,right:b.x+b.w,bottom:b.y+b.h};
      if(b.type==='job'){
        const parts=jobParts.find(p=>p.b.id===b.id)?.parts||[],box=node?.getBoundingClientRect(),font=parseFloat(node?.querySelector('.job-label')?getComputedStyle(node.querySelector('.job-label')).fontSize:'');
        if(parts.length&&box&&(!b.fontSize||Math.abs(font-b.fontSize)<.1)){const root=canvas.getBoundingClientRect(),dx=b.x-(parseFloat(node.style.left)||0),dy=b.y-(parseFloat(node.style.top)||0);rect={left:Math.min(...parts.map(p=>p.rect.left-root.left))/scale+dx,top:Math.min(...parts.map(p=>p.rect.top-root.top))/scale+dy,right:Math.max(...parts.map(p=>p.rect.right-root.left))/scale+dx,bottom:Math.max(...parts.map(p=>p.rect.bottom-root.top))/scale+dy}}
        else {const size=b.fontSize||13,lines=String(b.text||'').split('\n'),ctx=document.createElement('canvas').getContext('2d');ctx.font=(b.fontWeight||500)+' '+size+'px '+(window.getRecruitTextFontFamily?.(b)||'sans-serif');const mark=(b.urgent||b.assetSrc)?(b.highlightSize||window.getRecruitPosterLook?.().highlightSize||14):0;rect={left:b.x+Math.min(0,35-mark),top:b.y,right:b.x+44+Math.max(...lines.map(line=>ctx.measureText(line).width)),bottom:b.y+Math.max(lines.length*size*(b.jobLineHeight||1.55),mark)+8}}
        if(node){const cs=getComputedStyle(node),plate=cs.backgroundImage!=='none'||hasColor(cs.backgroundColor)||['Top','Right','Bottom','Left'].some(side=>parseFloat(cs['border'+side+'Width'])>0&&cs['border'+side+'Style']!=='none'&&hasColor(cs['border'+side+'Color']));if(plate)rect={left:Math.min(rect.left,b.x),top:Math.min(rect.top,b.y),right:Math.max(rect.right,b.x+b.w),bottom:Math.max(rect.bottom,b.y+b.h)}}
      }else if(b.rotation){const angle=b.rotation*Math.PI/180,w=Math.abs(b.w*Math.cos(angle))+Math.abs(b.h*Math.sin(angle)),h=Math.abs(b.w*Math.sin(angle))+Math.abs(b.h*Math.cos(angle));rect={left:b.x+(b.w-w)/2,top:b.y+(b.h-h)/2,right:b.x+(b.w+w)/2,bottom:b.y+(b.h+h)/2}}
      bounds.set(b.id,rect);
    }
    return bounds;
  };
  S.planLinkedFrames=function(list,selectedId=null,patch=null,baseline=null,options={}){
    const next=copy(list),frames=next.filter(b=>b.type==='brand'&&!b.hidden).sort((a,b)=>a.y-b.y);
    if(!frames.length)return next;
    const anchor=frames.find(b=>b.id===selectedId)||frames[0],original=frames.map(f=>copy(baseline?.find(b=>b.id===f.id)||f));
    const owners=S.frameContentOwners(next),content=S.measureFrameContents(next,owners),padding=24;
    if(options.frameGap!==undefined&&(!Number.isFinite(options.frameGap)||options.frameGap<0||options.frameGap>1000))throw Error('框间距请填 0–1000 px');
    if(patch)Object.assign(anchor,patch);
    const targets=frames;
    const w=patch?.w??anchor.w,x=patch?.x??anchor.x;
    if(![w,x].every(Number.isFinite)||w<24||w>2000)throw Error('招聘框宽度或位置超出范围');
    for(const f of targets){const old=original.find(b=>b.id===f.id),h=f.h;if(!Number.isFinite(h)||h<24||h>16000)throw Error('招聘框高度请填 24–16000');if((old.w!==w||old.h!==h||old.x!==x)&&S.locked(f))throw Error(f.name+' 已锁定，请先解锁后调整');const dx=x-old.x,members=next.filter(b=>owners.get(b.id)===f.id);if(dx&&members.some(S.locked))throw Error('招聘框内含锁定组件，无法水平对齐，请先解锁');if(dx)for(const b of members){b.x+=dx;const r=content.get(b.id);if(r){r.left+=dx;r.right+=dx}}Object.assign(f,{w,x})}
    // First fit both frames around their own unchanged content. A moved frame
    // is an envelope edit, not permission to move the jobs to make it fit.
    for(const f of frames){const members=next.filter(b=>owners.get(b.id)===f.id&&!b.hidden),rects=members.map(b=>content.get(b.id)).filter(Boolean),old=original.find(b=>b.id===f.id);
      if(![f.y,f.h].every(Number.isFinite))throw Error('招聘框位置或高度无效');
      if(rects.length){const requestedBottom=f.y+f.h,top=Math.min(...rects.map(r=>r.top))-16,bottom=Math.max(...rects.map(r=>r.bottom))+padding;f.y=Math.min(f.y,top);f.h=Math.max(24,Math.ceil(Math.max(requestedBottom,bottom)-f.y))}
      if(f.h>16000)throw Error('“'+(f.name||'招聘框')+'”内容需要的高度超过画布限制');
      if((f.y!==old.y||f.h!==old.h)&&S.locked(f))throw Error('“'+(f.name||'招聘框')+'”已锁定，无法包住内容或调整间距，请先解锁');
    }
    for(let i=1;i<frames.length;i++){const f=frames[i],previous=frames[i-1],old=original.find(b=>b.id===f.id),prevOld=original.find(b=>b.id===previous.id),manualY=f===anchor&&Number.isFinite(patch?.y),priorGap=old.y-prevOld.y-prevOld.h,saved=prevOld.frameGapAfter;
      const gap=options.frameGap??(manualY?Math.max(0,f.y-previous.y-previous.h):Number.isFinite(saved)&&saved>=0?saved:priorGap>=0?priorGap:36),y=previous.y+previous.h+gap,dy=y-f.y;
      if(dy){const members=next.filter(b=>b.id===f.id||owners.get(b.id)===f.id);if(members.some(S.locked))throw Error('下方招聘区域含锁定组件，无法协调框间距，请先解锁');for(const b of members)b.y+=dy}
      if(options.frameGap!==undefined||manualY){if(S.locked(previous)&&previous.frameGapAfter!==gap)throw Error('上方招聘框已锁定，无法保存新框间距');previous.frameGapAfter=gap}
    }
    // Keep shared horizontal edges without allowing them to cut visible content.
    const left=Math.min(x,...next.filter(b=>!b.hidden&&frames.some(f=>f.id===owners.get(b.id))).map(b=>content.get(b.id)?.left??b.x)),right=Math.max(x+w,...next.filter(b=>!b.hidden&&frames.some(f=>f.id===owners.get(b.id))).map(b=>content.get(b.id)?.right??b.x+b.w));
    if(right-left>2000)throw Error('岗位内容宽度超过招聘框限制，请先检查具体内容');
    for(const f of frames){if((f.x!==left||f.w!==right-left)&&S.locked(f))throw Error('招聘框已锁定，无法包住全部内容');f.x=left;f.w=right-left}
    const oldBottom=Math.max(...original.map(b=>b.y+b.h)),newBottom=Math.max(...frames.map(b=>b.y+b.h)),dy=newBottom-oldBottom;
    if(dy){const later=next.filter(b=>b.type!=='config'&&!frames.includes(b)&&!frames.some(f=>owners.get(b.id)===f.id)&&b.y>=oldBottom);if(later.some(S.locked))throw Error('下方装饰或二维码已锁定，无法协调框间距，请先解锁');for(const b of later)b.y+=dy}
    return next;
  };
  S.resizeLinkedFrame=function(id,patch,prior=null){const source=copy(blocks);if(prior)Object.assign(source.find(b=>b.id===id),prior);const plan=S.planAnchoredFrameEdit?S.planAnchoredFrameEdit(source,id,patch,{resize:'w'in patch||'h'in patch}):S.planLinkedFrames(source,id,patch);if(!prior)saveHistory();blocks=plan;renderCanvas();saveTemplate();const fitted=blocks.find(b=>b.id===id),corrected=Object.keys(patch).some(key=>Number.isFinite(patch[key])&&Math.abs(fitted[key]-patch[key])>.5);$('#frameSpacingStatus').textContent=corrected?'已按内容边界保留框尺寸，可撤销。':'已保留框位置，可撤销。'};
  const frameSpacing=document.createElement('section');frameSpacing.id='frameSpacingControls';frameSpacing.innerHTML='<label>上下框间距（px）<input id="frameSpacingGap" type="number" min="0" max="1000" step="1"></label><button id="frameSpacingPreview" type="button" class="studio-secondary">预览包框与间距</button><p id="frameSpacingStatus" class="hint" role="status"></p>';
  $('.frame-tools').append(frameSpacing);let spacingContext='',framePreviewing=false;
  const frameList=()=>blocks.filter(b=>b.type==='brand'&&!b.hidden).sort((a,b)=>a.y-b.y);
  function syncFrameSpacing(){if(framePreviewing)return;const fs=frameList(),b=blocks.find(b=>b.id===selectedId);frameSpacing.hidden=true;if(kind!=='long'||b?.type!=='brand'||fs.length<2)return;const gap=fs[1].y-fs[0].y-fs[0].h,key=JSON.stringify([S.project?.id,selectedId,fs.map(f=>[f.id,f.frameGapAfter]),gap]);if(key!==spacingContext){spacingContext=key;$('#frameSpacingGap').value=fs[0].frameGapAfter??Math.max(0,gap);$('#frameSpacingStatus').textContent=''}$('#frameSpacingPreview').disabled=!!S.locked(b)}
  S.previewFrameSpacing=function(){try{
    if(kind!=='long'||frameList().length<2)throw Error('请先选择上下招聘框');
    const gap=Number($('#frameSpacingGap').value);if($('#frameSpacingGap').value==='')throw Error('请填写框间距');
    const key=()=>JSON.stringify([kind,S.project?.id,selectedId,$('#frameSpacingGap').value,blocks]),stamp=key(),plan=S.planLinkedFrames(blocks,null,null,null,{frameGap:gap}),fs=plan.filter(b=>b.type==='brand'&&!b.hidden).sort((a,b)=>a.y-b.y);
    const d=S.openDialog('frameSpacingDialog','包框与框间距 · 预览','<p id="frameSpacingSummary"></p><div class="studio-preview-scroll"></div><p id="frameSpacingPreviewStatus" class="hint" role="status"></p><div class="studio-actions"><button id="frameSpacingCancel" type="button">取消</button><button id="frameSpacingApply" type="button" class="studio-primary">应用包框与间距</button></div>');
    $('#frameSpacingSummary').textContent='框间距 '+gap+' px；上框高 '+Math.round(fs[0].h)+' px，下框高 '+Math.round(fs[1].h)+' px。保留岗位、标题和各框内部排版。';
    framePreviewing=true;try{S.previewBlocks(plan,d.querySelector('.studio-preview-scroll'))}finally{framePreviewing=false}
    $('#frameSpacingCancel').onclick=()=>d.close();$('#frameSpacingApply').onclick=()=>{if(!d.open)return;try{if(key()!==stamp||JSON.stringify(S.planLinkedFrames(blocks,null,null,null,{frameGap:gap}))!==JSON.stringify(plan))throw Error('画布、间距或内容尺寸已变化，请重新预览');saveHistory();blocks=plan;d.close();renderCanvas();selectBlock(selectedId);saveTemplate();$('#frameSpacingGap').value=gap;$('#frameSpacingStatus').textContent='已应用，可撤销。'}catch(error){$('#frameSpacingPreviewStatus').textContent=error.message;$('#frameSpacingApply').disabled=true}};
  }catch(error){$('#frameSpacingStatus').textContent=error.message}};
  $('#frameSpacingPreview').onclick=S.previewFrameSpacing;
  const spacingRender=renderCanvas;renderCanvas=function(){const result=spacingRender();syncFrameSpacing();return result};const spacingSelect=selectBlock;selectBlock=function(id){const result=spacingSelect(id);syncFrameSpacing();return result};
  // One horizontal axis, established by the first heading in the top frame.
  // Pure planning keeps previews, history and rejected locked edits atomic.
  S.planHeadingAxis=function(list){
    const next=copy(list),frames=next.filter(b=>b.type==='brand'&&!b.hidden).sort((a,b)=>a.y-b.y);
    const headings=frames.flatMap(f=>next.filter(b=>b.type==='category'&&!b.hidden&&b.layoutFrame===f.id).sort((a,b)=>a.y-b.y));
    const first=headings[0];if(!first)return next;
    const axis=first.x+first.w/2;
    for(const b of headings.slice(1)){
      if(b.layoutManualPosition?.x)continue;
      const x=axis-b.w/2;
      if(Math.abs(b.x-x)<.001)continue;
      if(S.locked(b))throw Error('“'+b.text+'”已锁定，无法跟随首个大类标题，请先解锁');
      b.x=x;
    }
    return next;
  };
  S.followHeadingAxis=function(prior=null){
    try{const plan=S.planHeadingAxis(blocks);for(const b of blocks){const p=plan.find(n=>n.id===b.id);if(p)b.x=p.x}}
    catch(error){if(prior)blocks=prior;S.notify(error.message);return false}return true;
  };
  S.planFrameEdges=function(list){
    const next=copy(list),frames=next.filter(b=>b.type==='brand'&&!b.hidden).sort((a,b)=>a.y-b.y),first=frames[0];if(!first)return next;
    for(const f of frames.slice(1)){
      const dx=first.x-f.x;if(!dx&&first.w===f.w)continue;
      const members=next.filter(b=>b.layoutFrame===f.id);
      if(S.locked(f)||dx&&members.some(S.locked))throw Error('招聘区域已锁定，无法自动对齐左右边缘，请先解锁');
      f.x=first.x;f.w=first.w;for(const b of members)b.x+=dx;
    }return next;
  };
  let lastAxisError='';
  const axisRender=renderCanvas;renderCanvas=function(){
    if(kind==='long')try{
      const plan=S.planHeadingAxis(S.planFrameEdges(blocks));
      for(const b of blocks){const p=plan.find(n=>n.id===b.id);if(p){b.x=p.x;b.w=p.w}}
      lastAxisError='';
    }catch(error){if(lastAxisError!==error.message)S.notify(error.message);lastAxisError=error.message}
    return axisRender();
  };
  const link=document.createElement('label');link.className='studio-inline';link.hidden=true;link.innerHTML='<input id="studioFrameLink" type="checkbox" checked disabled>上下框宽度联动、左右对齐；高度各自调整';$('#frameWidth').closest('.two').before(link);
  $('.frame-tools .hint').textContent='等宽联动，高度独立。';
  link.querySelector('input').onchange=e=>{try{const plan=e.target.checked?S.planLinkedFrames(blocks,selectedId):copy(blocks);saveHistory();blocks=plan;for(const b of blocks.filter(b=>b.type==='brand'))b.frameSizeLinked=e.target.checked;renderCanvas();saveTemplate()}catch(error){e.target.checked=false;S.notify('配套框未联动：'+error.message)}};
  document.addEventListener('input',e=>{const keys={frameWidth:'w',frameHeight:'h',blockW:'w',blockH:'h',blockX:'x',blockY:'y'},key=keys[e.target.id],b=blocks.find(b=>b.id===selectedId);if(!key||b?.type!=='brand')return;e.stopImmediatePropagation();if(e.target.value==='')return;try{if(S.locked(b))throw Error('招聘框已锁定');S.resizeLinkedFrame(b.id,{[key]:Number(e.target.value)});e.target.value=blocks.find(n=>n.id===b.id)[key]}catch(error){S.notify('招聘框未调整：'+error.message)}},true);
  document.addEventListener('input',e=>{
    if(kind==='long'&&['blockX','blockY'].includes(e.target.id)&&S.finishAnchorGesture){
      const b=blocks.find(b=>b.id===selectedId);if(!['job','category'].includes(b?.type))return;
      e.stopImmediatePropagation();if(e.target.value==='')return;const value=Number(e.target.value);if(!Number.isFinite(value))return;
      const prior=copy(blocks),key=e.target.id==='blockX'?'x':'y';
      try{if(S.locked(b))throw Error('组件已锁定');const delta=value-b[key],members=b.type==='category'&&key==='y'?window.getRecruitDragMembers(b,{}):[b];
        if(members.some(S.locked))throw Error('大类组含锁定内容');for(const n of members)n[key]+=delta;
        S.finishAnchorGesture(prior,b.id);blocks=S.planHeadingAxis(blocks);const next=blocks;blocks=prior;saveHistory();blocks=next;renderCanvas();saveTemplate();S.reportAnchorResult?.(b.id);
      }catch(error){blocks=prior;renderCanvas();S.notify(error.message)}return;
    }
    if(kind!=='long'||e.target.id!=='blockX'||$('#layoutDrag').value!=='group')return;
    const b=blocks.find(b=>b.id===selectedId);if(b?.type!=='category')return;e.stopImmediatePropagation();
    const x=Number(e.target.value);if(!Number.isFinite(x))return;
    try{const next=copy(blocks),members=next.filter(n=>n.id===b.id||n.layoutGroup===b.layoutGroup),dx=x-b.x;
      if(members.some(S.locked))throw Error('大类组已锁定，请先解锁');for(const n of members)n.x+=dx;
      const plan=S.planHeadingAxis(next);saveHistory();blocks=plan;renderCanvas();saveTemplate();
    }catch(error){S.notify(error.message)}
  },true);

  const panel=document.createElement('section');panel.id='studioHeadingEditor';panel.hidden=true;
  panel.innerHTML='<h3>大类标题 · 文字与外框</h3><p class="hint"></p><label>应用范围<select id="headingScope"><option value="current">仅当前标题</option><option value="frame">本招聘框所有标题</option><option value="all">所有大类标题（上下框）</option></select></label><label>字体<select id="headingFont"></select></label><label>本机字体名称<input id="headingCustom" maxlength="80"></label><label>字效<select id="headingEffect"></select></label><div class="two"><label>字号<input id="headingSize" type="number" min="10" max="48"></label><label>字重<select id="headingWeight"><option value="400">常规</option><option value="500">中等</option><option value="700">粗体</option><option value="900">特粗</option></select></label></div><label>文字颜色<input id="headingColor" type="color"></label><label>标题框内对齐<select id="headingAlign"><option value="left">靠左</option><option value="center">居中</option><option value="right">靠右</option></select></label><label>外框样式<select id="headingShape"></select></label><div class="two"><label>外框宽度<input id="headingWidth" type="number" min="24" max="2000"></label><label>外框高度<input id="headingHeight" type="number" min="24" max="1200"></label></div><label>外框颜色<input id="headingShapeColor" type="color"></label><label>线宽<input id="headingLine" type="number" min="1" max="6"></label><p class="hint">靠左／靠右是在标题外框宽度内对齐，不是移动整个大类。使用当前 AI 外框时，会同步这张底图；AI 图片中的字不能直接换字体。</p><button id="headingPreview" type="button" class="studio-primary">预览文字与外框，再应用…</button><p id="headingStatus" role="status" class="studio-message"></p>';
  $('#inspectorForm').prepend(panel);
  for(const [dest,src]of [['headingFont','textFontFamily'],['headingEffect','textEffect'],['headingShape','categoryTypeShape']])$('#'+dest).innerHTML=$('#'+src).innerHTML;
  const offsets=document.createElement('div');offsets.className='two';offsets.innerHTML='<label>文字左右偏移（px）<input id="headingTextX" type="number" min="-1000" max="1000" value="0"></label><label>文字上下偏移（px）<input id="headingTextY" type="number" min="-1000" max="1000" value="0"></label>';$('#headingAlign').closest('label').after(offsets);
  const advanced=document.createElement('details');advanced.innerHTML='<summary>更多字效与线条设置</summary>';$('#headingPreview').before(advanced);
  for(const id of ['headingCustom','headingWeight','headingEffect','headingShapeColor','headingLine'])advanced.append($('#'+id).closest('label'));
  for(const [a,b]of [['headingFont','headingSize'],['headingColor','headingAlign']]){const row=document.createElement('div');row.className='two';$('#'+a).closest('label').before(row);row.append($('#'+a).closest('label'),$('#'+b).closest('label'))}
  for(const row of panel.querySelectorAll('.two'))if(!row.children.length)row.remove();
  panel.before($('#blockText').closest('label'));
  const look=b=>({...getRecruitPosterLook(),...b.categoryLook});
  const hex=(v,fallback)=>/^#[\da-f]{6}$/i.test(v||'')?v:fallback;
  let last='';
  function sync(){const b=blocks.find(b=>b.id===selectedId),show=kind==='long'&&b?.type==='category'&&!window.getRecruitHighlightSelection?.();panel.hidden=!show;
    if(show){for(const id of ['textTypographyPanel','categoryTypePanel','categoryFrameGeometry'])$('#'+id).hidden=true;for(const id of ['blockAlign','blockFontSize','blockColor','blockWeight'])$('#'+id).closest('label').hidden=true;
      const signature=JSON.stringify(b);if(signature!==last){const l=look(b),values={headingFont:b.categoryFont||b.textFont||'system',headingCustom:b.textFontCustom||'',headingEffect:b.textEffect||'plain',headingSize:b.fontSize||16,headingWeight:b.fontWeight||700,headingColor:hex(b.color,'#202b35'),headingAlign:b.align||'center',headingShape:l.categoryStyle||'plain',headingWidth:b.w,headingHeight:b.h,headingShapeColor:hex(l.categoryColor,'#6aaaba'),headingLine:l.categoryLineWidth||2};for(const [id,v]of Object.entries(values))$('#'+id).value=v;last=signature}$('#headingCustom').closest('label').hidden=$('#headingFont').value!=='custom';$('#headingPreview').disabled=S.locked(b);
    }else last='';
    const f=blocks.find(b=>b.id===selectedId&&b.type==='brand');if(f)$('#studioFrameLink').checked=true;
    if(kind==='cover'){const logo=blocks.find(b=>b.id==='cover-logo');if(logo&&!logo.assetSrc){logo.assetKey='topbrand';logo.brandLogo='combined'}}
  }
  S.planHeadings=function(id,settings,scope='current'){
    const current=blocks.find(b=>b.id===id&&b.type==='category');if(!current)throw Error('请先选择大类标题');
    if(!['current','frame','all'].includes(scope))throw Error('请选择标题应用范围');
    for(const [key,min,max]of [['size',10,48],['width',24,2000],['height',24,1200],['line',1,6]])if(!Number.isFinite(settings[key])||settings[key]<min||settings[key]>max)throw Error('字号或外框尺寸超出范围');
    if(![...$('#headingFont').options].some(o=>o.value===settings.font)||!['plain','outline','shadow','glow','gradient'].includes(settings.effect)||!['left','center','right'].includes(settings.align)||![...$('#headingShape').options].some(o=>o.value===settings.shape)||!['400','500','700','900'].includes(String(settings.weight)))throw Error('请选择有效的标题样式');
    if(!/^#[\da-f]{6}$/i.test(settings.color)||!/^#[\da-f]{6}$/i.test(settings.shapeColor))throw Error('请选择有效颜色');
    if(settings.font==='custom'&&(!settings.custom?.trim()||settings.custom.length>80||/[;{}<>]/.test(settings.custom)))throw Error('请输入有效的本机字体名称');
    const skin=settings.skin||look(current).categorySkin||window.__recruitAiParts?.category;if(settings.shape==='ai'&&!skin)throw Error('请先生成或选择一张 AI 大类标题底形');
    if(settings.skin&&!/^data:image\/(png|webp|jpeg);base64,/i.test(settings.skin))throw Error('标题素材图片地址无效');
    const parts={text:true,shape:true,size:true,...settings.parts},art=parts.shape&&settings.artDesign?.mode==='title';
    if(!Object.values(parts).some(Boolean))throw Error('请至少选择一项要应用的内容');
    if(art&&(scope!=='current'||settings.artDesign.text!==current.text||settings.artDesign.targetId&&settings.artDesign.targetId!==current.id))throw Error('完整艺术字只能用于对应名称的当前标题，不能套到其他大类');
    if(settings.text!==undefined&&(typeof settings.text!=='string'||!settings.text.trim()||settings.text.length>100))throw Error('标题名称请填写 1–100 个字符');
    const next=copy(blocks);let count=0,skipped=0;
    for(const key of ['textX','textY'])if(settings[key]!==undefined&&(!Number.isFinite(settings[key])||Math.abs(settings[key])>1000))throw Error('文字偏移请填写 -1000–1000');
    for(const b of next){if(b.type!=='category'||b.hidden||!(scope==='all'||scope==='frame'&&b.layoutFrame===current.layoutFrame||b.id===id))continue;if(S.locked(b)){skipped++;continue}
      if(!art&&parts.text&&look(b).categoryMode==='title'&&(!parts.shape||settings.shape==='ai'&&!settings.skin))throw Error('完整 AI 艺术字中的字体不能直接修改；请选择内置底形或新的无字 AI 底形');
      if(parts.size){b.x+=(b.w-settings.width)/2;Object.assign(b,{w:settings.width,h:settings.height,categoryBoxHeight:settings.height});if(typeof settings.aspectLocked==='boolean'&&(settings.aspectLocked||b.categoryAspectLocked!==undefined))b.categoryAspectLocked=settings.aspectLocked}
      if(parts.text&&!art)Object.assign(b,{fontSize:settings.size,fontWeight:settings.weight,color:settings.color,align:settings.align,categoryFont:settings.font,textFont:settings.font,textFontCustom:settings.custom||'',textEffect:settings.effect});
      if(parts.text&&!art){if(settings.textX!==undefined)b.categoryTextX=settings.textX;if(settings.textY!==undefined)b.categoryTextY=settings.textY}
      if(settings.text!==undefined&&b.id===id&&parts.text&&!art)b.text=settings.text.trim();
      if(parts.shape){b.categoryLook={...b.categoryLook,categoryMode:art?'title':'background',categoryStyle:settings.shape,categoryFit:settings.fit||look(b).categoryFit||'contain',categorySkin:settings.shape==='ai'?skin:look(b).categorySkin,categoryColor:settings.shapeColor,categoryLineWidth:settings.line,categoryArtText:art?settings.artDesign.text:''};if(settings.shape==='ai'&&settings.artDesign)b.headingDesign=copy(settings.artDesign);else if(settings.shape!=='ai')delete b.headingDesign}count++;
    }if(!count)throw Error('目标标题已锁定，请先解锁');return {blocks:next,count,skipped};
  };
  $('#headingFont').onchange=()=>{$('#headingCustom').closest('label').hidden=$('#headingFont').value!=='custom';if($('#headingFont').value==='custom')advanced.open=true};
  const headingSettings=()=>{if(S.readHeadingSettings)return S.readHeadingSettings();const v=id=>$('#heading'+id).value;return {font:v('Font'),custom:v('Custom'),effect:v('Effect'),size:+v('Size'),weight:v('Weight'),color:v('Color'),align:v('Align'),shape:v('Shape'),width:+v('Width'),height:+v('Height'),shapeColor:v('ShapeColor'),line:+v('Line'),textX:+v('TextX'),textY:+v('TextY')}};
  S.planHeadingStyleCopy=function(id,scope,settings){
    if(!['frame','all'].includes(scope))throw Error('请选择本招聘框或所有岗位大类');
    const current=blocks.find(b=>b.id===id);if(!current||S.locked(current))throw Error('请先选择并解锁样板岗位大类');
    if(look(current).categoryMode==='title'||settings.artDesign?.mode==='title')throw Error('这张图片含有固定文字，请先选择无字外框，不能把同一艺术字套给其他名称');
    const plan=S.planHeadings(id,{...settings,text:undefined,parts:{text:true,shape:true,size:true},fit:settings.fit||look(current).categoryFit||'contain'},scope);let count=0;
    plan.blocks=plan.blocks.map(b=>{const original=blocks.find(old=>old.id===b.id);if(b.id===id)return copy(original);if(b.type==='category'&&!S.locked(original)&&(scope==='all'||b.layoutFrame===current.layoutFrame)&&!b.hidden){b.x=original.x;b.y=original.y;count++}return b});
    if(!count)throw Error('所选范围没有其他可调整的岗位大类');plan.count=count;return plan;
  };
  $('#headingPreview').onclick=()=>{try{const v=id=>$('#heading'+id).value,settings=headingSettings(),signature=JSON.stringify(blocks),originalKind=kind,id=selectedId,plan=S.planHeadings(id,settings,v('Scope'));
    const d=S.openDialog('studioHeadingPreview','预览标题文字与外框','<p>将修改 '+plan.count+' 个大类标题'+(plan.skipped?'，跳过 '+plan.skipped+' 个锁定标题':'')+'。岗位不变；当前画布尚未修改。</p><div class="studio-preview-scroll"></div><p class="studio-message" role="status"></p><button id="headingConfirm" type="button" class="studio-primary">确认应用这 '+plan.count+' 个标题</button>');S.previewBlocks(plan.blocks,d.querySelector('.studio-preview-scroll'));
    $('#headingConfirm').onclick=()=>{try{if(kind!==originalKind||JSON.stringify(blocks)!==signature)throw Error('画布已变化，请关闭并重新预览');saveHistory();blocks=plan.blocks;renderCanvas();selectBlock(id);saveTemplate();d.close();S.notify('标题文字与外框已统一，可撤销')}catch(error){S.report(d.querySelector('.studio-message'),error)}};
  }catch(error){S.report($('#headingStatus'),error)}};
  $('#textTypographyScope').add(new Option('所有大类标题（不改岗位）','headings'));
  function syncOffsets(){const b=blocks.find(b=>b.id===selectedId);if(b?.type!=='category')return;for(const [id,key]of [['headingTextX','categoryTextX'],['headingTextY','categoryTextY']])if(document.activeElement!==$('#'+id))$('#'+id).value=b[key]||0}
  const baseRender=renderCanvas;renderCanvas=function(){const result=baseRender();sync();syncOffsets();return result};const baseSelect=selectBlock;selectBlock=function(id){const result=baseSelect(id);sync();syncOffsets();return result};sync();syncOffsets();
});

window.addEventListener('DOMContentLoaded',()=>{
  const S=RecruitStudio,copy=v=>JSON.parse(JSON.stringify(v));
  const workflow=document.createElement('section');workflow.id='studioCoverWorkflow';workflow.hidden=true;
  workflow.innerHTML='<h3>公众号封面 · 完整主图适配</h3><p class="hint">使用招聘长图当前主图，包含图中已有的月份与标题。完整保留图片，横版空余区域补底色；不重新 AI 生图。导出 900 × 383 px。</p><button id="studioCoverCompose" type="button">预览完整主图适配…</button><button id="studioCoverLogo" type="button">选择品牌联合 联合 Logo…</button><p class="hint">应用后点击背景可切换“铺满”并拖动取景；点击 Logo 可独立移动、缩放。换主图后默认自动同步。</p>';
  $('#studio-tools-component').prepend(workflow);
  const baseHTML=blockHTML;blockHTML=function(b){if(b.type==='logo'&&(b.id==='cover-logo'||b.brandLogo==='combined')){const src=b.assetSrc||assets.topbrand;return src?'<img src="'+esc(src)+'" alt="品牌联合 联合 Logo" style="max-width:100%;max-height:100%;object-fit:contain">':'<div class="logo-text">品牌联合</div>'}return baseHTML(b)};
  function sync(){workflow.hidden=kind!=='cover'}
  const baseRender=renderCanvas;renderCanvas=function(){const result=baseRender();sync();return result};
  $('#studioCoverCompose').onclick=async()=>{try{
    if(kind!=='cover')return;const main=templateStates.long?.find(b=>b.type==='hero'&&!b.hidden)?.assetSrc||aiVisual||assets.poster;if(!main)throw Error('请先在招聘长图中选择或应用主图');
    const image=new Image();image.src=main;await image.decode();if(kind!=='cover')throw Error('页面已切换，请回到公众号封面');
    const originalKind=kind,signature=JSON.stringify({blocks,main}),plan=copy(blocks),bg=plan.find(b=>b.type==='hero');if(!bg)throw Error('封面缺少图片区，请重新打开封面');if(S.locked(bg)&&bg.coverEditVersion)throw Error('封面取景已锁定，请先解锁');
    Object.assign(bg,{assetSrc:main,coverFollowMain:true,coverEditVersion:1,coverFit:'contain',coverZoom:1,coverX:50,coverY:50,locked:false});
    for(const b of plan.filter(b=>b.id==='cover-title')){if(!S.locked(b))b.hidden=true;else if(!b.hidden)throw Error('额外封面标题已锁定，请先解锁，避免与主图标题重复')}
    const d=S.openDialog('studioCoverComposePreview','完整主图适配预览','<p>原图和图中标题完整保留；空余区域补底色，不重新生图，不增加费用。</p><div class="studio-preview-scroll"></div><p class="studio-message" role="status"></p><button id="studioCoverComposeApply" class="studio-primary" type="button">确认使用完整主图</button>');S.previewBlocks(plan,d.querySelector('.studio-preview-scroll'));
    $('#studioCoverComposeApply').onclick=()=>{try{const now=templateStates.long?.find(b=>b.type==='hero'&&!b.hidden)?.assetSrc||aiVisual||assets.poster;if(kind!==originalKind||JSON.stringify({blocks,main:now})!==signature)throw Error('主图或画布已变化，请重新预览');saveHistory();blocks=plan;renderCanvas();selectBlock(bg.id);saveTemplate();d.close();S.notify('已完整适配主图，标题保留，可撤销')}catch(error){S.report(d.querySelector('.studio-message'),error)}};
  }catch(error){S.notify('封面未适配：'+error.message)}};
  $('#studioCoverLogo').onclick=async()=>{try{
    const originalKind=kind,library=(await S.readLibrary()).filter(x=>x.kind==='topbrand'),signature=JSON.stringify(blocks);if(kind!=='cover'||originalKind!==kind)return;
    const d=S.openDialog('studioCoverLogoDialog','选择品牌联合 联合 Logo','<p>只替换封面 Logo，不改变它的位置与大小，不影响招聘框中的独立品牌 Logo。</p><label>联合 Logo 素材<select id="studioCoverLogoChoice"></select></label><img id="studioCoverLogoPreview" alt="联合 Logo 预览" style="max-width:100%;max-height:150px"><label>或上传联合 Logo<input id="studioCoverLogoUpload" type="file" accept="image/*"></label><p class="studio-message" role="status"></p><button id="studioCoverLogoApply" class="studio-primary" type="button">确认替换封面 Logo</button>');
    const options=[...(assets.topbrand?[{id:'fixed',name:'当前固定素材 · 品牌联合',src:assets.topbrand}]:[]),...library],choice=$('#studioCoverLogoChoice');let src=options[0]?.src||'';
    choice.replaceChildren(...options.map(x=>new Option(x.name||'联合 Logo',x.id)));function preview(){$('#studioCoverLogoPreview').src=src;$('#studioCoverLogoPreview').hidden=!src;$('#studioCoverLogoApply').disabled=!src}preview();choice.onchange=()=>{src=options.find(x=>x.id===choice.value)?.src||'';preview()};
    $('#studioCoverLogoUpload').onchange=e=>{const file=e.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{src=reader.result;preview()};reader.onerror=()=>S.report(d.querySelector('.studio-message'),Error('图片读取失败，请重新选择'));reader.readAsDataURL(file)};
    $('#studioCoverLogoApply').onclick=()=>{try{if(kind!==originalKind||JSON.stringify(blocks)!==signature)throw Error('画布已变化，请重新选择');const b=blocks.find(b=>b.id==='cover-logo');if(!b)throw Error('未找到封面 Logo');if(S.locked(b))throw Error('Logo 已锁定，请先解锁');if(!src)throw Error('请先选择素材');saveHistory();Object.assign(b,{assetSrc:src,assetKey:'topbrand',brandLogo:'combined',name:'品牌联合 联合 Logo',hidden:false});renderCanvas();selectBlock(b.id);saveTemplate();d.close();S.notify('封面联合 Logo 已替换，可撤销')}catch(error){S.report(d.querySelector('.studio-message'),error)}};
    if(!src)d.querySelector('.studio-message').textContent='素材库暂时没有联合 Logo，可直接在这里上传。';
  }catch(error){S.notify('Logo 素材未打开：'+error.message)}};
  sync();
});

// Cover composition is independent of the recruitment poster: raw background,
// verified title alpha and combined logo remain three editable document layers.
window.addEventListener('DOMContentLoaded',()=>{
  const S=RecruitStudio,copy=v=>JSON.parse(JSON.stringify(v)),canvas=$('#canvas');let generating=false;
  const panel=document.createElement('section');panel.id='coverLayersWorkflow';panel.hidden=true;
  panel.innerHTML='<div><h3>公众号封面 · 背景 / 标题 / 联合 Logo</h3><p class="hint">原始参考图铺满横版，透明标题和联合 Logo 单独叠加。不会修改招聘长图，不用模糊边缘补空白。</p></div><div class="studio-actions"><button id="coverLayersCompose" type="button" class="studio-primary">选择三层素材并预览</button><button id="coverOutpaintOpen" type="button">AI 横向扩图（可选）</button><button id="coverThumbPreview" type="button">检查横版 / 方形缩略图</button></div><p id="coverLayersStatus" class="hint" role="status">先预览再应用；可拖动取景、单独调整标题和 Logo，支持撤销。</p>';
  $('.editor-shell').before(panel);
  const legacy=$('#studioCoverWorkflow');if(legacy){const more=document.createElement('details');more.className='studio-advanced';more.innerHTML='<summary>其他方式 · 使用整张带字主图 / 更换联合 Logo</summary>';legacy.before(more);more.append(legacy);panel.append(more)}
  const longTitle=()=>templateStates.long?.find(b=>!b.hidden&&(b.aiPart==='title'||b.id==='ai-title-asset'))?.assetSrc||(__recruitAiParts.titleReady?__recruitAiParts.title:'');
  const titleIn=list=>list.find(b=>b.aiPart==='title'||b.id==='ai-title-asset'||b.id==='cover-title-art');
  const signature=()=>JSON.stringify({kind,blocks});
  const imageInfo=async src=>{const image=new Image();image.src=src;await image.decode();if(!image.naturalWidth||!image.naturalHeight)throw Error('素材图片尺寸无效');return {w:image.naturalWidth,h:image.naturalHeight}};
  S.planCoverLayers=async function({background,title,logo,rearrange=false},source=blocks){
    if(kind!=='cover')throw Error('请先切换到公众号封面');if(!background||!title||!logo)throw Error('请选择背景原图、透明标题和联合 Logo 三张素材');
    const [bgInfo,titleInfo,logoInfo,report]=await Promise.all([imageInfo(background),imageInfo(title),imageInfo(logo),inspectRecruitTransparency(title,'title')]);
    if(report.status!=='complete')throw Error('标题透明检查未通过：'+report.reason+'。请先在标题素材处重新检查透明，不会重新生图');
    await window.loadRecruitCoverSource(background);
    const plan=copy(source);let bg=plan.find(b=>b.type==='hero'&&!b.hidden),art=titleIn(plan),brand=plan.find(b=>b.id==='cover-logo'||b.brandLogo==='combined');
    for(const [b,src]of [[bg,background],[art,title],[brand,logo]])if(b&&S.locked(b)&&(b.assetSrc!==src||rearrange))throw Error((b.name||'封面组件')+'已锁定，请先解锁再替换或排列');
    if(!bg){bg={id:'cover-bg',type:'hero',x:0,y:0,w:700,h:298};plan.unshift(bg)}
    if(!S.locked(bg)){const same=bg.assetSrc===background;Object.assign(bg,{assetSrc:background,name:'封面背景原图',coverFollowMain:false,coverComposeMode:'layers',coverEditVersion:1,coverFit:'cover',x:0,y:0,w:700,h:298,locked:false});if(!same||rearrange)Object.assign(bg,{coverZoom:1,coverX:50,coverY:50})}
    const place=(b,info,width,y)=>{const w=Math.min(width,info.w/info.h*118),h=w*info.h/info.w;Object.assign(b,{w,h,x:350-w/2,y,rotation:0,aspectRatioLocked:true,resizeRatio:w/h})};
    if(!art){art={id:'cover-title-art',type:'asset',aiPart:'title',name:'封面透明标题'};place(art,titleInfo,266,155);plan.push(art)}else if(rearrange)place(art,titleInfo,266,155);
    if(!S.locked(art))Object.assign(art,{assetSrc:title,type:'asset',aiPart:'title',hidden:false});
    for(const b of plan)if(b!==art&&(b.id==='cover-title'||b.aiPart==='title'||b.id==='ai-title-asset')){if(!b.hidden&&S.locked(b))throw Error('额外封面标题已锁定，请先解锁，避免重复叠字');b.hidden=true}
    if(!brand){brand={id:'cover-logo',type:'logo',name:'品牌联合 联合 Logo'};place(brand,logoInfo,146,18);plan.push(brand)}else if(rearrange)place(brand,logoInfo,146,18);
    if(!S.locked(brand))Object.assign(brand,{assetSrc:logo,assetKey:'topbrand',brandLogo:'combined',hidden:false});
    return {blocks:plan,backgroundInfo:bgInfo,titleId:art.id,logoId:brand.id};
  };
  function preview(plan,container){
    const clone=S.previewBlocks(plan,container),row=document.createElement('div');row.className='cover-thumbnail-row';
    for(const square of [false,true]){const group=document.createElement('div'),label=document.createElement('p'),frame=document.createElement('div'),mini=clone.cloneNode(true),scale=70/298;label.textContent=square?'中间方形裁切示意':'横版缩略图示意';frame.className='cover-thumbnail';frame.style.width=(square?70:700*scale)+'px';frame.style.height='70px';mini.style.transform='scale('+scale+')';mini.style.transformOrigin='top left';mini.style.position='absolute';mini.style.left=square?-(700-298)/2*scale+'px':'0';mini.style.top='0';mini.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));frame.append(mini);group.append(label,frame);row.append(group)}container.after(row);
    const notice=document.createElement('p');notice.className='hint';notice.textContent='缩略图仅模拟居中裁切，实际显示以公众号平台为准。检查标题、Logo 和人物是否被裁切；默认排位不等于自动识别人脸。';row.after(notice);
  }
  async function choices(){const rows=await S.readLibrary(),bg=blocks.find(b=>b.type==='hero'),art=titleIn(blocks),brand=blocks.find(b=>b.id==='cover-logo'||b.brandLogo==='combined');
    const unique=list=>list.filter((v,i,a)=>v.src&&a.findIndex(x=>x.src===v.src)===i);
    return {background:unique([{src:bg?.coverComposeMode==='layers'||bg?.coverFollowMain===false?bg?.assetSrc:'',name:'当前封面独立背景'},{src:assets.poster,name:'上传的原始参考图（推荐）'},...rows.filter(r=>['poster','background'].includes(r.kind)).sort((a,b)=>b.created-a.created).map(r=>({src:r.src,name:(r.kind==='background'?'AI 背景 · ':'原始主图 · ')+(r.name||'素材')}))]),title:unique([{src:art?.assetSrc,name:'当前封面标题'},{src:longTitle(),name:'招聘长图已抠标题'},...rows.filter(r=>r.kind==='title').sort((a,b)=>b.created-a.created).map(r=>({src:r.src,name:r.name||'标题素材'}))]),logo:unique([{src:brand?.assetSrc,name:'当前封面联合 Logo'},{src:assets.topbrand,name:'固定素材 · 品牌联合'},...rows.filter(r=>r.kind==='topbrand').map(r=>({src:r.src,name:r.name||'联合 Logo'}))])};
  }
  $('#coverLayersCompose').onclick=async()=>{if(kind!=='cover')return;const stamp=signature();try{const options=await choices();if(signature()!==stamp)throw Error('画布已变化，请重新打开');const d=S.openDialog('coverLayersDialog','三层素材 · 预览后应用','<p>背景请选不含本期标题的原图，避免重复叠字。不会重新生图；不会改招聘长图。</p><div id="coverLayerChoices"></div><label class="studio-inline"><input id="coverLayersRearrange" type="checkbox">重新自动排列标题和 Logo（不勾选则保留已有位置、尺寸和旋转）</label><div class="studio-actions"><button id="coverLayersBuildPreview" type="button">预览三层封面</button><button id="coverLayersApply" type="button" class="studio-primary" disabled>应用到公众号封面</button></div><p class="studio-message" role="status">选择背景、透明标题和联合 Logo，也可以直接上传。</p><div class="studio-preview-scroll"></div>');let pending=null,revision=0;const selected={};
      const invalidate=()=>{revision++;pending=null;$('#coverLayersApply').disabled=true;d.querySelector('.studio-message').textContent='素材或排列选项已修改，请重新预览。'};
      for(const [key,label]of [['background','背景原图'],['title','透明标题'],['logo','品牌联合 联合 Logo']]){const section=document.createElement('section');section.className='cover-layer-choice';section.innerHTML='<label>'+label+'<select data-cover-choice="'+key+'"></select></label><label>或选择本地图片<input type="file" accept="image/*" data-cover-upload="'+key+'"></label>';const select=section.querySelector('select');select.replaceChildren(new Option('请选择素材',''),...options[key].map((v,i)=>new Option(v.name,String(i))));if(options[key].length){select.value='0';selected[key]=options[key][0].src}select.onchange=()=>{selected[key]=options[key][Number(select.value)]?.src||'';invalidate()};section.querySelector('input').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{const src=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=()=>no(Error('本地图片读取失败'));reader.readAsDataURL(file)});if(!d.open)return;selected[key]=src;select.replaceChildren(new Option('本地图片 · '+file.name,'local'));select.value='local';invalidate()}catch(error){S.report(d.querySelector('.studio-message'),error)}};$('#coverLayerChoices').append(section)}
      d.addEventListener('change',e=>{if(e.target.matches('[data-cover-choice]')&&e.target.value===''){selected[e.target.dataset.coverChoice]='';invalidate()}});
      $('#coverLayersRearrange').onchange=invalidate;
      $('#coverLayersBuildPreview').onclick=async e=>{const token=revision;e.target.disabled=true;try{if(signature()!==stamp)throw Error('画布已变化，请重新打开三层预览');const result=await S.planCoverLayers({...selected,rearrange:$('#coverLayersRearrange').checked});if(!d.open||token!==revision)return;pending=result.blocks;d.querySelectorAll('.cover-thumbnail-row,.cover-thumbnail-row+.hint').forEach(n=>n.remove());preview(pending,d.querySelector('.studio-preview-scroll'));$('#coverLayersApply').disabled=false;d.querySelector('.studio-message').textContent='预览就绪：横版铺满，不模糊补边；标题和 Logo 为独立组件。原画布尚未修改。'}catch(error){pending=null;$('#coverLayersApply').disabled=true;S.report(d.querySelector('.studio-message'),error)}finally{e.target.disabled=false}};
      $('#coverLayersApply').onclick=()=>{try{if(!pending||signature()!==stamp)throw Error('画布或素材已变化，请重新预览');saveHistory();blocks=pending;renderCanvas();selectBlock(titleIn(blocks)?.id);saveTemplate();d.close();S.notify('三层封面已应用，可手动调整或撤销；招聘长图未修改')}catch(error){S.report(d.querySelector('.studio-message'),error)}};
    }catch(error){S.notify('封面预览未打开：'+error.message)}};
  $('#coverThumbPreview').onclick=async()=>{if(kind!=='cover')return;try{await ensureRecruitCoverBackground();const d=S.openDialog('coverThumbnailDialog','横版与方形缩略图','<p>仅检查当前排版，不会修改画布。</p><div class="studio-preview-scroll"></div>');preview(copy(blocks),d.querySelector('.studio-preview-scroll'))}catch(error){S.notify('缩略图未生成：'+error.message)}};
  $('#coverOutpaintOpen').onclick=async()=>{
    if(kind!=='cover')return;if(generating)return S.notify('已有一张封面背景正在生成，请等待完成，不会重复提交');
    const bg=blocks.find(b=>b.type==='hero'&&!b.hidden),src=bg?.coverFollowMain===false?bg.assetSrc:assets.poster;
    try{
      if(!src)throw Error('请先通过三层素材预览选择背景原图');if(bg&&S.locked(bg))throw Error('封面背景已锁定，请先解锁取景');
      await imageInfo(src);const stamp=signature(),model=$('#imageModel').value;if(!model)throw Error('请先在 AI 设置中选择生图模型');
      const resolution=$('#aiDefaultResolution')?.value||'standard',size=RecruitImageSize.validate(resolution==='4k'?'4096x2736':resolution==='2k'?'2048x1360':'1536x1024').size;
      if(resolution!=='standard'&&!model.startsWith('gemini-'))throw Error('当前高清选项仅适配 Gemini 生图模型，请改为标准或选择支持的模型；尚未发起生图');
      const d=S.openDialog('coverOutpaintDialog','AI 横向扩展背景 · 先确认费用','<p>仅把背景原图作为参考，不提交透明标题或独立 Logo。要求模型延展场景、保留人物与风格，不生成文字或 Logo，不用模糊两侧填充。</p><p class="studio-message">将向当前配置的 AI 服务提交 <strong>1 次生图</strong>，可能产生费用；使用当前模型的配置额度，不会自动重试。关闭窗口不能保证取消已经发出的请求。</p><p id="coverOutpaintModel"></p><img id="coverOutpaintReference" alt="本次扩图仅使用的背景参考" class="cover-outpaint-reference"><label>补充要求（可选）<textarea id="coverOutpaintPrompt" rows="3" placeholder="例如：人物放在左侧，中间偏右留出标题区域"></textarea></label><div class="studio-actions"><button id="coverOutpaintGenerate" type="button">确认生成背景 · 1 次</button><button id="coverOutpaintApply" type="button" class="studio-primary" disabled>应用背景（不移动标题和 Logo）</button></div><p id="coverOutpaintStatus" class="hint" role="status">尚未生成，当前画布未修改。</p><div class="studio-preview-scroll"></div>');
      $('#coverOutpaintModel').textContent='模型：'+model+' · 请求尺寸 '+size+' · 最终按 900 × 383 px 横版取景';$('#coverOutpaintReference').src=src;let generatedPlan=null;
      const button=$('#coverOutpaintGenerate'),apply=$('#coverOutpaintApply'),message=$('#coverOutpaintStatus');
      button.onclick=async()=>{
        if(generating)return;try{if(signature()!==stamp)throw Error('画布已变化，请关闭后重新打开扩图确认');generating=true;sync();button.disabled=true;apply.disabled=true;generatedPlan=null;message.textContent='正在生成背景，仅提交 1 次请求；画布和标题保持不变…';
          const reference=await compressImageForRequest(src,resolution==='standard'?1536:2048);
          const prompt='为微信公众号横版封面扩展参考背景。最终使用约 2.35:1 的横版取景，画面中间区域需要适合此比例。以参考图片为唯一视觉依据，尽量完整保持已有角色、人物外观、道具、色彩、笔触和清晰度，只向左右自然延展同一场景；主体放在两侧，中间给稍后单独叠放标题和联合 Logo 留出干净区域。不使用镜像、拉伸、模糊色带或纯色大边填空。只输出背景视觉，不生成月份、招聘标题、任何文字、字母、品牌 Logo、二维码、边框或排版示意。标题与 Logo 由应用之后作为独立素材叠加，不要画入背景。'+$('#coverOutpaintPrompt').value.trim();
          const response=await fetch('/api/ai-design',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({model,size,prompt,image:reference,part:'cover-background'})}),data=await response.json();if(!response.ok)throw Error(data.error||'AI 未返回可用背景');if(typeof data.b64!=='string'||!data.b64)throw Error('AI 没有返回图片');
          const result='data:image/png;base64,'+data.b64,info=await imageInfo(result);await window.saveRecruitLibrary?.('background',result,'公众号扩图背景 · '+new Date().toLocaleString('zh-CN'),true,{originalSrc:src,purpose:'cover-outpaint',generationInfo:{model,requestedSize:size,width:info.w,height:info.h}});
          if(!d.open)return;await window.loadRecruitCoverSource(result);
          if(signature()!==stamp){message.textContent='背景已保存在素材库，但画布已变化，本次不覆盖。可重新从三层素材中选择这张背景。';return}
          generatedPlan=copy(blocks);const target=generatedPlan.find(b=>b.type==='hero'&&!b.hidden);if(!target)throw Error('当前封面没有背景层，生成结果已保存在素材库');
          Object.assign(target,{assetSrc:result,name:'公众号 AI 扩图背景',coverFollowMain:false,coverComposeMode:'layers',coverEditVersion:1,coverFit:'cover',coverZoom:1,coverX:50,coverY:50});
          d.querySelectorAll('.cover-thumbnail-row,.cover-thumbnail-row+.hint').forEach(n=>n.remove());preview(generatedPlan,d.querySelector('.studio-preview-scroll'));apply.disabled=false;
          message.textContent='背景已生成并存入素材库，原图 '+info.w+' × '+info.h+' px。请核对人物、场景及是否混入文字；AI 不能保证主体像素完全不变。尚未应用，标题和 Logo 未修改。';
        }catch(error){if(d.open)message.textContent='背景未应用：'+error.message+'。当前设计保留，不会自动重试。'}finally{generating=false;sync();if(d.open)button.disabled=false}
      };
      apply.onclick=()=>{try{if(!generatedPlan||signature()!==stamp)throw Error('当前画布已变化，未覆盖；生成结果保留在素材库');saveHistory();blocks=generatedPlan;renderCanvas();selectBlock(bg?.id||'cover-bg');saveTemplate();d.close();S.notify('公众号背景已替换，标题、Logo 及招聘长图均未修改，可撤销')}catch(error){message.textContent='背景未应用：'+error.message}};
    }catch(error){S.notify('扩图未开始：'+error.message)}
  };
  function sync(){panel.hidden=kind!=='cover';$('#coverOutpaintOpen').disabled=generating}
  const base=renderCanvas;renderCanvas=function(){const result=base();sync();return result};sync();
});

// One contextual choice, not another toolbar: clicking the cover image shows
// exactly the three user-facing ways to make it. Logo choices live on the logo.
window.addEventListener('DOMContentLoaded',()=>{
  const S=RecruitStudio,copy=v=>JSON.parse(JSON.stringify(v));let busy=false,logoToken=0,logoKey='',variants={},chosenLogo='';
  const imagePanel=document.createElement('section');imagePanel.id='coverSimpleImage';imagePanel.hidden=true;
  imagePanel.innerHTML='<h3>封面图片怎么做？</h3><div class="cover-methods">'+[['main','直接用 AI 主图','自动带入招聘长图当前的 AI 主图，包含图上的标题。'],['original','原图裁切 ＋ 主图标题','用生成前的原图，自己选取景范围，再叠上已抠标题。'],['ai','AI 按封面比例重做','参考当前 AI 主图重做横版，沿用同样的标题。生成前确认费用。']].map(([value,title,desc])=>'<label><input type="radio" name="coverSimpleMethod" value="'+value+'"><span><strong>'+title+'</strong><small>'+desc+'</small></span></label>').join('')+'</div><button id="coverSimplePreview" type="button" class="studio-primary">预览与调整</button><p id="coverSimpleStatus" class="hint" role="status"></p>';
  $('#componentMediaPreview').after(imagePanel);
  // Reuse the real crop controls: simplifying source choices must not hide sizing.
  const imageAdjust=document.createElement('section');imageAdjust.id='coverImageAdjust';
  const zoom=$('#coverImageZoom');zoom.min='25';zoom.max='400';zoom.closest('label').firstChild.textContent='图片大小 ';
  imageAdjust.append($('#coverFit').closest('label'),zoom.closest('label'));
  const viewAdvanced=document.createElement('details');viewAdvanced.id='coverImageAdvanced';
  const viewSummary=document.createElement('summary');viewSummary.textContent='更多取景设置';viewAdvanced.append(viewSummary);
  for(const id of ['coverSourceMode','coverImageX','coverImageY','coverFill'])viewAdvanced.append($('#'+id).closest('label'));
  viewAdvanced.append($('#coverViewLock'));imageAdjust.append(viewAdvanced);imagePanel.prepend(imageAdjust);
  // Keep main-image lettering separate from the job-category design tools.
  const titleCard=document.querySelector('[data-v2-card="title"]');
  const titleTools=document.createElement('section');titleTools.id='coverMainTitleTools';
  titleCard.querySelector('.ai-part-title').textContent='提取主图标题（几月热招）';
  titleCard.querySelector('.ai-part-desc').textContent='框选主图标题与紧贴配饰，去掉背景。';
  titleCard.querySelector('[data-v2-generate]').textContent='框选标题与配饰并提取 · 1 次生图';
  const titleApply=titleCard.querySelector('[data-v2-apply]');titleApply.textContent='预览放入原图裁切封面';
  const titleInsert=document.createElement('button');titleInsert.id='coverInsertTitle';titleInsert.type='button';titleInsert.className='studio-primary';titleInsert.textContent='插入当前封面';titleApply.before(titleInsert);let titleInsertBusy=false;
  const titleHelp=document.createElement('p');titleHelp.id='coverMainTitleStatus';titleHelp.className='hint';titleHelp.setAttribute('role','status');
  titleTools.append(titleCard,titleHelp);imagePanel.append(titleTools);
  // One real extraction card, reachable from both cover image and title selection.
  const titleSelectionPanel=document.createElement('section');titleSelectionPanel.id='coverTitleSelection';titleSelectionPanel.hidden=true;$('#componentMediaPreview').after(titleSelectionPanel);
  titleApply.addEventListener('click',e=>{if(kind!=='cover')return;e.preventDefault();e.stopImmediatePropagation();imagePanel.querySelector('input[value="original"]').checked=true;$('#coverSimplePreview').onclick()},true);
  const logoPanel=document.createElement('section');logoPanel.id='coverSimpleLogo';logoPanel.hidden=true;
  logoPanel.innerHTML='<h3>品牌联合 联合 Logo</h3><div class="cover-logo-variants"><button type="button" data-cover-logo="white"><span class="cover-logo-swatch"><img alt="浅色联合 Logo"></span><strong>白色版</strong><small>适合深色背景</small></button><button type="button" data-cover-logo="color"><span class="cover-logo-swatch"><img alt="橙色与蓝色联合 Logo"></span><strong>橙色 ＋ 蓝色版</strong><small>适合浅色背景</small></button></div><button id="coverSimpleLogoApply" type="button">应用此 Logo</button><input id="coverSimpleLogoFile" type="file" accept="image/*" hidden><p id="coverSimpleLogoStatus" class="hint" role="status"></p>';
  imagePanel.after(logoPanel);
  const current=()=>blocks.find(b=>b.id===selectedId),bgOf=list=>list.find(b=>b.type==='hero'&&!b.hidden),isLogo=b=>b&&(b.id==='cover-logo'||b.brandLogo==='combined'||b.assetKey==='topbrand');
  const main=()=>templateStates.long?.find(b=>b.type==='hero'&&!b.hidden)?.assetSrc||__recruitAiParts.background||aiVisual||'';
  const titleSource=()=>{
    const state=__recruitAiParts;
    if(state.titleReady&&state.title&&state.titleReferenceFor===main())return state.title;
    if(state.titleReferenceFor&&state.titleReferenceFor!==main())return '';
    return templateStates.long?.find(b=>!b.hidden&&(b.aiPart==='title'||b.id==='ai-title-asset'))?.assetSrc||(state.titleReady?state.title:'');
  };
  const stamp=()=>JSON.stringify({kind,blocks});
  async function original(){const src=main(),found=src?await window.resolveRecruitBackgroundReference?.(src):null;if(found?.src)return found.src;throw Object.assign(Error('这张旧主图没有记录对应原图，请上传原图或从已有图片中确认一次'),{code:'COVER_REFERENCE_MISSING'})}
  async function linkOriginal(){
    const owner=main();if(!owner)throw Error('请先应用当前 AI 主图');const rows=(await S.readLibrary()).filter(r=>r.kind==='poster'),candidates=rows.filter((r,i,a)=>a.findIndex(x=>x.src===r.src)===i);
    const d=S.openDialog('coverReferenceLink','确认当前 AI 主图的原图','<p>旧生成记录没有保留原图关联。可以直接上传正确的原图，也可以选择下方已有图片，确认后会记住。</p><button id="coverReferenceUpload" type="button" class="studio-primary">上传原图</button><input id="coverReferenceFile" type="file" accept="image/*" hidden><div id="coverReferenceCandidates" class="cover-reference-candidates"></div><p id="coverReferenceStatus" role="status" class="hint">下方都不是？点击「上传原图」，选择电脑里的图片。</p><button id="coverReferenceConfirm" type="button" disabled>关联这张原图并继续</button>');let selected='',readToken=0;
    const pick=(src,button,name)=>{readToken++;selected=src;for(const n of $('#coverReferenceCandidates').children)n.setAttribute('aria-pressed',String(n===button));$('#coverReferenceConfirm').disabled=false;$('#coverReferenceStatus').textContent='已选择：'+name+'。确认后关联原图并进入裁切预览。'};
    const addCandidate=(src,name)=>{const button=document.createElement('button');button.type='button';const im=document.createElement('img');im.src=src;im.alt=name;button.append(im);button.onclick=()=>pick(src,button,name);$('#coverReferenceCandidates').append(button);return button};
    for(const r of candidates)addCandidate(r.src,r.name||'已有原始主图');
    $('#coverReferenceUpload').onclick=()=>$('#coverReferenceFile').click();
    $('#coverReferenceFile').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;const token=++readToken;selected='';$('#coverReferenceConfirm').disabled=true;$('#coverReferenceCandidates').querySelectorAll('[aria-pressed=true]').forEach(n=>n.setAttribute('aria-pressed','false'));$('#coverReferenceStatus').textContent='正在读取原图…';try{const src=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=()=>no(Error('图片读取失败，请重新选择'));reader.readAsDataURL(file)});const im=new Image();im.src=src;await im.decode();if(!d.open||token!==readToken)return;const button=addCandidate(src,file.name);pick(src,button,file.name)}catch(error){if(d.open&&token===readToken)$('#coverReferenceStatus').textContent='无法读取这张图片，请选择有效的图片文件后重试。'}finally{e.target.value=''}};
    $('#coverReferenceConfirm').onclick=async e=>{if(!selected)return;e.target.disabled=true;try{if(main()!==owner)throw Error('当前主图已变化，请重新关联');await saveRecruitLibrary('background',owner,undefined,true,{generationReferenceSrc:selected,referenceConfirmedByUser:true});d.close();$('#coverSimplePreview').click()}catch(error){$('#coverReferenceStatus').textContent=error.message;e.target.disabled=false}};
  }
  function hideOtherTitles(plan,keep=null){for(const b of plan)if(b!==keep&&(b.type==='title'||b.aiPart==='title'||b.id==='ai-title-asset')){if(!b.hidden&&S.locked(b))throw Error('额外标题已锁定，请先解锁，避免重复叠字');b.hidden=true}}
  async function attachTitle(plan,src){if(!src)throw Error('还没有当前主图的透明标题，请在下方“提取主图标题（几月热招）”中框选提取');const report=await inspectRecruitTransparency(src,'title');if(report.status!=='complete')throw Error('主图标题还未抠干净：'+report.reason);let art=plan.find(b=>b.aiPart==='title'||b.id==='ai-title-asset');if(art&&S.locked(art)&&art.assetSrc!==src)throw Error('封面标题已锁定，请先解锁');if(!art){const image=new Image();image.src=src;await image.decode();const w=Math.min(280,120*image.naturalWidth/image.naturalHeight),h=w*image.naturalHeight/image.naturalWidth;art={id:'cover-title-art',type:'asset',aiPart:'title',name:'主图标题素材',x:350-w/2,y:155,w,h,aspectRatioLocked:true};plan.push(art)}Object.assign(art,{assetSrc:src,hidden:false});hideOtherTitles(plan,art)}
  titleInsert.onclick=async()=>{
    if(kind!=='cover'||titleInsertBusy||busy)return;
    const sourceStamp=stamp(),mainStamp=main(),src=titleSource();titleInsertBusy=true;titleInsert.disabled=true;
    try{
      const plan=copy(blocks),existing=plan.find(b=>b.aiPart==='title'||b.id==='ai-title-asset');
      if(existing&&S.locked(existing))throw Error('封面标题已锁定，请先解锁');
      await attachTitle(plan,src);
      if(stamp()!==sourceStamp||main()!==mainStamp||titleSource()!==src)throw Error('画布或标题素材已变化，请重新插入');
      const art=plan.find(b=>b.aiPart==='title'||b.id==='ai-title-asset');
      saveHistory();blocks=plan;renderCanvas();selectBlock(art.id);saveTemplate();titleHelp.textContent='标题已插入，可拖动调整或撤销。';
    }catch(error){titleHelp.textContent='未插入：'+error.message}
    finally{titleInsertBusy=false;titleInsert.disabled=!titleSource()||busy}
  };
  S.planSimpleCover=async function(method,generatedSrc=null){
    if(kind!=='cover')throw Error('请先切换到公众号封面');if(!['main','original','ai'].includes(method))throw Error('请选择封面图片方式');
    const plan=copy(blocks);let bg=bgOf(plan);if(bg&&S.locked(bg)&&bg.coverEditVersion)throw Error('图片已锁定，请先解锁');const src=method==='main'?main():method==='original'?await original():generatedSrc;
    if(!src)throw Error(method==='main'?'请先在招聘长图生成或应用 AI 主图':'还没有生成横版封面');await loadRecruitCoverSource(src);
    if(!bg){bg={id:'cover-bg',type:'hero',x:0,y:0,w:700,h:298};plan.unshift(bg)}const same=bg.assetSrc===src;
    Object.assign(bg,{assetSrc:src,coverMethod:method,coverFollowMain:method==='main',coverComposeMode:method==='original'?'layers':method,coverEditVersion:1,coverFit:'cover',x:0,y:0,w:700,h:298,locked:false,name:'公众号封面图片'});if(!same)Object.assign(bg,{coverZoom:1,coverX:50,coverY:50,coverOffsetX:0,coverOffsetY:0});
    if(method==='original'||method==='ai'&&titleSource())await attachTitle(plan,titleSource());else hideOtherTitles(plan);
    return plan;
  };
  $('#coverSimplePreview').onclick=async()=>{
    if(kind!=='cover'||busy)return;const method=imagePanel.querySelector('input:checked')?.value||'main',sourceStamp=stamp(),mainStamp=main(),rawStamp=assets.poster,titleStamp=titleSource();
    const unchanged=()=>stamp()===sourceStamp&&main()===mainStamp&&assets.poster===rawStamp&&titleSource()===titleStamp;let plan=null,revision=0,renderToken=0;
    try{
      if(method!=='ai')plan=await S.planSimpleCover(method);else{if(!mainStamp)throw Error('请先在招聘长图生成或应用 AI 主图');if(titleStamp){const report=await inspectRecruitTransparency(titleStamp,'title');if(report.status!=='complete')throw Error('主图标题还未抠干净，请先重新检查标题透明；尚未发起生图')}}if(!unchanged())throw Error('图片或画布已变化，请重新预览');
      const d=S.openDialog('coverSimplePreviewDialog',method==='main'?'预览 AI 主图':method==='original'?'选择原图裁切范围':'AI 重做横版封面','<p id="coverSimpleDialogHint"></p><div id="coverSimpleAiConfirm" hidden><p class="studio-message">将使用当前模型提交 <strong>1 次生图</strong>，可能产生费用，不自动重试。结果先预览，不直接覆盖。</p><p id="coverSimpleAiModel"></p><button id="coverSimpleGenerate" type="button">确认生成 · 1 次</button></div><div id="coverSimpleCrop"><label>图片缩放 <input id="coverSimpleZoom" type="range" min="100" max="300" step="1" value="100"></label><label>左右取景 <input id="coverSimpleX" type="range" min="0" max="100" step="1" value="50"></label><label>上下取景 <input id="coverSimpleY" type="range" min="0" max="100" step="1" value="50"></label></div><div class="studio-preview-scroll"></div><p id="coverSimplePreviewStatus" role="status" class="hint"></p><button id="coverSimpleApply" type="button" class="studio-primary">应用到封面</button>');
      const message=$('#coverSimplePreviewStatus'),apply=$('#coverSimpleApply'),viewport=d.querySelector('.studio-preview-scroll');viewport.classList.add('cover-simple-live');$('#coverSimpleX').closest('label').hidden=true;$('#coverSimpleY').closest('label').hidden=true;
      $('#coverSimpleZoom').min='25';$('#coverSimpleZoom').max='400';
      $('#coverSimpleDialogHint').textContent=method==='main'?'直接拖图片上下、左右取景。主图中已画入的标题会随图片一起移动；联合 Logo 可单独拖动。':method==='original'?'这里使用当前 AI 主图生成时记录的原图。直接拖背景选取范围，透明标题和 Logo 可以各自拖动。':'背景由 AI 重做；已有透明标题时叠的是同一份主图标题，并未锁定。生成后直接拖背景、标题或 Logo，分别调整位置。';
      const paint=()=>{if(!d.open||!plan)return;S.previewBlocks(plan,viewport);const b=bgOf(plan);$('#coverSimpleZoom').value=(b.coverZoom||1)*100;$('#coverSimpleX').value=b.coverX??50;$('#coverSimpleY').value=b.coverY??50;message.textContent='直接拖动预览：拖背景只动背景，拖标题或 Logo 只动对应图层。露出底色时可稍微放大图片。当前封面未修改。';apply.disabled=false};
      viewport.addEventListener('pointerdown',e=>{
        if(e.button!==0||!plan)return;const hit=e.target.closest('.block'),target=hit?plan.find(b=>b.id===hit.dataset.id):bgOf(plan);if(!target)return;e.preventDefault();e.stopImmediatePropagation();if(S.locked(target)){message.textContent='这一层已锁定，请先取消预览、解锁后再调整。';return}
        const clone=viewport.querySelector('.canvas'),scale=clone.getBoundingClientRect().width/700,background=target.type==='hero',origin={x:target.x,y:target.y,ox:target.coverOffsetX||0,oy:target.coverOffsetY||0},sx=e.clientX,sy=e.clientY;viewport.setPointerCapture(e.pointerId);
        clone.querySelectorAll('.cover-preview-selected').forEach(n=>n.classList.remove('cover-preview-selected'));hit?.classList.add('cover-preview-selected');message.textContent=background?(method==='main'?'正在移动：整张 AI 主图（含图内标题）':'正在移动：背景（标题与 Logo 不跟随）'):target.aiPart==='title'?'正在移动：标题 · 独立图层，不是固定文字':'正在移动：联合 Logo · 独立图层';
        const move=ev=>{if(ev.pointerId!==e.pointerId)return;const dx=(ev.clientX-sx)/scale,dy=(ev.clientY-sy)/scale;if(background){Object.assign(target,{coverOffsetX:Math.round(origin.ox+dx),coverOffsetY:Math.round(origin.oy+dy),coverFreePan:true});const m=getRecruitCoverMetrics(target);if(hit&&m)hit.style.backgroundPosition=m.left+'px '+m.top+'px'}else{target.x=Math.round(origin.x+dx);target.y=Math.round(origin.y+dy);if(hit){hit.style.left=target.x+'px';hit.style.top=target.y+'px'}}};
        const end=ev=>{if(ev.pointerId!==e.pointerId)return;viewport.removeEventListener('pointermove',move);viewport.removeEventListener('pointerup',end);viewport.removeEventListener('pointercancel',end);if(viewport.hasPointerCapture?.(e.pointerId))viewport.releasePointerCapture(e.pointerId);paint()};viewport.addEventListener('pointermove',move);viewport.addEventListener('pointerup',end);viewport.addEventListener('pointercancel',end);
      },true);
      for(const [id,key,scale]of [['coverSimpleZoom','coverZoom',.01],['coverSimpleX','coverX',1],['coverSimpleY','coverY',1]])$('#'+id).oninput=e=>{if(!plan)return;bgOf(plan)[key]=Number(e.target.value)*scale;revision++;paint()};
      if(method==='ai'){
        $('#coverSimpleAiConfirm').hidden=false;$('#coverSimpleCrop').hidden=true;apply.disabled=true;
        const model=$('#imageModel').value,resolution=$('#aiDefaultResolution')?.value||'standard',size=RecruitImageSize.validate(resolution==='4k'?'4096x1744':resolution==='2k'?'2048x872':'1536x654').size;
        $('#coverSimpleAiModel').textContent='模型：'+(model||'未选择')+' · 请求 '+size+'（约 2.35:1）· 最终导出 900 × 383 px。请求宽高已对齐 16 像素，返回后按封面比例裁切，不拉伸。';
        $('#coverSimpleGenerate').onclick=async e=>{if(busy)return;try{if(!model)throw Error('请先选择生图模型');if(!unchanged())throw Error('主图或画布已变化，请重新打开预览');busy=true;sync();e.target.disabled=true;apply.disabled=true;message.textContent='正在生成，仅提交一次请求；主图和当前封面都不修改…';
          const reference=await compressImageForRequest(mainStamp,resolution==='standard'?1536:2048),hasTitle=!!titleStamp;
          const prompt='参考这张已完成的招聘主图，重新构图为约2.35:1的微信公众号横版封面。保留同一人物、角色、场景风格、配色及设计语言，不模糊两侧填空，不新增Logo或二维码。'+(hasTitle?'只输出背景图，不生成任何文字或标题，去掉参考图中原有的标题；应用会叠加从同一主图提取的原版透明标题素材，保证字形与主图完全一致。':'逐字原样保留参考主图上已有的月份和招聘标题，以参考图片中的实际文字为唯一依据，不替换月份，不另造标题。字体风格、字形、描边和配色与主图一致。');
          const response=await fetch('/api/ai-design',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({model,size,prompt,image:reference,part:'cover-regenerate'})}),data=await response.json();if(!response.ok)throw Error(data.error||'生成服务未返回图片');if(typeof data.b64!=='string'||!data.b64)throw Error('模型没有返回图片');const src='data:image/png;base64,'+data.b64,im=new Image();im.src=src;await im.decode();
          await saveRecruitLibrary('background',src,'公众号横版重做',true,{originalSrc:mainStamp,purpose:'cover-regenerate',generationInfo:{model,requestedSize:size,width:im.naturalWidth,height:im.naturalHeight}});
          if(!d.open)return;if(!unchanged())throw Error('画布已变化，结果已留在素材库，未覆盖当前封面');plan=await S.planSimpleCover('ai',src);$('#coverSimpleCrop').hidden=false;paint();message.textContent='已生成 '+im.naturalWidth+' × '+im.naturalHeight+' px，尚未应用。'+(hasTitle?'已叠上同一份主图标题素材。':'请核对模型生成的标题是否与主图一致。')+' AI可能改变主体细节，请确认后应用。';
        }catch(error){if(d.open)message.textContent='未应用：'+error.message+'。现有设计保留，不会自动重试。'}finally{busy=false;sync();e.target.disabled=false}};
      }else paint();
      apply.onclick=()=>{try{if(!plan||!unchanged())throw Error('主图、素材或画布已变化，请重新预览');saveHistory();blocks=plan;renderCanvas();selectBlock(bgOf(blocks).id);saveTemplate();d.close();S.notify('封面已应用，可撤销；招聘长图未修改')}catch(error){message.textContent='未应用：'+error.message}};
    }catch(error){$('#coverSimpleStatus').textContent='未打开预览：'+error.message;if(error.code==='COVER_REFERENCE_MISSING')await linkOriginal()}
  };
  async function logoKind(src){const im=new Image();im.src=src;await im.decode();const c=document.createElement('canvas');c.width=120;c.height=40;const x=c.getContext('2d');x.drawImage(im,0,0,120,40);const p=x.getImageData(0,0,120,40).data;let n=0,white=0,color=0;for(let i=0;i<p.length;i+=4)if(p[i+3]>80){n++;if(Math.min(p[i],p[i+1],p[i+2])>210)white++;if(Math.max(p[i],p[i+1],p[i+2])-Math.min(p[i],p[i+1],p[i+2])>35)color++}return n&&color/n>.1?'color':n&&white/n>.7?'white':null}
  async function whiteLogo(src){const im=new Image();im.src=src;await im.decode();const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='source-in';x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);return c.toDataURL()}
  S.getSimpleCoverLogos=async function(b){const found={...b?.coverLogoVariants};const rows=await S.readLibrary();for(const src of [...new Set([b?.assetSrc,assets.topbrand,...rows.filter(r=>r.kind==='topbrand').map(r=>r.src)].filter(Boolean))]){try{const report=await inspectRecruitTransparency(src,'highlight');if(report.status!=='complete')continue;const key=await logoKind(src);if(key&&!found[key])found[key]=src}catch{}}Object.assign(found,await S.readBuiltinCoverLogos?.(['white','color'].filter(key=>!found[key])));if(!found.white&&found.color)found.white=await whiteLogo(found.color);return found};
  function paintLogos(){for(const button of logoPanel.querySelectorAll('[data-cover-logo]')){const key=button.dataset.coverLogo,img=button.querySelector('img');img.src=variants[key]||'';img.hidden=!variants[key];button.setAttribute('aria-pressed',String(key===chosenLogo));button.querySelector('small').textContent=variants[key]?(key==='white'?'浅色联合 Logo':'品牌主色 ＋ 辅助色'):'点击选择这一版的透明 Logo'}$('#coverSimpleLogoApply').disabled=!variants[chosenLogo]||S.locked(current())}
  logoPanel.querySelectorAll('[data-cover-logo]').forEach(button=>button.onclick=()=>{chosenLogo=button.dataset.coverLogo;if(!variants[chosenLogo])$('#coverSimpleLogoFile').click();paintLogos()});
  $('#coverSimpleLogoFile').onchange=async e=>{const file=e.target.files?.[0],b=current(),id=b?.id,key=chosenLogo;if(!file||!isLogo(b))return;try{const src=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(Error('图片读取失败'));r.readAsDataURL(file)});if(current()?.id!==id)return;variants[key]=src;paintLogos();$('#coverSimpleLogoStatus').textContent='已预览本地 Logo，点击应用才替换。'}catch(error){$('#coverSimpleLogoStatus').textContent=error.message}};
  $('#coverSimpleLogoApply').onclick=()=>{const b=current();if(kind!=='cover'||!isLogo(b)||!variants[chosenLogo]||S.locked(b))return;saveHistory();Object.assign(b,{assetSrc:variants[chosenLogo],coverLogoVariant:chosenLogo,coverLogoVariants:{...variants},hidden:false});logoKey='';renderCanvas();saveTemplate();$('#coverSimpleLogoStatus').textContent='已应用'+(chosenLogo==='white'?'白色版':'橙色＋蓝色版')+'，位置和大小保留，可撤销。'};
  const priorRefresh=S.refreshSelection;S.refreshSelection=function(){const result=priorRefresh();const b=current();if(kind==='cover'&&b?.type==='hero'){$('#studioQuickName').textContent='正在编辑：封面图片';if(!S.locked(b)){const action=$('#studioQuickButtons button');if(action){action.textContent='预览与调整';action.onclick=()=>$('#coverSimplePreview').click()}}}else if(kind==='cover'&&isLogo(b))$('#studioQuickName').textContent='正在编辑：品牌联合 联合 Logo';return result};
  function sync(){
    const b=current(),cover=kind==='cover',image=cover&&b?.type==='hero',logo=cover&&isLogo(b),title=cover&&!logo&&!!b&&(b.aiPart==='title'||b.id==='ai-title-asset'||b.id==='cover-title-art'||b.type==='title');imagePanel.hidden=!image;logoPanel.hidden=!logo;titleSelectionPanel.hidden=!title;$('.canvas-panel').classList.toggle('cover-simple-active',cover);
    const titleHost=title?titleSelectionPanel:imagePanel;if(titleTools.parentElement!==titleHost)titleHost.append(titleTools);
    $('#coverLayersWorkflow').hidden=true;$('#studioCoverWorkflow').hidden=true;if(cover)$('#coverViewPanel').hidden=true;
    if(image||logo)for(const id of ['componentReplaceMedia','componentReplaceLibrary'])$('#'+id).hidden=true;
    if(logo)$('#logoMatteTools').hidden=true;
    if(image){const selected=imagePanel.querySelector('input[value="'+(b.coverMethod||'main')+'"]');if(selected)selected.checked=true;$('#coverSimplePreview').disabled=S.locked(b)||busy}
    if(image||title){const src=titleSource();titleInsert.disabled=!src||busy||titleInsertBusy;titleHelp.textContent=!main()?'请先在招聘长图应用主图，再框选提取标题。':src?'':__recruitAiParts.titleReferenceFor&&__recruitAiParts.titleReferenceFor!==main()?'主图已更换，请重新提取对应标题；旧素材仍保留在素材库。':''}
    if(logo){const key=b.id+'|'+(b.assetSrc||assets.topbrand||'');if(key!==logoKey){logoKey=key;const token=++logoToken;$('#coverSimpleLogoStatus').textContent='正在读取白色版和彩色版…';S.getSimpleCoverLogos(b).then(list=>{if(token!==logoToken||current()?.id!==b.id)return;variants=list;chosenLogo=b.coverLogoVariant||(list.color===b.assetSrc?'color':'white');if(!list[chosenLogo])chosenLogo=list.color?'color':'white';paintLogos();$('#coverSimpleLogoStatus').textContent=''}).catch(error=>{if(token===logoToken)$('#coverSimpleLogoStatus').textContent='Logo读取未完成：'+error.message})}else paintLogos()}
  }
  const baseRender=renderCanvas;renderCanvas=function(){const result=baseRender();sync();return result};const baseSelect=selectBlock;selectBlock=function(id){const result=baseSelect(id);sync();return result};sync();
});

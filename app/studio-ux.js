/* Guided editing, previews and deliberate bulk operations. */
window.addEventListener('DOMContentLoaded',()=>{
  const S=window.RecruitStudio,canvas=$('#canvas');
  const label=b=>b?.qrRole?({frame:'二维码外框',decor:'二维码小贴图',caption:'扫码说明'}[b.qrRole]||'二维码组件'):({hero:'头图',brand:'招聘框',category:'大类标题与外框',job:'岗位文字',logo:'Logo',qr:'二维码',asset:'图片',title:'标题文字',text:'文字'}[b?.type]||'组件');
  S.selected=()=>blocks.find(b=>b.id===selectedId&&!b.hidden);
  S.locked=b=>!!b&&(!!b.locked||!!window.isRecruitGroupLocked?.(b));
  const welcome=document.createElement('section');welcome.id='studioWelcome';welcome.innerHTML='<div><span class="studio-eyebrow">第一次使用？从这里开始</span><h2>四步完成本期招聘海报</h2><p>准备岗位和图片，再整理排版。Logo、二维码与 AI 装饰都可以稍后补充。</p></div><div class="studio-actions"><button type="button" id="studioStart" class="studio-primary">开始制作本期海报</button><button type="button" id="studioContinue">继续上次编辑</button></div>';
  $('#studioProjectBar').after(welcome);
  const flow=document.createElement('nav');flow.id='studioFlow';flow.setAttribute('aria-label','海报制作步骤');flow.innerHTML=[['jobs','1','导入岗位'],['assets','2','选择主图'],['layout','3','整理排版'],['export','4','预览导出']].map(([key,n,name])=>'<button type="button" data-flow="'+key+'"><span>'+n+'</span><b>'+name+'</b><small data-flow-state></small></button>').join('');welcome.after(flow);
  const help=document.createElement('p');help.id='studioFlowHelp';help.setAttribute('role','status');flow.after(help);
  S.dismissWelcome=()=>{welcome.hidden=true;try{localStorage.setItem('recruit-studio-onboarded','yes')}catch(e){}};
  try{welcome.hidden=localStorage.getItem('recruit-studio-onboarded')==='yes'}catch(e){}
  $('#studioContinue').onclick=()=>{S.dismissWelcome();S.goStep('layout')};$('#studioStart').onclick=()=>S.openNextIssue({first:true});
  let flowStep='jobs';
  S.goStep=function(step){flowStep=step;S.dismissWelcome();document.querySelector('.nav[data-go=canvas]')?.click();if(['jobs','assets'].includes(step))openRecruitStudioStep(step);if(step==='layout')openRecruitStudioTool('layout');if(step==='export')S.openExportPreview?.();S.refreshFlow();const area=step==='layout'?$('.inspector'):$('.left-panel');if(innerWidth<=760&&step!=='export')area.scrollIntoView({block:'start',behavior:'smooth'})};
  flow.onclick=e=>{const step=e.target.closest('[data-flow]')?.dataset.flow;if(step)S.goStep(step)};
  document.addEventListener('click',e=>{const left=e.target.closest('[data-studio-step]')?.dataset.studioStep,right=e.target.closest('[data-studio-right]'),jobsNav=e.target.closest('.nav[data-go=jobs]');if(left||right||jobsNav){flowStep=jobsNav?'jobs':right?'layout':left==='ai'?'assets':left;S.refreshFlow()}});
  S.refreshFlow=function(){
    S.refreshSource?.();const long=kind==='long'?blocks:templateStates.long||[],hasImage=!!(assets.poster||long.find(b=>b.type==='hero'&&b.assetSrc)),hasJobs=long.some(b=>b.type==='job'&&!b.hidden);
    const states={jobs:S.source.status==='sample'?'示例 · 请导入':S.source.stale?'待刷新':hasJobs?(S.source.validated&&S.source.complete?'已准备':'来源待校验'):'待选表',assets:hasImage?'已准备':'待选择',layout:hasJobs?'可预览调整':'等待岗位',export:'成品检查'};
    for(const b of flow.children){const active=b.dataset.flow===flowStep;b.classList.toggle('active',active);b.setAttribute('aria-current',active?'step':'false');b.querySelector('small').textContent=states[b.dataset.flow]}
    help.textContent={jobs:'先导入本期岗位。刷新前会列出变化，不会直接改动海报。',assets:'选择参考主图，添加 Logo 和二维码。已有素材可以直接复用；AI 创作不是必做步骤。',layout:'点击画布上的内容即可编辑。默认只改选中项；整组移动和自动排版需要明确选择。',export:'预览实际导出的图片，检查边界、文字与二维码安全区后再保存。'}[flowStep];
  };
  const tips=[['jobs','岗位与标题','导入岗位，设置月份和标题'],['assets','添加图片','主图、Logo、二维码与已有素材'],['ai','AI 创作（可选）','生成新素材，先预览再放到海报上']];
  for(const [key,name,title]of tips){const b=$('#studio-step-'+key);b.textContent=name;b.title=title}
  const rightTitles={component:'选中项',layout:'排版',appearance:'外观',layers:'图层'};
  for(const [key,name]of Object.entries(rightTitles))$('#studio-tool-'+key).textContent=name;
  $('.left-panel .studio-panel-heading h2').textContent='添加内容';$('.left-panel .studio-panel-heading p').textContent='岗位和图片从左边添加，选中后在右边修改。';
  // A compact contextual bar stays outside the exported canvas.
  const quick=document.createElement('section');quick.id='studioQuickActions';quick.setAttribute('aria-label','当前选中项常用操作');quick.innerHTML='<div><strong id="studioQuickName">点击画布上的内容开始编辑</strong><small id="studioQuickScope">默认仅修改选中项</small></div><div id="studioQuickButtons" class="studio-actions"></div>';$('.editor-shell').before(quick);
  const scope=document.createElement('div');scope.id='studioEditScope';scope.innerHTML='<strong>本次修改范围</strong><p id="studioScopeText"></p>';$('#studioSelection').after(scope);
  const rotationAdvanced=document.createElement('details');rotationAdvanced.id='studioRotationAdvanced';rotationAdvanced.className='studio-advanced';rotationAdvanced.innerHTML='<summary>旋转（可选）</summary>';$('#rotationPanel').before(rotationAdvanced);rotationAdvanced.append($('#rotationPanel'));
  const geometryDetails=$('#blockW').closest('details');if(geometryDetails)geometryDetails.prepend($('#blockName').closest('label'));$('#deleteBlock').textContent='删除选中项…';
  $('#layoutDrag').value='single';$('#layoutDrag').dispatchEvent(new Event('change'));
  const quickButton=(name,action,disabled=false)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.disabled=disabled;b.onclick=action;$('#studioQuickButtons').append(b);return b};
  const emptyImage=document.createElement('div');emptyImage.id='studioEmptyImage';emptyImage.innerHTML='<strong>这里将显示你的海报主图</strong><p>先选择一张图片，可以直接使用，也可以交给 AI 延展设计。</p><button type="button">选择主图</button>';$('.editor-shell').append(emptyImage);emptyImage.querySelector('button').onclick=()=>{S.goStep('assets');document.querySelector('[data-pick-asset=poster]')?.click()};
  function focusField(selector){openRecruitStudioTool('component');const field=document.querySelector(selector);if(!field||field.closest('[hidden]'))return;field.scrollIntoView({block:'nearest'});field.focus({preventScroll:true});if(field.select)field.select()}
  S.toggleSelectedLock=function(){const b=S.selected();if(!b)return;const cat=blocks.find(c=>c.type==='category'&&(c.id===b.layoutGroup||c.layoutGroup===b.layoutGroup)&&b.layoutGroup);saveHistory();if(cat&&window.isRecruitGroupLocked?.(b)){cat.layoutLocked=false;cat.locked=false;for(const m of blocks.filter(m=>m.layoutGroup===b.layoutGroup))m.locked=false}else b.locked=!b.locked;renderCanvas();saveTemplate();S.notify(S.locked(b)?'已锁定，不能误拖或修改':'已解锁，可以继续调整')};
  S.refreshSelection=function(){
    const b=S.selected(),isIcon=!!window.getRecruitHighlightSelection?.(),locked=S.locked(b),groupMode=$('#layoutDrag').value==='group'&&!!b?.layoutGroup;
    emptyImage.hidden=kind!=='long'||!!b||!!assets.poster||blocks.some(x=>x.type==='hero'&&x.assetSrc);
    rotationAdvanced.hidden=!b||$('#rotationPanel').hidden;
    const name=b?(isIcon?'重点岗位图标':label(b))+(b.text?' · '+b.text.split('\n')[0]:''):'';
    $('#studioQuickName').textContent=b?'正在编辑：'+name:'点击画布上的内容开始编辑';
    const explanation=locked?'已锁定，请先解锁。':groupMode?'整组移动：标题与岗位一起移动。':b?.type==='brand'?'上下框等宽，高度独立。':'';
    scope.hidden=!explanation;
    $('#studioScopeText').textContent=$('#studioQuickScope').textContent=explanation;$('#studioQuickButtons').replaceChildren();
    if(!b){quickButton('查找图层',()=>openRecruitStudioTool('layers'));return}
    if(!locked){if(isIcon)quickButton('调整图标',()=>focusField('#highlightComponentSize'));else if(['job','text','title','category'].includes(b.type))quickButton('改文字',()=>focusField(b.type==='category'?'#headingText':'#blockText'));else if(b.type==='hero')quickButton('调整取景',()=>{if(kind==='cover')focusField('#coverFit');else $('#heroOptions button')?.click()});else quickButton('调整大小',()=>{const geometry=$('#blockW').closest('details');if(geometry)geometry.open=true;focusField(b.qrRole==='frame'?'#blockW':b.type==='brand'?'#frameWidth':'#blockW')});
      if(['category','job'].includes(b.type)&&b.layoutGroup){quickButton(groupMode?'改为只移动选中项':'整组移动',()=>{$('#layoutDrag').value=groupMode?'single':'group';$('#layoutDrag').dispatchEvent(new Event('change'));S.refreshSelection()});if(b.type==='category')quickButton('排列本类岗位',()=>{if(S.openLayoutTask){S.openLayoutTask('columns','group');return}$('#layoutScope').value='group';$('#layoutGroup').value=b.layoutGroup;openRecruitStudioTool('layout');$('#layoutPreview').click()})}
    }
    if(b.type==='hero'||b.assetSrc)quickButton('放大预览',()=>S.openCanvasPreview?.());
    quickButton(locked?'解锁':'锁定',S.toggleSelectedLock);if(!locked)quickButton('删除…',()=>S.confirmDelete());
    for(const el of $('#inspectorForm').querySelectorAll('input,textarea,select,button')){if(el.id==='coverViewLock')continue;if(locked&&!el.disabled){el.dataset.studioLocked='yes';el.disabled=true}else if(!locked&&el.dataset.studioLocked){el.disabled=false;delete el.dataset.studioLocked}}
  };
  const priorSelection=S.refreshSelection;S.refreshSelection=function(){priorSelection();const b=S.selected();if(b?.type==='category'&&!S.locked(b))quickButton('统一所有标题…',()=>{openRecruitStudioTool('component');$('#headingScope').value='all';$('#headingScope').dispatchEvent(new Event('change',{bubbles:true}));if($('#headingAppearance'))$('#headingAppearance').open=true;$('#studioHeadingEditor').scrollIntoView({block:'start',behavior:'smooth'});$('#headingShape').focus({preventScroll:true})})};
  $('#layoutDrag').addEventListener('change',()=>S.refreshSelection());
  S.confirmDelete=function(){
    const b=S.selected();if(!b||S.locked(b))return;
    const group=b.layoutGroup?blocks.filter(m=>m.layoutGroup===b.layoutGroup):[],isGroup=$('#layoutDrag').value==='group'&&group.length>1,targets=isGroup?group:[b];
    if(targets.some(S.locked))return S.notify('有锁定内容，先解锁后再删除');
    const d=S.openDialog('studioDeleteDialog',isGroup?'删除整个大类？':'删除选中项？','<p>将删除'+(isGroup?'本大类的标题和 '+targets.filter(x=>x.type==='job').length+' 条岗位':'“'+esc(label(b))+'”')+'。素材库中的原图不会删除，删除后可以撤销。</p><p class="studio-message" role="status"></p><button id="studioDeleteConfirm" type="button">'+(isGroup?'删除这个大类及岗位':'删除这一项')+'</button>');
    const signature=JSON.stringify(targets);d.querySelector('#studioDeleteConfirm').onclick=()=>{if(!targets.every(t=>blocks.includes(t))||targets.some(S.locked)||signature!==JSON.stringify(targets)){S.report(d.querySelector('.studio-message'),Error('内容已变化，请关闭后重新选择'));return}saveHistory();const ids=new Set(targets.map(x=>x.id));blocks=blocks.filter(x=>!ids.has(x.id));selectedId=null;renderCanvas();selectBlock(null);saveTemplate();d.close();S.notify('已删除，点击“撤销”可恢复')};
  };
  document.addEventListener('click',e=>{if(e.target.closest('#deleteBlock')){e.preventDefault();e.stopImmediatePropagation();S.confirmDelete()}},true);
  canvas.addEventListener('keydown',e=>{if(['Delete','Backspace'].includes(e.key)&&e.target===canvas&&!document.querySelector('dialog[open]')){e.preventDefault();S.confirmDelete()}});
  // Keep native text selection/editing, with one contextual jump on double-click.
  canvas.addEventListener('dblclick',e=>{const b=blocks.find(b=>b.id===e.target.closest('[data-id]')?.dataset.id);if(b&&!S.locked(b)&&['job','category','text','title'].includes(b.type)){selectBlock(b.id);focusField('#blockText')}});
  // Less technical action labels. Existing listeners and exact target identity remain.
  for(const [selector,name]of [['[data-v2-apply=background]','放到海报上'],['[data-v2-apply=frame]','放到招聘框上'],['[data-v2-apply=highlight]','用于重点岗位'],['[data-v2-apply=category]','用于大类标题'],['[data-v2-apply=qrframe]','放到二维码外侧'],['[data-v2-apply=qrdecor]','放到二维码旁边']]){const b=$(selector);if(b)b.textContent=name}
  const smart=$('#layoutColumns option[value=smart]');if(smart)smart.textContent='自动选列数 · 每个名称保持单行';
  const oldRender=renderCanvas;renderCanvas=function(){const result=oldRender();S.refreshSelection();S.refreshFlow();return result};
  const oldSelect=selectBlock;selectBlock=function(id){const result=oldSelect(id);S.refreshSelection();return result};
  // Persisted history belongs to the version, not to the new document.
  S.refreshSelection();S.refreshFlow();
});

/* Complete-workbench interaction layer. Reorganizes real controls; no replacement
   editor, generated fixtures, credentials, image processing or request pipeline. */
window.addEventListener('DOMContentLoaded',()=>{
  const S=window.RecruitStudio,left=document.querySelector('.left-panel'),right=document.querySelector('.inspector');
  if(!S||!left||!right||document.getElementById('shellLeftNav'))return;
  const byId=id=>document.getElementById(id),make=(tag,id,html)=>{const el=document.createElement(tag);if(id)el.id=id;if(html)el.innerHTML=html;return el};
  const originalStep=window.openRecruitStudioStep,originalTool=window.openRecruitStudioTool;
  const leftPanes={jobs:byId('studio-pane-jobs'),assets:byId('studio-pane-assets'),ai:byId('studio-pane-ai'),layout:byId('studio-tools-layout'),layers:byId('studio-tools-layers')};
  const modes={main:[['pair','主图＋招聘框'],['background','只做主图'],['frame','只做招聘框'],['job-hero','岗位融入主图']],heading:[['category','岗位大类'],['highlight','Highlight 图标']],qr:[['qrframe','二维码外框'],['qrdecor','二维码小贴图']]};
  let leftMode='ai',rightMode='component',aiGroup='main',aiTarget='pair',lastKind=kind,syncing=false,frame=0;
  document.body.classList.add('studio-shell');
  // Fit the actual remaining viewport, including the project/header area above it.
  const workspace=document.querySelector('.workspace');let viewportFrame=0;
  function fitWorkspace(){viewportFrame=0;if(!workspace)return;if(innerWidth<=900){workspace.style.removeProperty('--studio-workspace-height');return}const top=Math.max(16,workspace.getBoundingClientRect().top+window.scrollY),height=Math.max(360,Math.floor(innerHeight-top-16))+'px';if(workspace.style.getPropertyValue('--studio-workspace-height')!==height)workspace.style.setProperty('--studio-workspace-height',height)}
  const requestFit=()=>{if(!viewportFrame)viewportFrame=requestAnimationFrame(fitWorkspace)};
  window.addEventListener('resize',requestFit);const headerObserver=new ResizeObserver(requestFit);for(const el of workspace?.parentElement.children||[]) {if(el===workspace)break;headerObserver.observe(el)}requestFit();
  const nav=make('nav','shellLeftNav');nav.setAttribute('aria-label','创作与素材');
  for(const [key,text]of[['ai','AI 生成'],['jobs','岗位'],['layout','排版'],['assets','素材库']]){const b=make('button');b.type='button';b.dataset.shellLeft=key;b.textContent=text;b.setAttribute('aria-controls',leftPanes[key].id);b.onclick=()=>openLeft(key);nav.append(b)}left.prepend(nav);
  // Move native layout workbench and layer list intact into the left panel.
  left.append(leftPanes.layout,leftPanes.layers);
  const libraryEntry=make('section','shellLibraryEntry','<h3>图片与已有素材</h3><p class="hint"></p><button type="button" id="shellUploadReference">上传主图参考图</button><button type="button" id="shellOpenLibrary">打开完整素材库</button>');leftPanes.assets.prepend(libraryEntry);
  byId('shellUploadReference').onclick=()=>byId('usePoster').click();
  byId('shellUploadReference').className='studio-secondary';
  byId('shellOpenLibrary').onclick=()=>document.querySelector('.nav[data-go="library"]').click();
  const rightNav=make('nav','shellRightNav');rightNav.setAttribute('aria-label','编辑范围');
  for(const [key,text]of[['component','选中项'],['appearance','全局样式']]){const b=make('button');b.type='button';b.dataset.shellRight=key;b.textContent=text;b.onclick=()=>openRight(key);rightNav.append(b)}right.querySelector('.studio-panel-heading').after(rightNav);
  const canvasHome=make('section','shellCanvasHome','<h3>画布设置</h3><div class="shell-action-list"><button type="button" data-shell-home="layout">对齐、间距与列数</button><button type="button" data-shell-home="appearance">背景与整体风格</button><button type="button" data-shell-home="layers">查找图层</button></div>');byId('emptyInspector').after(canvasHome);
  canvasHome.onclick=e=>{const key=e.target.closest('[data-shell-home]')?.dataset.shellHome;if(key==='layers')openLeft('layers');else if(key)openRight(key)};
  // Retain legacy navigation handlers, but no onboarding entry or focusable guide UI.
  const guide=make('div','shellGuide');guide.hidden=true;guide.inert=true;byId('studioProjectBar').after(guide);for(const id of ['studioWelcome','studioFlow','studioFlowHelp'])if(byId(id))guide.append(byId(id));
  const oldGo=S.goStep;S.goStep=function(step){const result=oldGo.call(this,step);if(step==='jobs')openLeft('jobs');if(step==='assets')openLeft('assets');if(step==='layout')openRight('layout');return result};
  const topActions=document.querySelector('.top-actions');
  const projectMenu=make('details','shellProjectMenu','<summary>草稿与版本</summary>');projectMenu.append(byId('studioProjectBar').querySelector('.studio-actions'));topActions.prepend(projectMenu);
  const features=make('button','shellFeatures','功能去向');features.type='button';features.className='outline-btn';features.onclick=showFeatures;topActions.prepend(features);
  // Original export buttons still open the exact raster preview and preflight.
  byId('export').textContent='导出 PNG';byId('exportJpg').textContent='导出 JPG';
  const shellHelp=make('p','shellStatus');shellHelp.setAttribute('role','status');document.querySelector('.canvas-foot').after(shellHelp);
  const folds={main:byId('mainVisualFold'),heading:byId('optionalVisualFold'),qr:byId('qrVisualFold')};
  const aiCard=document.querySelector('.ai-card');
  const aiNav=make('nav','shellAiGroups');aiNav.setAttribute('aria-label','AI 创作类型');
  const aiFlat=[['pair','main','生成整套','头图＋招聘框'],['background','main','头图','含月份标题'],['frame','main','招聘大框',''],['highlight','heading','重点岗位图标',''],['category','heading','标题大类',''],['qrframe','qr','二维码外框',''],['qrdecor','qr','二维码小贴图',''],['short','main','整图直出','AI 自由设计'],['job-hero','main','岗位融入主图','文字可单独改']];for(const [target,group,text,small]of aiFlat){const b=make('button');b.type='button';b.dataset.shellAiGroup=group;b.dataset.shellAiTarget=target;const strong=make('strong'),hint=make('small');strong.textContent=text;hint.textContent=small;b.append(strong,hint);b.onclick=()=>chooseAi(group,target);aiNav.append(b)}aiCard.prepend(aiNav);
  const aiChoices=make('section','shellAiChoice','<h3>这次生成什么？</h3><div id="shellAiTargets"></div><p id="shellAiHint" class="hint"></p>');document.querySelector('.ai-reference').after(aiChoices);
  const titleInputs=make('section','shellMainTitle','<h3>主图标题</h3><label>标题方式<select id="headerTitleMode"><option value="monthly">月份＋主标题</option><option value="custom">自己输入内容</option><option value="none">不加标题</option></select></label><label id="headerCustomTitleLabel" hidden>标题内容<input id="headerCustomTitle" maxlength="100" placeholder="例如：和我们一起做游戏"></label>');
  aiChoices.after(titleInputs);const monthlyInputs=byId('month').closest('.mini-fields');titleInputs.insertBefore(monthlyInputs,byId('headerCustomTitleLabel'));
  const titleMode=byId('headerTitleMode'),sharedTitle=byId('headerCustomTitle'),titleModeLabel=titleMode.closest('label');
  sharedTitle.maxLength=120;
  function syncTitleMode(){
    const integrated=aiTarget==='job-hero',mode=titleMode.value,label=byId('headerCustomTitleLabel');
    titleModeLabel.hidden=integrated;monthlyInputs.hidden=integrated||mode!=='monthly';label.hidden=!integrated&&mode!=='custom';
    label.firstChild.textContent=integrated?'标题（选填）':'标题内容';
  }
  byId('headerTitleMode').addEventListener('change',()=>{syncTitleMode();S.refreshHeaderPrompt?.()});byId('headerCustomTitle').addEventListener('input',()=>S.refreshHeaderPrompt?.());S.syncHeaderTitleMode=syncTitleMode;syncTitleMode();
  const captureExtras=S.draftExtras,restoreExtras=S.restoreDraftExtras,localFields=['headerTitleMode','headerCustomTitle','manualJobText','manualJobPlacement','jobHeroLayoutMode','shortPosterTitle','shortPosterJobs','shortPosterSize','shortPosterStyle','shortQrReserve','shortQrPosition','shortShowLogo','shortShowQr'];
  let previousTitleDraft='';
  S.draftExtras=()=>({...captureExtras(),creativeInputs:{...Object.fromEntries(localFields.map(id=>[id,byId(id)?.type==='checkbox'?byId(id).checked:byId(id)?.value||''])),manualJobDescriptions:S.manualJobDescriptions?.()||[],...(previousTitleDraft?{previousTitleDraft}:{})},...(S.jobHeroPreview?{jobHeroPreview:S.jobHeroPreview}:{}),...(S.shortPosterPreview?{shortPosterPreview:S.shortPosterPreview}:{}),...(S.shortPosterReferenceSrc?{shortPosterReferenceSrc:S.shortPosterReferenceSrc}:{}),shortPosterMaterials:S.shortPosterMaterials||{}});
  S.restoreDraftExtras=function(extra){
    restoreExtras.call(this,extra);
    const saved=extra?.creativeInputs||{};
    for(const id of localFields){const field=byId(id),value=saved[id]==='sample'&&id==='jobHeroLayoutMode'?'adaptive':saved[id];if(!field)continue;if(field.type==='checkbox'){field.checked=value===true;continue}field.value=typeof value==='string'&&(field.tagName!=='SELECT'||Array.from(field.options).some(option=>option.value===value))?value:({headerTitleMode:'monthly',manualJobPlacement:'frame',jobHeroLayoutMode:'adaptive',shortPosterSize:'1024x1536',shortPosterStyle:'source',shortQrPosition:'auto'})[id]||''}
    previousTitleDraft=typeof saved.previousTitleDraft==='string'?saved.previousTitleDraft:'';
    S.restoreManualJobDescriptions?.(saved.manualJobDescriptions);
    if(typeof saved.heroJobTitle==='string'&&saved.heroJobTitle!==sharedTitle.value){
      if(saved.manualJobPlacement==='hero'||!sharedTitle.value){previousTitleDraft=sharedTitle.value;sharedTitle.value=saved.heroJobTitle}
      else previousTitleDraft=saved.heroJobTitle;
    }
    S.jobHeroPreview=extra?.jobHeroPreview||null;S.shortPosterPreview=extra?.shortPosterPreview||null;S.shortPosterReferenceSrc=extra?.shortPosterReferenceSrc||'';S.shortPosterMaterials=extra?.shortPosterMaterials||{};S.syncShortPoster?.();S.syncJobHeroPreview?.();S.syncManualJobPlacement?.();syncTitleMode();S.refreshHeaderPrompt?.();
  };
  const generationSettings=make('section','shellGenerationSettings','<h3>生成设置</h3><p id="shellModelHint" class="hint"></p>');aiChoices.after(generationSettings);
  const model=byId('imageModel'),modelLabel=model?.closest('label'),sizeLabel=byId('imageSize')?.closest('label');
  if(modelLabel)generationSettings.insertBefore(modelLabel,byId('shellModelHint'));
  if(sizeLabel){sizeLabel.id='shellHeaderRatio';if(sizeLabel.firstChild?.nodeType===Node.TEXT_NODE)sizeLabel.firstChild.textContent='头图比例';generationSettings.insertBefore(sizeLabel,byId('shellModelHint'))}
  // Keep the original selector and exact model IDs; never silently substitute.
  for(const [id,name]of [['gemini-3-pro-image','Nano Banana'],['gpt-image-2','Image 2'],['gemini-3.1-flash-image','Nano Flash']]){const option=model?.querySelector('option[value="'+id+'"]');if(option)option.textContent=name}
  function syncModelHint(){
    const image2=model?.value==='gpt-image-2';let adjusted=false;
    for(const select of document.querySelectorAll('#aiDefaultResolution,select[id$="GenerationResolution"]')){
      for(const option of select.options)if(['2k','4k'].includes(option.value))option.disabled=image2;
      if(image2&&['2k','4k'].includes(select.value)){select.value='standard';select.dispatchEvent(new Event('change',{bubbles:true}));adjusted=true}
    }
    const hint=byId('shellModelHint');hint.textContent=adjusted?'Image 2 已切换为标准清晰度。':'';hint.hidden=!adjusted;
  }
  model?.addEventListener('change',syncModelHint);syncModelHint();
  const commonAdvanced=make('details','shellAiAdvanced','<summary>主图提示词与清晰度</summary>');
  const existingAdvanced=folds.main.querySelector('.studio-advanced');if(existingAdvanced){existingAdvanced.open=true;commonAdvanced.append(existingAdvanced)}
  const resolutionPanel=byId('aiResolutionPanel');if(resolutionPanel)commonAdvanced.append(resolutionPanel);
  if(byId('applyPrompt'))commonAdvanced.append(byId('applyPrompt'));
  aiCard.append(commonAdvanced);
  for(const part of ['category','highlight','qrframe','qrdecor']){const input=byId(part+'Prompt'),card=document.querySelector('[data-v2-card="'+part+'"]');if(!input||!card)continue;const detail=make('details','shellPrompt-'+part,'<summary>编辑生成提示词</summary>');detail.className='shell-task-advanced';const wrapper=input.closest('label');if(wrapper&&wrapper.closest('[data-v2-card]')===card){wrapper.before(detail);detail.append(wrapper)}else{const label=input.previousElementSibling;input.before(detail);if(label?.tagName==='LABEL')detail.append(label);detail.append(input)}}
  const jobHero=make('section','jobHeroDesign','<h3>主图岗位</h3><p id="jobHeroCount" role="status"></p><div id="jobHeroInlineJobs" hidden><div class="studio-actions short-job-actions"><button type="button" id="jobHeroOfficialJobs">从官网选岗位</button></div><label>岗位名称（每行一个）<textarea id="jobHeroInlineText" rows="4" maxlength="12000" placeholder="客户端开发工程师&#10;关卡策划"></textarea></label></div><button type="button" id="jobHeroEditJobs" class="studio-secondary">编辑手填岗位</button><button type="button" id="jobHeroGenerate" hidden>生成</button><button type="button" id="jobHeroReview" class="studio-primary" hidden>打开已有预览</button><button type="button" id="jobHeroShowFrames" class="studio-secondary" hidden>显示原招聘框</button><p id="jobHeroStatus" role="status"></p>');
  titleInputs.after(jobHero);
  const jobInput=byId('manualJobText'),jobInlineText=byId('jobHeroInlineText'),jobReview=byId('jobHeroReview'),jobStatus=byId('jobHeroStatus'),jobGenerate=byId('jobHeroGenerate'),ratioInput=byId('imageSize');
  byId('jobHeroOfficialJobs').onclick=()=>S.openOfficialJobs?.('job-hero');
  jobInlineText.addEventListener('input',()=>{if(jobInput.value!==jobInlineText.value){jobInput.value=jobInlineText.value;jobInput.dispatchEvent(new Event('input',{bubbles:true}))}});
  if(window.recruitContentLayout){
    const label=make('label',null,'排版方式<select id="jobHeroLayoutMode"><option value="adaptive">按主图与文字设计</option><option value="adaptive-jd">按主图与文字设计 · 预留 JD</option><option value="sample" hidden>样图风格</option><option value="auto">AI 自由排版</option><option value="basic">基础排版（只列岗位）</option></select>');
    byId('jobHeroEditJobs').after(label);
    byId('jobHeroLayoutMode').onchange=()=>{saveTemplate();syncAction()};
  }
  if(window.recruitContentLayout){
    const choices=byId('jobHeroLayoutMode');
    const previous=make('optgroup');previous.label='兼容已有样图草稿';
    previous.append(new Option('A · 拼贴招募海报','collage'),new Option('B · 岗位＋JD 留白','editorial'));choices.append(previous);
    if(window.recruitFreeLayout===false)choices.querySelector('option[value="auto"]').remove();
  }
  const heroDirection=()=>{
    const selected=byId('jobHeroLayoutMode')?.value;
    return selected==='sample'?(S.manualJobDescriptions?.().some(([,text])=>text.trim())?'editorial':'collage'):selected;
  };
  const wantsAiLayout=()=>!!window.recruitContentLayout&&heroDirection()!=='basic';
  const regenerate=make('button','jobHeroRegenerate');regenerate.type='button';regenerate.className='studio-secondary';regenerate.textContent='重新生图';regenerate.hidden=true;jobReview.after(regenerate);
  regenerate.onclick=()=>{if(!jobGenerate.disabled&&confirm('将生成一张新的主图，可能消耗生图额度。继续吗？'))jobGenerate.click()};
  const reportHero=(message)=>{jobStatus.textContent=message;syncAction()};
  const manualTitles=()=>[...new Set(jobInput.value.split(/\r?\n/).map(line=>line.trim()).filter(Boolean))];
  byId('jobHeroEditJobs').onclick=()=>{
    const placement=byId('manualJobPlacement');placement.value='hero';placement.dispatchEvent(new Event('change',{bubbles:true}));
    openLeft('jobs');byId('manualJobs').open=true;jobInput.focus();
  };
  const compositionStamp=()=>{
    const jd=S.manualJobDescriptions?.().filter(([,text])=>text.trim()).map(([name,text])=>[name,text.trim()])||[];
    const direction=heroDirection();
    const reference=['adaptive','adaptive-jd'].includes(direction)?[artStamp(assets.poster)]:[];
    return JSON.stringify([ratioInput.value,sharedTitle.value.trim(),manualTitles(),...(wantsAiLayout()?['ai',jd,...(['collage','editorial','adaptive','adaptive-jd'].includes(direction)?[direction,...reference]:[])]:[])]);
  };
  function ratioHeight(ratio,hero){
    if(!['1024x1024','1024x1536','1536x1024'].includes(ratio))throw Error('请选择可用的主图比例');
    const [w,h]=ratio.split('x').map(Number);return Math.max(1,Math.round(hero.w*h/w));
  }
  const rect=b=>({x:b.x,y:b.y,w:b.w,h:b.h}),intersects=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  const jobHeroDataImage=/^data:image\/(?:png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/i;
  const artStamp=src=>{if(!src)return '';let hash=2166136261;for(let i=0;i<src.length;i++)hash=Math.imul(hash^src.charCodeAt(i),16777619);return src.length+':'+(hash>>>0)};
  function heroContext(){
    const isShare=kind==='share';
    const hero=blocks.find(b=>(isShare?(b.id==='share-bg'||(b.type==='hero'&&!b.shortPosterArt)):b.id==='hero')&&!b.hidden);
    if(!hero||!['long','share'].includes(kind))throw Error('请先切换到包含主图的招聘长图或创意招聘海报');
    const old=blocks.filter(b=>b.jobHeroLayer||b.id==='headline'||b.id==='ai-title-asset'||(isShare&&['share-person','share-title'].includes(b.id)));
    const checkLocked=isShare?old.filter(b=>b.jobHeroLayer&&!b.hidden):[hero,...old.filter(b=>!b.hidden)];
    if(checkLocked.some(S.locked))throw Error('请先解锁主图或原有主图文字');
    const codes=blocks.filter(b=>b.type==='qr'&&!b.hidden&&(b.assetSrc||assets.qr)).map(rect);
    const reserved=[...codes,...blocks.filter(b=>!b.hidden&&(b.type==='logo'||b.qrRole||b.id==='top-brand-logo')).map(rect)];
    const layoutStamp=JSON.stringify([kind,rect(hero),artStamp(hero.assetSrc||aiVisual||assets.poster),hero.bgScale,hero.bgPosX,hero.bgPosY,codes,reserved,old.map(b=>[b.id,b.hidden,b.text,rect(b)])]);
    return {hero,old,codes,reserved,layoutStamp,isShare};
  }
  function layoutHeroJobs(){
    const ctx=heroContext(),ratio=ratioInput.value,hero={...ctx.hero,h:ratioHeight(ratio,ctx.hero)};
    const reserved=[...ctx.codes,...visibleRecruitBlocks(blocks,true).filter(b=>b.qrOwner).map(rect)];
    const titles=manualTitles();
    if(!titles.length)throw Error('请填写至少一个岗位名称');
    if(titles.length>100||titles.some(value=>value.length>100))throw Error('岗位太多或名称太长，建议放进招聘框');
    const title=sharedTitle.value.trim();
    const font=document.createElement('canvas').getContext('2d'),margin=18;
    const candidates=[.66,.82,.94].flatMap(width=>['left','right','center'].map(align=>({width,align})));
    for(const {width,align} of candidates){
      const w=Math.floor(hero.w*width)-margin*2,x=Math.round(hero.x+(align==='left'?margin:align==='right'?hero.w-w-margin:(hero.w-w)/2));
      if(w<100)continue;
      const rows=[...(title?[{text:title,fontSize:28,role:'title'}]:[]),...titles.map(text=>({text,fontSize:18,role:'job'}))];
      for(const row of rows){
        font.font='700 '+row.fontSize+'px sans-serif';
        let lines=1,line='';
        for(const char of row.text){if(line&&font.measureText(line+char).width>w-28){lines++;line=char}else line+=char}
        row.h=Math.ceil(lines*row.fontSize*1.5+28);
      }
      const height=rows.reduce((sum,row)=>sum+row.h,0),top=hero.y+margin,bottom=hero.y+hero.h-margin-height;
      for(let y=Math.floor(bottom);y>=top;y-=4){
        const area={x,y,w,h:height};
        if(reserved.some(b=>intersects(area,{x:b.x-8,y:b.y-8,w:b.w+16,h:b.h+16})))continue;
        let next=y;
        const layers=rows.map(row=>{const b={...row,x,y:next,w,align:align==='center'?'center':'left'};next+=b.h;return b});
        return {version:1,layoutStamp:ctx.layoutStamp,compositionStamp:compositionStamp(),ratio,area,layers};
      }
    }
    throw Error('所选比例放不下这些岗位，请选更高的比例、减少岗位或改用招聘框');
  }
  function percent(box,hero,size){
    const [outW,outH]=size.split('x').map(Number),cover=Math.max(hero.w/outW,hero.h/outH),w=outW*cover,h=outH*cover;
    const x0=Math.max(0,box.x-hero.x),y0=Math.max(0,box.y-hero.y),x1=Math.min(hero.w,box.x+box.w-hero.x),y1=Math.min(hero.h,box.y+box.h-hero.y);
    return [(x0+(w-hero.w)/2)/w,(y0+(h-hero.h)/2)/h,(x1-x0)/w,(y1-y0)/h].map(n=>Math.round(n*100)+'%').join('、');
  }
  // Find a nearby free rectangle without changing the copy or type styling.
  function repairJobHeroBox(box,hero,obstacles,measure,compact=false){
    const left=6,top=6,right=hero.w-6,bottom=hero.h-6;
    const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
    const cuts=[...new Set([top,bottom,...obstacles.flatMap(b=>[
      clamp(Math.floor(b.y),top,bottom),clamp(Math.ceil(b.y+b.h),top,bottom)
    ])])].sort((a,b)=>a-b);
    let best=null,score=Infinity;
    for(let i=0;i<cuts.length-1;i++)for(let j=i+1;j<cuts.length;j++){
      const y0=cuts[i],y1=cuts[j];
      if(y1-y0<16)continue;
      const blocked=obstacles.filter(b=>b.y<y1&&b.y+b.h>y0)
        .map(b=>[clamp(Math.floor(b.x),left,right),clamp(Math.ceil(b.x+b.w),left,right)])
        .sort((a,b)=>a[0]-b[0]);
      let x0=left;
      for(const [end,next] of [...blocked,[right,right]]){
        const room=end-x0;
        if(room>=45)for(const w of new Set([clamp(box.w,45,room),room])){
          const need=measure(w);
          if(need>y1-y0)continue;
          const h=compact?need:clamp(box.h,need,y1-y0);
          const x=clamp(box.x,x0,end-w),y=clamp(box.y,y0,y1-h);
          const cost=Math.abs(x-box.x)+Math.abs(y-box.y)+.5*Math.abs(w-box.w)+.25*Math.abs(h-box.h);
          if(cost<score){score=cost;best={x,y,w,h}}
        }
        x0=Math.max(x0,next);
      }
    }
    return best;
  }
  function fitJobHeroWithoutJd(rows,layers,hero,exclusions){
    const label=row=>row.role==='title'?'「主图标题」':'岗位「'+row.text+'」';
    const bad=(row,reason)=>Error('AI 排版：'+label(row)+reason);
    if(!Array.isArray(layers))throw Error('AI 排版没有返回标题和岗位的文字框');
    const content=rows.map(row=>{
      const matches=layers.filter(b=>b?.id===row.id);
      if(matches.length!==1)throw bad(row,matches.length?'返回了重复的文字框':'缺少文字框');
      const {x,y,w,h,fontSize,align,tone}=matches[0];
      if(!Number.isInteger(fontSize)||fontSize<(row.role==='title'?22:16)||fontSize>(row.role==='title'?60:38)||
        !['left','center','right'].includes(align)||!['light','dark'].includes(tone))throw bad(row,'的字号、对齐或配色无效');
      if(![x,y,w,h].every(Number.isFinite))throw bad(row,'的文字框坐标无效');
      return {...row,fontSize,align,tone,x:Math.round(x),y:Math.round(y),w:Math.round(w),h:Math.round(h),cache:new Map()};
    });
    const line=make('div');line.className='job-hero-line job-hero-typeset';
    Object.assign(line.style,{position:'absolute',visibility:'hidden',pointerEvents:'none',fontWeight:'800'});document.body.append(line);
    try{
      function place(compact){
        const placed=[];
        for(const item of content){
          const {id,cache,...layer}=item,{x,y,w,h}=layer;
          const obstacles=[...exclusions,...placed];
          const measure=width=>{
            if(!cache.has(width)){
              line.textContent=layer.text;line.style.fontSize=layer.fontSize+'px';line.style.width=width+'px';
              cache.set(width,line.scrollWidth<=width?Math.max(16,Math.ceil(line.getBoundingClientRect().height)):Infinity);
            }
            return cache.get(width);
          };
          const fits=x>=6&&y>=6&&w>=45&&h>=16&&x+w<=hero.w-6&&y+h<=hero.h-6&&
            !obstacles.some(b=>intersects(layer,b))&&measure(w)<=h;
          const box=fits&&!compact?{x,y,w,h}:repairJobHeroBox(layer,hero,obstacles,measure,compact);
          if(!box)return {failed:item};
          placed.push({...layer,...box});
        }
        return {placed};
      }
      let result=place(false);
      if(result.failed)result=place(true);
      if(result.failed)throw bad(result.failed,'在当前比例下没有足够的排版空间。可改用更高的比例或减少岗位');
      return result.placed;
    }finally{line.remove()}
  }
  function composedHeroJobs(direction){
    const ctx=heroContext(),ratio=ratioInput.value,hero={...ctx.hero,h:ratioHeight(ratio,ctx.hero)},editorial=direction==='editorial';
    const titles=manualTitles(),jd=new Map(S.manualJobDescriptions?.()||[]),title=sharedTitle.value.trim();
    if(!titles.length)throw Error('请填写至少一个岗位名称');
    if(titles.length>12||titles.some(text=>text.length>100)||title.length>120)throw Error('岗位或标题过多，请减少岗位，或改用 AI 自动排版');
    if(!editorial&&titles.some(name=>jd.get(name)?.trim()))throw Error('A 版只列岗位；已有 JD 可改用 B 版保留');
    const {x,y,w,h}=hero,box=(a,b,c,d)=>({x:x+Math.round(a*w),y:y+Math.round(b*h),w:Math.floor(c*w),h:Math.floor(d*h)});
    const portrait=editorial?box(.70,.26,.29,.72):box(.10,.27,.84,.38);
    const titleArea=box(.055,.04,.87,.21),body=editorial?box(.055,.28,.605,.66):box(.055,.67,.89,.28);
    const obstacles=visibleRecruitBlocks(blocks,true).filter(b=>b.qrOwner||b.type==='qr'&&(b.assetSrc||assets.qr)).map(b=>({x:b.x-8,y:b.y-8,w:b.w+16,h:b.h+16}));
    const layers=[],line=make('div');line.className='job-hero-line job-hero-typeset';
    Object.assign(line.style,{position:'absolute',visibility:'hidden',pointerEvents:'none'});document.body.append(line);
    const measure=(text,width,fontSize,role)=>{
      const split=role==='title'?window.recruitJobHeroTitleSplit(text):0;
      line.textContent=split?text.slice(0,split)+'\n'+text.slice(split):text;Object.assign(line.style,{width:width+'px',fontSize:fontSize+'px',fontWeight:role==='jd'?400:800});
      return line.scrollWidth<=width?Math.ceil(line.getBoundingClientRect().height):Infinity;
    };
    try{
      function addGroup(area,specs,label,start=area.y){
        const widths=[area.w,Math.floor(area.w*.86),Math.floor(area.w*.73)].filter(v=>v>=45);
        for(const width of widths){
          const sized=specs.map(s=>({...s,w:width,h:Math.max(s.min,measure(s.text,width,s.fontSize,s.role)+8)}));
          const total=sized.reduce((acc,s)=>acc+s.h,0);
          if(!Number.isFinite(total))continue;
          for(let yy=start;yy+total<=area.y+area.h;yy+=2){
            for(const xx of new Set([area.x,area.x+Math.floor((area.w-width)/2),area.x+area.w-width])){
              const bounds={x:xx,y:yy,w:width,h:total};
              if(obstacles.some(b=>intersects(b,bounds)))continue;
              let next=yy;
              for(const {min,...s} of sized){layers.push({...s,x:xx,y:next});next+=s.h}
              return next+10;
            }
          }
        }
        throw Error(label+'在当前比例的预留区域放不下，可换竖版或选 AI 自动排版');
      }
      if(title)addGroup(titleArea,[{role:'title',text:title,fontSize:Math.min(48,Math.max(26,Math.floor(w*.085))),align:'center',tone:'light',plate:'navy',splitTitle:true,min:36}],'主图标题');
      let start=body.y;
      for(const [i,text] of titles.entries()){
        const detail=jd.get(text)?.trim()||'';
        const specs=[{role:'job',text,fontSize:editorial?21:25,align:'left',tone:'dark',plate:i%2===0?'gold':'coral',min:32}];
        if(editorial)specs.push({role:'jd',text:detail,fontSize:15,align:'left',tone:'dark',plate:'paper',blank:!detail,jobName:text,min:68});
        const area=!editorial&&i%2===1?{...body,x:body.x+Math.round(w*.05),w:body.w-Math.round(w*.05)}:body;
        start=addGroup(area,specs,'岗位「'+text+'」'+(editorial?'与 JD 区':''),start);
      }
    }finally{line.remove()}
    return {version:1,engine:'ai',direction,portrait,layoutStamp:ctx.layoutStamp,compositionStamp:compositionStamp(),ratio,layers};
  }
  async function adaptiveHeroJobs(referenceSrc,keepBlank){
    const ctx=heroContext(),ratio=ratioInput.value,stamp=compositionStamp(),hero={...ctx.hero,h:ratioHeight(ratio,ctx.hero)};
    const title=sharedTitle.value.trim(),titles=manualTitles(),jd=new Map(S.manualJobDescriptions?.()||[]);
    if(!titles.length||titles.length>12||titles.some(text=>text.length>100)||title.length>120)throw Error('请填写 1–12 个岗位，岗位名称最多 100 字，标题最多 120 字');
    const img=new Image();img.src=referenceSrc;await img.decode();
    const n=32,thumb=make('canvas');thumb.width=thumb.height=n;
    const g=thumb.getContext('2d',{willReadFrequently:true}),scale=Math.max(hero.w/img.naturalWidth,hero.h/img.naturalHeight);
    const dw=img.naturalWidth*scale/hero.w*n,dh=img.naturalHeight*scale/hero.h*n;
    g.drawImage(img,(n-dw)/2,(n-dh)/2,dw,dh);
    const pixels=g.getImageData(0,0,n,n).data;
    const light=i=>(.2126*pixels[i*4]+.7152*pixels[i*4+1]+.0722*pixels[i*4+2])/255;
    const detail=i=>Math.abs(light(i)-light(i%n<n-1?i+1:i))+Math.abs(light(i)-light(i+n<n*n?i+n:i));
    function sample(b){
      let visual=0,brightness=0,count=0;
      for(let row=0;row<n;row++)for(let col=0;col<n;col++){
        const x=hero.x+(col+.5)/n*hero.w,y=hero.y+(row+.5)/n*hero.h,i=row*n+col;
        if(x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h){visual+=detail(i);brightness+=light(i);count++}
      }
      return {score:count?visual/count:0,light:count?brightness/count:.5};
    }
    const clear=visibleRecruitBlocks(blocks,true).filter(b=>b.qrOwner||b.type==='qr'&&(b.assetSrc||assets.qr)).map(b=>({x:b.x-8,y:b.y-8,w:b.w+16,h:b.h+16}));
    const sampleLine=make('div');sampleLine.className='job-hero-line job-hero-typeset';sampleLine.style.cssText='position:absolute;visibility:hidden';document.body.append(sampleLine);
    const rows=titles.flatMap(text=>{
      const description=jd.get(text)?.trim()||'';
      return [{role:'job',text,fontSize:titles.length>5?19:24,min:33},...(description||keepBlank?[{role:'jd',jobName:text,text:description,blank:!description,fontSize:15,min:description?28:60}]:[])];
    });
    const gap=8,margin=18;
    function place(specs,widths,maxTop,minTop,clashes,headline=false){
      let best=null;
      for(const w of widths){
        if(w<80)continue;
        const sized=specs.map(s=>{
          sampleLine.textContent=s.text;
          Object.assign(sampleLine.style,{width:w+'px',fontSize:s.fontSize+'px',fontWeight:s.role==='jd'?400:800});
          return {...s,h:sampleLine.scrollWidth>w?Infinity:Math.max(s.min,Math.ceil(sampleLine.getBoundingClientRect().height)+6)};
        });
        const h=sized.reduce((sum,s)=>sum+s.h+(s.role==='jd'?gap+1:gap),-gap);
        for(let y=minTop;y<=maxTop&&y+h<=hero.y+hero.h-margin;y+=10)for(let x=hero.x+margin;x+w<=hero.x+hero.w-margin;x+=10){
          const box={x,y,w,h};
          if(clashes.some(b=>intersects(box,b)))continue;
          const region=sample(box),cost=region.score+(headLineBias(headline,y,hero.y,hero.h))+(w/hero.w)*.025;
          if(!best||cost<best.cost)best={box,sized,cost,tone:region.light>.54?'dark':'light'};
        }
      }
      return best;
    }
    const headLineBias=(headline,y,top,h)=>headline?.07*(y-top)/h:0;
    try{
      const widths=[.50,.62,.74,.86,.93].map(f=>Math.min(Math.floor(hero.w*f),Math.floor(hero.w-margin*2)));
      const titleSpec=title?[{role:'title',text:title,fontSize:Math.min(48,Math.max(25,Math.round(hero.w*.077))),min:40}]:[];
      const polar=[];
      // Try both placement orders: a large JD group should not be blocked by an otherwise movable headline.
      for(const order of titleSpec.length?[['title','body'],['body','title']]:[['body']]){
        const picked=[];
        for(const part of order){
          const isTitle=part==='title';
          const next=place(isTitle?titleSpec:rows,widths,isTitle?hero.y+hero.h*.4:hero.y+hero.h,hero.y+margin,[...clear,...picked.map(p=>p.box)],isTitle);
          if(!next)break;
          picked.push(next);
        }
        if(picked.length===order.length)polar.push(picked);
      }
      polar.sort((a,b)=>a.reduce((sum,p)=>sum+p.cost,0)-b.reduce((sum,p)=>sum+p.cost,0));
      if(!polar.length)throw Error('标题和岗位在当前比例下放不下，请换高一点的比例或减少岗位／缩短 JD');
      const layers=polar[0].flatMap(({box,sized,tone})=>{
        let y=box.y;
        return sized.map(({min,...s})=>{const b={...s,x:box.x,y,w:box.w,align:'left',tone};y+=s.h+gap+(s.role==='jd'?1:0);return b});
      }).sort((a,b)=>(a.role==='title'?-1:0)-(b.role==='title'?-1:0));
      return {version:1,engine:'ai',adaptive:true,ratio,layoutStamp:ctx.layoutStamp,compositionStamp:stamp,layers};
    }finally{sampleLine.remove()}
  }
  async function autoLayoutHeroJobs(){
    const ctx=heroContext(),ratio=ratioInput.value,stamp=compositionStamp(),title=sharedTitle.value.trim();
    const hero={...ctx.hero,w:Math.floor(ctx.hero.w),h:ratioHeight(ratio,ctx.hero)},titles=manualTitles(),jd=new Map(S.manualJobDescriptions?.()||[]);
    if(!titles.length)throw Error('请填写至少一个岗位名称');
    if(titles.length>12||titles.some(text=>text.length>100)||title.length>120)throw Error('AI 主图排版最多支持 12 个岗位；岗位名称最多 100 字，标题最多 120 字');
    const rows=[...(title?[{id:'title',role:'title',text:title}]:[]),...titles.flatMap((text,i)=>{
      const description=jd.get(text)?.trim();return [{id:'job'+i,role:'job',text},...(description?[{id:'jd'+i,role:'jd',text:description}]:[])];
    })];
    const reserved=visibleRecruitBlocks(blocks,true).filter(b=>b.qrOwner||b.type==='qr'&&(b.assetSrc||assets.qr)).map(rect);
    const exclusions=reserved.map(box=>{
      const x=Math.max(0,box.x-8-hero.x),y=Math.max(0,box.y-8-hero.y);
      return {x,y,w:Math.min(hero.w,box.x+box.w+8-hero.x)-x,h:Math.min(hero.h,box.y+box.h+8-hero.y)-y};
    }).filter(box=>box.w>0&&box.h>0);
    const r=await fetch('/api/job-hero-layout',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({width:hero.w,height:hero.h,ratio,exclusions,rows})});
    const result=await r.json();
    if(!r.ok)throw Error(result.error||'AI 排版没有返回结果');
    const art=['playful','editorial','cinematic'].includes(result.art)?result.art:(rows.some(row=>row.role==='jd')?'editorial':'playful');
    const makePlan=layers=>({version:1,engine:'ai',art,layoutStamp:ctx.layoutStamp,compositionStamp:stamp,ratio,layers:layers.map(b=>({...b,x:b.x+hero.x,y:b.y+hero.y}))});
    if(!rows.some(row=>row.role==='jd'))return makePlan(fitJobHeroWithoutJd(rows,result.layers,hero,exclusions));
    const invalid=()=>Error('AI 排版未通过检查（文字空间不足或与其他内容重叠）。可缩短 JD 或改用更高的比例');
    if(!Array.isArray(result.layers)||result.layers.length!==rows.length)throw invalid();
    const seen=new Set(),placed=[];
    for(const row of rows){
      const layer=result.layers.find(b=>b?.id===row.id);
      if(!layer||seen.has(layer.id))throw invalid();seen.add(layer.id);
      const {x,y,w,h,fontSize,align,tone}=layer;
      if(![x,y,w,h,fontSize].every(Number.isInteger)||x<6||y<6||w<45||h<16||x+w>hero.w-6||y+h>hero.h-6||
        fontSize<({title:22,job:16,jd:13})[row.role]||fontSize>({title:60,job:38,jd:22})[row.role]||
        !['left','center','right'].includes(align)||!['light','dark'].includes(tone))throw invalid();
      const box={x,y,w,h};
      if([...exclusions,...placed].some(other=>intersects(box,other)))throw invalid();
      const line=make('div');line.className='job-hero-line job-hero-typeset';line.textContent=row.text;
      Object.assign(line.style,{position:'absolute',visibility:'hidden',pointerEvents:'none',width:w+'px',fontSize:fontSize+'px',fontWeight:row.role==='jd'?400:800});
      document.body.append(line);
      const fits=Math.ceil(line.getBoundingClientRect().height)<=h&&line.scrollWidth<=w;
      line.remove();if(!fits)throw invalid();
      placed.push({...box,fontSize,align,tone,text:row.text,role:row.role});
    }
    for(const row of rows.filter(row=>row.role==='jd')){
      const detail=placed[rows.indexOf(row)],job=placed[rows.findIndex(item=>item.id==='job'+row.id.slice(2))];
      if(!job||detail.y<job.y+job.h||detail.y-job.y-job.h>24||detail.x>=job.x+job.w||detail.x+detail.w<=job.x)throw invalid();
    }
    return makePlan(placed);
  }
  S.syncJobHeroPreview=()=>{jobReview.hidden=!S.jobHeroPreview;const count=manualTitles().length,jd=S.manualJobDescriptions?.().length||0;byId('jobHeroCount').textContent=count?'已带入 '+count+' 个手填岗位'+(jd?' · '+jd+' 个含 JD':''):'还没有填写岗位';if(document.activeElement!==jobInlineText&&jobInlineText.value!==jobInput.value)jobInlineText.value=jobInput.value;byId('jobHeroInlineJobs').hidden=kind!=='share';byId('jobHeroEditJobs').hidden=kind==='share';byId('jobHeroShowFrames').textContent=kind==='share'?'恢复原海报':'显示原招聘框'};
  jobInput.addEventListener('input',()=>{S.syncJobHeroPreview();saveTemplate();syncAction()});
  sharedTitle.addEventListener('input',()=>{saveTemplate();syncAction()});
  ratioInput.addEventListener('change',()=>syncAction());
  S.acceptJobHeroPreview=async(src,plan,{replace=false,referenceSrc=''}={})=>{
    if(!plan||plan.version!==1||!Array.isArray(plan.layers)||!plan.layers.length||!jobHeroDataImage.test(src))throw Error('主图预览资料不完整');
    const project=S.project.id;
    const image=new Image();image.src=src;await image.decode();
    if(S.project.id!==project)throw Error('已切换项目，图片已保留，请返回原项目后查看');
    if(replace||!S.jobHeroPreview){S.jobHeroPreview={src,plan,referenceSrc,width:image.naturalWidth,height:image.naturalHeight};S.syncJobHeroPreview();saveTemplate();jobStatus.textContent='已生成，查看预览后应用。'}
  };
  jobGenerate.onclick=async()=>{
    if(jobGenerate.disabled)return;jobGenerate.disabled=true;let sent=false;reportHero('正在准备参考图…');
    try{
      const ctx=heroContext(),referenceSrc=assets.poster;
      if(!referenceSrc)throw Error('请先上传参考图或选择素材');
      const project=S.project.id,options=getRecruitGenerationOptions('background'),model=byId('imageModel').value,useAi=wantsAiLayout();
      if(!useAi&&window.recruitContentLayout&&S.manualJobDescriptions?.().length)throw Error('基础排版不展示 JD；请选择 AI 自动排版，或清空岗位 JD');
      if(useAi)reportHero('AI 正在按标题、岗位与 JD 排版…');
      const direction=heroDirection();
      const plan=['adaptive','adaptive-jd'].includes(direction)?await adaptiveHeroJobs(referenceSrc,direction==='adaptive-jd'):['collage','editorial'].includes(direction)?composedHeroJobs(direction):useAi?await autoLayoutHeroJobs():layoutHeroJobs();
      const hero={...ctx.hero,h:ratioHeight(plan.ratio,ctx.hero)},codes=ctx.codes,image=await compressImageForRequest(referenceSrc,options.referenceMax);
      if(project!==S.project.id||assets.poster!==referenceSrc||heroContext().layoutStamp!==plan.layoutStamp||compositionStamp()!==plan.compositionStamp)throw Error('内容、比例或画布已变化，请重新生成');
      const inHero=codes.filter(box=>intersects(box,hero));
      const prompt=['根据参考图设计招聘主图背景，保持原画风格和人物完整。用画面颜色、光影和克制装饰组成统一设计。不要画任何文字、数字、Logo、二维码、条码、方格或占位框。文字与真实二维码将由工作台独立叠加。',
        ...(plan.adaptive?[
          '以参考图的场景、构图动势、色彩与角色为出发点，完成有设计感的招聘海报底图。自由决定视觉语言，不套固定贴纸、配色或左右版式。不要只是原图加空白；让字区与画面像一起设计的。禁止把人脸、手部或关键物体放进以下文字区。不得绘制文字。',
          ...plan.layers.map(b=>({title:'主标题',job:'岗位名称',jd:'岗位说明'})[b.role]+'（左、上、宽、高）：'+percent(b,hero,options.size)+'；以'+(b.tone==='dark'?'明亮':'足够深的')+'安静区域或贴合画风的视觉底托保证可读。'+(b.blank?' 此区保持留白，不能补文案。':' 文案仅供理解主题（禁止画上）：'+JSON.stringify(b.text)))
        ]:plan.direction?[
          '目标是有强视觉层级的游戏招聘宣传海报：暖奶油纸基、钴蓝与珊瑚红的错版丝印、短促的手绘箭头和网点。保留参考图的角色身份与视觉语言。避免平铺灰白大底和办公幻灯片观感。',
          plan.direction==='editorial'?'B 版：像游戏杂志专题。角色与街景沿右侧排布，左侧像一张连续的暖色纸页，岗位描述区必须留空。':'A 版：有冲击力的游戏招募拼贴。角色群与场景横跨中段，动势朝向标题；下方用暖色纸面和错位色块承接岗位。不要用同一块平淡浅色填满整张海报。',
          '只在下列角色区安排人脸、手、道具和主体细节（左、上、宽、高）：'+percent(plan.portrait,hero,options.size)+'。人脸严格不得进入任何文字区。标题与岗位的贴纸底由工作台合成，不需要在这些框里重复画贴纸。',
          ...plan.layers.map(b=>({title:'主标题',job:'岗位名称',jd:'岗位说明'})[b.role]+'保护区（左、上、宽、高）：'+percent(b,hero,options.size)+'；连续低纹理纸面，不画人物、装饰或文字。')
        ]:plan.engine==='ai'?[
          ({playful:'用插画、印刷纹理与错落拼贴形成活泼的招聘海报，少量岗位可以融入有机的无字色块。',editorial:'像杂志专题一样组织信息层次，角色和场景为正文让位；相邻的岗位名和 JD 共用连续的阅读背景。',cinematic:'利用景深和光影组织版面，角色与招聘文字区形成自然呼应。'})[plan.art],
          ...plan.layers.map(b=>({title:'主标题',job:'岗位名称',jd:'岗位说明'})[b.role]+'独立落字区域（左、上、宽、高）：'+percent(b,hero,options.size)+'；保留'+(b.tone==='dark'?'浅色':'深色')+'低纹理背景，不画字，不为每行画硬边矩形。')
        ]:['文字排版区域（按输出图百分比表示左、上、宽、高）：'+percent(plan.area,hero,options.size)+'。这里用深色、平静且连续的画面承接白色文字，将主体和密集装饰移到区域之外。']),
        ...(inHero.length?inHero.map(box=>'此位置为已有真实二维码留白，保持干净且不放装饰（左、上、宽、高）：'+percent(box,hero,options.size)) : codes.length?['真实二维码在主图外，保持画面边缘过渡简洁，不在主图内添加第二个码位。']:[])].join('\n');
      reportHero('已提交，正在等模型成图。请勿重复点击。');sent=true;
      const response=await fetch('/api/ai-design',{method:'POST',headers:{'content-type':'application/json'},jobHeroPlan:plan,body:JSON.stringify({model,size:options.size,resolution:options.resolution,part:'background',image,prompt,transparent:false})});
      const data=await response.json();if(!response.ok||!data.b64)throw Error(data.error||'未返回图片');
      const src='data:image/png;base64,'+data.b64,decoded=new Image();decoded.src=src;await decoded.decode();
      await window.saveRecruitLibrary('background',src,'招聘主图 · 岗位融入',true,{generationReferenceSrc:referenceSrc,generationOperation:'recruit-header'});
      if(project===S.project.id){
        await S.acceptJobHeroPreview(src,plan,{replace:true,referenceSrc});
        try{await window.flushRecruitDraft?.()}catch{jobStatus.textContent='已生成，但预览未能保存到草稿；请保留当前页面。'}
        if(project===S.project.id&&['long','share'].includes(kind)&&leftMode==='ai'&&aiTarget==='job-hero'&&!document.querySelector('dialog[open]'))jobReview.click();
      }
    }catch(error){reportHero((sent?'生成或取回未完成：':'尚未生图：')+error.message+'。画布未修改。')}finally{jobGenerate.disabled=false;syncAction()}
  };
  function heroPatch(candidate,hero){
    if(!jobHeroDataImage.test(candidate.src)||![candidate.width,candidate.height].every(n=>Number.isFinite(n)&&n>0))throw Error('主图预览图片无效，请重新取回结果');
    const h=candidate.plan.ratio?ratioHeight(candidate.plan.ratio,hero):hero.h;
    return {h,assetSrc:candidate.src,generationReferenceSrc:candidate.referenceSrc,backgroundApplied:true,headerOnly:true,bgScale:Math.max(100,h*candidate.width/(hero.w*candidate.height)*100),bgPosX:50,bgPosY:50,sourceWidth:candidate.width,sourceHeight:candidate.height};
  }
  let jobDialog=null;
  jobReview.onclick=()=>{
    if(jobDialog?.open){jobDialog.querySelector('[data-cancel]')?.focus();return}
    jobDialog?.remove();
    try{
      const ctx=heroContext(),candidate=S.jobHeroPreview,project=S.project.id;
      if(!candidate)throw Error('还没有可查看的已生成图片');
      const stale=ctx.layoutStamp!==candidate.plan?.layoutStamp?'画布或二维码位置已变化':candidate.plan.compositionStamp&&candidate.plan.compositionStamp!==compositionStamp()?'标题、岗位或比例已变化':'';
      const layers=candidate.plan.layers.map(({x,y,w,h,text,align,fontSize,role,tone,plate,blank,jobName,splitTitle})=>{
        const typeset=candidate.plan.engine==='ai';
        if(![x,y,w,h,fontSize].every(Number.isFinite)||w<=0||h<=0||fontSize<12||fontSize>(typeset?60:48)||typeof text!=='string'||text.length>300)throw Error('主图文字资料无效');
        return {id:'job-hero-'+crypto.randomUUID(),type:'text',jobHeroLayer:true,jobHeroTypeset:typeset,jobHeroPlate:plate,jobHeroBlank:!!blank,jobHeroSplitTitle:!!splitTitle,x,y,w,h,text,name:role==='title'?'主图标题':role==='jd'?'岗位 JD'+(jobName?' · '+jobName:''):'主图岗位 · '+text,align:['center','right'].includes(align)?align:'left',fontSize,color:tone==='dark'?'#172333':'#ffffff',fontWeight:typeset?(role==='jd'?400:800):700};
      });
      const patch=heroPatch(candidate,ctx.hero),original=byId('canvas'),clone=original.cloneNode(true),width=original.offsetWidth;
      const allowed=new Set(visibleRecruitBlocks(blocks,true).filter(b=>!b.jobHeroLayer).map(b=>b.id));
      const height=jobHeroVisibleHeight([...blocks.filter(b=>!b.jobHeroLayer).map(b=>b===ctx.hero?{...b,...patch}:b),...layers]);
      clone.removeAttribute('id');clone.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
      clone.classList.add('job-hero-only');
      clone.querySelectorAll('.resize,.rotation-handle,.image-resize-handle,.canvas-ruler,.header-edge-extension,.header-bottom-blend').forEach(node=>node.remove());
      clone.querySelectorAll('.selected').forEach(node=>node.classList.remove('selected'));
      for(const el of clone.querySelectorAll(':scope > .block[data-id]'))if(!allowed.has(el.dataset.id))el.remove();
      const bg=clone.querySelector('[data-id="'+CSS.escape(ctx.hero.id)+'"]');
      if(bg)Object.assign(bg.style,{height:patch.h+'px',backgroundImage:'url("'+candidate.src+'")',backgroundSize:patch.bgScale+'% auto',backgroundPosition:'50% 50%'});
      for(const layer of layers){
        const element=make('div');element.className='block text-block job-hero-text';
        Object.assign(element.style,{left:layer.x+'px',top:layer.y+'px',width:layer.w+'px',height:layer.h+'px',textAlign:layer.align,fontSize:layer.fontSize+'px',color:layer.color});
        const line=make('div');line.innerHTML=window.recruitJobHeroTextHTML(layer);element.append(line.firstElementChild);clone.append(element);
      }
      const dialog=make('dialog','jobHeroDialog','<h3>岗位融入主图 · 预览</h3><div class="job-hero-preview-scroll"><div class="job-hero-preview-fit"></div></div><p role="status"></p><div class="job-hero-actions"><button type="button" data-cancel>取消</button><button type="button" data-apply class="studio-primary">应用到当前画布</button></div>');
      const ratioLabel=({'1024x1024':'1:1','1024x1536':'2:3','1536x1024':'3:2'})[candidate.plan.ratio];
      if(ratioLabel){dialog.querySelector('h3').textContent+=' · 主图 '+ratioLabel;if(ctx.codes.some(q=>q.y+q.h>ctx.hero.y+patch.h))dialog.querySelector('[role=status]').textContent='二维码保持原位，整张海报比主图更高。'}
      if(!stale&&layers.some(b=>b.jobHeroBlank))dialog.querySelector('[role=status]').append(' JD 区会留空；应用后可双击空白区域填写。');
      if(stale){dialog.querySelector('[role=status]').textContent=stale+'。这里展示已有结果，不能直接应用到当前画布。';dialog.querySelector('[data-apply]').disabled=true}
      jobDialog=dialog;document.body.append(dialog);const fit=dialog.querySelector('.job-hero-preview-fit');fit.append(clone);dialog.showModal();
      const resize=()=>{const scale=Math.min(1,fit.clientWidth/width);clone.style.width=width+'px';clone.style.height=height+'px';clone.style.transform='scale('+scale+')';fit.style.height=height*scale+'px'};
      const observer=new ResizeObserver(resize);observer.observe(fit);resize();
      dialog.addEventListener('close',()=>{observer.disconnect();dialog.remove();if(jobDialog===dialog)jobDialog=null},{once:true});
      dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
      dialog.querySelector('[data-apply]').onclick=()=>{
        try{
          const current=heroContext();if(project!==S.project.id||current.layoutStamp!==candidate.plan.layoutStamp||ctx.hero!==current.hero||candidate!==S.jobHeroPreview)throw Error('画布或预览已变化，请重新预览');
          if(candidate.plan.compositionStamp&&candidate.plan.compositionStamp!==compositionStamp())throw Error('标题、岗位或比例已变化，请重新生成预览');
          saveHistory();rememberJobHeroFrameView(current.hero);Object.assign(current.hero,patch,{jobHeroOnly:true,...(current.isShare?{locked:false}:{})});
          blocks=blocks.filter(b=>!b.jobHeroLayer&&(!current.isShare||(!b.shortPosterArt&&!b.shortPosterOverlay)));
          blocks.push(...layers);selectedId=layers.at(-1).id;
          renderCanvas();selectBlock(selectedId);saveTemplate();dialog.close();toast('已应用主图与可编辑文字，可撤销');
        }catch(error){dialog.querySelector('[role=status]').textContent=error.message}
      };
    }catch(error){reportHero('预览未打开：'+error.message)}
  };
  byId('jobHeroShowFrames').onclick=()=>{
    const hero=blocks.find(b=>(b.id==='hero'||b.id==='share-bg')&&b.jobHeroOnly);if(!hero)return;
    saveHistory();restoreJobHeroFrameView(hero);if(hero.id==='share-bg'){hero.locked=true;blocks=blocks.filter(b=>!b.jobHeroLayer)}selectedId=hero.id;renderCanvas();selectBlock(hero.id);saveTemplate();
  };
  const short=make('section','shortPoster',`<h3>整图直出</h3>
    <div class="short-section"><label>主素材图</label><div class="studio-actions"><button type="button" id="shortReference">上传图片</button><button type="button" id="shortUseReference">选择素材</button></div><img id="shortReferencePreview" alt="当前主素材图" hidden></div>
    <div class="short-section"><label>岗位与 JD（可手填或从官网导入）<textarea id="shortPosterJobs" rows="5" maxlength="2800" placeholder="客户端工程师&#10;关卡策划｜负责关卡节奏与玩法验证"></textarea></label><p class="hint">每行一个岗位；JD 选填，用「｜」隔开。</p><label>标题（选填）<input id="shortPosterTitle" maxlength="100" placeholder="例如：一起做好游戏"></label></div>
    <div class="short-section"><label>参考风格<select id="shortPosterStyle"><option value="source">跟随主图，自由设计</option><option value="collage">醒目字效 · 趣味拼贴</option><option value="comic">漫画招募 · 动感字效</option><option value="editorial">简约编辑 · 字体层次</option><option value="handdrawn">轻松手绘 · 纸感装饰</option><option value="neon">潮流图形 · 霓虹字效</option></select></label>
    <label>成品尺寸<select id="shortPosterSize"><option value="1024x1536">竖版 2:3 · 1024 × 1536</option><option value="1024x1024">方形 1:1 · 1024 × 1024</option><option value="1536x1024">横版 3:2 · 1536 × 1024</option></select></label>
    <label class="short-check"><input type="checkbox" id="shortQrReserve">给二维码留白（AI 不画码）</label><label id="shortQrPositionLabel" hidden>留白位置<select id="shortQrPosition"><option value="auto">根据图片自动选位</option><option value="right">手动指定 · 右下角</option><option value="left">手动指定 · 左下角</option></select></label></div>
    <details><summary>叠加素材 · Logo / 二维码</summary><label class="short-check"><input type="checkbox" id="shortShowLogo">显示 Logo</label><div class="studio-actions"><button type="button" data-short-upload="logo">上传 Logo</button><button type="button" data-short-pick="logo">选择 Logo</button></div><img id="shortLogoPreview" alt="已选 Logo" hidden>
    <label class="short-check"><input type="checkbox" id="shortShowQr">显示原始二维码</label><div class="studio-actions"><button type="button" data-short-upload="qr">上传二维码</button><button type="button" data-short-pick="qr">选择二维码</button></div><img id="shortQrPreview" alt="已选二维码" hidden></details>
    <div id="shortMaterialApply" hidden><p id="shortMaterialPending" class="hint" role="status"></p><button type="button" class="studio-primary" id="shortUpdateMaterials" hidden aria-describedby="shortMaterialPending">应用素材设置到当前海报</button></div>
    <button type="button" id="shortReview" hidden>查看已生成海报</button><button type="button" id="shortRestore" hidden>恢复原海报</button><button type="button" id="shortGenerate" hidden>生成</button><p id="shortStatus" role="status"></p>`);
  short.hidden=true;jobHero.after(short);
  const file=make('input');file.type='file';file.accept='image/png,image/jpeg,image/webp';file.hidden=true;short.append(file);
  S.setShortPosterReference=src=>{if(!jobHeroDataImage.test(src))throw Error('请选择 PNG、JPG 或 WebP 图片');S.shortPosterReferenceSrc=src;saveTemplate();S.syncShortPoster();byId('shortStatus').textContent='主素材图已选。';syncAction()};
  byId('shortReference').onclick=()=>file.click();
  file.onchange=()=>{const f=file.files?.[0],project=S.project.id;file.value='';if(!f)return;if(f.size>16*1024*1024){byId('shortStatus').textContent='参考图请小于 16 MB。';return}
    const reader=new FileReader();reader.onload=()=>{if(project!==S.project.id||kind!=='share')return;try{S.setShortPosterReference(reader.result)}catch(error){byId('shortStatus').textContent=error.message}};
    reader.onerror=()=>{byId('shortStatus').textContent='未能读取短图参考图。'};reader.readAsDataURL(f)};
  byId('shortUseReference').onclick=()=>{if(S.pickShortPosterReference)S.pickShortPosterReference();else byId('shortStatus').textContent='可直接上传短图参考图，或沿用已设置的主图。'};
  const shortReferenceSrc=()=>S.shortPosterReferenceSrc||assets.poster;
  const shortFields=()=>[byId('shortPosterTitle').value.trim(),byId('shortPosterJobs').value.trim()];
  const shortStamp=()=>JSON.stringify([...shortFields(),artStamp(shortReferenceSrc()),byId('shortPosterSize').value,byId('shortPosterStyle').value,byId('shortQrReserve').checked,byId('shortQrReserve').checked?byId('shortQrPosition').value:'']);
  const shortStyles={source:'从主素材的色彩、场景、角色气质出发，自主设计字体和视觉层级。',collage:'参考醒目标题字效、趣味拼贴、错落贴纸与游戏杂志的视觉语言。',comic:'参考漫画招募的动势、手绘强调线与活泼标题字效。',editorial:'参考简约编辑设计，用克制的装饰、字体对比和留白建立清楚层级。',handdrawn:'参考轻松手绘、温暖纸感与有趣的小装饰。',neon:'参考潮流图形与霓虹标题字效，注意文字可读性。'};
  const shortQrBox=(w,h,side=byId('shortQrPosition').value)=>({x:side==='left'?w*.05:w*.73,y:h-w*.27,w:w*.22,h:w*.22});
  // Local visual-density analysis, not an extra model request. The same
  // normalized boxes travel with the job and are used by preview/application.
  async function shortQuietBox(src,w,h,bw,bh,exclude=[]){
    const img=new Image();img.src=src;await img.decode();
    const n=80,c=make('canvas');c.width=n;c.height=Math.max(32,Math.round(n*h/w));const g=c.getContext('2d',{willReadFrequently:true});
    const scale=Math.max(c.width/img.naturalWidth,c.height/img.naturalHeight),dw=img.naturalWidth*scale,dh=img.naturalHeight*scale;
    g.drawImage(img,(c.width-dw)/2,(c.height-dh)/2,dw,dh);const p=g.getImageData(0,0,c.width,c.height).data;
    const light=(x,y)=>{const i=(y*c.width+x)*4;return (.2126*p[i]+.7152*p[i+1]+.0722*p[i+2])/255};
    const mx=w*.05,my=w*.05;let best=null;
    for(let iy=0;iy<=16;iy++)for(let ix=0;ix<=12;ix++){
      const b={x:mx+(w-2*mx-bw)*ix/12,y:my+(h-2*my-bh)*iy/16,w:bw,h:bh};
      if(exclude.some(q=>b.x<q.x+q.w+mx&&b.x+b.w>q.x-mx&&b.y<q.y+q.h+my&&b.y+b.h>q.y-my))continue;
      let count=0,sum=0,squares=0,edges=0;
      for(let y=Math.max(0,Math.floor(b.y/h*c.height));y<Math.min(c.height-1,Math.ceil((b.y+bh)/h*c.height));y++)for(let x=Math.max(0,Math.floor(b.x/w*c.width));x<Math.min(c.width-1,Math.ceil((b.x+bw)/w*c.width));x++){
        const v=light(x,y);count++;sum+=v;squares+=v*v;edges+=Math.abs(v-light(x+1,y))+Math.abs(v-light(x,y+1));
      }
      const score=count?edges/count*4+Math.max(0,squares/count-(sum/count)**2):Infinity;
      if(!best||score<best.score)best={...b,score};
    }
    if(!best)throw Error('没有足够的素材摆放区域，请调整比例');
    return {x:best.x/w,y:best.y/h,w:bw/w,h:bh/h};
  }
  S.findShortPosterQuietBox=shortQuietBox;
  const normalizedShortBox=(box,w,h)=>box&&['x','y','w','h'].every(k=>Number.isFinite(box[k]))&&box.x>=0&&box.y>=0&&box.w>0&&box.h>0&&box.x+box.w<=1.001&&box.y+box.h<=1.001?{x:box.x*w,y:box.y*h,w:box.w*w,h:box.h*h}:null;
  S.syncShortPoster=()=>{
    byId('shortQrPositionLabel').hidden=!byId('shortQrReserve').checked;
    for(const [id,src]of [['shortReferencePreview',shortReferenceSrc()],['shortLogoPreview',S.shortPosterMaterials?.logo],['shortQrPreview',S.shortPosterMaterials?.qr]]){const img=byId(id);img.hidden=!src;if(src&&img.getAttribute('src')!==src)img.src=src;if(!src)img.removeAttribute('src')}
    const active=kind==='share'&&blocks.some(b=>b.shortPosterArt),button=byId('shortUpdateMaterials');
    byId('shortMaterialApply').hidden=button.hidden=!active;
    const dirty=active&&['logo','qr'].some(role=>{const on=byId(role==='logo'?'shortShowLogo':'shortShowQr').checked,old=blocks.find(b=>b.shortPosterOverlay===role&&!b.hidden);return on?!old||old.assetSrc!==S.shortPosterMaterials?.[role]:!!old});
    const pending=byId('shortMaterialPending'),message=dirty?'素材设置有未应用的更改':'';if(pending.textContent!==message)pending.textContent=message;pending.hidden=!dirty;
    if(button.disabled!==!dirty)button.disabled=!dirty;
  };
  for(const id of ['shortPosterTitle','shortPosterJobs','shortPosterSize','shortPosterStyle','shortQrReserve','shortQrPosition','shortShowLogo','shortShowQr'])byId(id).addEventListener('input',()=>{saveTemplate();S.syncShortPoster();syncAction()});
  S.setShortPosterMaterial=(role,src)=>{if(!['logo','qr'].includes(role)||!jobHeroDataImage.test(src))throw Error('请选择有效图片');S.shortPosterMaterials={...S.shortPosterMaterials,[role]:src};byId(role==='logo'?'shortShowLogo':'shortShowQr').checked=true;saveTemplate();S.syncShortPoster()};
  for(const button of short.querySelectorAll('[data-short-upload]'))button.onclick=()=>{
    const role=button.dataset.shortUpload,project=S.project.id,input=make('input');input.type='file';input.accept='image/png,image/jpeg,image/webp';
    input.onchange=()=>{const f=input.files?.[0];if(!f)return;if(f.size>16*1024*1024){byId('shortStatus').textContent='图片请小于 16 MB。';return}const reader=new FileReader();reader.onload=()=>{if(S.project.id===project&&kind==='share')S.setShortPosterMaterial(role,reader.result)};reader.onerror=()=>{byId('shortStatus').textContent='图片读取失败。'};reader.readAsDataURL(f)};input.click();
  };
  for(const button of short.querySelectorAll('[data-short-pick]'))button.onclick=()=>{if(S.pickShortPosterMaterial)S.pickShortPosterMaterial(button.dataset.shortPick);else byId('shortStatus').textContent='请使用上传按钮选择素材。'};
  const shortOverlays=(art,list=blocks)=>{
    const result=[];
    for(const role of ['logo','qr']){
      const show=byId(role==='logo'?'shortShowLogo':'shortShowQr').checked,src=S.shortPosterMaterials?.[role],old=list.find(b=>b.shortPosterOverlay===role);
      if(old&&S.locked(old)){if(!show||!src||old.assetSrc!==src)throw Error('请先解锁'+(role==='logo'?' Logo':'二维码')+'再更新素材');result.push({...old});continue}
      if(!show)continue;if(!src)throw Error('请先选择'+(role==='logo'?' Logo':'原始二维码')+'素材，或取消显示');
      const box=normalizedShortBox(art.materialLayout?.[role],art.w,art.h)||(role==='qr'?shortQrBox(art.w,art.h,art.qrPosition):{x:art.w*.05,y:art.w*.05,w:art.w*.28,h:art.w*.12});
      result.push(old?{...old,assetSrc:src,hidden:false}:{id:'short-poster-'+role,type:role==='qr'?'qr':'logo',name:role==='qr'?'原始二维码':'Logo',shortPosterOverlay:role,...box,assetSrc:src,qrSeparated:role==='qr',hidden:false});
    }return result;
  };
  byId('shortUpdateMaterials').onclick=()=>{if(kind!=='share')return;const art=blocks.find(b=>b.shortPosterArt);if(!art)return;try{const overlays=new Map(shortOverlays(art).map(b=>[b.shortPosterOverlay,b]));const next=blocks.flatMap(b=>{if(!['logo','qr'].includes(b.shortPosterOverlay))return [b];const replacement=overlays.get(b.shortPosterOverlay);overlays.delete(b.shortPosterOverlay);return replacement?[replacement]:[]});saveHistory();blocks=next.concat([...overlays.values()]);renderCanvas();saveTemplate();byId('shortStatus').textContent='素材已更新，可在画布拖动、缩放或撤销。'}catch(error){byId('shortStatus').textContent=error.message}};
  S.acceptShortPosterPreview=async(src,plan)=>{
    if(!jobHeroDataImage.test(src)||plan?.shortPoster!==true||typeof plan.stamp!=='string')throw Error('短图预览资料不完整');
    const image=new Image();image.src=src;await image.decode();
    const w=image.naturalWidth,h=image.naturalHeight;
    let qr=plan.qrBox;
    if(!normalizedShortBox(qr,w,h)){if(plan.qrPosition==='auto')qr=await shortQuietBox(src,w,h,w*.22,w*.22);else{const b=shortQrBox(w,h,plan.qrPosition);qr={x:b.x/w,y:b.y/h,w:b.w/w,h:b.h/h}}}
    const q=normalizedShortBox(qr,w,h),materialLayout={qr,logo:await shortQuietBox(src,w,h,w*.28,w*.12,[q])};
    S.shortPosterPreview={src,plan,width:image.naturalWidth,height:image.naturalHeight,materialLayout};saveTemplate();syncAction();
  };
  byId('shortGenerate').onclick=async()=>{
    const button=byId('shortGenerate'),status=byId('shortStatus');
    if(button.disabled||kind!=='share')return;
    const project=S.project.id,stamp=shortStamp(),ref=shortReferenceSrc(),[title,copy]=shortFields();
    if(!ref||!copy){status.textContent=!ref?'请先上传或选一张参考图。':'请至少填写一个岗位。';return}
    const rows=copy.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
    if(rows.length>8){status.textContent='短图最多 8 个岗位；更多岗位请用招聘长图。';return}
    button.disabled=true;status.textContent='正在生成短图，完成后可打开预览。';syncAction();
    try{
      const {size,width,height}=RecruitImageSize.validate(byId('shortPosterSize').value),reserve=byId('shortQrReserve').checked,position=byId('shortQrPosition').value;
      const plan={version:2,shortPoster:true,stamp,size,qrReserve:reserve,qrPosition:position},image=await compressImageForRequest(ref,1024);
      if(reserve&&position==='auto')plan.qrBox=await shortQuietBox(ref,width,height,width*.22,width*.22);
      if(S.project.id!==project||kind!=='share'||shortStamp()!==stamp)throw Error('项目或文案已变化，未提交生图');
      const qr=normalizedShortBox(plan.qrBox,width,height)||shortQrBox(width,height,position),region={left:Math.round(qr.x/width*100)+'%',top:Math.round(qr.y/height*100)+'%',width:'22%',height:Math.round(qr.h/height*100)+'%'};
      const prompt=['以主素材图为原画，创作一张已经排好标题和岗位文字的游戏招聘海报。保留人物身份与场景特色；可以沿原图色彩、透视和动势重新构图、设计标题字效、岗位层级与局部装饰。文字和图像必须互相呼应，禁止把原图缩放到下半张、上半张简单堆字，不套任何固定版式。人物脸部不遮挡文字。','参考风格：'+shortStyles[byId('shortPosterStyle').value]+' 仅参考视觉语言，不照抄样图构图，不替换原场景。按真实文字数量与主素材场景安排排版。',`成品 ${width}×${height}，画面铺满四边，不画外边框、不加黑白边或棋盘格。正文清晰、四周留安全边，不裁断任何字。不画二维码、不画额外 Logo，不自创岗位、品牌或宣传语；Logo 后期独立叠加，不专门预留 Logo 区。`,reserve?'二维码留白约束：'+JSON.stringify(region)+'。保持背景自然连续、简洁低细节，不放文字、人物或装饰，不画空框或码。真实二维码由工作台后期叠加。':'本次不预留二维码区域，不画空框。','按下面原文逐字拼写。若某行用「｜」分隔，前半是岗位名，后半是其 JD，分层排版，不绘制分隔符。未填 JD 不补内容。',title?'标题：'+JSON.stringify(title):'不要自行补标题。','岗位及说明：'+JSON.stringify(rows)].join('\n');
      const result=await fetch('/api/ai-design',{method:'POST',headers:{'content-type':'application/json'},jobHeroPlan:plan,shortPosterReferenceSrc:ref,body:JSON.stringify({model:byId('imageModel').value,size,resolution:'standard',part:'background',image,prompt,transparent:false})});
      const data=await result.json();if(!result.ok||!data.b64)throw Error(data.error||'未返回图片');
      const src='data:image/png;base64,'+data.b64;
      await window.saveRecruitLibrary('background',src,'创意招聘海报',true,{generationReferenceSrc:ref});
      if(S.project.id===project){await S.acceptShortPosterPreview(src,plan);await window.flushRecruitDraft?.();status.textContent='短图已生成，可打开预览。请先核对图片中的文案。'}
    }catch(error){status.textContent='未完成：'+error.message+'。画布未修改。'}finally{button.disabled=false;syncAction()}
  };
  byId('shortReview').onclick=()=>{
    const candidate=S.shortPosterPreview,project=S.project.id;
    if(kind!=='share'||!candidate||!jobHeroDataImage.test(candidate.src))return;
    const scene=JSON.stringify(blocks);
    const dialog=S.openDialog('shortPosterDialog','海报预览','<p>请核对文案。图内文字不能单独改字；Logo 与二维码可在画布独立调整。</p><div class="short-composite-preview"><img class="short-poster-preview" alt="招聘海报预览"></div><div class="studio-actions"><button type="button" data-cancel>关闭</button><button type="button" class="studio-primary" data-apply>应用到创意招聘海报</button></div><p role="status"></p>');
    dialog.querySelector('img').src=candidate.src;dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
    const apply=dialog.querySelector('[data-apply]'),status=dialog.querySelector('[role=status]');
    apply.disabled=candidate.plan.stamp!==shortStamp();
    if(apply.disabled)status.textContent='文案、主素材、比例、风格或留白已变化，这张旧图只供查看。';
    const w=540,h=w*candidate.height/candidate.width,art={id:'short-poster-art',type:'hero',name:'招聘海报成品',shortPosterArt:true,x:0,y:0,w,h,assetSrc:candidate.src,bgScale:100,bgPosX:50,bgPosY:50,outputSize:candidate.plan.size,qrPosition:candidate.plan.qrPosition,materialLayout:candidate.materialLayout||{}};
    let overlays=[];
    try{if(candidate.plan.size){const expected=RecruitImageSize.validate(candidate.plan.size);if(Math.abs(candidate.width/candidate.height-expected.width/expected.height)>.002)throw Error('模型返回比例与所选尺寸不符，已保留原图，请勿直接应用以免裁字')}
      overlays=shortOverlays(art,[]);const stage=dialog.querySelector('.short-composite-preview');stage.style.aspectRatio=candidate.width+'/'+candidate.height;
      for(const b of overlays){const img=new Image();img.src=b.assetSrc;img.alt=b.name;img.className='short-preview-overlay'+(b.type==='qr'?' short-preview-qr':'');Object.assign(img.style,{left:b.x/w*100+'%',top:b.y/h*100+'%',width:b.w/w*100+'%',height:b.h/h*100+'%',...(b.type==='qr'?{padding:4/w*100+'%'}:{})});stage.append(img)}
    }catch(error){apply.disabled=true;status.textContent=error.message}
    apply.onclick=()=>{
      if(kind!=='share'||S.project.id!==project||candidate!==S.shortPosterPreview||candidate.plan.stamp!==shortStamp()||scene!==JSON.stringify(blocks)){status.textContent='画布、项目或文案已变化，请重新打开预览。';return}
      try{overlays=shortOverlays(art,[]);if(blocks.some(b=>(b.shortPosterArt||b.shortPosterOverlay)&&S.locked(b)))throw Error('请先解锁当前海报与叠加素材');saveHistory();
      const shareHero=blocks.find(b=>b.id==='share-bg'&&b.jobHeroOnly);if(shareHero){restoreJobHeroFrameView(shareHero);shareHero.locked=true}
      blocks=blocks.filter(b=>!b.shortPosterArt&&!b.shortPosterOverlay&&!b.jobHeroLayer);blocks.push(art,...overlays);renderCanvas();selectBlock(art.id);saveTemplate();dialog.close();}catch(error){status.textContent=error.message}
    };
  };
  byId('shortRestore').onclick=()=>{if(kind!=='share')return;if(blocks.some(b=>(b.shortPosterArt||b.shortPosterOverlay)&&S.locked(b))){byId('shortStatus').textContent='请先解锁海报与叠加素材';return}saveHistory();blocks=blocks.filter(b=>!b.shortPosterArt&&!b.shortPosterOverlay);renderCanvas();selectBlock(null);saveTemplate()};
  document.querySelector('.tab[data-kind="share"]')?.addEventListener('click',()=>{openLeft('ai');chooseAi('main','short')});
  // Local suggestions only. Tab still navigates when no visible completion
  // applies; leave IME, Shift+Tab, credential and URL fields untouched.
  const jobExamples=['客户端开发工程师','关卡策划','游戏运营','角色美术'];
  const hints=new Map([
    ['manualJobText',()=>[...jobs.map(j=>j.title),...jobExamples]],
    ['headerCustomTitle',()=>['和我们一起做游戏','加入我们','热招岗位']],
    ['headline',()=>['热招岗位','加入我们']],
    ['month',()=>Array.from({length:12},(_,i)=>(i+1)+'月')],
    ['blockName',()=>blocks.map(b=>b.name)],
    ['blockText',()=>blocks.map(b=>b.text)],
    ['aiPrompt',()=>['保留人物和原画风格，使用简洁留白突出招聘信息']],
    ['highlightPrompt',()=>['设计一个简洁醒目的星标']],
    ['categoryPrompt',()=>['极简下划线，仅一条细线']],
    ['qrframePrompt',()=>['简洁圆角外框，装饰仅放在边缘']],
    ['qrdecorPrompt',()=>['设计一枚与主图风格一致的小贴图']]
  ]);
  const hint=make('small','studioTabCompletion');hint.hidden=true;
  let completion=null;
  function refreshCompletion(field){
    completion=null;hint.hidden=true;
    if(!hints.has(field?.id)||field.readOnly||field.disabled||field.selectionStart!==field.selectionEnd||document.activeElement!==field)return;
    const end=field.selectionEnd,value=field.value;
    if(end==null||end<value.length&&value[end]!=='\n')return;
    const start=end===0?0:value.lastIndexOf('\n',end-1)+1,prefix=value.slice(start,end).trim();
    if(!prefix)return;
    const suggestion=hints.get(field.id)().find(text=>typeof text==='string'&&text.length>prefix.length&&text.toLowerCase().startsWith(prefix.toLowerCase())&&!text.includes('\n'));
    if(!suggestion||field.maxLength>=0&&value.length+suggestion.length-(end-start)>field.maxLength)return;
    completion={field,start,end,suggestion,value};hint.textContent='Tab 补全：'+suggestion;
    field.after(hint);hint.hidden=false;
  }
  for(const event of ['input','focusin','keyup','click','compositionend'])document.addEventListener(event,e=>{if(!e.isComposing)refreshCompletion(e.target)});
  document.addEventListener('focusout',()=>{completion=null;hint.hidden=true});
  document.addEventListener('keydown',e=>{
    const c=completion;
    if(e.defaultPrevented||e.key!=='Tab'||e.shiftKey||e.metaKey||e.altKey||e.ctrlKey||e.isComposing||e.keyCode===229||!c||hint.hidden||c.field!==e.target||c.value!==c.field.value||c.end!==c.field.selectionStart||c.end!==c.field.selectionEnd)return;
    e.preventDefault();c.field.setRangeText(c.suggestion,c.start,c.end,'end');
    c.field.dispatchEvent(new Event('input',{bubbles:true}));c.field.dispatchEvent(new Event('change',{bubbles:true}));
  });
  const dock=make('footer','shellAiDock','<div id="shellAiQuality"></div><button type="button" id="shellGenerate" class="studio-primary">生成预览</button><p id="shellAiActionHint" role="status">生成后先看结果，再选择放入画布。</p>');left.append(dock);
  const quality=byId('aiDefaultResolution')?.closest('label');if(quality)byId('shellAiQuality').append(quality);
  const canReuseJobHero=()=>!!S.jobHeroPreview&&(S.jobHeroPreview.plan?.compositionStamp===compositionStamp()||!S.jobHeroPreview.plan?.compositionStamp);
  byId('shellGenerate').onclick=()=>{const native=nativeGenerate();if(!native||native.disabled){S.notify('当前任务正在处理或暂不可用，请查看素材状态。');return}if(aiTarget==='job-hero'&&canReuseJobHero())jobReview.click();else if(['pair','background','frame'].includes(aiTarget)){const part=aiTarget==='pair'?'background':aiTarget==='background'?'background-only':'frame';Promise.resolve(window.generateRecruitVisualPreview(part)).catch(error=>S.report(byId('promptState'),error)).finally(syncAction)}else native.click();syncAction()};
  const cards=()=>[...document.querySelectorAll('.ai-parts-panel-v2 [data-v2-card]')];
  const shareApply=make('button','shellShareMaterialApply','在分享图背景中选择素材');shareApply.type='button';shareApply.className='studio-secondary';document.querySelector('[data-v2-card="background"]').append(shareApply);shareApply.hidden=true;
  shareApply.onclick=()=>{const bg=blocks.find(b=>b.type==='hero'&&!b.hidden);if(!bg){S.notify('请先添加分享图背景。');return}selectBlock(bg.id);openRight('component');if(S.locked(bg)){S.notify('背景已选中，请先点击“解锁”，再用右侧“替换已有素材”。');return}byId('componentReplaceLibrary').click()};
  function nativeGenerate(){return aiTarget==='short'?byId('shortGenerate'):aiTarget==='job-hero'?jobGenerate:aiTarget==='pair'?document.querySelector('[data-v2-all]'):aiTarget==='background'?byId('debugHeaderPrompt'):document.querySelector('[data-v2-generate="'+aiTarget+'"]')}
  function chooseAi(group,target){aiGroup=group;aiTarget=target;if(kind==='cover'){aiGroup='main';aiTarget='background'}else if(kind==='share'){aiGroup='main';aiTarget=target==='job-hero'?'job-hero':'short'}else if(aiTarget==='short'){aiGroup='main';aiTarget='pair'}
    document.body.dataset.shellAiCurrent=aiTarget;
    titleInputs.hidden=aiGroup!=='main'||aiTarget==='frame'||kind==='cover'||aiTarget==='short';syncTitleMode();
    jobHero.hidden=aiTarget!=='job-hero';if(!jobHero.hidden)S.syncJobHeroPreview();
    short.hidden=aiTarget!=='short';
    aiNav.hidden=false;aiChoices.hidden=true;
    const layoutLeft=nav.querySelector('[data-shell-left="layout"]');if(layoutLeft)layoutLeft.hidden=kind!=='long';
    const jobsLeft=nav.querySelector('[data-shell-left="jobs"]');if(jobsLeft)jobsLeft.hidden=kind!=='long';
    document.querySelector('.ai-reference').hidden=kind==='share'&&aiTarget==='short';byId('shellAiAdvanced').hidden=kind==='share'&&aiTarget==='short';
    if(byId('headerRatioHint'))byId('headerRatioHint').hidden=!jobHero.hidden;
    if(sizeLabel)sizeLabel.hidden=!['pair','background','job-hero'].includes(aiTarget);syncModelHint();
    for(const [key,el]of Object.entries(folds)){el.dataset.shellAiActive=String(key===aiGroup);if(key===aiGroup)el.open=true}
    for(const b of aiNav.children){const t=b.dataset.shellAiTarget;b.setAttribute('aria-pressed',String(t===aiTarget));b.hidden=kind==='cover'?t!=='background':kind==='share'?!['short','job-hero'].includes(t):['short','job-hero'].includes(t)}
    shareApply.hidden=kind!=='share2';
    byId('shellAiTargets').hidden=true;
    for(const card of cards()){const part=card.dataset.v2Card;card.dataset.shellTaskActive=String(aiTarget==='pair'?['background','frame'].includes(part):part===aiTarget)}
    byId('shellAiHint').textContent=aiTarget==='background'&&kind==='cover'?'主图直用或原图裁切：请选中封面图片。':aiTarget==='background'&&['share','share2'].includes(kind)?'生成后从素材库选择应用。':'';
    syncAction();
  }
  function syncAction(){const target=nativeGenerate(),button=byId('shellGenerate');if(!target||!button)return;
    byId('shortReview').hidden=!S.shortPosterPreview;byId('shortRestore').hidden=!blocks.some(b=>b.shortPosterArt);
    S.syncShortPoster();
    if(quality)quality.hidden=aiTarget==='short';
    byId('jobHeroShowFrames').hidden=!blocks.some(b=>(b.id==='hero'||b.id==='share-bg')&&b.jobHeroOnly);
    const busy=target.disabled||target.dataset.materialGenerating==='true';button.disabled=busy;
    const count=aiTarget==='pair'?2:aiTarget==='category'?Number(byId('headingCandidateCount')?.value||1):1;
    const reusable=aiTarget==='job-hero'&&canReuseJobHero();
    regenerate.hidden=!reusable||busy;
    const text=busy?'处理中，请稍候':reusable?'打开已有预览':'生成预览 · '+count+' 次';if(button.textContent!==text)button.textContent=text;
    const current=document.querySelector('[data-v2-card="'+(aiTarget==='pair'?'background':aiTarget)+'"] .studio-material-state');
    const message=aiTarget==='short'?byId('shortStatus').textContent:aiTarget==='job-hero'?jobStatus.textContent||(reusable?'已有成图，可以直接查看。':''):busy?'处理中…':current?.textContent&&current.textContent!=='尚未生成'?current.textContent:'';
    if(byId('shellAiActionHint').textContent!==message)byId('shellAiActionHint').textContent=message;
  }
  function openLeft(key){if(!leftPanes[key])return;if((key==='layout'||key==='jobs')&&kind!=='long')key='ai';leftMode=key;if(key==='layers'||key==='layout'){if(!['component','appearance'].includes(rightMode)){rightMode='component';originalTool('component')}}else originalStep(key);
    for(const [name,pane]of Object.entries(leftPanes))pane.hidden=name!==key;
    sync();if(innerWidth<=900)left.scrollIntoView({block:'start',behavior:'smooth'});
  }
  function openRight(key){if(key==='layers'){openLeft('layers');return}if(key==='layout'){if(kind==='long')openLeft('layout');return}rightMode=key;originalTool(key);for(const [name,pane]of Object.entries(leftPanes))pane.hidden=name!==leftMode;sync();if(innerWidth<=900)right.scrollIntoView({block:'start',behavior:'smooth'})}
  window.openRecruitStudioStep=key=>{openLeft(key)};window.openRecruitStudioTool=key=>{openRight(key)};
  const reveal=window.revealRecruitAiCard;window.revealRecruitAiCard=function(part){openLeft('ai');const group=['background','frame'].includes(part)?'main':['category','highlight'].includes(part)?'heading':'qr';if(part!=='title')chooseAi(group,part);const result=reveal?.(part);return result};
  function sync(){if(syncing)return;syncing=true;try{
    if(lastKind!==kind){lastKind=kind;if(kind!=='long'&&(leftMode==='layout'||leftMode==='jobs'))leftMode='ai';chooseAi('main',kind==='long'?'pair':kind==='share'?'short':'background')}
    // Native canvas pointer selection may switch the existing inspector directly.
    const active=['component','appearance'].find(key=>!byId('studio-tools-'+key).hidden);
    if(active)rightMode=active;else{rightMode='component';originalTool('component')}
    for(const [name,pane]of Object.entries(leftPanes))if(pane.hidden!==(name!==leftMode))pane.hidden=name!==leftMode;
    for(const b of nav.children)b.setAttribute('aria-pressed',String(b.dataset.shellLeft===leftMode));
    for(const b of rightNav.children)b.setAttribute('aria-pressed',String(b.dataset.shellRight===rightMode));
    const layoutHome=canvasHome.querySelector('[data-shell-home="layout"]');if(layoutHome)layoutHome.hidden=kind!=='long';
    const item=S.selected(),isIcon=!!window.getRecruitHighlightSelection?.();
    if(byId('shortBringFront'))byId('shortBringFront').hidden=kind!=='share'||!item?.shortPosterOverlay;
    const title=rightMode==='appearance'?'全局样式':!item?'画布设置':isIcon?'Highlight 重点图标':item.type==='category'?'岗位大类 · '+(item.text||item.name||''):item.qrRole==='frame'?'二维码外框':item.qrRole==='decor'?'二维码小贴图':item.name||({hero:'头图',brand:'招聘框',logo:'Logo',job:'岗位文字'}[item.type])||'选中项';
    const heading=right.querySelector('.studio-panel-heading h2');if(heading.textContent!==title)heading.textContent=title;canvasHome.hidden=!!item||rightMode!=='component';
    document.body.dataset.shellKind=kind;document.body.dataset.shellLeft=leftMode;dock.hidden=leftMode!=='ai';
    syncAction();
  }finally{syncing=false}}
  const select=selectBlock;selectBlock=function(...args){const result=select.apply(this,args);sync();return result};
  const topButton=make('button','shortBringFront','将选中素材置于顶层');topButton.type='button';topButton.hidden=true;byId('inspectorForm').prepend(topButton);
  topButton.onclick=()=>{const item=S.selected();if(kind!=='share'||!item?.shortPosterOverlay)return;if(S.locked(item)){byId('shortStatus').textContent='请先解锁这个素材';return}saveHistory();blocks=blocks.filter(b=>b.id!==item.id).concat(item);renderCanvas();selectBlock(item.id);saveTemplate()};
  const addMaterial=addAssetBlock;addAssetBlock=function(...args){const ids=new Set(blocks.map(b=>b.id)),active=kind==='share'&&blocks.some(b=>b.shortPosterArt&&!b.hidden);const result=addMaterial.apply(this,args);if(active){for(const b of blocks)if(!ids.has(b.id))b.shortPosterOverlay='extra';renderCanvas();saveTemplate()}return result};
  const canvasHeight=window.getRecruitCanvasHeight;window.getRecruitCanvasHeight=function(list=blocks){const art=list.find(b=>b.shortPosterArt&&!b.hidden);return art?art.h:canvasHeight(list)};
  const render=renderCanvas;renderCanvas=function(...args){const result=render.apply(this,args);const art=kind==='share'&&blocks.find(b=>b.shortPosterArt&&!b.hidden);const shareHero=kind==='share'&&!art&&blocks.find(b=>b.id==='share-bg'&&b.jobHeroOnly&&!b.hidden);if(art){byId('canvas').style.height=art.h+'px';const [w,h]=(art.outputSize||'1080x'+Math.round(art.h*2)).split('x');byId('canvasSize').textContent=w+' × '+h+' px';visibleRecruitBlocks().filter(b=>b.shortPosterOverlay).forEach((b,i)=>{const el=byId('canvas').querySelector('[data-id="'+CSS.escape(b.id)+'"]');if(el)el.style.zIndex=String(30+i)})}else if(shareHero){const h=jobHeroVisibleHeight(blocks);byId('canvas').style.height=h+'px';byId('canvasSize').textContent='1080 × '+Math.round(h*2)+' px'}topButton.hidden=kind!=='share'||!S.selected()?.shortPosterOverlay;sync();return result};
  const refresh=S.refreshSelection;S.refreshSelection=function(...args){const result=refresh.apply(this,args);sync();return result};
  const selectHighlight=window.selectRecruitHighlight;if(selectHighlight)window.selectRecruitHighlight=function(...args){const result=selectHighlight.apply(this,args);sync();return result};
  const schedule=()=>{if(frame)return;frame=requestAnimationFrame(()=>{frame=0;sync()})};
  document.querySelector('.canvas-panel')?.addEventListener('pointerdown',e=>{if(e.target.closest('#canvas .block'))for(const [name,pane]of Object.entries(leftPanes))pane.hidden=name!==leftMode});
  document.addEventListener('click',e=>{const step=e.target.closest('[data-studio-step]')?.dataset.studioStep;if(step)openLeft(step);const tool=e.target.closest('[data-studio-right]')?.dataset.studioRight;if(tool)openRight(tool);if(e.target.closest('.nav[data-go="jobs"]'))openLeft('jobs');if(e.target.closest('#openAiCategory')){openLeft('ai');chooseAi('heading','category')}const path=e.composedPath();if(path.includes(byId('canvas'))||path.includes(byId('layerList')))openRight('component');schedule()});
  document.addEventListener('change',schedule);
  new MutationObserver(schedule).observe(byId('studioSelection'),{childList:true,subtree:true,characterData:true});
  new MutationObserver(schedule).observe(aiCard,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['disabled','data-material-generating']});
  // Observe only the existing dialog state. All preview, signature checks and
  // confirm/cancel callbacks stay owned by their original implementations.
  const previewState=make('div','shellPreviewState','<span>预览中 · 当前画布尚未修改</span><button type="button">返回当前预览</button>');previewState.hidden=true;document.querySelector('.editor-shell').before(previewState);
  previewState.querySelector('button').onclick=()=>document.querySelector('dialog[open]')?.scrollIntoView({block:'start'});
  const dialogObserver=new MutationObserver(()=>{const d=document.querySelector('dialog[open]');const preview=!!d&&!!d.querySelector('.studio-preview-scroll,.studio-raster-preview,#headingPreviewSamples');previewState.hidden=!preview});
  document.querySelectorAll('dialog').forEach(d=>dialogObserver.observe(d,{attributes:true,attributeFilter:['open']}));
  const openDialog=S.openDialog;S.openDialog=function(...args){const d=openDialog.apply(this,args);dialogObserver.observe(d,{attributes:true,attributeFilter:['open']});schedule();return d};
  function showFeatures(){const rows=[['AI 创作','左侧三组任务；质量、模型、完整指令仍可编辑'],['岗位数据','左侧本期岗位；手动选表、来源校验、预览确认'],['图片与素材库','左侧素材库；保留上传、完整历史、下载与透明检查'],['画布 / 图层 / 小图标','中间点选；左侧图层也能选；右侧对应设置'],['岗位大类','右侧文字与外框；当前、本框、全部范围预览应用'],['分组 / 列数 / 间距','右侧整理排版；保留手动顺序、起点和锁组'],['背景 / 过渡 / 风格','右侧全局样式；原自然过渡与整套风格保留'],['公众号封面','顶部画布类型；选图片后右侧三方式与标题配饰提取'],['Logo / 二维码','画布点选或图层；替换、锁比例、旋转和独立尺寸'],['创意招聘海报','画布类型切换；导出仍不含系统参考文字'],['版本 / 项目备份','顶部草稿与版本；原命名快照和完整素材备份'],['PNG / JPG / 检查','顶部导出；原实际像素预览、检查、保存流程'],['撤销 / 重做 / 标尺','画布上方；原历史与对齐辅助'],['个人 AI 配置','线上保留本人配置入口；不改变凭证或记忆规则'],['直接编辑','左侧选择创作与素材，点击画布后在右侧调整']];
    const d=S.openDialog('shellFeatureMap','所有原功能，重新整理入口','<p>这次沿用原编辑器和处理逻辑，不以小样替换真实功能。</p><div id="shellFeatureRows"></div>');for(const [name,path]of rows){const row=make('article'),strong=make('strong'),p=make('p');strong.textContent=name;p.textContent=path;row.append(strong,p);d.querySelector('#shellFeatureRows').append(row)}}
  S.shell={openLeft,openRight,chooseAi,sync,get state(){return{left:leftMode,right:rightMode,aiGroup,aiTarget}},version:1};
  chooseAi('main',kind==='long'?'pair':kind==='share'?'short':'background');openLeft('ai');openRight('component');S.ready?.then(sync);
});

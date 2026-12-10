/* Heading-only design workflow. No hero, brand-frame or job writes. */
window.addEventListener('DOMContentLoaded',()=>{
  const S=RecruitStudio,copy=v=>JSON.parse(JSON.stringify(v)),panel=$('#studioHeadingEditor');
  const geometry=$('#blockW').closest('details'),geometrySummary=geometry?.querySelector('summary'),geometryHeading=geometrySummary?.innerHTML;
  const category=id=>blocks.find(b=>b.id===id&&b.type==='category'&&!b.hidden);
  const effective=b=>({...getRecruitPosterLook(),...b?.categoryLook});
  const fingerprint=src=>{let n=2166136261;for(let i=0;i<src.length;i++){n^=src.charCodeAt(i);n=Math.imul(n,16777619)}return 'heading-ref-'+(n>>>0).toString(16)+'-'+src.length};
  S.headingReference=()=>{const list=kind==='long'?blocks:templateStates.long||[];return list.find(b=>b.type==='hero'&&!b.hidden)?.assetSrc||aiVisual||assets.poster||''};
  let cachedReference=null,cachedKey='';
  S.headingReferenceKey=()=>{const src=S.headingReference();if(src!==cachedReference){cachedReference=src;cachedKey=fingerprint(src)}return cachedKey};

  // A reference is the design brief. These are adjustments, not fixed visual templates.
  const card=document.querySelector('[data-v2-card="category"]'),prompt=$('#categoryPrompt'),generate=card.querySelector('[data-v2-generate]');
  card.querySelector('.ai-part-title').textContent='AI 岗位大类 · 跟随主图风格';
  card.querySelector('.ai-part-desc').textContent='';
  card.querySelector('label[for="categoryPrompt"]').textContent='补充设计要求（可留空）';
  prompt.placeholder='例如：更克制一点、保留手绘质感、装饰少一些。不需要指定固定模板。';
  // Migrate only known factory prompts; retain anything the user actually wrote.
  const oldDefaults=['只参考当前海报的配色和线条，设计一条极简下划线。单条细线或轻微弧线即可，文字区域留空。不要人物、小道具、花边、贴纸、复杂边框、发光粒子或场景。','只参考当前海报的配色，画一条极简下划线，细线或轻微弧线即可。不要任何装饰、人物、小道具、场景或文字。真实透明背景。','只参考当前海报的配色，画左右两段极简细横线，中间完全留空供编辑器放文字。不要端点装饰、图标、人物或场景。真实透明背景。','只参考当前海报的配色，画一个极简细线圆角长方框。单层细线，内部完全留空。不要花边、图标、人物、光效或场景。真实透明背景。'];
  if(oldDefaults.includes(prompt.value.trim())){prompt.value='';prompt.dispatchEvent(new Event('input'))}
  for(const button of card.querySelectorAll('[data-category-prompt]'))button.closest('.ai-part-actions').hidden=true;
  const guide=document.createElement('section');guide.id='headingDesignGuide';
  guide.innerHTML='<div class="heading-reference"><img id="headingReferenceImage" alt="当前主图风格参考"><p id="headingReferenceHint" class="hint"></p></div><p class="hint">艺术字仅适用于对应名称；无字底形可复用。</p><div class="heading-intents"><button type="button" data-heading-intent="整体更克制，减少装饰，保留主图最有辨识度的视觉特征。">更克制</button><button type="button" data-heading-intent="突出主图原有的材质与笔触，增加细节层次，不额外套用其他画风。">更有质感</button><button type="button" data-heading-intent="从主图的造型语言中提炼一个有辨识度的标题轮廓，保持文字易读。">更有辨识度</button></div><label>本次生成候选数<select id="headingCandidateCount"><option value="1">1 个候选 · 1 次生图</option><option value="2">2 个候选 · 2 次生图</option><option value="3">3 个候选 · 3 次生图</option></select></label><p class="hint"></p>';
  card.querySelector('.category-design-controls').before(guide);
  $('#categoryStylePrompt').textContent='清空补充要求 · 由主图决定风格';
  $('#categoryStylePrompt').addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();prompt.value='';prompt.dispatchEvent(new Event('input'))},true);
  guide.addEventListener('click',e=>{const intent=e.target.closest('[data-heading-intent]')?.dataset.headingIntent;if(intent&&!prompt.value.includes(intent)){prompt.value=[prompt.value.trim(),intent].filter(Boolean).join('\n');prompt.dispatchEvent(new Event('input'))}});
  const candidates=document.createElement('section');candidates.id='headingCandidates';candidates.innerHTML='<button id="headingOpenLibrary" type="button">去素材库选择标题素材</button><p class="hint"></p><p id="headingCandidateStatus" class="studio-message" role="status"></p>';card.append(candidates);
  async function browseHeadings(button,message){button.disabled=true;try{if(!window.openRecruitLibrary)throw Error('素材库尚未加载，请稍后再试');await window.openRecruitLibrary('category')}catch(error){S.report(message,error)}finally{button.disabled=false}}
  $('#headingOpenLibrary').onclick=()=>browseHeadings($('#headingOpenLibrary'),$('#headingCandidateStatus'));
  let rows=[],batch=false,variant=null,batchSeed=null,staged=null,activeId='',activeSignature='',draft=null,previewing=false;
  const draftCache=new Map(),draftKey=id=>(S.project?.id||'current')+'|'+id;
  function rememberDraft(){if(activeId&&draft)draftCache.set(draftKey(activeId),{signature:activeSignature,values:copy(draft),staged:staged?copy(staged):null,scope:$('#headingScope').value})}
  S.headingCandidates=()=>copy(rows);
  S.addHeadingCandidate=function(item){if(!item.src)return;const same=rows.find(r=>r.src===item.src&&JSON.stringify(r.design)===JSON.stringify(item.design));if(same){Object.assign(same,item);rows=[same,...rows.filter(r=>r!==same)];return same}const row={id:item.id||crypto.randomUUID(),created:item.created||Date.now(),...item};rows=[row,...rows].slice(0,12);return row};
  S.headingDesignRequest=function({source=S.headingReference()}={}){
    if(kind!=='long')throw Error('请切换到招聘长图设计大类标题');if(!source)throw Error('请先选择主图作为标题设计参考');
    const isTitle=(batchSeed?.mode||$('#categoryDesignMode').value)==='title',cat=category(batchSeed?.target||$('#categoryDesignTarget').value)||(!batchSeed?category(selectedId)||blocks.find(b=>b.type==='category'&&!b.hidden):null);if(!cat)throw Error('请先导入岗位并选择大类标题');if(batchSeed&&isTitle&&cat.text!==batchSeed.text)throw Error('目标标题名称已变化，已停止生成，请重新确认标题');
    const design={mode:isTitle?'title':'background',...(isTitle?{text:cat.text,targetId:cat.id}:{}),instruction:batchSeed?.instruction??prompt.value.trim(),referenceKey:fingerprint(source),workflow:'main-driven-heading-v1',variant:variant?.index||1};
    const ratio=Math.max(1,Math.min(32,batchSeed?.ratio||cat.w/cat.h)).toFixed(1),brief='以输入的当前主图为唯一风格依据，只设计招聘海报的大类标题素材，不重画主图或招聘框。先理解参考图的笔触、材质、轮廓语言、光感、色彩关系和氛围，再将其转译为标题设计；不是只取色，也不要机械套用固定模板。可以从主图中提炼抽象纹理、边缘造型和克制的小装饰，不能复制人物、角色、Logo或整段场景。所有大类将共用这套视觉语法，装饰不能压住文字、侵入下方岗位或超出标题盒。';
    const content=isTitle?'本次生成完整艺术字标题。必须准确写出 '+JSON.stringify(cat.text)+'，不得增字漏字。根据主图的字体气质、材质和笔触设计字形，字本身是主体，不要留空框或其他标题。':'本次只生成一张无字标题底形。中间为可编辑文字留空，必须保证文字区域安静且有对比度；不要任何文字、字母或数字。不限定为下划线、边框或某种命名风格，由参考图决定轮廓与质感。';
    const variation=variant?.total>1?'这是同一主图的第 '+variant.index+'/'+variant.total+' 个候选。在保持同一套配色、笔触和材质的前提下，尝试不同的轮廓或细节密度，不要改变成另一种画风。':'';
    return {design,prompt:brief+content+' 只输出一个横向标题素材，宽高比约 '+ratio+':1，完整居中、四周少量留白。实际标题展示区域为 '+cat.w+' × '+cat.h+' 像素，必须在这个比例下设计主体，不能靠后期拉伸；不要生成厚重高牌匾再压成细条。中部留出清楚的文字承载区，装饰集中在边缘且不能挤占文字。'+variation+' 用户补充要求：'+(design.instruction||'根据主图自主设计，优先清晰、协调、有辨识度。')+' 输出真实 alpha 透明 PNG，不画棋盘格、渐变背景或透明示意底纹；不支持 alpha 时使用均匀纯白底。'};
  };
  window.getRecruitCategoryDesignRequest=S.headingDesignRequest;
  window.addEventListener('recruit-category-generated',e=>S.addHeadingCandidate(e.detail));
  async function generateBatch(){if(batch)return;batch=true;const controls=[prompt,$('#categoryDesignMode'),$('#categoryDesignTarget'),$('#headingCandidateCount'),$('#imageModel'),$('#imageSize')],disabled=controls.map(el=>el.disabled);for(const el of controls)el.disabled=true;const key=S.headingReferenceKey(),count=Number($('#headingCandidateCount').value);let completed=0;try{
    if(kind!=='long'||!S.headingReference())throw Error('请先在招聘长图中选择主图');
    if(![1,2,3].includes(count))throw Error('请选择 1–3 个候选');
    const initial=category($('#categoryDesignTarget').value)||category(selectedId)||blocks.find(b=>b.type==='category'&&!b.hidden);if(!initial)throw Error('请先导入岗位并选择大类标题');batchSeed={mode:$('#categoryDesignMode').value,target:initial.id,text:initial.text,instruction:prompt.value.trim(),ratio:initial.w/initial.h};
    for(let i=1;i<=count;i++){if(kind!=='long'||key!==S.headingReferenceKey())throw Error('主图或页面已变化，已停止后续生成；已完成的候选仍保留');variant={index:i,total:count};$('#headingCandidateStatus').textContent='正在生成 '+i+'/'+count+'，不会修改画布…';const ok=await window.generateRecruitCategoryCandidate();if(!ok)throw Error('本次生成或透明检查未完成，已停止后续调用；已有候选和原图仍保留');completed++}
    $('#headingCandidateStatus').textContent='已生成 '+completed+' 个，已存入素材库。点击“去素材库选择标题素材”继续。';
  }catch(error){S.report($('#headingCandidateStatus'),error)}finally{batch=false;variant=null;batchSeed=null;controls.forEach((el,i)=>el.disabled=disabled[i]);sync()}}
  S.generateHeadingCandidates=generateBatch;
  generate.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();generateBatch()},true);

  // One draft inspector: content, type, artwork and dimensions share one preview/apply.
  panel.querySelector('h3').textContent='岗位大类';
  const textLabel=document.createElement('label');textLabel.innerHTML='标题名称<input id="headingText" maxlength="100">';$('#headingScope').closest('label').after(textLabel);
  const parts=document.createElement('fieldset');parts.id='headingApplyParts';parts.innerHTML='<legend>本次要应用什么</legend><label><input id="headingApplyText" type="checkbox" checked>文字样式</label><label><input id="headingApplyShape" type="checkbox" checked>标题底形</label><label><input id="headingApplySize" type="checkbox" checked>标题尺寸</label>';$('#headingScope').closest('label').after(parts);
  const media=document.createElement('section');media.id='headingDraftMaterial';media.innerHTML='<img id="headingDraftImage" alt="草稿中的标题素材"><p id="headingDraftSource" class="hint"></p><button id="headingCreateAi" type="button">根据主图设计 AI 标题…</button><button id="headingBrowseAi" type="button">选择已有标题素材…</button>';$('#headingShape').closest('label').after(media);
  const footer=document.createElement('div');footer.id='headingEditorActions';$('#headingPreview').before(footer);footer.append($('#headingPreview'));const reset=document.createElement('button');reset.id='headingDiscard';reset.type='button';reset.textContent='放弃未应用的修改';footer.append(reset);
  $('#headingPreview').textContent='预览与应用';
  const scopeSelect=$('#headingScope'),scopeLabel=scopeSelect.closest('label'),scopeStore=document.createElement('div');scopeStore.id='headingScopeStore';scopeStore.hidden=true;panel.append(scopeStore);scopeStore.append(scopeLabel);
  const inline=document.createElement('div');inline.id='headingInlinePreview';inline.setAttribute('aria-label','当前标题草稿预览');$('#headingStatus').before(inline);
  media.prepend(inline);
  const rawMaterial=document.createElement('details');rawMaterial.id='headingRawMaterial';rawMaterial.innerHTML='<summary>查看原始 AI 底形</summary>';$('#headingDraftImage').before(rawMaterial);rawMaterial.append($('#headingDraftImage'));
  const fitLabel=document.createElement('label');fitLabel.textContent='AI 底形显示方式';const fitSelect=document.createElement('select');fitSelect.id='headingFit';fitSelect.innerHTML='<option value="contain">保持比例 · 完整显示（推荐）</option><option value="fill">拉伸填满 · 可能变形</option>';fitLabel.append(fitSelect);media.append(fitLabel);
  const ratioButton=document.createElement('button');ratioButton.type='button';ratioButton.id='headingUseImageRatio';ratioButton.textContent='按素材原比例调整标题高度（先预览）';fitLabel.append(ratioButton);
  const aspectLabel=document.createElement('label');aspectLabel.className='studio-inline';aspectLabel.innerHTML='<input id="headingAspectLock" type="checkbox">锁定外框比例';$('#headingWidth').closest('.two').before(aspectLabel);
  for(const id of ['headingWidth','headingHeight'])$('#'+id).step='0.001';
  // Common text controls stay visible. Optional geometry and apply toggles keep
  // their original IDs/listeners behind named sections, rather than explanations.
  for(const p of panel.querySelectorAll(':scope>p.hint'))if(!p.id)p.remove();
  const position=document.createElement('details');position.id='headingTextPosition';position.innerHTML='<summary>文字偏移</summary>';$('#headingTextX').closest('.two').before(position);position.append($('#headingTextX').closest('.two'));
  const appearance=document.createElement('details');appearance.id='headingAppearance';appearance.innerHTML='<summary>外框与尺寸</summary>';$('#headingShape').closest('label').before(appearance);
  const inlineHost=$('#headingInlinePreview');media.before(inlineHost);
  for(const node of [$('#headingShape').closest('label'),media,$('#headingAspectLock').closest('label'),$('#headingWidth').closest('.two')])appearance.append(node);
  const applyOptions=document.createElement('details');applyOptions.id='headingApplyOptions';applyOptions.innerHTML='<summary>应用内容</summary>';footer.before(applyOptions);applyOptions.append(parts);
  $('#headingCreateAi').addEventListener('click',()=>{appearance.open=true});$('#headingBrowseAi').addEventListener('click',()=>{appearance.open=true});
  const textAdvanced=$('#headingCustom').closest('details');if(textAdvanced)textAdvanced.querySelector('summary').textContent='更多文字与线条设置';
  $('#headingFont').addEventListener('change',()=>{if($('#headingFont').value==='custom'&&textAdvanced)textAdvanced.open=true});
  ratioButton.onclick=async()=>{const src=$('#headingDraftImage').getAttribute('src'),id=selectedId;if(!src)return;ratioButton.disabled=true;try{const img=new Image();img.src=src;await img.decode();if(selectedId!==id||$('#headingDraftImage').getAttribute('src')!==src)throw Error('当前标题或素材已变化，请重新操作');const height=Math.round((+$('#headingWidth').value)*img.naturalHeight/img.naturalWidth);if(height<24||height>1200)throw Error('原比例高度超出可用范围，请手动调整标题尺寸');$('#headingHeight').value=height;fitSelect.value='contain';draft=read();rememberDraft();decorateDraft();$('#headingStatus').textContent='已按原比例调整草稿高度；岗位位置不变，请预览确认是否留有足够间距。'}catch(error){S.report($('#headingStatus'),error)}finally{ratioButton.disabled=false}};
  const formIds=['headingFont','headingCustom','headingEffect','headingSize','headingWeight','headingColor','headingAlign','headingShape','headingWidth','headingHeight','headingShapeColor','headingLine','headingText','headingApplyText','headingApplyShape','headingApplySize','headingFit','headingTextX','headingTextY','headingAspectLock'];
  const read=()=>Object.fromEntries(formIds.map(id=>[id,$('#'+id).type==='checkbox'?$('#'+id).checked:$('#'+id).value]));
  function write(values){for(const [id,v]of Object.entries(values||{})){const el=$('#'+id);if(el.type==='checkbox')el.checked=!!v;else el.value=v}}
  const hex=(v,fallback)=>{const ctx=document.createElement('canvas').getContext('2d');ctx.fillStyle=fallback;if(v&&CSS.supports('color',v))ctx.fillStyle=v;return /^#[\da-f]{6}$/i.test(ctx.fillStyle)?ctx.fillStyle:fallback};
  const previewSurface=()=>getRecruitPosterLook().bodyColor||getComputedStyle($('#canvas')).getPropertyValue('--poster-bg').trim()||getComputedStyle($('#canvas')).backgroundColor;
  function fromBlock(b){const look=effective(b),node=$('#canvas').querySelector('[data-id="'+CSS.escape(b.id)+'"]'),ink=node?getComputedStyle(node.querySelector('.category-title,.category-label')||node).color:'';return {headingTextX:b.categoryTextX||0,headingTextY:b.categoryTextY||0,headingFit:look.categoryFit||'contain',headingFont:b.categoryFont||b.textFont||'system',headingCustom:b.textFontCustom||'',headingEffect:b.textEffect||'plain',headingSize:b.fontSize||16,headingWeight:String(b.fontWeight||700),headingColor:hex(b.color||ink,'#202b35'),headingAlign:b.align||'center',headingShape:look.categoryStyle||'plain',headingWidth:b.w,headingHeight:b.h,headingShapeColor:hex(look.categoryColor,'#6aaaba'),headingLine:look.categoryLineWidth||2,headingText:b.text,headingApplyText:look.categoryMode!=='title'||look.categoryArtText!==b.text,headingApplyShape:look.categoryMode!=='title'||look.categoryArtText!==b.text,headingApplySize:true}}
  function settings(){const v=read();return {aspectLocked:v.headingAspectLock,fit:v.headingFit,font:v.headingFont,custom:v.headingCustom,effect:v.headingEffect,size:+v.headingSize,weight:v.headingWeight,color:v.headingColor,align:v.headingAlign,shape:v.headingShape,width:+v.headingWidth,height:+v.headingHeight,shapeColor:v.headingShapeColor,line:+v.headingLine,text:v.headingText,textX:+v.headingTextX,textY:+v.headingTextY,parts:{text:v.headingApplyText,shape:v.headingApplyShape,size:v.headingApplySize},...(v.headingShape==='ai'&&staged?{skin:staged.src,artDesign:staged.design}:v.headingShape==='ai'&&effective(category(selectedId)).categoryMode==='title'&&effective(category(selectedId)).categoryArtText===category(selectedId).text?{artDesign:{mode:'title',text:category(selectedId).text,targetId:selectedId}}:{} )}}
  S.readHeadingSettings=settings;
  function decorateDraft(){const b=category(selectedId);if(!b)return;const look=effective(b),ai=$('#headingShape').value==='ai',src=ai?(staged?.src||look.categorySkin):'',art=ai&&(staged?.design?.mode==='title'||!staged&&look.categoryMode==='title'&&look.categoryArtText===b.text);rawMaterial.hidden=!src;$('#headingDraftImage').hidden=!src;if(src)$('#headingDraftImage').src=src;else $('#headingDraftImage').removeAttribute('src');
    if(!S.locked(b)){const scope={current:'当前标题',frame:'本招聘框所有标题',all:'上下框所有大类标题'}[$('#headingScope').value]||'当前标题',group=$('#layoutDrag').value==='group';$('#studioScopeText').textContent=$('#studioQuickScope').textContent='应用到：'+scope+(group?'；整组移动标题与岗位。':'');$('#studioEditScope').hidden=$('#headingScope').value==='current'&&!group}
    $('#headingDraftSource').textContent=!ai?'':staged?'素材已选，待应用。'+(staged.design?.referenceKey&&staged.design.referenceKey!==S.headingReferenceKey()?'这张素材参考的是其他主图，请先检查整体效果。':''):src?'':'请选择或生成标题素材。';if(!$('#headingApplyShape').checked)$('#headingDraftSource').textContent+=' 尚未勾选“标题底形”，此项不会应用。';
    const frozen=S.locked(b)||art;for(const id of ['headingText','headingFont','headingSize','headingEffect','headingCustom','headingWeight','headingColor','headingAlign','headingTextX','headingTextY'])$('#'+id).disabled=frozen;$('#headingCustom').closest('label').hidden=$('#headingFont').value!=='custom';
    if(art){$('#headingDraftSource').textContent+=' 完整艺术字中的字不能直接编辑；选择内置底形或新的无字底形可恢复文字编辑。'}
    const title=copy(b);Object.assign(title,{text:$('#headingText').value,fontSize:+$('#headingSize').value||16,align:$('#headingAlign').value,fontWeight:$('#headingWeight').value,color:$('#headingColor').value,categoryTextX:+$('#headingTextX').value,categoryTextY:+$('#headingTextY').value});title.categoryLook={...look,categoryStyle:$('#headingShape').value,categorySkin:src,categoryColor:$('#headingShapeColor').value,categoryLineWidth:+$('#headingLine').value,categoryMode:art?'title':'background',categoryArtText:art?b.text:''};
    fitLabel.hidden=!ai;title.categoryLook.categoryFit=fitSelect.value;
    // Render in poster coordinates, then scale the whole title uniformly.
    const width=+$('#headingWidth').value||b.w,height=+$('#headingHeight').value||b.h,scale=Math.min(1,Math.max(1,inline.clientWidth-18)/width);
    const stage=document.createElement('div');Object.assign(stage.style,{width:width+'px',height:height+'px',transform:'scale('+scale+')',transformOrigin:'top left',position:'relative'});stage.innerHTML=renderRecruitCategory(title);inline.replaceChildren(stage);inline.style.height=height*scale+26+'px';inline.style.fontFamily=getRecruitTextFontFamily({...title,categoryFont:$('#headingFont').value,textFontCustom:$('#headingCustom').value})||'inherit';inline.style.backgroundColor=previewSurface();
  }
  function sync(){const b=category(selectedId),show=kind==='long'&&!!b&&!window.getRecruitHighlightSelection?.();if(previewing)return;
    const reference=S.headingReference();$('#headingReferenceImage').hidden=!reference;if(!reference)$('#headingReferenceImage').removeAttribute('src');else if($('#headingReferenceImage').getAttribute('src')!==reference)$('#headingReferenceImage').src=reference;$('#headingReferenceHint').textContent=reference?'':'请先选择主图，再设计标题。';
    generate.textContent=batch?'正在逐个生成候选…':'生成标题候选 · '+$('#headingCandidateCount').value+' 次生图';generate.disabled=batch;
    if(geometrySummary)geometrySummary.innerHTML=show?'位置微调 · 立即生效':geometryHeading;$('#blockW').closest('.two').hidden=show;
    if(!show){rememberDraft();activeId='';activeSignature='';draft=null;staged=null;return}
    $('#blockText').closest('label').hidden=true;$('#categoryArtNotice').hidden=true;$('#componentMediaPreview').hidden=true;const signature=JSON.stringify(b);
    if(activeId!==b.id||activeSignature!==signature){rememberDraft();const saved=draftCache.get(draftKey(b.id)),restore=saved?.signature===signature;activeId=b.id;activeSignature=signature;staged=restore?saved.staged:null;draft=restore?saved.values:fromBlock(b);$('#headingScope').value=restore?saved.scope:'current';$('#headingStatus').textContent=restore?'已恢复未应用的修改。':''}
    if(draft.headingAspectLock===undefined)draft.headingAspectLock=b.categoryAspectLocked===true;
    write(draft);$('#headingAspectLock').disabled=S.locked(b);decorateDraft();
  }
  $('#headingAspectLock').addEventListener('change',()=>{const b=category(selectedId);if(!b||S.locked(b))return sync();const enabled=$('#headingAspectLock').checked;if(b.categoryAspectLocked===enabled)return;saveHistory();b.categoryAspectLocked=enabled;draft=read();activeSignature=JSON.stringify(b);rememberDraft();renderCanvas();saveTemplate()});
  panel.addEventListener('input',event=>{if(!category(selectedId))return;
    if(['headingWidth','headingHeight'].includes(event.target.id)){
      if($('#headingAspectLock').checked){const ratio=Number(draft?.headingWidth)/Number(draft?.headingHeight),width=event.target.id==='headingWidth',value=Number(event.target.value),linked=width?value/ratio:value*ratio;
        if(!Number.isFinite(ratio)||ratio<=0||!Number.isFinite(value)||value<24||value>(width?2000:1200)||linked<24||linked>(width?1200:2000)){S.report($('#headingStatus'),Error('等比例后的外框宽高超出可用范围'));return}
        $('#'+(width?'headingHeight':'headingWidth')).value=Math.round(linked*1000)/1000;
      }else if($('#headingShape').value==='ai')fitSelect.value='fill';
    }
    draft=read();rememberDraft();$('#headingStatus').textContent='有未应用的修改。';decorateDraft()});
  panel.addEventListener('change',()=>{if(category(selectedId)){draft=read();rememberDraft();decorateDraft()}});
  $('#headingShape').addEventListener('change',()=>{draft=read();decorateDraft()});
  reset.onclick=()=>{draftCache.delete(draftKey(activeId));draft=null;staged=null;activeSignature='';sync()};
  $('#headingCreateAi').onclick=()=>{openRecruitStudioStep('ai');window.revealRecruitAiCard?.('category');prompt.focus({preventScroll:true})};
  $('#headingBrowseAi').textContent='去素材库选择标题素材';
  $('#headingBrowseAi').onclick=()=>browseHeadings($('#headingBrowseAi'),$('#headingStatus'));
  S.stageHeadingMaterial=async function(src,design){if(kind!=='long')throw Error('请切换到招聘长图应用大类标题');
    let target=design?.mode==='title'?(category(design.targetId)||blocks.find(b=>b.type==='category'&&!b.hidden&&b.text===design.text)):category(selectedId)||blocks.find(b=>b.type==='category'&&!b.hidden&&!S.locked(b));
    if(!target)throw Error('没有可编辑的大类标题，请先导入岗位');if(S.locked(target))throw Error('目标大类已锁定，请先解锁');if(design?.mode==='title'&&target.text!==design.text)throw Error('艺术字名称与当前标题不符，不能应用');
    selectBlock(target.id);openRecruitStudioTool('component');staged={src,design:copy(design||{mode:'background'})};$('#headingShape').value='ai';fitSelect.value='contain';$('#headingApplyShape').checked=true;$('#headingApplyText').checked=design?.mode!=='title';if(design?.mode==='title')$('#headingScope').value='current';draft=read();decorateDraft();$('#headingStatus').textContent='候选已载入草稿，可预览并选择应用范围。';panel.scrollIntoView({block:'start',behavior:'smooth'});return {deferred:true};
  };
  function titleSamples(plan,clone,host){host.replaceChildren();for(const b of plan.blocks.filter(b=>plan.ids.includes(b.id))){const source=clone.querySelector('[data-id="'+CSS.escape(b.id)+'"]');if(!source)continue;const sample=document.createElement('article'),caption=document.createElement('p'),stage=document.createElement('div'),node=source.cloneNode(true);const css=getComputedStyle(source);for(const key of ['background','border','padding','boxShadow','borderRadius','color','fontFamily','fontWeight','fontSize','lineHeight'])node.style[key]=css[key];caption.className='hint';caption.textContent=(plan.blocks.find(f=>f.id===b.layoutFrame)?.name||'大类标题')+' · '+b.text;sample.append(caption,stage);host.append(sample);const scale=Math.min(1,Math.max(.1,(host.clientWidth-16)/b.w));Object.assign(stage.style,{position:'relative',height:b.h*scale+'px',overflow:'hidden',width:b.w*scale+'px',backgroundColor:previewSurface()});Object.assign(node.style,{left:'0',top:'0',position:'absolute',transform:'scale('+scale+')',transformOrigin:'top left'});stage.append(node)}}
  $('#headingPreview').onclick=()=>{try{
    if($('#studioHeadingPreview')?.open)return;
    const b=category(selectedId);if(!b)throw Error('请先选择岗位大类');
    const frameOption=scopeSelect.querySelector('option[value="frame"]');frameOption.disabled=!blocks.some(item=>item.type==='brand'&&item.id===b.layoutFrame);if(frameOption.disabled&&scopeSelect.value==='frame')scopeSelect.value='current';
    draft=read();const s=settings(),source=JSON.stringify(blocks),view=kind,project=S.project?.id,id=b.id,settingsKey=JSON.stringify(s);
    // Validate first, but allow an unchanged sample to open and target other headings.
    S.planHeadings(id,s,'current');scopeStore.append(scopeLabel);
    const d=S.openDialog('studioHeadingPreview','岗位大类 · 预览与应用','<div id="headingPreviewScope"></div><p id="headingPreviewReceipt" role="status"></p><div class="studio-actions"><button id="headingPreviewOnly" type="button" aria-pressed="true">只看标题</button><button id="headingPreviewWhole" type="button" aria-pressed="false">看海报整体</button></div><div id="headingPreviewSamples"></div><div class="studio-preview-scroll" hidden></div><p class="studio-message" role="status"></p><div class="studio-actions"><button id="headingCancel" type="button">返回编辑</button><button id="headingConfirm" type="button" class="studio-primary">确认应用</button></div>');
    $('#headingPreviewScope').append(scopeLabel);let plan=null,clone=null,plannedScope='';
    const unchanged=()=>{if(kind!==view||S.project?.id!==project||selectedId!==id||JSON.stringify(blocks)!==source)throw Error('画布已变化，请返回编辑并重新预览');if(JSON.stringify(settings())!==settingsKey)throw Error('设置已变化，请返回编辑并重新预览')};
    function paint(){
      plan=null;$('#headingConfirm').disabled=true;
      try{
        unchanged();if(scopeSelect.value==='frame'&&frameOption.disabled)throw Error('当前岗位大类尚未关联招聘框，请选择当前或全部范围');const next=S.planHeadings(id,s,scopeSelect.value);
        // Reuse the sample geometry, never move other groups while sharing a style.
        for(const item of next.blocks)if(item.type==='category'){const old=blocks.find(b=>b.id===item.id);item.x=old.x;item.y=old.y}
        next.ids=next.blocks.filter((b,i)=>JSON.stringify(b)!==JSON.stringify(blocks[i])).map(b=>b.id);
        const sampleIds=next.blocks.filter(item=>item.type==='category'&&!item.hidden&&!S.locked(item)&&(scopeSelect.value==='all'||scopeSelect.value==='frame'&&item.layoutFrame===b.layoutFrame||item.id===id)).map(item=>item.id);
        const area=d.querySelector('.studio-preview-scroll'),whole=$('#headingPreviewWhole').getAttribute('aria-pressed')==='true';let clipped=[];
        previewing=true;try{area.hidden=false;clone=S.previewBlocks(next.blocks,area);clipped=sampleIds.filter(key=>{const node=clone.querySelector('[data-id="'+CSS.escape(key)+'"] .category-title');return node&&node.scrollWidth>node.clientWidth+1})}finally{previewing=false;write(draft);decorateDraft();area.hidden=!whole}
        titleSamples({...next,ids:sampleIds},clone,$('#headingPreviewSamples'));$('#headingPreviewSamples').hidden=whole;
        const range={current:'当前岗位大类',frame:'本招聘框',all:'上下两个招聘框'}[scopeSelect.value];
        $('#headingPreviewReceipt').textContent=range+' · '+sampleIds.length+' 个岗位大类'+(next.skipped?'，跳过 '+next.skipped+' 个锁定标题':'');
        d.querySelector('.studio-message').textContent=clipped.length?'部分名称较长，请检查预览；不会自动缩小字号。':!next.ids.length?'当前样板没有变化，可切换范围应用到其他岗位大类。':'';
        plan=next;plannedScope=scopeSelect.value;$('#headingConfirm').disabled=!next.ids.length;$('#headingConfirm').textContent='确认应用到'+range;rememberDraft();
      }catch(error){$('#headingPreviewReceipt').textContent='';$('#headingPreviewSamples').replaceChildren();d.querySelector('.studio-preview-scroll').replaceChildren();S.report(d.querySelector('.studio-message'),error)}
    }
    scopeSelect.onchange=paint;
    d.addEventListener('close',()=>{if(scopeLabel.closest('dialog')===d){scopeStore.append(scopeLabel);scopeSelect.onchange=null}});
    $('#headingPreviewOnly').onclick=()=>{$('#headingPreviewSamples').hidden=false;d.querySelector('.studio-preview-scroll').hidden=true;$('#headingPreviewOnly').setAttribute('aria-pressed','true');$('#headingPreviewWhole').setAttribute('aria-pressed','false')};
    $('#headingPreviewWhole').onclick=()=>{if(!clone||!plan)return;$('#headingPreviewSamples').hidden=true;const area=d.querySelector('.studio-preview-scroll');area.hidden=false;const scale=clone.getBoundingClientRect().width/$('#canvas').offsetWidth;area.scrollTop=Math.max(0,Math.min(...plan.blocks.filter(b=>b.id===id).map(b=>b.y))*scale-24);$('#headingPreviewOnly').setAttribute('aria-pressed','false');$('#headingPreviewWhole').setAttribute('aria-pressed','true')};
    $('#headingCancel').onclick=()=>d.close();$('#headingConfirm').onclick=()=>{try{unchanged();if(!plan||!plan.ids.length||plannedScope!==scopeSelect.value)throw Error('范围已变化，请重新预览');saveHistory();blocks=plan.blocks;activeSignature='';renderCanvas();selectBlock(id);saveTemplate();d.close();S.notify('岗位大类样式已应用，可撤销')}catch(error){$('#headingConfirm').disabled=true;S.report(d.querySelector('.studio-message'),error)}};
    paint();
  }catch(error){S.report($('#headingStatus'),error)}};
  const priorRender=renderCanvas;renderCanvas=function(){const result=priorRender();sync();return result};const priorSelect=selectBlock;selectBlock=function(id){const result=priorSelect(id);sync();return result};
  new ResizeObserver(()=>{if(category(selectedId)&&!panel.hidden)decorateDraft()}).observe(inline.parentElement);
  async function loadCandidates(){const items=(await S.readLibrary()).filter(i=>i.kind==='category').sort((a,b)=>b.created-a.created);for(const item of items.slice(0,12).reverse())S.addHeadingCandidate({id:item.id,src:item.src,design:item.categoryDesign,report:item.matting,created:item.created})}
  $('#headingCandidateCount').onchange=sync;
  $('#categoryDesignMode').addEventListener('change',()=>{if(oldDefaults.includes(prompt.value.trim())){prompt.value='';prompt.dispatchEvent(new Event('input'))}sync()});
  S.ready.then(loadCandidates).catch(error=>S.report($('#headingCandidateStatus'),error));
  const oldLoad=window.loadRecruitCategoryDesign;window.loadRecruitCategoryDesign=function(design){oldLoad(design);sync()};
  // All top-level AI folds use one arrow column and one text/status column.
  const optional=document.querySelector('.studio-optional');if(optional&&!optional.id)optional.id='optionalVisualFold';
  if(optional)optional.insertBefore(card,optional.querySelector('[data-v2-card]'));
  if(optional){const summary=optional.querySelector(':scope>summary');if(!summary.querySelector('.heading-fold-title')){const title=document.createElement('span');title.className='heading-fold-title';title.textContent='标题与重点图标';const state=document.createElement('small');state.textContent='岗位大类与 Highlight · 不改主图上的标题';summary.replaceChildren(title,state)}}
  sync();
});

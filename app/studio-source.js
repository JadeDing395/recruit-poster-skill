/* Source selection is local viewing state until a reviewed import is applied. */
window.addEventListener('DOMContentLoaded',()=>{
  const S=RecruitStudio,urlInput=$('#baseUrl'),catalogButton=$('#loadBase');
  catalogButton.textContent='列出数据表';$('#refreshBase').textContent='重新列出 / 选择数据表';
  const panel=document.createElement('section');panel.id='baseSourcePicker';
  panel.innerHTML='<label>1. 选择数据表<select id="baseTable" disabled><option value="">请先列出数据表</option></select></label><label>2. 读取范围<select id="baseView" disabled><option value="">整张表（不沿用链接中的视图）</option></select></label><p id="baseFieldMapping" class="hint"></p><label id="baseOfficialRule" class="studio-inline" hidden><input id="baseAllowMissingOfficial" type="checkbox">此表没有官网标记，我确认将整张表作为官网岗位数据</label><button type="button" id="baseReadRecords" class="studio-primary" disabled>3. 校验并预览岗位变化</button><p id="baseSourceMessage" class="hint" role="status">不会自动选择链接中的表；确认预览后才更新画布。</p>';
  catalogButton.closest('.field').after(panel);
  const manual=document.createElement('details');manual.id='manualJobs';manual.innerHTML='<summary>手动填写岗位</summary><label>每行一个岗位<textarea id="manualJobText" rows="4" maxlength="12000" placeholder="客户端开发工程师&#10;关卡策划"></textarea></label><button type="button" id="manualJobPreview">预览添加</button><p class="hint" id="manualJobMessage" role="status"></p>';
  panel.after(manual);
  $('#manualJobPreview').before(Object.assign(document.createElement('label'),{innerHTML:'岗位摆放<select id="manualJobPlacement"><option value="frame">放进招聘框</option><option value="hero">融入主图</option></select>'}));
  const designButton=Object.assign(document.createElement('button'),{type:'button',id:'manualJobDesign',textContent:'去 AI 创作',hidden:true});
  $('#manualJobPreview').after(designButton);
  const jdPanel=Object.assign(document.createElement('div'),{id:'manualJobDescriptions',hidden:true});
  designButton.before(jdPanel);
  const jdInput=$('#manualJobText');
  let descriptions=new Map();
  S.manualJobTitles=()=>[...new Set(jdInput.value.split(/\r?\n/).map(line=>line.trim()).filter(Boolean))];
  S.manualJobDescriptions=()=>S.manualJobTitles().flatMap(title=>descriptions.has(title)?[[title,descriptions.get(title)]]:[]);
  S.restoreManualJobDescriptions=value=>{
    descriptions=new Map(Array.isArray(value)?value.filter(row=>Array.isArray(row)&&typeof row[0]==='string'&&typeof row[1]==='string').slice(0,100).map(([title,jd])=>[title,jd.slice(0,300)]):[]);
    renderDescriptions();
  };
  function renderDescriptions(){
    if(!window.recruitContentLayout)return;
    const open=new Set([...jdPanel.querySelectorAll('details[open]')].map(el=>el.dataset.title));
    jdPanel.replaceChildren();
    for(const [i,title] of S.manualJobTitles().slice(0,100).entries()){
      const item=document.createElement('details'),summary=document.createElement('summary'),label=document.createElement('label'),input=document.createElement('textarea');
      item.dataset.title=title;item.open=open.has(title);
      const caption=()=>summary.textContent=(input.value.trim()?'编辑 JD · ':'添加 JD · ')+title;
      input.rows=3;input.maxLength=300;input.value=descriptions.get(title)||'';input.id='manualJobJd-'+i;
      label.append('简短 JD（选填）',input);caption();item.append(summary,label);jdPanel.append(item);
      input.oninput=()=>{if(input.value.trim())descriptions.set(title,input.value);else descriptions.delete(title);caption();S.syncJobHeroPreview?.();saveTemplate()};
    }
  }
  jdInput.addEventListener('input',renderDescriptions);
  jdInput.addEventListener('change',()=>{
    const current=new Set(S.manualJobTitles());
    for(const title of descriptions.keys())if(!current.has(title))descriptions.delete(title);
    renderDescriptions();
  });
  $('#manualJobPlacement').addEventListener('change',()=>S.syncManualJobPlacement());
  S.syncManualJobPlacement=()=>{const hero=$('#manualJobPlacement').value==='hero';$('#manualJobPreview').hidden=hero;designButton.hidden=!hero;jdPanel.hidden=!hero||!window.recruitContentLayout};
  designButton.onclick=()=>{if(kind!=='long')return toast('请先切换到招聘长图');S.shell.openLeft('ai');S.shell.chooseAi('main','job-hero')};
  $('#manualJobPreview').onclick=async()=>{
    const message=$('#manualJobMessage');message.textContent='';
    try{
      if(kind!=='long')throw Error('请切换到招聘长图后添加岗位');
      const titles=[...new Set($('#manualJobText').value.split(/\r?\n/).map(line=>line.trim()).filter(Boolean))],brand='主品牌',category='其他岗位';
      if(!titles.length)throw Error('请填写至少一个岗位名称');
      if(titles.length>100||titles.some(title=>title.length>100))throw Error('每次最多填写 100 个岗位，每个名称最多 100 字');
      const added=titles.filter(title=>!jobs.some(job=>recruitBrandKey(job.brand)===brand&&job.category===category&&job.title===title)).map(title=>({brand,category,title,official:true,urgent:false}));
      if(!added.length)throw Error('这些岗位已在当前列表中');
      const input=$('#manualJobText').value,applied=await S.reviewJobImport([...jobs,...added],{manual:true});
      if(applied&&$('#manualJobText').value===input){$('#manualJobText').value='';$('#manualJobText').dispatchEvent(new Event('change',{bubbles:true}));message.textContent='已添加 '+added.length+' 个岗位，可撤销。'}
    }catch(error){message.textContent=error.message}
  };
  const table=$('#baseTable'),view=$('#baseView'),allow=$('#baseAllowMissingOfficial'),read=$('#baseReadRecords'),message=$('#baseSourceMessage');
  let schema=null,epoch=0,busy=false,pending=null,resuming=null,cache={},updatedAt=null,restoringPicker=false;
  const copy=v=>JSON.parse(JSON.stringify(v));
  const preview=document.createElement('button');preview.type='button';preview.id='baseResumePreview';preview.textContent='查看已读取的岗位预览';preview.hidden=true;read.after(preview);
  const selection=()=>JSON.stringify([S.project.id,urlInput.value.trim(),table.value,view.value,allow.checked,$('#officialOnly').checked]);
  S.captureSourcePicker=()=>({version:1,projectId:S.project.id,url:urlInput.value.trim(),selectedTable:table.value,selectedView:view.value,allowMissingOfficial:allow.checked,officialOnly:$('#officialOnly').checked,cache:copy(cache),pending:pending?copy(pending):null,updatedAt});
  async function persist(){if(restoringPicker||S.restoringSourcePicker)return;updatedAt=new Date().toISOString();const state=S.captureSourcePicker();S.sourcePickerState=state;if(typeof saveTemplate==='function')saveTemplate();if(S.persistSourcePicker)await S.persistSourcePicker(state)}
  function persistSoon(){persist().catch(error=>{message.textContent='选表状态未保存：'+error.message+'；请先保留本页，勿重复读取。'})}
  function updatePreview(){preview.hidden=!cache.import||cache.importSelection!==selection();preview.disabled=busy;if(!preview.hidden)preview.textContent='查看已读取的 '+cache.import.jobs.length+' 条岗位预览'}
  const signature=()=>JSON.stringify([urlInput.value.trim(),table.value,view.value,allow.checked,$('#officialOnly').checked,epoch]);
  const syncLink=()=>{const link=$('#jobSourceLink');if(!link||!schema)return;try{const target=new URL(urlInput.value.trim());target.searchParams.set('table',table.value);target.searchParams.delete('view');if(view.value)target.searchParams.set('view',view.value);link.href=target.href;link.textContent='打开所选数据表：'+schema.table.name+' ↗'}catch{link.removeAttribute('href')}};
  const api=async input=>{
    const projectId=S.project.id,scope=selection(),resumeOnly=!!resuming&&JSON.stringify(resuming.input)===JSON.stringify(input),id=resumeOnly?resuming.id:crypto.randomUUID();resuming=null;
    pending={id,input:copy(input),projectId};await persist();
    try{const response=await fetch('/api/base-data',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...input,requestId:id,resumeOnly})}),data=await response.json();
      if(!response.ok||data.error)throw Error(data.error||'读取失败，请重试');
      if(projectId!==S.project.id||input.url!==urlInput.value.trim()||scope!==selection())throw Error('读取期间所选来源或筛选条件变化，请重新读取');
      if(input.action==='import'&&schema?.connectionKey&&data.connectionKey!==schema.connectionKey)throw Error('本地数据账号已变化，请重新列出并选择数据表');
      if(input.action==='import')validatePreview(data);
      cache[input.action]=input.action==='schema'?copy({baseToken:data.baseToken,baseName:data.baseName,table:data.table,mapping:data.mapping,views:data.views,tables:data.tables,readAt:data.readAt,connectionKey:data.connectionKey,connectionLabel:data.connectionLabel}):copy(data);if(input.action==='import')cache.importSelection=scope;cache.readAt=data.readAt||data.source?.readAt||new Date().toISOString();return data;
    }finally{if(pending?.id===id)pending=null}
  };
  const ready=()=>{read.disabled=busy||!schema||(!schema.mapping.official&&!allow.checked);updatePreview()};
  function validatePreview(data){const r=data?.source;if(!schema||!r?.validated||!r.complete||r.baseToken!==schema.baseToken||r.tableId!==table.value||r.viewId!==(view.value||'')||r.url!==urlInput.value.trim()||!Array.isArray(data.jobs)||!Array.isArray(data.issues))throw Error('返回的岗位与所选来源不一致');const incoming=parseBaseData(data);if(r.count!==incoming.length||r.excludedCount!==data.issues.length||r.totalRows!==incoming.length+data.issues.length||!incoming.length)throw Error('返回的岗位与所选来源不一致');return incoming}
  const resetSchema=()=>{schema=null;allow.checked=false;$('#baseOfficialRule').hidden=true;$('#baseFieldMapping').textContent='';view.replaceChildren(new Option('整张表（不沿用链接中的视图）',''));view.disabled=true;ready()};
  function invalidate(){epoch++;cache={};pending=null;busy=false;resetSchema();table.replaceChildren(new Option('请重新列出数据表',''));table.disabled=true;message.textContent='链接已变化，请重新列出数据表；当前画布未修改。';persistSoon()}
  urlInput.addEventListener('input',invalidate);
  catalogButton.addEventListener('click',async()=>{
    const url=urlInput.value.trim();if(!url){message.textContent='请先粘贴多维表格链接。';return}
    const requestEpoch=++epoch;resetSchema();table.replaceChildren(new Option('读取表目录中…',''));table.disabled=true;catalogButton.disabled=true;message.textContent='只读取表目录，尚未读取或更新岗位…';
    try{const data=await api({url,action:'catalog'});if(epoch!==requestEpoch||urlInput.value.trim()!==url)return;
      if(!Array.isArray(data.tables)||!data.tables.length)throw Error('未读取到数据表，请检查链接和权限');
      table.replaceChildren(new Option('请选择数据表（不自动选择）',''),...data.tables.map(t=>new Option(t.name+' · '+t.id,t.id)));table.disabled=false;message.textContent='找到 '+data.tables.length+' 张表'+(data.connectionLabel?' · 本地数据：'+data.connectionLabel:'')+'。请手动选择本期数据表，旧表也会列出，不会按名称猜测最新月份。';
    }catch(error){if(epoch===requestEpoch){table.replaceChildren(new Option('读取失败，请重试',''));message.textContent='表目录读取失败：'+error.message+'。当前画布未修改。'}}
    finally{catalogButton.disabled=false;S.refreshSource();persistSoon()}
  });
  table.addEventListener('change',async()=>{
    const selected=table.value,url=urlInput.value.trim(),requestEpoch=++epoch;resetSchema();if(!selected){message.textContent='请选择数据表。';return}
    message.textContent='正在校验所选表的字段和视图…';
    try{const data=await api({url,action:'schema',tableId:selected});if(epoch!==requestEpoch||table.value!==selected)return;
      if(data.table?.id!==selected||!data.mapping||!Array.isArray(data.views))throw Error('表身份校验失败');schema=data;
      for(const v of data.views)view.add(new Option(v.name,v.id));view.disabled=false;
      $('#baseFieldMapping').textContent='字段对应：'+Object.entries(data.mapping).map(([k,v])=>({brand:'品牌',category:'大类',title:'岗位名称',official:'官网标记',urgent:'重点岗位'}[k]||k)+' → '+(v||'无此字段')).join('；');
      $('#baseOfficialRule').hidden=!!data.mapping.official;message.textContent='已选：'+data.table.name+'。默认读取整张表；可另选视图。'+(!data.mapping.official?'请先确认无官网标记时的处理规则。':'可读取岗位并查看变化。');syncLink();ready();
    }catch(error){if(epoch===requestEpoch){resetSchema();message.textContent='来源校验失败：'+error.message+'。请重新选择数据表。'}}
    finally{persistSoon()}
  });
  view.addEventListener('change',()=>{epoch++;syncLink();updatePreview();message.textContent='读取范围已改变，请重新读取并预览。';persistSoon()});
  allow.addEventListener('change',()=>{epoch++;ready();persistSoon()});$('#officialOnly').addEventListener('change',()=>{updatePreview();persistSoon()});
  read.addEventListener('click',async()=>{
    if(!schema||busy)return;const stamp=signature(),selected=table.value,selectedView=view.value,url=urlInput.value.trim(),baseToken=schema.baseToken;
    busy=true;ready();message.textContent='正在校验来源、字段和全部分页，尚未修改画布…';
    try{const data=await api({url,action:'import',tableId:selected,viewId:selectedView,allowMissingOfficial:allow.checked});
      if(signature()!==stamp)throw Error('读取期间所选来源或筛选条件变化，请重新读取');
      const receipt=data.source;
      if(!receipt?.validated||!receipt.complete||receipt.baseToken!==baseToken||receipt.tableId!==selected||receipt.viewId!==selectedView||receipt.url!==url||receipt.count!==data.jobs?.length)throw Error('返回的岗位与所选来源不一致');
      const incoming=parseBaseData(data);if(!incoming.length)throw Error('所选范围没有岗位，请检查数据表或视图；不会清空现有画布');
      if(!Array.isArray(data.issues)||receipt.excludedCount!==data.issues.length||receipt.totalRows!==incoming.length+data.issues.length)throw Error('完整读取数量与异常记录数量不一致');
      const applied=await S.reviewJobImport(incoming,{url,sourceReceipt:receipt,issues:data.issues,selectionGuard:()=>signature()===stamp});
      if(applied){delete cache.import;delete cache.importSelection}
      message.textContent=applied?'已确认更新：'+receipt.tableName+' · '+receipt.count+' 条。可撤销。':'已取消更新，原岗位和排版保持不变。';
    }catch(error){message.textContent='岗位未更新：'+error.message+'。原岗位和排版保持不变。'}
    finally{busy=false;ready();S.refreshSource();S.refreshFlow();persistSoon()}
  });
  preview.onclick=async()=>{
    if(!cache.import||cache.importSelection!==selection()||busy)return;
    const data=copy(cache.import),stamp=signature();
    try{const incoming=validatePreview(data),applied=await S.reviewJobImport(incoming,{url:urlInput.value.trim(),sourceReceipt:data.source,issues:data.issues,selectionGuard:()=>signature()===stamp});if(applied){delete cache.import;delete cache.importSelection}ready();await persist()}catch(error){message.textContent='预览未应用：'+error.message+'；原岗位和排版保持不变。'}
  };
  S.restoreSourcePicker=function(state){
    if(!state||state.version!==1||state.projectId!==S.project.id||state.url!==urlInput.value.trim())return false;
    if(!state.cache||typeof state.cache!=='object'||JSON.stringify(state).length>4*1024*1024)return false;
    restoringPicker=true;try{
      epoch++;busy=false;cache=copy(state.cache);pending=state.pending?.projectId===S.project.id&&state.pending?.input?.url===state.url?copy(state.pending):null;updatedAt=state.updatedAt||null;
      const rows=cache.catalog?.tables;table.replaceChildren(new Option('请选择数据表（不自动选择）',''));table.disabled=!Array.isArray(rows)||!rows.length;
      if(Array.isArray(rows))for(const row of rows)if(typeof row.id==='string'&&typeof row.name==='string')table.add(new Option(row.name+' · '+row.id,row.id));
      table.value=Array.from(table.options).some(o=>o.value===state.selectedTable)?state.selectedTable:'';resetSchema();
      if(table.value&&cache.schema?.table?.id===table.value&&cache.schema.mapping&&Array.isArray(cache.schema.views)){
        schema=copy(cache.schema);for(const v of schema.views)view.add(new Option(v.name,v.id));view.disabled=false;view.value=Array.from(view.options).some(o=>o.value===state.selectedView)?state.selectedView:'';
        allow.checked=state.allowMissingOfficial===true;$('#baseOfficialRule').hidden=!!schema.mapping.official;
        $('#baseFieldMapping').textContent='字段对应：'+Object.entries(schema.mapping).map(([k,v])=>({brand:'品牌',category:'大类',title:'岗位名称',official:'官网标记',urgent:'重点岗位'}[k]||k)+' → '+(v||'无此字段')).join('；');syncLink();
      }
      if(typeof state.officialOnly==='boolean')$('#officialOnly').checked=state.officialOnly;
      if(cache.import)try{validatePreview(cache.import)}catch{delete cache.import;delete cache.importSelection}
      message.textContent=pending?'已恢复上次读取请求，正在取回原结果…':cache.readAt?'已恢复上次读取：'+new Date(cache.readAt).toLocaleString('zh-CN')+'；需要最新数据时请主动刷新。':state.message||'已恢复选表状态。';
      ready();S.sourcePickerState=S.captureSourcePicker();return true;
    }finally{restoringPicker=false}
  };
  S.resumePendingSource=function(){
    if(!pending||!S.resumeSourceRequests)return false;const previous=copy(pending);pending=null;resuming=previous;
    if(previous.input.action==='catalog')catalogButton.click();
    else if(previous.input.action==='schema'&&table.value===previous.input.tableId)table.dispatchEvent(new Event('change'));
    else if(previous.input.action==='import'&&schema&&table.value===previous.input.tableId&&(view.value||'')===(previous.input.viewId||'')){busy=false;ready();read.click()}
    else{resuming=null;message.textContent='上次读取范围已变化，已有结果保留，请确认来源后主动读取。'}return true;
  };
  Promise.resolve(S.ready).then(()=>{if(S.sourcePickerState)S.restoreSourcePicker(S.sourcePickerState)});
  // Restored projects retain their real applied source, never a preselected table.
  S.resetSourcePicker=invalidate;
});

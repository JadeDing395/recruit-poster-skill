/* Shared text-only contract and local plugin JD editor. No credentials or media. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{root.RecruitJdKeywords=api;root.addEventListener('DOMContentLoaded',()=>api.mount(root.RecruitStudio))}})(globalThis,function(){
  const stamp=input=>JSON.stringify([input.title,input.source]);
  function validateInput(value){
    if(!value||typeof value.projectId!=='string'||!/^[a-zA-Z0-9_-]{1,90}$/.test(value.projectId)||typeof value.entryKey!=='string'||!value.entryKey||value.entryKey.length>240||typeof value.title!=='string'||!value.title.trim()||value.title.length>100||/[\r\n]/.test(value.title)||typeof value.source!=='string'||value.source.length>12000)throw Error('岗位或 JD 输入无效，岗位最多 100 字，JD 最多 12000 字');
    return {projectId:value.projectId,entryKey:value.entryKey,title:value.title.trim(),source:value.source,mode:value.source.trim()?'extract':'suggest'};
  }
  function validateResult(input,keywords,{manual=false}={}){
    input=validateInput(input);
    if(!Array.isArray(keywords)||keywords.length<1||keywords.length>4||keywords.some(v=>typeof v!=='string'||!v.trim()||[...v.trim()].length>24||/[\r\n\u0000-\u001f｜|]/.test(v)))throw Error('关键词应为 1–4 条短语，每条最多 24 字，不含换行或分隔符');
    const clean=keywords.map(v=>v.trim());if(new Set(clean).size!==clean.length)throw Error('关键词重复，请精简后重试');
    const source=(input.title+' '+input.source).replace(/\s/g,'').toLowerCase();
    for(const word of manual?[]:clean){
      const facts=word.match(/\d+(?:\.\d+)?\s*(?:年以上|年及以上|年|岁|[kKwW万千%])|本科|硕士|博士|大专|985|211/g)||[];
      if(facts.some(fact=>!source.includes(fact.replace(/\s/g,'').toLowerCase())))throw Error('关键词包含原文没有的年限、学历或数字条件，请去掉新增条件');
      if(input.mode==='suggest'&&/薪资|年薪|月薪|待遇|工资/.test(word))throw Error('仅有岗位名时不能编造薪资待遇');
    }
    return clean;
  }
  function rows(text,knownTitles=[]){const seen=new Map();return String(text||'').split(/\r?\n/).map((raw,index)=>{const original=[...knownTitles].sort((a,b)=>b.length-a.length).find(t=>raw===t||raw.startsWith(t+'｜')||raw.startsWith(t+'|')),i=original?(raw===original?-1:original.length):raw.search(/[｜|]/),title=original||(i<0?raw:raw.slice(0,i)).trim();if(!title)return null;const occurrence=seen.get(title)||0;seen.set(title,occurrence+1);return {key:JSON.stringify([title,occurrence]),title,index,raw,jd:i<0?'':raw.slice(i+1).trim(),occurrence}}).filter(Boolean)}
  function mount(S){
    const field=document.querySelector('#shortPosterJobs');if(!S||!field)return;
    let drafts={},dialog=null,selectedKey='',baseLine='',reading=null;
    const copy=value=>JSON.parse(JSON.stringify(value));
    const capture=S.draftExtras,restore=S.restoreDraftExtras;
    S.draftExtras=()=>({...capture(),shortJdDrafts:copy(drafts)});
    S.restoreDraftExtras=function(extra){restore.call(this,extra);drafts={};for(const [key,row]of Object.entries(extra?.shortJdDrafts||{}).slice(0,64)){if(key.length<=240&&row&&typeof row.source==='string'&&row.source.length<=12000&&typeof row.candidate==='string'&&row.candidate.length<=300)drafts[key]=copy(row)}if(dialog?.open)dialog.close()};
    const entryButton=document.createElement('button');entryButton.id='shortJdEntry';entryButton.type='button';entryButton.textContent='JD 与关键词';field.closest('label').after(entryButton);
    const save=()=>{saveTemplate();entryButton.dispatchEvent(new Event('input',{bubbles:true}))};
    const parse=text=>rows(text,Object.values(drafts).map(x=>x.origin?.title).filter(Boolean));
    // Bring verified public JD into the existing editor, never into poster copy.
    S.inspectOfficialJobSelection=function(selected,{replace=false}={}){
      const current=parse(field.value),known=new Set(current.map(x=>drafts[x.key]?.origin?.id).filter(Boolean));
      const added=selected.filter(x=>!known.has(x.id));
      return {added,existing:current.length,duplicates:selected.length-added.length,remaining:Math.max(0,8-current.length),overflow:(replace?selected.length:current.length+added.length)>8};
    };
    S.replaceOfficialJobDrafts=function(selected){
      if(selected.length>8)throw Error('创意招聘海报最多 8 个岗位，原文案未修改');
      const previous=new Map(parse(field.value).map(entry=>[drafts[entry.key]?.origin?.id,drafts[entry.key]]));
      const entries=rows(selected.map(row=>row.title).join('\n'),selected.map(row=>row.title)),next={};
      if(entries.length!==selected.length)throw Error('岗位名称无效，原文案未修改');
      for(const [index,entry]of entries.entries()){
        const row=selected[index],old=previous.get(row.id),source=old?.source??row.source;
        if(!row.title||/[\r\n]/.test(row.title)||typeof source!=='string'||!source.trim()||source.length>12000)throw Error('岗位名称或完整 JD 不符合编辑器要求，未替换');
        next[entry.key]=old?copy(old):{source,candidate:'',candidateStamp:'',result:null,requestId:null,state:'idle',origin:{kind:'xd-official',id:row.id,title:row.title,url:row.url,readAt:row.readAt}};
      }
      drafts=next;field.value=selected.map(row=>row.title).join('\n');field.dispatchEvent(new Event('input',{bubbles:true}));save();return selected.length;
    };
    S.appendOfficialJobDrafts=function(selected){
      const {added,existing:currentCount,overflow,remaining}=S.inspectOfficialJobSelection(selected);
      if(overflow)throw Error('创意招聘海报最多 8 个岗位：已有 '+currentCount+' 个，本次新增 '+added.length+' 个，最多还能加入 '+remaining+' 个；现有岗位保留，请减少勾选');
      if(added.some(x=>!x.title||/[\r\n]/.test(x.title)||typeof x.source!=='string'||!x.source.trim()||x.source.length>12000))throw Error('岗位名称或完整 JD 不符合编辑器要求，未带入');
      if(!added.length)return 0;
      const next=(field.value.trimEnd()?field.value.trimEnd()+'\n':'')+added.map(x=>x.title).join('\n'),entries=rows(next,[...Object.values(drafts).map(x=>x.origin?.title).filter(Boolean),...added.map(x=>x.title)]).slice(currentCount);
      for(const [i,entry]of entries.entries())drafts[entry.key]={source:added[i].source,candidate:'',candidateStamp:'',result:null,requestId:null,state:'idle',origin:{kind:'xd-official',id:added[i].id,title:added[i].title,url:added[i].url,readAt:added[i].readAt}};
      field.value=next;field.dispatchEvent(new Event('input',{bubbles:true}));save();return added.length;
    };
    S.showOfficialJobJd=function(id){
      const entry=parse(field.value).find(entry=>drafts[entry.key]?.origin?.id===id);if(!entry)throw Error('该官网岗位已不在当前文案中，请重新选择');
      entryButton.click();const select=dialog?.querySelector('[data-jd-job]');if(select){select.value=entry.key;select.dispatchEvent(new Event('change'))}
    };
    const getEntry=key=>parse(field.value).find(row=>row.key===key);
    const inputFor=(entry,row)=>({projectId:S.project.id,entryKey:entry.key,title:entry.title,source:row.source});
    function record(entry){if(!drafts[entry.key])drafts[entry.key]={source:entry.jd,candidate:'',candidateStamp:'',result:null,requestId:null,state:'idle'};return drafts[entry.key]}
    function render(){
      if(!dialog?.open)return;const entry=getEntry(selectedKey),row=drafts[selectedKey];if(!entry||!row)return;
      const pending=['pending','unknown'].includes(row.state),source=dialog.querySelector('[data-jd-source]'),candidate=dialog.querySelector('[data-jd-candidate]');
      if(source.value!==row.source)source.value=row.source;if(candidate.value!==row.candidate)candidate.value=row.candidate;
      const generate=dialog.querySelector('[data-jd-generate]');generate.disabled=pending;generate.textContent=row.source.trim()?'AI 提炼关键词':'AI 生成关键词建议';
      dialog.querySelector('[data-jd-sync]').hidden=!row.requestId&&!pending;dialog.querySelector('[data-jd-load]').hidden=!row.result||row.result.join('\n')===row.candidate;
      let message=row.message||'';if(row.state==='pending')message='关键词处理中，可先关闭；回来会同步原任务，不重复生成。';else if(row.state==='unknown')message=message||'任务状态待确认，请同步原任务，不要重复提交。';
      if(row.state==='done'&&!message)message=row.source.trim()?'已按原文提炼，请核对后采用。':'仅按岗位名生成的建议，请核对真实要求后采用。';
      if(!pending&&row.candidate.trim()&&row.candidateStamp!==stamp(inputFor(entry,row)))message='JD 已修改，旧结果不能直接采用；请重新提炼或手动调整关键词。';
      dialog.querySelector('[data-jd-status]').textContent=message;
      dialog.querySelector('[data-jd-adopt]').disabled=!row.candidate.trim()||row.candidateStamp!==stamp(inputFor(entry,row));
    }
    async function sync(){
      if(!dialog?.open)return;if(reading){await reading;return sync()}const entry=getEntry(selectedKey),row=drafts[selectedKey];if(!entry||!row||!S.readJdKeywords)return;
      const project=S.project.id,records=drafts,id=row.requestId;let release;reading=new Promise(resolve=>release=resolve);
      try{
        const job=await S.readJdKeywords(id,inputFor(entry,row));
        if(project!==S.project.id||drafts!==records||drafts[entry.key]!==row||row.requestId!==id)return;
        if(!job.found){if(id){row.state='failed';row.message='未创建关键词任务，可点击 AI 按钮重新提交。';row.requestId=null}}
        else {
        if(job.id&&job.id!==row.requestId){row.requestId=job.id;row.requestStamp=stamp(job.input);row.beforeCandidate=row.candidate===''?'':null}
        if(job.status==='done'){
          const sourceInput={...inputFor(entry,row),source:job.input.source},result=validateResult(sourceInput,job.result.keywords);row.result=result;row.state='done';
          if(row.requestStamp===stamp(inputFor(entry,row))&&row.candidate===row.beforeCandidate){row.candidate=result.join('\n');row.candidateStamp=row.requestStamp;row.message=''}
          else row.message='AI 已完成，当前 JD 或手动修改已保留；可载入结果后核对。';
        }else if(['failed','uncertain'].includes(job.status)){row.state=job.status==='failed'?'failed':'unknown';row.message=job.message||'任务未完成，请同步原任务，不要重复提交。'}
        else row.state='pending';
        }
        save();render();
      }catch(error){if(project===S.project.id&&drafts===records){row.message='未能同步：'+error.message;render()}}finally{reading=null;release()}
    }
    entryButton.onclick=()=>{
      const entries=parse(field.value);if(!entries.length){S.notify('请先填写至少一个岗位名称');return}if(entries.length>8){S.notify('短图最多 8 个岗位');return}
      const project=S.project.id;
      dialog=S.openDialog('shortJdDialog','JD 与关键词','<label>岗位<select data-jd-job></select></label><label>完整 JD（选填）<textarea data-jd-source rows="8" maxlength="12000" placeholder="粘贴完整 JD；留空时仅按岗位名生成建议"></textarea></label><div class="studio-actions"><button type="button" data-jd-generate>AI 提炼关键词</button><button type="button" data-jd-sync hidden>同步原任务</button></div><label>海报关键词（每行一条，可手动修改）<textarea data-jd-candidate rows="4" maxlength="300" placeholder="建议 2–4 条短语"></textarea></label><button type="button" data-jd-load hidden>载入 AI 结果</button><p role="status" data-jd-status></p><div class="studio-actions"><button type="button" data-jd-close>关闭</button><button type="button" class="studio-primary" data-jd-adopt>采用关键词</button></div>');
      const currentDialog=dialog,select=dialog.querySelector('[data-jd-job]');for(const entry of entries)select.add(new Option(entry.title+(entry.occurrence?'（'+(entry.occurrence+1)+'）':''),entry.key));
      function choose(){const entry=getEntry(select.value);if(!entry)return;selectedKey=entry.key;baseLine=entry.raw;record(entry);render();sync()}
      select.onchange=choose;
      dialog.querySelector('[data-jd-sync]').onclick=()=>sync();
      dialog.querySelector('[data-jd-source]').oninput=e=>{const row=drafts[selectedKey];row.source=e.target.value;row.message='';save();render()};
      dialog.querySelector('[data-jd-candidate]').oninput=e=>{const entry=getEntry(selectedKey),row=drafts[selectedKey];row.candidate=e.target.value;row.candidateStamp=stamp(inputFor(entry,row));save();render()};
      dialog.querySelector('[data-jd-generate]').onclick=async()=>{
        const entry=getEntry(selectedKey),row=drafts[selectedKey];if(!entry||['pending','unknown'].includes(row.state))return;
        if(!S.startJdKeywords){row.message='请在 Cindy 本地插件中使用 AI；仍可直接手动填写关键词。';render();return}
        let input;try{input=validateInput(inputFor(entry,row))}catch(error){row.message=error.message;render();return}
        const records=drafts;row.requestId=crypto.randomUUID();row.requestStamp=stamp(input);row.beforeCandidate=row.candidate;row.result=null;row.state='pending';row.message='';save();render();
        try{await window.flushRecruitDraft?.();const job=await S.startJdKeywords(row.requestId,input);if(project===S.project.id&&drafts===records){if(job?.id&&job.id!==row.requestId){row.requestId=job.id;row.requestStamp=stamp(job.input);row.beforeCandidate=row.candidate===''?'':null;save();render()}await sync()}}
        catch(error){if(project===S.project.id&&drafts===records){row.state='unknown';row.message=error.message;save();render();await sync()}}
      };
      dialog.querySelector('[data-jd-load]').onclick=()=>{const entry=getEntry(selectedKey),row=drafts[selectedKey];if(row.requestStamp!==stamp(inputFor(entry,row))){row.message='原始 JD 已变化，这份旧结果不能直接采用，请重新提炼或手动填写。';render();return}row.candidate=row.result.join('\n');row.candidateStamp=row.requestStamp;row.message='';save();render()};
      dialog.querySelector('[data-jd-adopt]').onclick=()=>{
        const entry=getEntry(selectedKey),row=drafts[selectedKey];if(project!==S.project.id||!entry||entry.raw!==baseLine){dialog.querySelector('[data-jd-status]').textContent='岗位文案或项目已变化，请关闭后重新打开。';return}
        try{if(row.candidateStamp!==stamp(inputFor(entry,row)))throw Error('JD 已变化，请重新核对关键词');const words=validateResult(inputFor(entry,row),row.candidate.split(/\r?\n/).map(s=>s.trim()).filter(Boolean),{manual:true});const lines=field.value.split(/\r?\n/);lines[entry.index]=entry.title+'｜'+words.join(' · ');field.value=lines.join('\n');row.adopted=words;field.dispatchEvent(new Event('input',{bubbles:true}));save();dialog.close();S.notify('关键词已用于海报文案，现有画布未改动。')}
        catch(error){dialog.querySelector('[data-jd-status]').textContent=error.message}
      };
      dialog.querySelector('[data-jd-close]').onclick=()=>dialog.close();
      choose();const pollTimer=setInterval(()=>{const row=drafts[selectedKey];if(dialog===currentDialog&&dialog.open&&['pending','unknown'].includes(row?.state))sync()},2000);
      dialog.addEventListener('close',()=>{clearInterval(pollTimer);if(dialog===currentDialog)dialog=null},{once:true});
    };
    S.syncJdKeywords=sync;
  }
  return {validateInput,validateResult,stamp,rows,mount};
});

(()=>{
  'use strict';
  const parseCsv=text=>{
    const rows=[];let row=[],cell='',quoted=false;
    for(let i=0;i<text.length;i++){const ch=text[i];
      if(quoted){if(ch==='"'&&text[i+1]==='"'){cell+='"';i++}else if(ch==='"')quoted=false;else cell+=ch;continue}
      if(ch==='"'){quoted=true;continue}
      if(ch===','){row.push(cell);cell='';continue}
      if(ch==='\n'){row.push(cell);rows.push(row);row=[];cell='';continue}
      if(ch!=='\r')cell+=ch}
    if(cell||row.length){row.push(cell);rows.push(row)}
    const table=rows.filter(r=>r.some(v=>String(v).trim()));if(table.length<2)return [];
    const head=table[0].map(v=>String(v).trim().toLowerCase());
    return table.slice(1).map(r=>Object.fromEntries(head.map((key,i)=>[key,String(r[i]??'').trim()])));
  };
  const truthy=v=>v===true||/^(1|true|yes|y|是|重点)$/i.test(String(v??'').trim());
  const normalize=raw=>{
    if(!Array.isArray(raw)||!raw.length)throw Error('没有读到岗位数组');
    if(raw.length>2000)throw Error('一次最多导入 2000 个岗位');
    return raw.map((row,index)=>{
      const title=String(row.title??row.岗位??row.岗位名称??'').trim();
      if(!title)throw Error('第 '+(index+1)+' 条缺少 title（岗位名称）');
      return {
        brand:String(row.brand??row.品牌??'主品牌').trim()||'主品牌',
        category:String(row.category??row.大类??row.岗位大类??'其他岗位').trim()||'其他岗位',
        title:title.slice(0,100),
        urgent:truthy(row.urgent??row.重点),
        official:true,
        jd:String(row.jd??row.JD??'').trim().slice(0,300)
      };
    });
  };
  const parse=text=>{
    const value=text.trim();if(!value)throw Error('请先粘贴岗位数据');
    if(value.startsWith('[')||value.startsWith('{')){const data=JSON.parse(value);return normalize(Array.isArray(data)?data:data.jobs)}
    return normalize(parseCsv(value));
  };
  const mount=()=>{
    if(document.getElementById('localJobImport'))return;
    const card=document.getElementById('panel-jobs');if(!card)return;
    const panel=document.createElement('section');panel.id='localJobImport';
    panel.innerHTML='<h3>导入岗位</h3><p class="hint" style="margin:0 0 6px">粘贴 JSON 或带表头的 CSV；也支持键名 品牌 / 大类 / 岗位 / 重点 / jd。</p><textarea id="localJobText" spellcheck="false" placeholder="[{\"brand\":\"星海工作室\",\"category\":\"研发大类\",\"title\":\"前端开发工程师\",\"urgent\":true}]"></textarea><div class="row"><label class="choose-file">载入文件<input id="localJobFile" type="file" accept=".json,.csv,.txt" hidden></label><button id="localJobImportApply" class="outline-btn" type="button">导入到画布</button></div><p id="localJobMessage" role="status"></p>';
    card.querySelector('.card-title').after(panel);
    const message=panel.querySelector('#localJobMessage'),area=panel.querySelector('#localJobText');
    panel.querySelector('#localJobFile').addEventListener('change',async event=>{
      const file=event.target.files[0];if(!file)return;
      if(file.size>4*1024*1024){message.textContent='文件超过 4MB，请精简后再导入';return}
      area.value=await file.text();message.textContent='已读取 '+file.name+'，确认无误后点「导入到画布」';
    });
    panel.querySelector('#localJobImportApply').addEventListener('click',()=>{
      try{
        const rows=parse(area.value);
        const before=JSON.stringify(blocks);
        installRecruitJobs(rows);
        if(window.RecruitStudio){
          RecruitStudio.source={status:'connected',validated:true,complete:true,origin:'local',tableId:'local-import',tableName:'本地导入',viewName:'全部记录',url:'',syncedAt:new Date().toISOString(),count:rows.length,stale:false,officialPolicy:'本地数据' };
          RecruitStudio.refreshSource?.();RecruitStudio.refreshFlow?.();
        }
        const changed=JSON.stringify(blocks)!==before;
        message.textContent='已导入 '+rows.length+' 个岗位'+(changed?'，画布已更新，可撤销。':'。');
        toast('已导入 '+rows.length+' 个岗位');
        saveTemplate();
      }catch(error){message.textContent='导入失败：'+error.message}
    });
  };
  const boot=()=>{const start=()=>Promise.resolve(window.RecruitStudio?.ready).then(mount);if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',start,{once:true});else start()};
  boot();
})();

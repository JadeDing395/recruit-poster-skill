/* One scope and one preview/apply contract. Original controls/planners remain
   available to migration tests; user-facing shortcuts enter this workbench. */
window.addEventListener('DOMContentLoaded',()=>{
  const S=RecruitStudio,$id=id=>document.getElementById(id),copy=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
  const pane=$id('studio-tools-layout'),scope=$id('layoutScope');if(!pane||!scope||$id('layoutWorkbench'))return;
  const tasks={alignment:'整理对齐',spacing:'调整间距',text:'字体样式',columns:'单列 / 双列'};
  function context(id=selectedId,list=blocks){
    const gs=recruitLayout.groups(list.map(b=>({...b}))).filter(g=>!g.cat.hidden),b=list.find(b=>b.id===id&&!b.hidden);
    const group=gs.find(g=>g.id===id||g.members.some(m=>m.id===id));
    const frame=b?.type==='brand'?b:group?.frame;
    return {gs,b,group,frame};
  }
  function resolve(range,id=selectedId,list=blocks){
    if(kind!=='long')throw Error('请切换到招聘长图');
    const c=context(id,list);if(!['all','frame','group'].includes(range))throw Error('请先选择应用范围');
    if(range==='group'&&!c.group)throw Error('请先选中一个岗位大类或岗位');
    if(range==='frame'&&!c.frame)throw Error('请先选中一个招聘框或框内岗位');
    const groups=c.gs.filter(g=>range==='all'||range==='frame'&&g.frame?.id===c.frame.id||range==='group'&&g.id===c.group.id);
    if(!groups.length)throw Error('范围内没有可整理的岗位大类');
    if(groups.some(g=>!g.frame))throw Error('岗位大类尚未关联招聘框');
    const label=range==='all'?'上下两个招聘框':range==='frame'?(c.frame.name||c.frame.brand||'当前招聘框'):(c.group.cat.text||c.group.cat.name||'当前岗位大类');
    return {...c,groups,label,ids:new Set(groups.flatMap(g=>g.members.map(b=>b.id))),range};
  }
  const locked=g=>g.frame?.locked||g.cat.layoutLocked||g.members.some(b=>b.locked);
  const bottom=g=>Math.max(...g.members.map(b=>b.y+b.h));
  const number=(value,min,max,name)=>{if(value===''||value===null||!Number.isFinite(+value)||+value<min||+value>max)throw Error('请填写有效的'+name);return +value};
  function rowsOf(jobs){const rows=[];for(const b of jobs.slice().sort((a,b)=>a.y-b.y||a.x-b.x)){const row=rows.at(-1);if(row&&Math.abs(b.y-row[0].y)<2)row.push(b);else rows.push([b])}return rows}
  // Measure rendered text runs and the actual Highlight artwork, not its empty
  // slot or the editable block. The root must represent the supplied list (live
  // canvas or rendered preview), so fonts, manual newlines and zoom are real.
  S.measureJobContentParts=function(list,root=$id('canvas')){
    const occupied=[];
    function textRects(el){if(!el||!el.textContent.trim()||getComputedStyle(el).visibility==='hidden')return [];const range=document.createRange();range.selectNodeContents(el);return [...range.getClientRects()].filter(r=>r.width>0&&r.height>0)}
    for(const b of list.filter(b=>b.type==='job'&&!b.hidden)){
      const node=root.querySelector('[data-id="'+CSS.escape(b.id)+'"]'),label=node?.querySelector('.job-label');if(!label)continue;
      const parts=textRects(label.lastElementChild).map(rect=>({rect,kind:'文字'})),art=label.querySelector('.highlight-artwork');
      if(art&&getComputedStyle(art).visibility!=='hidden'&&getComputedStyle(art).opacity!=='0'){
        for(const mark of art.querySelectorAll('img,span')){if(getComputedStyle(mark).visibility==='hidden'||getComputedStyle(mark).opacity==='0')continue;const rects=mark.tagName==='IMG'?[mark.getBoundingClientRect()]:textRects(mark);for(const rect of rects)if(rect.width>0&&rect.height>0)parts.push({rect,kind:'Highlight'})}
      }
      occupied.push({b,parts});
    }
    return occupied;
  };
  S.inspectJobContentConflicts=function(list,root=$id('canvas'),scopeIds=null){
    const scale=root.getBoundingClientRect().width/root.offsetWidth||1,occupied=S.measureJobContentParts(list,root),issues=[];
    for(let i=0;i<occupied.length;i++)for(const b of occupied.slice(i+1)){const a=occupied[i];if(a.b.layoutFrame!==b.b.layoutFrame||scopeIds&&!scopeIds.has(a.b.id)&&!scopeIds.has(b.b.id))continue;
      const kinds=new Set();for(const p of a.parts)for(const q of b.parts)if(Math.min(p.rect.right,q.rect.right)-Math.max(p.rect.left,q.rect.left)>scale&&Math.min(p.rect.bottom,q.rect.bottom)-Math.max(p.rect.top,q.rect.top)>scale){kinds.add(p.kind);kinds.add(q.kind)}
      if(kinds.size)issues.push({code:'overlap',ids:[a.b.id,b.b.id],message:'“'+a.b.text+'”与“'+b.b.text+'”的'+[...kinds].join(' / ')+'重叠；请检查预览，可返回调整。'});
    }
    return issues;
  };
  function strictResult(plan,receipt,original){
    const next=original.map(b=>receipt.ids.has(b.id)?copy(plan.blocks.find(n=>n.id===b.id)||b):copy(b));
    const groups=recruitLayout.groups(next),prior=recruitLayout.groups(copy(original));
    for(const g of groups.filter(g=>receipt.ids.has(g.id))){
      const old=prior.find(p=>p.id===g.id),limit=g.frame.y+g.frame.h-16;
      if(bottom(g)>limit&&bottom(g)>bottom(old)+.5)throw Error('“'+(g.cat.text||g.id)+'”招聘框内空间不足，请减小间距或在高级设置允许加高');
      for(const other of groups.filter(p=>p.frame?.id===g.frame.id&&!receipt.ids.has(p.id))){
        const before=prior.find(p=>p.id===other.id),overlap=Math.min(bottom(g),bottom(other))-Math.max(g.cat.y,other.cat.y),oldOverlap=Math.min(bottom(old),bottom(before))-Math.max(old.cat.y,before.cat.y);
        if(overlap>Math.max(.5,oldOverlap+.5))throw Error('结果会挤到范围外的“'+other.cat.text+'”，请扩大应用范围或减小间距');
      }
    }
    return {...plan,blocks:next};
  }
  function stylePlan(receipt,settings){
    const next=copy(blocks),roles=settings.object==='title'?['title']:settings.object==='job'?['job']:settings.object==='both'?['title','job']:[];
    if(!roles.length)throw Error('请选择文字对象');
    for(const role of roles){number(settings[role+'Size'],10,role==='title'?48:40,'字号');if(!['system','sans','serif','kai','round','heavy','mono','custom'].includes(settings[role+'Font'])||!['plain','outline','shadow','glow','gradient'].includes(settings[role+'Effect'])||!['400','500','600','700','800','900'].includes(String(settings[role+'Weight']))||!/^#[a-f\d]{6}$/i.test(settings[role+'Color']))throw Error('请选择有效的文字样式');if(settings[role+'Font']==='custom'&&(!settings[role+'Custom']?.trim()||settings[role+'Custom'].length>80||/[;{}<>]/.test(settings[role+'Custom'])))throw Error('请填写有效的本机字体名称')}
    for(const b of next.filter(b=>receipt.ids.has(b.id))){const role=b.type==='category'?'title':'job';if(!roles.includes(role))continue;const look={...getRecruitPosterLook(),...b.categoryLook};if(role==='title'&&look.categoryStyle==='ai'&&look.categoryMode==='title'&&look.categoryArtText===b.text)throw Error('完整艺术字图片不能直接改字，请改选岗位文字或先切回可编辑标题');
      Object.assign(b,{fontSize:+settings[role+'Size'],fontWeight:settings[role+'Weight'],textFont:settings[role+'Font'],textFontCustom:settings[role+'Custom']||'',textEffect:settings[role+'Effect'],color:settings[role+'Color']});if(role==='title')b.categoryFont=b.textFont;
    }
    return {blocks:next,summary:'仅更新文字样式，位置、间距和列数保留。'};
  }
  // Imports inherit the scoped result, not a stale all-poster style preset.
  S.inheritLayoutTextStyles=function(group,previousGroups){
    const prior=previousGroups.find(g=>g.id===group.id)||previousGroups.find(g=>g.frame?.id===group.frame?.id);if(!prior)return false;
    const policy=getRecruitTextSystem();
    for(const b of group.members){const role=b.type==='category'?'title':'job',same=prior.members.find(p=>p.type===b.type&&(b.type==='category'||p.text===b.text))||prior.members.find(p=>p.type===b.type);
      for(const [property,suffix]of Object.entries({fontSize:'Size',fontWeight:'Weight',textFont:'Font',textFontCustom:'Custom',textEffect:'Effect',color:'Color'})){const value=same?.[property]??policy?.[role+suffix];if(value!==undefined)b[property]=copy(value)}
      if(b.type==='category'&&same?.categoryFont)b.categoryFont=same.categoryFont;
    }return true;
  };
  function columnsPlan(receipt,settings){
    const mode=settings.columns;if(!['keep','1','2','2-fixed','smart'].includes(mode))throw Error('请选择岗位列数');
    const gap=number(settings.columnGap,8,100,'列间距'),width=number(settings.width,0,2000,'文字区域宽度');
    if(!['left','center','right'].includes(settings.align))throw Error('请选择对齐方式');
    const next=copy(blocks),gs=recruitLayout.groups(next),chosen=gs.filter(g=>receipt.ids.has(g.id)),warnings=[];
    for(const frameId of new Set(chosen.map(g=>g.frame.id))){
      const cats=chosen.filter(g=>g.frame.id===frameId).sort((a,b)=>a.cat.y-b.cat.y);let previous=null,oldPrevious=null;
      for(const g of cats){
        const old=receipt.groups.find(p=>p.id===g.id),oldGap=oldPrevious?Math.max(0,old.cat.y-bottom(oldPrevious)):0;
        if(previous)g.cat.y=bottom(previous)+oldGap;
        const jobs=g.members.filter(b=>b.type==='job').sort((a,b)=>a.y-b.y||a.x-b.x);if(!jobs.length){previous=g;oldPrevious=old;continue}
        const rows=rowsOf(jobs),gaps=rows.slice(1).map((r,i)=>Math.max(0,Math.min(...r.map(b=>b.y))-Math.max(...rows[i].map(b=>b.y+b.h)))).sort((a,b)=>a-b),rowGap=gaps.length?gaps[Math.floor(gaps.length/2)]:g.cat.layoutOptions?.rowGap??6;
        const titleGap=Math.max(0,Math.min(...jobs.map(b=>b.y))-old.cat.y-old.cat.h),center=g.cat.x+g.cat.w/2,frame=g.frame,safe=Math.max(24,Math.min(frame.w-64,2*Math.min(center-frame.x-32,frame.x+frame.w-32-center)));
        const prior=g.cat.layoutOptions?.columns==='2-fixed'||g.cat.layoutResolvedColumns===2||rows.some(r=>r.length>1)?'2-fixed':'1';
        const geometry=resolveRecruitJobGeometry(jobs,mode==='keep'?prior:mode,safe,gap,width);warnings.push(...geometry.warnings);
        const left=settings.align==='left'?frame.x+32:settings.align==='right'?frame.x+frame.w-32-geometry.width:center-geometry.width/2;
        let y=g.cat.y+g.cat.h+titleGap;
        for(const row of geometry.rows){const h=Math.max(...row.map(item=>item.job.h));for(const item of row)Object.assign(item.job,{x:left+item.x,y,w:item.w,h,align:'left'});y+=h+rowGap}
        g.cat.layoutOptions={...g.cat.layoutOptions,columns:mode==='keep'?prior:mode,columnGap:gap,width,rowGap};g.cat.layoutResolvedColumns=geometry.columns;previous=g;oldPrevious=old;
      }
    }
    return {blocks:next,summary:'保留文字样式和岗位顺序。'+(warnings.length?warnings.join('；'):'')};
  }
  // Explicit cleanup uses current column anchors, never a default grid. It is
  // preview-only until confirmed; typography edits never invoke this planner.
  function alignedRows(g,list){
    const sorted=list.slice().sort((a,b)=>a.y-b.y||a.x-b.x),mode=g.cat.layoutOptions?.columns;
    const xs=sorted.map(b=>b.x).sort((a,b)=>a-b),minWidth=Math.min(...list.map(b=>b.w));
    let split=1;for(let i=2;i<xs.length;i++)if(xs[i]-xs[i-1]>xs[split]-xs[split-1])split=i;
    const gap=xs.length>1?xs[split]-xs[split-1]:0,tolerance=Math.max(24,Math.min(minWidth*.4,g.frame.w*.15));
    const explicitTwo=mode==='2-fixed'||mode==='2'||g.cat.layoutResolvedColumns===2;
    if(mode==='1'||xs.at(-1)-xs[0]<=tolerance||!explicitTwo&&gap<tolerance)return {rows:sorted.map(b=>[b]),left:sorted[0].x,right:null};
    if(gap<tolerance)throw Error('“'+g.cat.text+'”的左右两列位置无法识别，请先把左右两列拉开');
    const cut=(xs[split]+xs[split-1])/2,spread=Math.max(xs[split-1]-xs[0],xs.at(-1)-xs[split]);
    if(spread>Math.max(tolerance,gap*.75))throw Error('“'+g.cat.text+'”左右列位置不明确，请先调整左右两列');
    const spans=sorted.filter(b=>b.x<cut&&b.w>minWidth*1.35&&b.x+b.w>xs[split]+8);
    const leftJobs=sorted.filter(b=>!spans.includes(b)&&b.x<cut),rightJobs=sorted.filter(b=>!spans.includes(b)&&b.x>=cut);
    if(!rightJobs.length)throw Error('“'+g.cat.text+'”缺少可识别的右列岗位，请先确认列位置');
    const left=(leftJobs[0]||spans[0]).x,right=rightJobs[0].x,rows=[];
    function section(items){
      const a=items.filter(b=>b.x<cut),b=items.filter(b=>b.x>=cut);let i=0,j=0;
      while(i<a.length||j<b.length){const l=a[i],r=b[j];
        if(l&&r&&Math.abs(l.y-r.y)<=Math.max(l.h,r.h)*.75){rows.push([l,r]);i++;j++}
        else if(l&&(!r||l.y<r.y)){rows.push([l]);i++}else{rows.push([r]);j++}
      }
    }
    let remaining=sorted.filter(b=>!spans.includes(b));
    for(const span of spans){section(remaining.filter(b=>b.y<span.y));remaining=remaining.filter(b=>b.y>=span.y);rows.push([span])}section(remaining);
    return {rows,left,right,spans:new Set(spans),rightIds:new Set(rightJobs.map(b=>b.id))};
  }
  // Anchors describe user intent, not immutable slots. Only an explicit layout
  // operation or a geometry gesture calls this planner; rendering/style edits do not.
  S.anchorSettings=function(frame,list=blocks){
    const first=list.filter(b=>b.type==='brand'&&!b.hidden).sort((a,b)=>a.y-b.y)[0];
    const bounds=S.measureFrameContents(list),owners=S.frameContentOwners(list);
    const ends=list.filter(b=>!b.hidden&&owners.get(b.id)===first?.id).map(b=>bounds.get(b.id)?.bottom).filter(Number.isFinite);
    const padding=ends.length?Math.max(0,Math.min(1000,first.y+first.h-Math.max(...ends))):24;
    const cfg={enabled:true,titleGap:16,rowGap:8,groupGap:28,bottomPadding:first?.anchorLayout?.bottomPadding??padding,...frame?.anchorLayout};if(first?.layoutManualBottom)cfg.bottomPadding=padding;return cfg;
  };
  function checkAnchorPlan(before,next){
    for(const b of next){const old=before.find(n=>n.id===b.id);if(!old||b.type==='config')continue;
      if(['x','y','w','h'].some(k=>b[k]!==old[k])&&(['x','y','w','h'].some(k=>!Number.isFinite(b[k]))||b.w<24||b.h<1||b.w>2000||b.h>16000||b.y<0||b.y+b.h>16000))throw Error('“'+(b.text||b.name||b.id)+'”超出画布范围，请调整起点或间距');
      if(S.locked(old)&&JSON.stringify(b)!==JSON.stringify(old))throw Error('“'+(b.text||b.name||b.id)+'”已锁定，未调整画布');
    }return next;
  }
  S.planAnchorLayout=function(list,{frameIds,groupIds,settings={},startGroupId}={}){
    const next=copy(list),gs=recruitLayout.groups(next),frames=next.filter(b=>b.type==='brand'&&!b.hidden).sort((a,b)=>a.y-b.y);
    const selected=frames.filter(f=>!frameIds||frameIds.includes(f.id));let changed=0;
    for(const f of selected){const cfg={...S.anchorSettings(f,list),...settings};
      for(const [key,max,label]of [['titleGap',100,'标题到岗位间距'],['rowGap',60,'岗位行距'],['groupGap',240,'大类间距'],['bottomPadding',1000,'框底留白']])cfg[key]=number(cfg[key],0,max,label);
      const order=cfg.groupOrder||gs.filter(g=>g.frame?.id===f.id).sort((a,b)=>a.cat.y-b.cat.y).map(g=>g.id);cfg.groupOrder=order;
      let groups=gs.filter(g=>g.frame?.id===f.id&&(!groupIds||groupIds.includes(g.id))).sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
      // A dragged title is the new starting point; do not pull it back toward
      // earlier categories. Explicit cleanup starts at the current first title.
      if(startGroupId){const index=groups.findIndex(g=>g.id===startGroupId);if(index<0)continue;groups=groups.slice(index)}let cursor=null;
      const frameGroups=gs.filter(g=>g.frame?.id===f.id).sort((a,b)=>a.cat.y-b.cat.y);
      const columnLayouts=new Map(settings.alignHorizontal?frameGroups.filter(g=>g.members.some(b=>b.type==='job'&&!b.hidden)).map(g=>[g.id,alignedRows(g,g.members.filter(b=>b.type==='job'&&!b.hidden))]):[]);
      const firstTitle=frameGroups[0]?.cat,firstColumns=columnLayouts.values().next().value,twoColumns=[...columnLayouts.values()].find(layout=>layout.right!==null),columnDistance=twoColumns?twoColumns.right-twoColumns.left:0;
      for(const g of groups){const title=g.cat,jobs=g.members.filter(b=>b.type==='job'&&!b.hidden);
        if(settings.alignHorizontal&&firstTitle){title.x=firstTitle.x+firstTitle.w/2-title.w/2;title.align='center';title.categoryTextX=0}
        if(cursor!==null)title.y=cursor+cfg.groupGap;
        if(!jobs.length){cursor=title.y+title.h;continue}
        const layout=columnLayouts.get(g.id)||alignedRows(g,jobs);if(settings.alignHorizontal&&firstColumns){layout.left=firstColumns.left;if(layout.right!==null)layout.right=firstColumns.left+columnDistance}
        const bounds=S.measureFrameContents(next),offsets=new Map(jobs.map(b=>{const r=bounds.get(b.id);return [b.id,{top:(r?.top??b.y)-b.y,bottom:(r?.bottom??b.y+b.h)-b.y}]}));let y=title.y+title.h+cfg.titleGap;
        for(const row of layout.rows){const start=y-Math.min(...row.map(b=>offsets.get(b.id).top));for(const b of row){b.x=layout.rightIds?.has(b.id)?layout.right:layout.left;b.y=start;b.align='left'}y=Math.max(...row.map(b=>b.y+offsets.get(b.id).bottom))+cfg.rowGap}
        cursor=Math.max(title.y+title.h,...jobs.map(b=>b.y+offsets.get(b.id).bottom));
      }
      // A group-only preview must not resize its parent or touch other groups.
      if(!groupIds){
        if(!f.layoutManualBottom){const owners=S.frameContentOwners(next),bounds=S.measureFrameContents(next),ends=next.filter(b=>!b.hidden&&owners.get(b.id)===f.id).map(b=>bounds.get(b.id)?.bottom).filter(Number.isFinite);if(ends.length)f.h=Math.max(24,Math.ceil(Math.max(...ends)+cfg.bottomPadding-f.y))}
      }
      f.anchorLayout=Object.fromEntries(['enabled','titleGap','rowGap','groupGap','bottomPadding','groupOrder'].map(k=>[k,cfg[k]]));
    }
    checkAnchorPlan(list,next);
    for(const b of next){const old=list.find(n=>n.id===b.id);if(old&&['x','y','w','h'].some(k=>b[k]!==old[k]))changed++}
    const deltas=next.filter(b=>b.type==='brand').flatMap(b=>{const old=list.find(n=>n.id===b.id),dh=b.h-old.h;return dh?[`${b.name||'招聘框'}${dh<0?'收短':'加高'} ${Math.abs(Math.round(dh))} px`]:[]});
    return {blocks:next,summary:changed?`调整 ${changed} 处${settings.alignHorizontal?'；统一大类标题中心和岗位列起点':''}${deltas.length?'；'+deltas.join('；'):''}。`:'当前无需调整。'};
  };
  S.anchorWarnings=function(list){const owners=S.frameContentOwners(list),bounds=S.measureFrameContents(list),frames=list.filter(b=>b.type==='brand'&&!b.hidden).sort((a,b)=>a.y-b.y),warnings=[];
    for(const f of frames)for(const b of list.filter(b=>!b.hidden&&owners.get(b.id)===f.id)){const r=bounds.get(b.id);if(r&&(r.top<f.y||r.bottom>f.y+f.h||r.left<f.x||r.right>f.x+f.w))warnings.push('“'+(b.text||b.name||b.id)+'”超出招聘框；保留手动位置，请检查。')}
    for(let i=1;i<frames.length;i++)if(frames[i].y<frames[i-1].y+frames[i-1].h)warnings.push('上下招聘框重叠；已保留你设定的位置。');return warnings;
  };
  S.reportAnchorResult=function(id){const warnings=S.anchorWarnings(blocks),shown=S.inspectJobLayout?.().length;$id('layoutWorkbenchStatus').textContent=warnings.length&&!shown?'内容超出或招聘框重叠，请检查位置。':'已整理，可撤销。'};
  S.planAnchoredFrameEdit=function(list,id,patch,{resize=false}={}){
    const next=copy(list),f=next.find(b=>b.id===id),old=list.find(b=>b.id===id),owners=S.frameContentOwners(list);
    if(!f||f.type!=='brand')throw Error('请先选择招聘框');Object.assign(f,patch);
    if(!resize){const dx=f.x-old.x,dy=f.y-old.y;for(const b of next)if(owners.get(b.id)===f.id){b.x+=dx;b.y+=dy}}
    else if(patch.h!==undefined||patch.y!==undefined){f.layoutManualBottom=true;const bounds=S.measureFrameContents(next),ends=next.filter(b=>!b.hidden&&owners.get(b.id)===f.id).map(b=>bounds.get(b.id)?.bottom).filter(Number.isFinite);if(ends.length){f.y=Math.min(f.y,...next.filter(b=>owners.get(b.id)===f.id&&!b.hidden).map(b=>(bounds.get(b.id)?.top??b.y)-16));f.h=Math.max(f.h,Math.ceil(Math.max(...ends)+24-f.y))}}
    // Shared left/right edges remain, but frame Y and height are independent.
    for(const other of next.filter(b=>b.type==='brand'&&!b.hidden&&b.id!==id)){const dx=f.x-other.x;other.x=f.x;other.w=f.w;for(const b of next)if(owners.get(b.id)===other.id)b.x+=dx}
    return checkAnchorPlan(list,next);
  };
  S.finishAnchorGesture=function(before,id,{resize=false}={}){
    const b=blocks.find(n=>n.id===id),old=before.find(n=>n.id===id);if(!b||!old)return;
    if(b.type==='brand'){blocks=S.planAnchoredFrameEdit(before,id,{x:b.x,y:b.y,w:b.w,h:b.h},{resize});return}
    if(!['job','category'].includes(b.type)||resize)return;
    b.layoutManualPosition={...b.layoutManualPosition,...(b.x!==old.x?{x:true}:{}),...(b.y!==old.y?{y:true}:{})};
    if(b.type!=='category'||b.y===old.y)return;
    const frame=blocks.find(n=>n.id===b.layoutFrame);if(!frame||!S.anchorSettings(frame).enabled)return;
    frame.anchorLayout={...S.anchorSettings(frame),groupOrder:frame.anchorLayout?.groupOrder||recruitLayout.groups(copy(before)).filter(g=>g.frame?.id===frame.id).sort((a,b)=>a.cat.y-b.cat.y).map(g=>g.id)};
    blocks=checkAnchorPlan(before,S.planAnchorLayout(blocks,{frameIds:[frame.id],startGroupId:b.id}).blocks);
  };
  const dragMembers=window.getRecruitDragMembers;
  window.getRecruitDragMembers=function(b,e){if(kind!=='long')return dragMembers?.(b,e)||[b];
    if(b.type==='brand'){const owners=S.frameContentOwners(blocks);return blocks.filter(n=>n.id===b.id||owners.get(n.id)===b.id)}
    if(b.type==='category')return recruitLayout.groups(blocks).find(g=>g.id===b.id)?.members||[b];
    if(b.type==='job')return [b];
    return dragMembers?.(b,e)||[b];
  };
  function alignmentPlan(receipt,settings){
    if(settings.jobAlign==='anchor'){return S.planAnchorLayout(blocks,{frameIds:[...new Set(receipt.groups.map(g=>g.frame.id))],groupIds:receipt.range==='group'?receipt.groups.map(g=>g.id):undefined,settings:{...settings,alignHorizontal:true}})}
    if(typeof settings.titles!=='boolean'||typeof settings.jobs!=='boolean'||!settings.titles&&!settings.jobs)throw Error('请至少选择一种对齐操作');
    const jobAlign=settings.jobAlign??'grid';
    if(!['left','center','tidy','grid'].includes(jobAlign))throw Error('请选择岗位区整理方式');
    const rowGap=settings.jobs&&jobAlign==='grid'?number(settings.rowGap,0,60,'岗位行距'):0;
    const inset=settings.jobs&&jobAlign==='left'?number(settings.inset,0,300,'岗位区左边距'):0;
    const next=copy(blocks),chosen=recruitLayout.groups(next).filter(g=>receipt.ids.has(g.id)),originalById=new Map(blocks.map(b=>[b.id,b]));let titles=0,jobs=0,moved=0;
    const tolerance=4;
    function clusters(list,key){const result=[],other=key==='x'?'y':'x';for(const b of list.slice().sort((a,b)=>a[other]-b[other]||a[key]-b[key])){const row=result.filter(r=>Math.abs(b[key]-r[0][key])<=tolerance).sort((a,c)=>Math.abs(b[key]-a[0][key])-Math.abs(b[key]-c[0][key]))[0];if(row)row.push(b);else result.push([b])}return result}
    function neededWidth(b){const ctx=document.createElement('canvas').getContext('2d');ctx.font=(b.fontWeight||500)+' '+(b.fontSize||13)+'px '+(window.getRecruitTextFontFamily?.(b)||'sans-serif');return ctx.measureText(b.text||'').width+59}
    for(const frameId of new Set(chosen.map(g=>g.frame.id))){
      const groups=chosen.filter(g=>g.frame.id===frameId),frame=groups[0].frame;
      if(!Number.isFinite(frame.x)||!Number.isFinite(frame.w)||frame.w<=0)throw Error('招聘框尺寸无效，请先检查位置与宽度');
      if(settings.titles)for(const g of groups){const b=g.cat;if(!Number.isFinite(b.w)||b.w<24||b.w>frame.w)throw Error('“'+b.text+'”标题框宽度不适合当前招聘框，请先调整标题宽度');b.x=frame.x+(frame.w-b.w)/2;b.align='center';b.categoryTextX=0;titles++}
      if(!settings.jobs)continue;
      for(const g of groups){const list=g.members.filter(b=>b.type==='job'&&!b.hidden);if(!list.length)continue;
        if(jobAlign==='grid'){
          const layout=alignedRows(g,list);let y=Math.min(...list.map(b=>b.y));
          for(const row of layout.rows){for(const b of row){b.x=layout.rightIds?.has(b.id)?layout.right:layout.left;b.y=y}y+=Math.max(...row.map(b=>b.h))+rowGap}
        }else if(jobAlign==='tidy'){
          for(const column of clusters(list,'x')){const anchor=column.slice().sort((a,b)=>a.y-b.y)[0];for(const b of column)b.x=anchor.x}
          for(const row of clusters(list,'y')){if(row.length<2||!row.every((a,i)=>row.slice(i+1).every(b=>a.x+a.w<=b.x||b.x+b.w<=a.x)))continue;const anchor=row.slice().sort((a,b)=>a.x-b.x)[0];for(const b of row)b.y=anchor.y}
        }else{
          const left=Math.min(...list.map(b=>b.x)),right=Math.max(...list.map(b=>b.x+neededWidth(b)));
          const dx=jobAlign==='center'?g.cat.x+g.cat.w/2-(left+right)/2:frame.x+inset-left;
          for(const b of list)b.x+=dx;
        }
        for(const b of list){const old=originalById.get(b.id);if(b.x!==old.x||b.y!==old.y)moved++;b.align='left';jobs++}
      }
    }
    const plan={blocks:next,summary:[titles?titles+' 个大类标题居中':'',jobs?jobs+' 个岗位文字保持左对齐':'',jobAlign==='grid'?'按当前左右列位置整理 '+moved+' 处位置，岗位行距 '+rowGap+' px；横跨两列的岗位对齐左边':jobAlign==='tidy'?'仅校正 '+moved+' 处不超过 '+tolerance+' px 的偏差；保留手动列距、行距和位置':jobAlign==='center'?'岗位区整体对齐大类标题中心线，内部相对位置不变':'岗位区整体靠左，内部相对位置不变'].filter(Boolean).join('；')+'。字号、文字框尺寸、岗位顺序和列数不变。'};
    return jobAlign==='grid'?strictResult(plan,receipt,blocks):plan;
  }
  function allowGrowth(plan,receipt){
    const next=plan.blocks,gs=recruitLayout.groups(next),original=copy(blocks);
    for(const frame of next.filter(b=>b.type==='brand'&&!b.hidden).sort((a,b)=>a.y-b.y)){
      if(!receipt.groups.some(g=>g.frame.id===frame.id))continue;
      const oldBottom=frame.y+frame.h,end=Math.max(...gs.filter(g=>g.frame.id===frame.id).map(bottom)),delta=Math.max(0,Math.ceil(end+24-oldBottom));if(!delta)continue;
      const later=next.filter(b=>b!==frame&&b.type!=='config'&&b.layoutFrame!==frame.id&&b.y>=oldBottom-.5);
      if(later.some(b=>b.locked||gs.some(g=>g.members.some(m=>m.id===b.id)&&locked(g))))throw Error('后方有锁定组件，不能顺延');
      frame.h+=delta;for(const b of later)b.y+=delta;
    }
    // The opt-in permits whole-section movement, never arbitrary outside edits.
    for(const b of next){const old=original.find(o=>o.id===b.id);if(old&&!receipt.ids.has(b.id)&&b.type!=='brand'){for(const key of Object.keys(old).filter(k=>k!=='y'))if(JSON.stringify(old[key])!==JSON.stringify(b[key]))b[key]=copy(old[key])}}
    return {...plan,summary:plan.summary+' 允许加高招聘框及后方顺延。'};
  }
  S.planLayoutTask=function({task,scope:range,activeId=selectedId,settings={}}){
    const receipt=resolve(range,activeId);if(!tasks[task])throw Error('请选择整理任务');if(receipt.groups.some(locked))throw Error('范围内有锁定内容，请先解锁或缩小范围');
    if(settings.grow&&range==='group')throw Error('自动加高请先选择招聘框范围');
    let plan;if(task==='alignment')plan=alignmentPlan(receipt,settings);else if(task==='text')plan=stylePlan(receipt,settings);else if(task==='spacing'){
      plan=planRecruitSpacingOnly({activeId:receipt.group?.id||receipt.groups[0].id,scope:range,rowGap:number(settings.rowGap,0,60,'岗位行距'),titleGap:number(settings.titleGap,0,100,'标题到岗位间距'),groupGap:number(settings.groupGap,0,240,'大类间距')});
    }else plan=columnsPlan(receipt,settings);
    // Spacing's legacy engine may move downstream groups; limit its default output.
    if(!['text','alignment'].includes(task))plan=settings.grow?allowGrowth(plan,receipt):strictResult(plan,receipt,blocks);
    return {...plan,scopeLabel:receipt.label,task,range,activeId,ids:[...receipt.ids]};
  };

  const hub=document.createElement('section');hub.id='layoutWorkbench';hub.innerHTML='<div id="layoutCommonScope"></div><nav id="layoutTaskNav" aria-label="整理任务"></nav><section id="layoutTaskAlignment"><label class="layout-align-option"><input id="layoutAlignTitles" type="checkbox" checked>大类标题统一居中</label><label class="layout-align-option"><input id="layoutAlignJobs" type="checkbox" checked>岗位文字统一左对齐</label><label id="layoutAlignInsetLabel">左边留白（px）<input id="layoutAlignInset" type="number" min="0" max="300" value="32"></label></section><section id="layoutTaskSpacing"></section><section id="layoutTaskText"></section><section id="layoutTaskColumns"></section><section id="layoutAdvanced"></section><footer id="layoutWorkbenchActions"><button id="layoutWorkbenchPreview" type="button" class="studio-primary">预览排版</button><p id="layoutWorkbenchStatus" class="hint" role="status"></p></footer>';pane.prepend(hub);
  $id('layoutAlignTitles').checked=false;$id('layoutAlignTitles').disabled=true;$id('layoutAlignTitles').closest('label').hidden=true;
  // Retain legacy IDs for migration, not as extra switches people must enable.
  const compatibility=document.createElement('div');compatibility.hidden=true;compatibility.inert=true;compatibility.append($id('layoutAlignTitles').closest('label'),$id('layoutAlignJobs').closest('label'));hub.append(compatibility);
  const jobAlignment=document.createElement('label');jobAlignment.id='layoutJobAlignmentLabel';jobAlignment.innerHTML='整理内容<select id="layoutJobAlignment"><option value="anchor">标题和岗位一起整理</option><option value="grid">只对齐岗位和行距</option><option value="tidy">只修正小偏移</option><option value="center">岗位整体居中</option><option value="left">岗位整体靠左</option></select>';
  $id('layoutAlignInsetLabel').before(jobAlignment);
  const alignGap=document.createElement('label');alignGap.id='layoutAlignRowGapLabel';alignGap.innerHTML='岗位之间<input id="layoutAlignRowGap" type="number" min="0" max="60" value="6">';
  const anchorControls=document.createElement('section');anchorControls.id='layoutAnchorControls';anchorControls.innerHTML='<label class="studio-inline" id="layoutAnchorFollowLabel"><input id="layoutAnchorEnabled" type="checkbox" checked>拖动标题后自动整理</label>';jobAlignment.after(anchorControls);
  const gapFields=document.createElement('fieldset');gapFields.id='layoutGapFields';gapFields.innerHTML='<legend>间距（px）</legend><div class="layout-gap-grid"><label id="layoutAnchorTitleLabel">标题与岗位<input id="layoutAnchorTitleGap" type="number" min="0" max="100" value="16"></label><label id="layoutAnchorGroupLabel">大类之间<input id="layoutAnchorGroupGap" type="number" min="0" max="240" value="28"></label><label id="layoutAnchorBottomLabel">框底留白<input id="layoutAnchorBottom" type="number" min="0" max="1000" value="24"></label></div>';anchorControls.after(gapFields);$id('layoutAnchorTitleLabel').after(alignGap);gapFields.after($id('layoutAnchorFollowLabel'));
  $id('layoutAnchorEnabled').onchange=()=>{try{const r=resolve(scope.value),next=copy(blocks);for(const id of new Set(r.groups.map(g=>g.frame.id))){const f=next.find(b=>b.id===id);if(S.locked(f))throw Error('招聘框已锁定');f.anchorLayout={...S.anchorSettings(f),enabled:$id('layoutAnchorEnabled').checked}}saveHistory();blocks=next;saveTemplate();$id('layoutWorkbenchStatus').textContent=$id('layoutAnchorEnabled').checked?'已开启。':'已关闭。'}catch(error){$id('layoutWorkbenchStatus').textContent=error.message;seedKey='';sync()}};
  const rangeLabel=scope.closest('label');rangeLabel.firstChild.textContent='应用范围';$id('layoutCommonScope').append(rangeLabel);scope.add(new Option('请选择范围',''),0);scope.value='';
  const prerequisite=document.createElement('p');prerequisite.id='layoutWorkbenchPrerequisite';prerequisite.className='hint';prerequisite.setAttribute('role','status');prerequisite.hidden=true;$id('layoutWorkbenchActions').prepend(prerequisite);$id('layoutWorkbenchPreview').setAttribute('aria-describedby',prerequisite.id);
  $id('layoutWorkbenchPreview').addEventListener('click',event=>{try{resolve(scope.value)}catch(error){event.stopImmediatePropagation();prerequisite.hidden=false;prerequisite.textContent=error.message;scope.scrollIntoView({block:'center'});scope.focus()}},true);
  let task='alignment',lastContext='',pending=null,seedKey='',previewing=false;
  for(const [key,label]of Object.entries(tasks)){const b=document.createElement('button');b.type='button';b.dataset.layoutTask=key;b.textContent=label;b.onclick=()=>chooseTask(key);$id('layoutTaskNav').append(b)}
  const move=(id,host)=>{const field=$id(id),label=field?.closest('label');if(label)host.append(label)};
  for(const suffix of ['RowGap','TitleGap','GroupGap'])move('spacingOnly'+suffix,$id('layoutTaskSpacing'));
  const object=document.createElement('label');object.innerHTML='文字对象<select id="layoutTextObject"><option value="both">岗位大类和岗位</option><option value="title">仅岗位大类</option><option value="job">仅岗位文字</option></select>';$id('layoutTaskText').append(object);
  for(const role of ['Title','Job']){const section=document.createElement('section');section.dataset.layoutTextRole=role.toLowerCase();const title=document.createElement('h4');title.textContent=role==='Title'?'岗位大类':'岗位文字';section.append(title);$id('layoutTaskText').append(section);move('system'+role+'Size',section);for(const suffix of ['Font','Custom','Weight','Color','Effect'])move('system'+role+suffix,section);$id('system'+role+'Weight').add(new Option('900','900'))}
  for(const id of ['layoutColumns','layoutColumnGap','layoutWidth'])move(id,$id('layoutTaskColumns'));
  const twoColumn=$id('layoutColumns').querySelector('option[value="2"]');if(twoColumn){twoColumn.hidden=true;twoColumn.disabled=true}
  const fixedTwo=$id('layoutColumns').querySelector('option[value="2-fixed"]');if(fixedTwo)fixedTwo.textContent='两列 · 长岗位独占整行';
  const smartColumns=$id('layoutColumns').querySelector('option[value="smart"]');if(smartColumns)smartColumns.textContent='建议方案 · 预览后决定';
  const align=document.createElement('label');align.innerHTML='重排后文字区位置<select id="layoutJobsAlignment"><option value="center">居中</option><option value="left">靠左</option><option value="right">靠右</option></select>';$id('layoutTaskColumns').append(align);
  const grow=document.createElement('label');grow.innerHTML='<input id="layoutAllowGrowth" type="checkbox"> 内容超出时加高招聘框';$id('layoutAdvanced').append(grow);const growHint=document.createElement('p');growHint.className='hint';growHint.textContent='后方内容会整体顺延。';$id('layoutAdvanced').append(growHint);
  // Preserve low-frequency frame layout controls behind an explicit advanced mode.
  const frameAdvanced=document.createElement('details');frameAdvanced.id='layoutFrameAdvanced';frameAdvanced.innerHTML='<summary>招聘框留白与框间距</summary>';for(const id of ['layoutLogoSpace','layoutFrameGap'])move(id,frameAdvanced);const legacyPreview=$id('layoutPreview');frameAdvanced.append(legacyPreview);$id('layoutAdvanced').append(frameAdvanced);legacyPreview.textContent='预览招聘框布局';
  const layoutMore=document.createElement('details');layoutMore.id='layoutMore';layoutMore.innerHTML='<summary>更多设置</summary>';$id('layoutAdvanced').before(layoutMore);for(const id of ['layoutAnchorEnabled','systemTitleEffect','systemJobEffect','layoutTextObject'])layoutMore.append($id(id).closest('label'));layoutMore.append($id('layoutAnchorBottomLabel'),$id('layoutJobsAlignment').closest('label'),$id('layoutWidth').closest('label'),$id('layoutColumnGap').closest('label'));
  const groupTools=document.createElement('details');groupTools.id='layoutGroupTools';groupTools.innerHTML='<summary>整组移动与锁定</summary>';
  const nativePanel=legacyPreview.closest('.layout-panel')||document.querySelector('.layout-panel:not(#spacingOnlyPanel)');
  // Find original group controls without moving or duplicating their listeners.
  for(const id of ['layoutGroup','layoutDrag','layoutLock'])move(id,groupTools);const precision=$id('layoutGroupX')?.closest('details');if(precision)groupTools.append(precision);
  $id('inspectorForm').after(groupTools);
  for(const panel of [$id('spacingOnlyPanel'),$id('textSystemPanel'),nativePanel])if(panel&&!hub.contains(panel))panel.hidden=true;
  $id('spacingOnlyUndo').hidden=true;
  const dialog=document.createElement('dialog');dialog.id='layoutWorkbenchDialog';dialog.className='layout-preview-dialog';dialog.innerHTML='<h3 id="layoutWorkbenchHeading"></h3><p id="layoutWorkbenchReceipt" role="status"></p><div class="studio-preview-scroll"></div><section id="layoutWorkbenchWarnings" class="job-layout-warnings" role="status" hidden></section><p id="layoutWorkbenchSummary" class="hint"></p><div class="layout-preview-actions"><button id="layoutWorkbenchCancel" type="button">取消</button><button id="layoutWorkbenchApply" type="button" class="studio-primary">应用</button></div>';document.body.append(dialog);
  // A window/device width change must refit the existing read-only preview,
  // not rerender the user's canvas or leave half the poster offscreen.
  const previewViewport=dialog.querySelector('.studio-preview-scroll');
  new ResizeObserver(()=>{const clone=pending?.clone;if(!dialog.open||!clone||!clone.offsetWidth)return;const scale=Math.min(1,Math.max(.1,(previewViewport.clientWidth-16)/clone.offsetWidth)),stage=clone.parentElement;clone.style.transform='scale('+scale+')';stage.style.width=clone.offsetWidth*scale+'px';stage.style.height=clone.offsetHeight*scale+'px'}).observe(previewViewport);
  const value=id=>$id(id).value;
  function settings(){if(task==='alignment')return {titles:false,jobs:true,jobAlign:value('layoutJobAlignment'),inset:value('layoutAlignInset'),rowGap:value('layoutAlignRowGap'),...(value('layoutJobAlignment')==='anchor'?{enabled:$id('layoutAnchorEnabled').checked,titleGap:value('layoutAnchorTitleGap'),groupGap:value('layoutAnchorGroupGap'),bottomPadding:value('layoutAnchorBottom')}:{})};if(task==='spacing')return {rowGap:value('spacingOnlyRowGap'),titleGap:value('spacingOnlyTitleGap'),groupGap:value('spacingOnlyGroupGap'),grow:$id('layoutAllowGrowth').checked};if(task==='columns')return {columns:value('layoutColumns'),columnGap:value('layoutColumnGap'),width:value('layoutWidth'),align:value('layoutJobsAlignment'),grow:$id('layoutAllowGrowth').checked};const result={object:value('layoutTextObject')};for(const role of ['Title','Job'])for(const suffix of ['Size','Font','Custom','Weight','Color','Effect'])result[role.toLowerCase()+suffix]=value('system'+role+suffix);return result}
  function receiptKey(){return JSON.stringify([S.project?.id,kind,selectedId,scope.value,task,settings()])}
  function seed(){let receipt;try{receipt=resolve(scope.value)}catch{return}const cfg=S.anchorSettings(receipt.frame||receipt.groups[0].frame),key=JSON.stringify([scope.value,receipt.groups.map(g=>g.id),cfg]);if(seedKey===key)return;seedKey=key;
    const gaps=estimateRecruitSpacingOnly(receipt.group?.id||receipt.groups[0].id);for(const [suffix,key]of [['RowGap','rowGap'],['TitleGap','titleGap'],['GroupGap','groupGap']])$id('spacingOnly'+suffix).value=gaps[key];
    $id('layoutAlignRowGap').value=gaps.rowGap;
    $id('layoutAnchorEnabled').checked=cfg.enabled;$id('layoutAnchorTitleGap').value=cfg.titleGap;$id('layoutAnchorGroupGap').value=cfg.groupGap;$id('layoutAnchorBottom').value=cfg.bottomPadding;if(value('layoutJobAlignment')==='anchor')$id('layoutAlignRowGap').value=cfg.rowGap;
    for(const role of ['Title','Job']){const b=receipt.groups.flatMap(g=>g.members).find(b=>b.type===(role==='Title'?'category':'job'));if(!b)continue;const prefix='system'+role,el=$id('canvas').querySelector('[data-id="'+CSS.escape(b.id)+'"]'),color=document.createElement('canvas').getContext('2d');color.fillStyle='#202b35';if(el)color.fillStyle=getComputedStyle(el.querySelector('.category-title,.category-label,.job-label')||el).color;
      for(const [suffix,v]of Object.entries({Size:b.fontSize||(role==='Title'?16:13),Font:b.textFont||b.categoryFont||'system',Custom:b.textFontCustom||'',Weight:String(b.fontWeight||(role==='Title'?700:500)),Effect:b.textEffect||'plain',Color:/^#[a-f\d]{6}$/i.test(b.color||'')?b.color:color.fillStyle}))$id(prefix+suffix).value=v;
    }
  }
  function chooseTask(next){if(!tasks[next])return;if(task!==next)$id('layoutWorkbenchStatus').textContent='';task=next;for(const b of $id('layoutTaskNav').children)b.setAttribute('aria-pressed',String(b.dataset.layoutTask===task));for(const [key,id]of Object.entries({alignment:'layoutTaskAlignment',spacing:'layoutTaskSpacing',text:'layoutTaskText',columns:'layoutTaskColumns'}))$id(id).hidden=key!==task;$id('layoutAdvanced').hidden=['text','alignment'].includes(task);$id('layoutFrameAdvanced').hidden=task!=='spacing';$id('layoutWorkbenchPreview').textContent={alignment:'预览排版',spacing:'预览间距',text:'预览字体',columns:'预览列数'}[task];sync()}
  function sync(){if(previewing)return;const c=context(),key=JSON.stringify([kind,selectedId,S.project?.id]);if(key!==lastContext){lastContext=key;scope.value=c.group?'group':c.frame?'frame':'';seedKey='';$id('layoutAllowGrowth').checked=false;$id('layoutWorkbenchStatus').textContent=''}
    scope.querySelector('option[value="group"]').textContent='当前岗位大类'+(c.group?' · '+c.group.cat.text:'');scope.querySelector('option[value="group"]').disabled=!c.group;scope.querySelector('option[value="frame"]').textContent='当前招聘框'+(c.frame?' · '+(c.frame.name||c.frame.brand||'招聘框'):'');scope.querySelector('option[value="frame"]').disabled=!c.frame;scope.querySelector('option[value="all"]').textContent='上下两个招聘框';
    hub.hidden=kind!=='long';groupTools.hidden=kind!=='long'||!c.group;$id('layoutAllowGrowth').disabled=scope.value==='group';if(scope.value==='group')$id('layoutAllowGrowth').checked=false;growHint.hidden=!$id('layoutAllowGrowth').checked;$id('layoutAdvanced').hidden=['text','alignment'].includes(task)||scope.value==='group';
    $id('layoutJobAlignmentLabel').hidden=false;
    $id('layoutAlignRowGapLabel').hidden=!['grid','anchor'].includes(value('layoutJobAlignment'));
    const anchoring=value('layoutJobAlignment')==='anchor';anchorControls.hidden=!anchoring;gapFields.hidden=!['anchor','grid'].includes(value('layoutJobAlignment'));$id('layoutAnchorFollowLabel').hidden=!anchoring;
    $id('layoutAnchorTitleLabel').hidden=!anchoring;$id('layoutAnchorGroupLabel').hidden=!anchoring||scope.value==='group';$id('layoutAnchorBottomLabel').hidden=!anchoring||scope.value==='group';
    $id('layoutAlignInsetLabel').hidden=value('layoutJobAlignment')!=='left';
    $id('spacingOnlyGroupGap').closest('label').hidden=scope.value==='group';$id('layoutFrameAdvanced').hidden=task!=='spacing'||!['frame','all'].includes(scope.value);
    let reason='';try{resolve(scope.value)}catch(error){reason=error.message}prerequisite.textContent=reason;prerequisite.hidden=!reason;$id('layoutWorkbenchPreview').disabled=kind!=='long';seed();
    for(const section of $id('layoutTaskText').querySelectorAll('[data-layout-text-role]')){section.hidden=value('layoutTextObject')!=='both'&&section.dataset.layoutTextRole!==value('layoutTextObject');const role=section.dataset.layoutTextRole==='title'?'Title':'Job';$id('system'+role+'Custom').closest('label').hidden=value('system'+role+'Font')!=='custom'}
  }
  scope.addEventListener('change',()=>{seedKey='';$id('layoutWorkbenchStatus').textContent='';sync()});$id('layoutTextObject').onchange=sync;$id('layoutAllowGrowth').onchange=sync;
  hub.addEventListener('change',e=>{if(['systemTitleFont','systemJobFont','layoutAlignJobs','layoutJobAlignment'].includes(e.target.id))sync()});
  S.openLayoutTask=function(next='alignment',range){openRecruitStudioTool('layout');sync();if(range){scope.value=range;seedKey=''}chooseTask(next);hub.scrollIntoView({block:'nearest'});return hub};
  $id('openTextSystem').textContent='整理排版';$id('openTextSystem').addEventListener('click',e=>{e.stopImmediatePropagation();S.openLayoutTask(task)},true);
  $id('categorySpacingOnly').addEventListener('click',e=>{e.stopImmediatePropagation();S.openLayoutTask('spacing','group')},true);
  // Legacy advanced layout still obeys this same scope and clearly signals reflow.
  let advancedReceipt=null;const advancedKey=()=>JSON.stringify([receiptKey(),...['layoutLogoSpace','layoutFrameGap','layoutRowGap','layoutWidth','layoutColumns','layoutColumnGap'].map(value)]);
  legacyPreview.addEventListener('click',async e=>{if(scope.value==='group')return;e.stopImmediatePropagation();try{const r=resolve(scope.value);if(r.groups.some(locked))throw Error('范围内有锁定内容');$id('layoutRowGap').value=estimateRecruitSpacingOnly(r.group?.id||r.groups[0].id).rowGap;const key=advancedKey();advancedReceipt=key;await recruitLayout.preview();const modal=$id('layoutApply').closest('dialog');if(modal.open){if(key!==advancedKey()){$id('layoutPreviewSummary').textContent='范围或设置已变化，请重新预览';$id('layoutApply').disabled=true;return}$id('layoutApply').textContent='应用到'+r.label;$id('layoutPreviewSummary').textContent+=' 将调整招聘框留白、高度及后方位置。'}}catch(error){$id('layoutWorkbenchStatus').textContent=error.message}},true);
  $id('layoutApply').addEventListener('click',e=>{if(!$id('layoutApply').closest('dialog').open||!advancedReceipt||advancedReceipt!==advancedKey()){e.stopImmediatePropagation();$id('layoutPreviewSummary').textContent='范围或设置已变化，请重新预览';$id('layoutApply').disabled=true}},true);
  // Keep the last receipt until a fresh preview replaces it. An asynchronous
  // close event from the previous preview must not erase the new receipt.
  $id('layoutApply').closest('dialog').addEventListener('close',()=>{if(!$id('layoutApply').closest('dialog').open)$id('layoutApply').disabled=false});
  // Prevent recursion when legacy preview dispatches itself: it calls the planner directly.
  function renderIssueSummary(panel,issues,navigate=false){
    panel.hidden=!issues.length;
    if(!issues.length){panel.replaceChildren();panel._issuesOpen=false;panel._issuesKey='';return}
    const key=JSON.stringify([S.project?.id,issues]);if(panel._issuesKey!==key)panel._issuesOpen=false;panel._issuesKey=key;
    const header=document.createElement('div');header.className='layout-issue-header';
    const count=document.createElement('span');count.textContent=issues.length+' 处需要检查';
    const toggle=document.createElement('button');toggle.type='button';toggle.className='studio-secondary';toggle.dataset.layoutIssueToggle='';toggle.setAttribute('aria-controls',panel.id+'List');
    const list=document.createElement('div');list.id=panel.id+'List';list.className='layout-issue-list';
    function paintList(){const open=!!panel._issuesOpen;list.hidden=!open;toggle.textContent=open?'收起':'查看';toggle.setAttribute('aria-expanded',String(open));list.replaceChildren();if(!open)return;
      for(const issue of issues){const row=document.createElement('div');row.className='layout-issue-row';const text=document.createElement('p');text.textContent=issue.message;row.append(text);
        const target=navigate&&issue.ids?.find(id=>blocks.some(b=>b.id===id&&!b.hidden));if(target){const locate=document.createElement('button');locate.type='button';locate.className='studio-secondary';locate.textContent='定位';locate.onclick=()=>{panel._issuesOpen=false;selectBlock(target);S.shell?.openRight('component');$id('canvas').querySelector('[data-id="'+CSS.escape(target)+'"]')?.scrollIntoView({block:'nearest',inline:'nearest'})};row.append(locate)}list.append(row);
      }
    }
    toggle.onclick=()=>{panel._issuesOpen=!panel._issuesOpen;paintList()};header.append(count,toggle);panel.replaceChildren(header,list);paintList();
  }
  function refreshPreviewConflicts(){
    if(!dialog.open||!pending?.clone)return;
    const {plan,clone}=pending,issues=plan.task==='alignment'?S.inspectJobContentConflicts(plan.blocks,clone,new Set(plan.ids)):[],panel=$id('layoutWorkbenchWarnings');
    if(plan.task==='alignment'&&value('layoutJobAlignment')==='anchor')issues.push(...S.anchorWarnings(plan.blocks).map(message=>({message})));
    renderIssueSummary(panel,issues);
    $id('layoutWorkbenchApply').textContent=(issues.length?'仍应用到':'应用到')+plan.scopeLabel;
  }
  document.fonts?.addEventListener('loadingdone',refreshPreviewConflicts);
  $id('layoutWorkbenchPreview').onclick=()=>{try{const source=JSON.stringify(blocks),key=receiptKey(),plan=S.planLayoutTask({task,scope:scope.value,settings:settings()});pending={plan,source,key};$id('layoutWorkbenchHeading').textContent=tasks[task]+' · 预览';$id('layoutWorkbenchReceipt').textContent='应用到：'+plan.scopeLabel;$id('layoutWorkbenchSummary').textContent=plan.summary;$id('layoutWorkbenchApply').textContent='应用到'+plan.scopeLabel;$id('layoutWorkbenchApply').disabled=false;$id('layoutWorkbenchWarnings').hidden=true;$id('layoutWorkbenchWarnings')._issuesOpen=false;$id('layoutWorkbenchWarnings').replaceChildren();dialog.showModal();previewing=true;try{pending.clone=S.previewBlocks(plan.blocks,dialog.querySelector('.studio-preview-scroll'))}finally{previewing=false}refreshPreviewConflicts();const ticket=pending;pending.clone.addEventListener('load',()=>{if(pending===ticket)refreshPreviewConflicts()},true);document.fonts?.ready.then(()=>{if(pending===ticket)refreshPreviewConflicts()})}catch(error){pending=null;if(dialog.open)dialog.close();$id('layoutWorkbenchStatus').textContent=error.message}};
  $id('layoutWorkbenchCancel').onclick=()=>{pending=null;dialog.close()};dialog.addEventListener('close',()=>{if(!dialog.open)pending=null});
  $id('layoutWorkbenchApply').onclick=()=>{if(!dialog.open||!pending)return;try{if(pending.source!==JSON.stringify(blocks)||pending.key!==receiptKey())throw Error('画布、范围或设置已变化，请重新预览');const plan=pending.plan;if(task==='alignment'&&value('layoutJobAlignment')==='anchor'&&JSON.stringify(S.planLayoutTask({task,scope:scope.value,settings:settings()}).blocks)!==JSON.stringify(plan.blocks))throw Error('内容尺寸已变化，请重新预览');pending=null;saveHistory();blocks=plan.blocks;dialog.close();renderCanvas();selectBlock(selectedId);saveTemplate();$id('layoutWorkbenchStatus').textContent=plan.summary.startsWith('当前无需调整')?plan.summary:'已应用，可撤销。'}catch(error){$id('layoutWorkbenchSummary').textContent=error.message;$id('layoutWorkbenchApply').disabled=true}};
  dialog.addEventListener('close',()=>{if(!dialog.open)$id('layoutWorkbenchApply').disabled=false});
  const alignEntry=document.createElement('button');alignEntry.id='componentAlignFrame';alignEntry.type='button';alignEntry.className='studio-secondary';alignEntry.textContent='整理对齐…';$id('inspectorForm').before(alignEntry);alignEntry.onclick=()=>{$id('layoutJobAlignment').value='anchor';S.openLayoutTask('alignment','frame')};
  // Keep only the font availability limitation, not a paragraph explaining
  // controls that already have labels. Runtime errors and art warnings remain.
  const typeHint=$id('textTypographyPanel')?.querySelector(':scope>p.hint');if(typeHint)typeHint.textContent='未安装的本机字体会回退。';
  const typeHeading=$id('textTypographyPanel')?.querySelector('h3');if(typeHeading)typeHeading.textContent='字体与字效';
  const categoryHint=$id('categoryTypeStatus');if(categoryHint&&!categoryHint.dataset.runtime)categoryHint.textContent='';
  // Typography edits are not layout commands. Keep manually positioned boxes
  // byte-identical and report rendered conflicts without moving anything.
  const lineHeightLabel=document.createElement('label');lineHeightLabel.id='jobLineHeightLabel';lineHeightLabel.innerHTML='文字行高（倍）<input id="jobLineHeight" type="number" min="0.8" max="4" step="0.05" value="1.55">';
  $id('textTypographyScope').closest('label').before(lineHeightLabel);
  for(const [id,key]of [['blockFontSize','fontSize'],['jobLineHeight','jobLineHeight']])$id(id).addEventListener('input',e=>{
    const b=blocks.find(n=>n.id===selectedId);if(kind!=='long'||b?.type!=='job')return;e.stopImmediatePropagation();
    if(b.locked||window.isRecruitGroupLocked?.(b))return;
    const v=Number(e.target.value),min=key==='fontSize'?6:.8,max=key==='fontSize'?200:4;if(e.target.value===''||!Number.isFinite(v)||v<min||v>max)return;
    // The inspector capture listener records the focus-session undo point.
    b[key]=v;renderCanvas();saveTemplate();
  },true);
  const warningPanels=['jobLayoutWarnings','layoutJobWarnings'].map((id,i)=>{const el=document.createElement('section');el.id=id;el.className='job-layout-warnings';el.hidden=true;el.setAttribute('role','status');(i?$id('layoutWorkbenchActions'):$id('inspectorForm')).prepend(el);return el});
  S.inspectJobLayout=function(){
    if(kind!=='long')return [];
    const canvas=$id('canvas'),z=canvas.getBoundingClientRect().width/canvas.offsetWidth||1,issues=[],occupied=[];
    for(const b of blocks.filter(n=>n.type==='job'&&!n.hidden)){
      const node=canvas.querySelector('[data-id="'+CSS.escape(b.id)+'"]'),label=node?.querySelector('.job-label'),text=label?.lastElementChild;if(!text)continue;
      const range=document.createRange();range.selectNodeContents(text);const r=range.getBoundingClientRect(),box=node.getBoundingClientRect(),cs=getComputedStyle(node),labelRect=label.getBoundingClientRect(),font=Number.parseFloat(getComputedStyle(label).fontSize)||13,lineHeight=Number.parseFloat(getComputedStyle(label).lineHeight)||font*1.55;
      const right=box.right-(parseFloat(cs.paddingRight)||0)*z,over=Math.max(0,(r.right-right)/z),textBottom=labelRect.top+Math.max(labelRect.height,lineHeight*z),heightOver=Math.max(0,(textBottom-box.bottom)/z);
      if(over>1)issues.push({code:'width',ids:[b.id],message:'“'+b.text+'”超出文字框约 '+Math.ceil(over)+' px；请加宽，未自动换行或缩字。'});
      if(heightOver>1)issues.push({code:'height',ids:[b.id],message:'“'+b.text+'”行高超出文字框约 '+Math.ceil(heightOver)+' px；位置已保留。'});
      const frame=blocks.find(n=>n.id===b.layoutFrame);if(frame&&(b.x<frame.x||Math.max(b.x+b.w,b.x+(r.right-box.left)/z)>frame.x+frame.w+1))issues.push({code:'frame',ids:[b.id],message:'“'+b.text+'”超出招聘框；未移动岗位或改变列数。'});
      occupied.push({b,left:r.left,right:r.right,top:labelRect.top,bottom:Math.max(r.bottom,textBottom)});
    }
    issues.push(...S.inspectJobContentConflicts(blocks,canvas));
    for(const a of occupied)for(const b of blocks.filter(n=>!n.hidden&&['category','logo','qr'].includes(n.type))){const node=canvas.querySelector('[data-id="'+CSS.escape(b.id)+'"]');if(!node)continue;const r=node.getBoundingClientRect();
      if(Math.min(a.right,r.right)-Math.max(a.left,r.left)>z&&Math.min(a.bottom,r.bottom)-Math.max(a.top,r.top)>z)issues.push({code:'overlap',ids:[a.b.id,b.id],message:'“'+a.b.text+'”与“'+(b.text||b.name||({category:'大类标题',logo:'Logo',qr:'二维码'}[b.type]))+'”重叠；保留手动位置，请调整。'});
    }return issues;
  };
  function manualStatus(){
    const b=blocks.find(n=>n.id===selectedId),job=kind==='long'&&b?.type==='job'&&!window.getRecruitHighlightSelection?.();lineHeightLabel.hidden=!job;
    if(job){if(document.activeElement!==$id('jobLineHeight'))$id('jobLineHeight').value=b.jobLineHeight??1.55;$id('jobLineHeight').disabled=!!b.locked||!!window.isRecruitGroupLocked?.(b);$id('blockAlign').closest('label').hidden=true}
    const issues=S.inspectJobLayout();for(const panel of warningPanels)renderIssueSummary(panel,issues,true);
    return issues;
  }
  document.fonts?.addEventListener('loadingdone',manualStatus);
  function syncEntry(){const c=context();alignEntry.hidden=kind!=='long'||!c.frame||!['brand','category','job'].includes(c.b?.type);alignEntry.disabled=!!c.frame?.locked}
  const priorRender=renderCanvas;renderCanvas=function(){const result=priorRender();sync();syncEntry();manualStatus();return result};const priorSelect=selectBlock;selectBlock=function(id){const result=priorSelect(id);sync();syncEntry();manualStatus();return result};chooseTask('alignment');syncEntry();manualStatus();
});

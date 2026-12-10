'use strict';
// Local-only static server. AI features are optional; nothing is uploaded unless
// the user configures a key and explicitly clicks a generation button.
const http=require('http'),fs=require('fs'),path=require('path');
const root=__dirname,port=Number(process.env.PORT)||4174;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.json':'application/json'};
const readBody=req=>new Promise((resolve,reject)=>{let body='';req.on('data',chunk=>{body+=chunk;if(body.length>32*1024*1024)reject(Error('请求体过大'))});req.on('end',()=>resolve(body));req.on('error',reject)});
const sendJson=(res,code,value)=>{res.writeHead(code,{'content-type':'application/json; charset=utf-8'});res.end(JSON.stringify(value))};

async function geminiImage(input){
  const key=process.env.GEMINI_API_KEY;if(!key)throw Error('未配置 GEMINI_API_KEY');
  const model=process.env.IMAGE_MODEL||'gemini-2.5-flash-image';
  const parts=[{text:input.prompt}];
  if(input.image)parts.push({inline_data:{mime_type:'image/png',data:String(input.image).replace(/^data:[^,]+,/,'')}});
  const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent',{method:'POST',headers:{'content-type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents:[{role:'user',parts}]})});
  const data=await response.json();
  if(!response.ok)throw Error(data?.error?.message||('图片接口 HTTP '+response.status));
  const part=(data.candidates?.[0]?.content?.parts||[]).find(item=>item.inlineData?.data);
  if(!part)throw Error('模型没有返回图片');
  return part.inlineData.data;
}

async function openaiImage(input){
  const key=process.env.OPENAI_API_KEY;if(!key)throw Error('未配置 OPENAI_API_KEY');
  const base=(process.env.OPENAI_BASE_URL||'https://api.openai.com/v1').replace(/\/$/,'');
  const model=process.env.IMAGE_MODEL||'gpt-image-1';
  const form=new FormData();
  form.append('model',model);form.append('prompt',input.prompt);form.append('size',input.size||'1024x1024');form.append('n','1');
  if(input.image){const raw=Buffer.from(String(input.image).replace(/^data:[^,]+,/,''),'base64');form.append('image',new Blob([raw],{type:'image/png'}),'reference.png');}
  const response=await fetch(base+(input.image?'/images/edits':'/images/generations'),{method:'POST',headers:{authorization:'Bearer '+key},body:input.image?form:JSON.stringify({model,prompt:input.prompt,size:input.size||'1024x1024',n:1})});
  const data=await response.json();
  if(!response.ok)throw Error(data?.error?.message||('图片接口 HTTP '+response.status));
  const item=data.data?.[0]||{};
  if(item.b64_json)return item.b64_json;
  if(item.url){const image=await fetch(item.url);return Buffer.from(await image.arrayBuffer()).toString('base64')}
  throw Error('模型没有返回图片');
}

async function planLayout(input){
  const key=process.env.OPENAI_API_KEY;if(!key)throw Error('未配置 OPENAI_API_KEY');
  const base=(process.env.OPENAI_BASE_URL||'https://api.openai.com/v1').replace(/\/$/,'');
  const model=process.env.LAYOUT_MODEL||'gpt-4o-mini';
  const prompt='你是海报排版助手。只返回 JSON：{"art":"playful|editorial|cinematic","layers":[{"id":"原始id","x":整数,"y":整数,"w":整数,"h":整数,"fontSize":整数,"align":"left|center|right","tone":"light|dark"}]}。'+
    '画布 '+input.width+'x'+input.height+'。每条输入恰好一个 box，互不重叠且避开 exclusions；四周留 6px。'+
    '标题 22-60px，岗位 16-38px，JD 13-22px，行高按 1.32 估算；按真实字数给足空间，不截断。'+
    '输入数据：'+JSON.stringify({rows:input.rows,exclusions:input.exclusions});
  const response=await fetch(base+'/chat/completions',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+key},body:JSON.stringify({model,temperature:0.2,response_format:{type:'json_object'},messages:[{role:'system',content:'只输出 JSON，不解释。'},{role:'user',content:prompt}]})});
  const data=await response.json();
  if(!response.ok)throw Error(data?.error?.message||('排版接口 HTTP '+response.status));
  return JSON.parse(data.choices[0].message.content);
}

const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(req.method==='POST'&&url.pathname==='/api/ai-design'){
    try{
      const body=JSON.parse(await readBody(req)||'{}');
      if(!body.prompt)throw Error('缺少 prompt');
      const b64=process.env.GEMINI_API_KEY?await geminiImage(body):await openaiImage(body);
      return sendJson(res,200,{b64,model:process.env.IMAGE_MODEL||(process.env.GEMINI_API_KEY?'gemini-2.5-flash-image':'gpt-image-1')});
    }catch(error){return sendJson(res,400,{error:error.message})}
  }
  if(req.method==='POST'&&url.pathname==='/api/job-hero-layout'){
    try{return sendJson(res,200,await planLayout(JSON.parse(await readBody(req)||'{}')))}
    catch(error){return sendJson(res,400,{error:error.message})}
  }
  let name=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname).replace(/^\//,'');
  if(name.includes('..')||name.includes('/'))return sendJson(res,404,{error:'not found'});
  const file=path.join(root,name);
  if(!fs.existsSync(file)||!fs.statSync(file).isFile())return sendJson(res,404,{error:'not found'});
  res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream','cache-control':'no-store','x-content-type-options':'nosniff'});
  fs.createReadStream(file).pipe(res);
});
server.listen(port,'127.0.0.1',()=>{
  console.log('招聘海报工作台：http://127.0.0.1:'+port);
  if(!process.env.GEMINI_API_KEY&&!process.env.OPENAI_API_KEY)console.log('未配置 AI Key：编辑器与导出可用，AI 生图/排版会提示未配置。');
});

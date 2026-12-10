/* Shared by the browser, local server and online Worker. No network or state. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.RecruitImageSize=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  const presets=['1024x1024','1024x1536','1536x1024','2048x2048','2048x1360','1360x2048','4096x4096','4096x2736','2736x4096','1536x656','2048x880','4096x1744'];
  function normalize(value='1024x1024'){
    if(typeof value!=='string'||!/^\d{2,4}x\d{2,4}$/.test(value))throw Error('生图尺寸格式无效，请使用宽x高，例如 1536x1024；尚未提交生图');
    const requested=value.split('x').map(Number);
    if(requested.some(v=>v<256||v>4096))throw Error('生图宽高须在 256–4096 像素之间；尚未提交生图');
    // Round half upward. Never resize the final canvas or distort returned pixels.
    const [width,height]=requested.map(v=>Math.round(v/16)*16),size=width+'x'+height;
    return {size,width,height,requestedSize:value,adjusted:size!==value};
  }
  function validate(value){const result=normalize(value);if(!presets.includes(result.size))throw Error('此生图尺寸尚未适配，请选择支持的比例；尚未提交生图');return result}
  return Object.freeze({normalize,validate,presets:Object.freeze(presets)});
});

/* FreeType executes TrueType programs before extracting and filling contours. */
(() => {
 'use strict';
 const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 function outlinePath(outline){
  const path=new Path2D(),{points,tags,contours}=outline;let first=0;
  for(const last of contours){
   let end=last,index=first,start=points[first];const type=i=>tags[i]&3;
   if(type(first)===0){
    if(type(last)===1){start=points[last];end--}
    else if(type(last)===0)start={x:(start.x+points[last].x)/2,y:(start.y+points[last].y)/2};
    else throw new Error('不支援的曲線起點。');
   }else if(type(first)===1)index++;else throw new Error('不支援的曲線起點。');
   path.moveTo(start.x,start.y);
   while(index<=end){
    const p=points[index],tag=type(index);
    if(tag===1){path.lineTo(p.x,p.y);index++;continue}
    if(tag===0){
     const next=index<end?points[index+1]:start,nextTag=index<end?type(index+1):1;
     if(nextTag===1){path.quadraticCurveTo(p.x,p.y,next.x,next.y);index+=2}
     else if(nextTag===0){path.quadraticCurveTo(p.x,p.y,(p.x+next.x)/2,(p.y+next.y)/2);index++}
     else throw new Error('不正確的二次曲線。');
    }else if(tag===2){
     if(index+1>end||type(index+1)!==2)throw new Error('不正確的三次曲線。');
     const q=points[index+1],to=index+2<=end?points[index+2]:start;
     path.bezierCurveTo(p.x,p.y,q.x,q.y,to.x,to.y);index+=3;
    }else throw new Error('不支援的輪廓標記。');
   }
   path.closePath();first=last+1;
  }
  return path;
 }
 async function parse(buffer){
  if(!window.WordArtFreeType)throw new Error('字型引擎未載入，請確認 wordart-assets 資料夾完整。');
  const engine=await WordArtFreeType.create();
  try{
   const faces=engine.LoadFontFromBytes(new Uint8Array(buffer)),face=faces[0];
   if(!face)throw new Error('字型沒有可使用的輪廓。');
   engine.SetFont(face.family_name,face.style_name);engine.SetCharmap(engine.FT_ENCODING_UNICODE);
   const em=1024,cache=new Map();engine.SetPixelSize(0,em);
   function glyph(char){
    const code=char.codePointAt(0);if(cache.has(code))return cache.get(code);
    // NO_HINTING/NO_SCALE break DFKai's instruction-based component placement.
    const slot=engine.LoadGlyphs([code],engine.FT_LOAD_NO_BITMAP|engine.FT_LOAD_NO_AUTOHINT).get(code);
    if(!slot)throw new Error('無法執行字型的筆畫指令。');
    const entry={has:slot.glyph_index!==0,advance:slot.advance.x/64,path:slot.outline?outlinePath(slot.outline):new Path2D()};
    if(cache.size>=256)cache.delete(cache.keys().next().value);cache.set(code,entry);return entry;
   }
   return {
    name:face.family_name,
    has:char=>glyph(char).has,
    width:(text,size)=>Array.from(text).reduce((sum,char)=>sum+glyph(char).advance*size/em,0),
    draw(ctx,text,x,y,size,rule,italic=false){
     for(const char of text){const g=glyph(char);
      ctx.save();ctx.translate(x,y);ctx.transform(1,0,italic?-.22:0,1,0,0);ctx.scale(size/em,size/em);ctx.fill(g.path,rule);ctx.restore();x+=g.advance*size/em;
     }
    },
    dispose:()=>{cache.clear();engine.Cleanup()}
   };
  }catch(error){engine.Cleanup();throw error}
 }
 // Compare coverage BEFORE pixel thresholding. Ordinary counters stay ordinary
 // counters; only ink present in nonzero and absent in evenodd becomes a cutout.
 function overlapMask(solid,parity){
  const out=canvas(solid.width,solid.height),ctx=out.getContext('2d'),a=solid.getContext('2d').getImageData(0,0,solid.width,solid.height),b=parity.getContext('2d').getImageData(0,0,parity.width,parity.height);
  for(let i=3;i<a.data.length;i+=4)a.data[i]=Math.max(0,a.data[i]-b.data[i]);
  ctx.putImageData(a,0,0);return out;
 }
 window.WordArtOutline={parse,overlapMask};
})();

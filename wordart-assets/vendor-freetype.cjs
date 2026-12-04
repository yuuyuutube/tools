const fs=require('node:fs');
const path=require('node:path'),input=process.argv[2];
if(!input)throw new Error('Usage: node vendor-freetype.cjs SOURCE_DIRECTORY (freetype.mjs + freetype.wasm from freetype-wasm 0.0.4)');
let source=fs.readFileSync(path.join(input,'freetype.mjs'),'utf8');
source=source.replace('var FreeType =','var WordArtFreeType =').replace('var _scriptDir = import.meta.url;',"var _scriptDir = typeof document==='object'?document.currentScript?.src:'';").replaceAll('import.meta.url','_scriptDir').replace('export default FreeType;','');
const before='for(var i in fields){rv[i]=fields[i].read(ptr)}rawDestructor(ptr);return rv';
if(!source.includes(before))throw new Error('Unexpected FreeType wrapper version');
source=source.replace(before,`for(var i in fields){rv[i]=fields[i].read(ptr)}
// Local addition: copy the fully instructed outline BEFORE the slot value is freed.
// freetype-wasm 0.0.4 has a fixed wasm32 ABI: FT_GlyphSlotRec.outline at byte 108.
if(reg.name==='FT_GlyphSlotRec'&&rv.format===1869968492){
 var at=ptr+108,nc=HEAPU16[at>>1],np=HEAPU16[(at+2)>>1],pp=HEAPU32[(at+4)>>2],tp=HEAPU32[(at+8)>>2],cp=HEAPU32[(at+12)>>2];
 if(nc>np||np>65535||pp+np*8>HEAPU8.length||tp+np>HEAPU8.length||cp+nc*2>HEAPU8.length)throw new Error('Invalid FreeType outline');
 rv.outline={points:[],tags:Array.from(HEAPU8.subarray(tp,tp+np)),contours:Array.from(HEAPU16.subarray(cp>>1,(cp>>1)+nc))};
 for(var j=0;j<np;j++)rv.outline.points.push({x:HEAP32[(pp+j*8)>>2]/64,y:-HEAP32[(pp+j*8+4)>>2]/64});
}
rawDestructor(ptr);return rv`);
// Upstream's fixed 16 MiB heap cannot load a complete CJK font (the loader
// copies bytes while creating the face). Reserve 128 MiB for the isolated VM.
const binary=fs.readFileSync(path.join(input,'freetype.wasm'));let offset=8;const sections=[binary.subarray(0,8)];
const read=()=>{let n=0,s=0,b;do{b=binary[offset++];n|=(b&127)<<s;s+=7}while(b&128);return n};
const leb=n=>{const a=[];do{let b=n&127;n>>>=7;a.push(b|(n?128:0))}while(n);return Buffer.from(a)};
while(offset<binary.length){const start=offset,id=binary[offset++],length=read(),end=offset+length;
 if(id===5){const count=read(),flags=read();read();if(flags&1)read();if(count!==1||flags!==1||offset!==end)throw new Error('Unexpected WASM memory ABI');const body=Buffer.concat([leb(1),leb(1),leb(2048),leb(2048)]);sections.push(Buffer.concat([Buffer.from([5]),leb(body.length),body]));}
 else sections.push(binary.subarray(start,end));offset=end;
}
const wasm=Buffer.concat(sections).toString('base64');
source+=`\n// Embedded WASM permits offline file:// use without fetch or module CORS.\nWordArtFreeType.create=()=>WordArtFreeType({wasmBinary:Uint8Array.from(atob('${wasm}'),c=>c.charCodeAt(0))});\n`;
fs.writeFileSync(path.join(__dirname,'freetype-0.0.4.js'),source.replace(/^[\t ]+$/gm,''));
console.log('Vendored FreeType wrapper with instructed-outline access and embedded WASM.');

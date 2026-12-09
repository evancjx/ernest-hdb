import {roomLighting} from './baked-light.mjs';
import {prepareContactField,setupDaylight,contactGLSL} from './lighting.mjs';
import {frameLens} from './optics.mjs';
import {prepareMirrors} from './mirror.mjs';
import * as THREE from './three.module.min.js';
import {landingVisible,rooms,world,wallSchedule,openings,sample,smooth,roomReveal,duration,meta,cameraNear,openingAmount,occupiedMaterialBase} from './model.mjs';
const paper='#f6f3ec',ink='#292a26',red='#934735';
const paperColor = new THREE.Color(paper), skyColor = new THREE.Color('#d9e0dc');
export async function createExperience(canvas,frame){
const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl)throw new Error('WebGL2 unavailable');
const capabilities={webgl2:true,halfFloat:!!gl.getExtension('EXT_color_buffer_float'),samples:gl.getParameter(gl.MAX_SAMPLES)};
const small=matchMedia('(pointer:coarse)').matches||innerWidth<700,tier=small?256:512;
const renderer=new THREE.WebGLRenderer({canvas,context:gl,antialias:capabilities.samples>0});renderer.setPixelRatio(Math.min(devicePixelRatio,small?1.4:1.7));renderer.setClearColor(paper);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(3,1,.035,2500);scene.background=new THREE.Color(paper);
const cut={value:1.2},inkFade={value:1},labelMaterials=[],caps=[],doors=[],sliders=[],materials=[],objects=[],blockers=[];
const photographs=await setupDaylight(scene,renderer,small,capabilities,cut);
const occupiedShade={value:0};
const contactField=prepareContactField(scene,small,cut);
const groups=new Map();
function groupFor(ids){const key=[...ids].sort().join(':');if(!groups.has(key)){const r=rooms.find(r=>r.id===ids[0]);groups.set(key,{ids,origin:{value:new THREE.Vector3(...world(...r.origin,.35))},radius:{value:-1}});}return groups.get(key);}
let seed=74031;function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const textureCache = new Map();
const surfaceColors = {
  oak: [171, 135, 100], travertine: [202, 184, 158], plaster: [229, 222, 210],
  concrete: [177, 171, 159], linen: [207, 196, 174], tile: [194, 184, 162]
};

// Each repeating map covers a two-metre square. Its height derivatives also
// supply roughness and a shallow relief without allocating a displacement mesh.
function textureSet(kind) {
  if (textureCache.has(kind)) return textureCache.get(kind);
  const colors = new Uint8Array(tier * tier * 4);
  const linearMap = new Uint8Array(tier * tier * 4);
  const base = surfaceColors[kind];
  for (let y = 0; y < tier; y++) {
    for (let x = 0; x < tier; x++) {
      const offset = (y * tier + x) * 4;
      const u = x / tier, v = y / tier, noise = rng() - .5;
      let relief = 0, variation = 0, roughness = .84;
      if (kind === 'oak') {
        const board = Math.floor(u * 11), seam = (u * 11) % 1;
        const q = board * 1.77 + Math.sin(v * Math.PI * 2) * .12;
        const ring = Math.sin(u * 610 + Math.sin(v * Math.PI * 2 + q) * 3.2 + Math.sin(u * 55) * 2.5);
        const endJoint = (v + (board % 3) / 3) % 1 < .002 && board % 2 === 0;
        relief = ring * .09 - (seam < .015 || endJoint ? .4 : 0);
        variation = ring * 4.5 + Math.sin(u * 194 + q) * 3 + Math.sin(board * 19.5) * 5 + relief * 23;
        roughness = .64 + .075 * ring;
      } else if (kind === 'travertine' || kind === 'tile') {
        const sin = Math.sin, tau = Math.PI * 2;
        const strata = sin(tau*(v*11+sin(u*tau)*.22)) + .5*sin(tau*(v*24+sin(u*tau*2)*.19));
        const pore = rng() < .026 ? rng() * .6 : 0;
        relief = strata * .07 - pore;
        variation = strata * 3.2 - pore * 35 + sin(tau*(v*3+u)) * 2.5;
        roughness = .58 + pore * .6;
        if (kind === 'tile' && (u % .25 < .0015 || v % .25 < .0015)) variation -= 17;
      } else if (kind === 'linen') {
        const warp = Math.sin(u * Math.PI * 2 * 120), weft = Math.cos(v * Math.PI * 2 * 130);
        relief = warp * weft * .2;
        variation = relief * 23 + Math.sin(v * Math.PI * 2 * 6) * 1.3;
      } else {
        variation = Math.sin(u * Math.PI * 4 + Math.sin(v * Math.PI * 2)) * 1.8 + noise * 3;
        if (kind === 'concrete') variation += Math.sin(v * Math.PI * 2 * 11) * 2 + (v * 10 % 1 < .006 ? -8 : 0);
      }
      for (let channel = 0; channel < 3; channel++) {
        colors[offset + channel] = Math.max(0, Math.min(255, base[channel] + variation + noise * 7));
      }
      colors[offset + 3] = 255;
      linearMap[offset] = Math.max(0, Math.min(255, 128 + relief * 100));
      linearMap[offset + 1] = Math.max(0, Math.min(255, (roughness + noise * .04) * 255));
      linearMap[offset + 2] = 0;
      linearMap[offset + 3] = 255;
    }
  }
  function makeMap(data, colorSpace) {
    const texture = new THREE.DataTexture(data, tier, tier, THREE.RGBAFormat);
    texture.colorSpace = colorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    texture.needsUpdate = true;
    return texture;
  }
  const maps = {map: makeMap(colors, THREE.SRGBColorSpace), roughnessMap: makeMap(linearMap, THREE.NoColorSpace)};
  textureCache.set(kind, maps);
  return maps;
}
function uniforms(g){return {uCut:cut,uInteriorBase:occupiedShade,uOrigin:g.origin,uRadius:g.radius,uInkFade:inkFade};}
const shared=`uniform float uCut; uniform float uInteriorBase; uniform vec3 uOrigin; uniform float uRadius; uniform float uInkFade; varying vec3 vArchWorld; varying vec3 vArchNormal;`;
function finish(kind,ids=['living'],extra={}) {
  const g=groupFor(ids), oak=kind==='oak'&&photographs.veneer&&photographs.boards;
  const stone=['travertine','tile'].includes(kind)&&photographs.stone;
  const material = new THREE.MeshStandardMaterial({
    color:kind==='bronze'?'#79654c':kind==='foliage'?'#526440':kind==='water'?'#c6d6cc':'#ffffff',
    roughness:kind==='bronze'?.35:.90,metalness:kind==='bronze'?.70:0,
    ...(surfaceColors[kind]?textureSet(kind):{}),...extra});
  material.userData.archKind=kind;
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms(g),{uContactField:{value:contactField}});
    if(oak||stone){
      for(const [name,photo] of Object.entries(photographs))shader.uniforms[name]={value:photo};
    }
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\n'+shared)
      .replace('#include <project_vertex>',`vArchWorld=(modelMatrix*vec4(transformed,1.)).xyz;
        vArchNormal=normalize(inverseTransformDirection(transformedNormal,viewMatrix));
        #include <project_vertex>`);
    const oakSamplers=oak?'uniform sampler2D veneer,boards,veneerRough,boardsRough,veneerNormal,boardsNormal;':stone?'uniform sampler2D stone,stoneRough,stoneNormal;':'';
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+shared+contactGLSL+oakSamplers)
      .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
        if(vArchWorld.y>uCut)discard;
        float archD=length((vArchWorld-uOrigin)*vec3(1.,.55,1.));
        float archMask=1.-smoothstep(uRadius-.38,uRadius+.38,archD);
        vec3 an=abs(normalize(vArchNormal));
        vec2 metres=an.y>.64?vArchWorld.xz:(an.x>an.z?vArchWorld.zy:vArchWorld.xy);
        vec2 archUV=metres*.5;
        bool floorBoard=an.y>.85&&abs(vArchWorld.y)<.025;
        vec2 timberUV=floorBoard?metres.yx/1.2:${material.userData.longGrain?'metres':'metres.yx'}/.50;
      `)
      .replace('#include <map_fragment>',oak?`
        vec3 wood=floorBoard?texture2D(boards,timberUV).rgb:texture2D(veneer,timberUV).rgb;
        if(floorBoard)wood=wood*.88+vec3(.038,.038,.036);
        diffuseColor.rgb*=mix(vec3(dot(wood,vec3(.2126,.7152,.0722))),wood,.89);
      `:stone?`vec2 stoneUV=metres/1.2;vec3 grain=texture2D(stone,stoneUV).rgb;
        ${kind==='tile'?`vec2 joint=abs(fract(metres/vec2(.60,.90)+.5)-.5)*vec2(.60,.90);float grout=1.-smoothstep(.0008,.0028,min(joint.x,joint.y));grain=mix(grain,grain*.62,grout);`:''}
        diffuseColor.rgb*=grain;`:`#ifdef USE_MAP\n diffuseColor *= texture2D(map,archUV);\n#endif`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        #ifdef USE_ROUGHNESSMAP
        ${(oak&&photographs.veneerNormal&&photographs.boardsNormal)||(stone&&photographs.stoneNormal)?`
          vec3 relief=${oak?'(floorBoard?texture2D(boardsNormal,timberUV):texture2D(veneerNormal,timberUV))':'texture2D(stoneNormal,stoneUV)'}.xyz*2.-1.;
          vec3 edge0=dFdx(-vViewPosition),edge1=dFdy(-vViewPosition);
          vec3 perpendicular0=cross(edge1,normal),perpendicular1=cross(normal,edge0);
          vec2 du=dFdx(${oak?'timberUV':'stoneUV'}),dv=dFdy(${oak?'timberUV':'stoneUV'});
          vec3 tangent=perpendicular0*du.x+perpendicular1*dv.x,bitangent=perpendicular0*du.y+perpendicular1*dv.y;
          float scale=inversesqrt(max(1.e-12,max(dot(tangent,tangent),dot(bitangent,bitangent))));
          mat3 localFrame=mat3(tangent*scale,bitangent*scale,normal);
          normal=normalize(localFrame*normalize(vec3(relief.xy*.60,relief.z)));
        `:`
          float archHeight=texture2D(roughnessMap,archUV).r*${kind==='linen'?'.00065':kind==='tile'?'.001':'.0018'};
          vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),rx=cross(sy,normal),ry=cross(normal,sx);
          float det=dot(sx,rx);
          normal=normalize(max(abs(det),.0000000001)*normal-sign(det)*(dFdx(archHeight)*rx+dFdy(archHeight)*ry));
        `}
        #endif`)
      .replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness;
        #ifdef USE_ROUGHNESSMAP
        ${oak&&photographs.veneerRough&&photographs.boardsRough?'roughnessFactor*=clamp((floorBoard?texture2D(boardsRough,timberUV):texture2D(veneerRough,timberUV)).r,.30,.88);':stone&&photographs.stoneRough?'roughnessFactor*=clamp(texture2D(stoneRough,stoneUV).r,.33,.78);':'roughnessFactor*=texture2D(roughnessMap,archUV).g;'}
        #endif`)
      .replace('#include <aomap_fragment>',`#include <aomap_fragment>
        vec3 worldN=normalize(vArchNormal)*(gl_FrontFacing?1.:-1.);
        float visibility=diffuseVisibility(vArchWorld,worldN);
        reflectedLight.indirectDiffuse*=visibility;
        reflectedLight.indirectSpecular*=mix(.15,1.,visibility);
        reflectedLight.directDiffuse*=mix(1.,visibility,.43);
      `)
      .replace('#include <tonemapping_fragment>',`#include <tonemapping_fragment>
        float boundary=(smoothstep(uRadius-.16,uRadius,archD)-smoothstep(uRadius,uRadius+.16,archD))*.30;
        vec3 provisional=mix(vec3(.9216,.8963,.8393),gl_FragColor.rgb,uInteriorBase);
        gl_FragColor.rgb=mix(provisional,gl_FragColor.rgb,archMask);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.28,.075,.045),boundary);`);
  };
  material.customProgramCacheKey=()=>`arch3-${kind}-${!!material.map}-${!!oak}-${!!material.userData.longGrain}`;
  materials.push(material);return material;
}
const finishCache=new Map();function mat(kind,ids,extra){if(extra)return finish(kind,ids,extra);const k=kind+ids.join(':');if(!finishCache.has(k))finishCache.set(k,finish(kind,ids));return finishCache.get(k);}
function edgeMaterial(ids){const g=groupFor(ids);return new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:uniforms(g),vertexShader:`${shared} void main(){vec4 w=modelMatrix*vec4(position,1.);vArchWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`precision highp float;${shared} void main(){if(vArchWorld.y>uCut+.004)discard;float d=length((vArchWorld-uOrigin)*vec3(1.,.55,1.));float mask=1.-smoothstep(uRadius-.38,uRadius+.38,d);gl_FragColor=vec4(.12,.12,.105,mix(.65,.008,mask)*uInkFade);}`});}
const edgeCache = new Map();
function edges(mesh, ids, threshold=28) {
  const key=ids.join(':');
  if (!edgeCache.has(key)) edgeCache.set(key,edgeMaterial(ids));
  const outline=new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry,threshold),edgeCache.get(key));
  outline.renderOrder=2;
  mesh.add(outline);
}

// Rounded corners retain accurate outside dimensions for the plan footprint.
function roundedBox(width,height,depth,radius) {
  const segments=small?6:8;
  const geom=new THREE.BoxGeometry(2,2,2,segments,segments,segments);
  const pos=geom.attributes.position, normals=geom.attributes.normal;
  const lengths=[width*.5,height*.5,depth*.5];
  const r=Math.min(radius,...lengths.map(n=>n*.93));
  for(let i=0;i<pos.count;i++) {
    const raw=[pos.getX(i),pos.getY(i),pos.getZ(i)];
    const base=raw.map((t,j)=>Math.max(-1,Math.min(1,t*2))*(lengths[j]-r));
    const dir=raw.map(t=>Math.sign(t)*Math.max(0,Math.abs(t)*2-1));
    const normalizer=Math.hypot(...dir)||1;
    const n=dir.map(a=>a/normalizer);
    pos.setXYZ(i,...base.map((a,j)=>a+n[j]*r));
    normals.setXYZ(i,...n);
  }
  geom.computeBoundingSphere();
  return geom;
}

function meshBox(x,z,width,depth,height,kind,id,y=0,options={}) {
  const ids=Array.isArray(id)?id:[id];
  const radius=options.radius??(kind==='linen'&&height>.025?.055:0);
  const geometry=radius?roundedBox(width,height,depth,radius):new THREE.BoxGeometry(width,height,depth);
  const mesh=new THREE.Mesh(geometry,mat(kind,ids,options.material));
  mesh.position.set(...world(x,z,y+height/2));
  mesh.castShadow=!options.material?.transparent;
  if(options.material?.transparent)mesh.material.depthWrite=false;
  mesh.receiveShadow=true;
  if(options.rotation)mesh.rotation.y=options.rotation;
  scene.add(mesh);
  if(options.edges!==false){
    // Soft edges use a light footprint so bedding and seating stay readable on paper.
    if(radius){
      const outlineGeometry=new THREE.BoxGeometry(width,height,depth);
      const group=new THREE.Group();group.geometry=outlineGeometry;edges(group,ids);mesh.add(group);outlineGeometry.dispose();
    }else edges(mesh,ids);
  }
  objects.push(mesh);
  if(options.block)blockers.push({x,z,w:width,d:depth,bottom:y,top:y+height,name:options.name||kind});
  return mesh;
}
function round(x,z,rx,rz,h,kind,id,y=0){const m=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,small?16:28),mat(kind,[id]));m.scale.set(rx,h,rz);m.position.set(...world(x,z,y+h/2));m.castShadow=true;m.receiveShadow=true;scene.add(m);edges(m,[id]);objects.push(m);return m;}
function floorPolygon(room,kind,elevation,ceiling=false) {
  const outline=new THREE.Shape();
  room.poly.forEach(([u,v],i)=>{
    const [x,,z]=world(u,v);
    if(i)outline.lineTo(x,-z);else outline.moveTo(x,-z);
  });
  outline.closePath();
  const geometry=new THREE.ShapeGeometry(outline);
  geometry.rotateX(-Math.PI/2);
  const mesh=new THREE.Mesh(geometry,mat(kind,[room.id],ceiling?{side:THREE.DoubleSide}:undefined));
  mesh.position.y=elevation;
  mesh.receiveShadow=true;
  scene.add(mesh);
  if(!ceiling)edges(mesh,[room.id]);
}
for(const room of rooms) {
  const level=room.floorY??0;
  const kind=['bath2','masterbath','balcony','service','entry'].includes(room.id)?'tile':room.finish;
  floorPolygon(room,kind,level);
  // Covered balconies are kept open at the perimeter. Their soffits, like the
  // interior ceilings, disappear above the architectural cut plane in plan.
  if(room.id!=='recess')floorPolygon(room,'plaster',room.height,true);
}
const walls=wallSchedule();
for(const w of walls){const center=(w.a+w.b)/2,len=w.b-w.a,h=w.top-w.bottom,x=w.axis==='x'?w.fixed:center,z=w.axis==='x'?center:w.fixed;meshBox(x,z,w.axis==='x'?w.thickness:len,w.axis==='x'?len:w.thickness,h,w.owners.includes('store')?'concrete':'plaster',w.owners,w.bottom);
const cap=new THREE.Mesh(new THREE.BoxGeometry(w.axis==='x'?w.thickness:len,.012,w.axis==='x'?len:w.thickness),new THREE.MeshBasicMaterial({color:ink,toneMapped:false,transparent:true,opacity:1}));cap.position.set(...world(x,z,1.2));scene.add(cap);caps.push({mesh:cap,wall:w});}
// A low square-edged skirting meets the plaster. Restrict it to wall feet
// so it stops at doors and never spans an opening or a window with no sill.
for(const wall of walls.filter(w=>w.bottom===0 && w.top>.18)){
  const xWall=wall.axis==='x',c=(wall.a+wall.b)/2;
  const length=wall.b-wall.a;
  if(length<.07)continue;
  for(const sign of [-1,1]){
    const trim=wall.fixed+sign*(wall.thickness/2+.005);
    meshBox(xWall?trim:c,xWall?c:trim,xWall?.011:length,xWall?length:.011,.058,
      'plaster',wall.owners,.002,{material:{color:'#d8cfc1',roughness:.70},edges:false});
  }
}
// Glazing occupies actual openings; traversed routes have translating leaves.
for(const o of openings.filter(o=>['window','slider','pivot','door','fold'].includes(o.type))){const alongZ=o.axis==='x',len=o.b-o.a,h=o.head-o.sill,center=(o.a+o.b)/2,x=alongZ?o.fixed:center,z=alongZ?center:o.fixed;
if(o.type==='window'||o.type==='slider'){
const paneLen=o.type==='slider'?len/2:len,leafCenter=o.type==='slider'?o.a+len*.75:center;const pane=meshBox(alongZ?x:leafCenter,alongZ?leafCenter:z,alongZ?.018:paneLen,alongZ?paneLen:.018,h,'bronze',o.room,o.sill,{material:{color:'#b4c4bc',transparent:true,opacity:.13,metalness:0,roughness:.12},edges:false});if(o.type==='slider')meshBox(alongZ?x:o.a+len*.25,alongZ?o.a+len*.25:z,alongZ?.018:len/2,alongZ?len/2:.018,h,'bronze',o.room,o.sill,{material:{color:'#b4c4bc',transparent:true,opacity:.13,metalness:0,roughness:.12},edges:false});
for(const q of [o.a,o.b])meshBox(alongZ?o.fixed:q,alongZ?q:o.fixed,.035,.035,h,'bronze',o.room,o.sill);
for(const yy of [o.sill,o.head])meshBox(x,z,alongZ?.035:len,alongZ?len:.035,.035,'bronze',o.room,yy);
if(o.type==='slider'){const rail=meshBox(x,z,alongZ?.035:len,alongZ?len:.035,.035,'bronze',o.room,0);sliders.push({pane,base:pane.position.clone(),vector:new THREE.Vector3(alongZ?0:-len/2,0,alongZ?-len/2:0),len:len/2,alongZ,room:o.room});}
}else{
const hingeAtB=o.hingeEnd==='b';
const pin=hingeAtB?o.b:o.a;
const hinge=new THREE.Group();
hinge.position.set(...world(alongZ?o.fixed:pin,alongZ?pin:o.fixed));
const base=(alongZ?-Math.PI/2:0)+(hingeAtB?Math.PI:0);
const swing=o.swing??-1;
hinge.rotation.y=base;
const fold=o.type==='fold', panelWidth=fold?len/2:len;
const material=mat(o.room==='store'?'metal':'oak',[o.room]);
function doorPanel(parent,width){
  const leaf=new THREE.Mesh(new THREE.BoxGeometry(width-.009,o.head-.012,.038),material);
  leaf.position.set(width/2,o.head/2+.006,0);
  leaf.castShadow=true;parent.add(leaf);edges(leaf,[o.room]);
}
doorPanel(hinge,panelWidth);scene.add(hinge);
let joint=null;
if(fold){
  joint=new THREE.Group();joint.position.x=panelWidth;
  hinge.add(joint);doorPanel(joint,panelWidth);
}
const lever=new THREE.Mesh(new THREE.BoxGeometry(.105,.018,.055),mat('bronze',[o.room]));
lever.position.set(panelWidth-.095,1.02,.044);
(joint||hinge).add(lever);
doors.push({hinge,joint,base,swing,type:o.type,opening:o});
// The arc belongs to the jamb. Only the door leaf and its handle rotate.
const pts=[];
for(let i=0;i<=28;i++){
  const a=i/28*Math.PI/2*swing;
  pts.push(new THREE.Vector3(panelWidth*Math.cos(a),.026,-panelWidth*Math.sin(a)));
}
const arc=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:'#9b968a',transparent:true,opacity:.6}));
arc.position.copy(hinge.position);arc.rotation.y=base;scene.add(arc);labelMaterials.push(arc.material);
}}
// All furnishings are procedurally built into this scene so the plan and the walk stay registered.
const {furnishHome}=await import('./furnishings.mjs');
const contextOnlyMeshes=furnishHome({THREE,scene,world,mat,meshBox,round,edges,blockers,small});
// Smooth ceramics and turned furniture can have no sharp edge at all. Recover
// their plan contours from the actual mesh vertices after furniture placement.
function addPlanFootprints() {
  const paperLine=new THREE.LineBasicMaterial({color:'#78786a',toneMapped:false,transparent:true,depthWrite:false});
  paperLine.userData.paperOpacity=.72;
  labelMaterials.push(paperLine);
  const eligible=[];scene.updateMatrixWorld(true);
  scene.traverse(part=>{if(part.isMesh && part.userData.planOutline)eligible.push(part);});
  const cross=(o,a,b)=>(a.x-o.x)*(b.z-o.z)-(a.z-o.z)*(b.x-o.x);
  for(const part of eligible){
    const pos=part.geometry.attributes.position,vertices=[],seen=new Set();
    let y=-Infinity;
    for(let i=0;i<pos.count;i++){
      const p=new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(part.matrixWorld);
      const key=Math.round(p.x*1000)+','+Math.round(p.z*1000);y=Math.max(y,p.y);
      if(!seen.has(key)){vertices.push(p);seen.add(key);}
    }
    if(vertices.length<3)continue;
    vertices.sort((a,b)=>a.x-b.x||a.z-b.z);
    function half(points){
      const hull=[];for(const point of points){
        while(hull.length>1&&cross(hull.at(-2),hull.at(-1),point)<=.000001)hull.pop();
        hull.push(point);
      }
      hull.pop();return hull;
    }
    const hull=[...half(vertices),...half(vertices.reverse())];
    if(hull.length<3)continue;
    const points=hull.map(p=>new THREE.Vector3(p.x,y+.003,p.z));
    const line=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),paperLine);
    line.renderOrder=2;scene.add(line);
  }
}
addPlanFootprints();
for(const slider of sliders){
  const pull=new THREE.Mesh(new THREE.BoxGeometry(.029,.28,.047),mat('bronze',[slider.room]));
  pull.position.set(slider.alongZ?.036:slider.len*.42,0,slider.alongZ?slider.len*.42:.036);
  slider.pane.add(pull);
}
const bathroomReflections = prepareMirrors(scene,renderer,small);
// Labels and annotations occupy ground-oriented planes; the geometry remains registered.
function textPlane(text,x,z,width=1.6,options={}) {
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=192;
  const context=canvas.getContext('2d');
  context.fillStyle=options.color||ink;context.textAlign='center';context.textBaseline='middle';
  const lines=text.split('\n');
  lines.forEach((line,i)=>{
    context.font=`${i===0?'500 65px':'56px'} monospace`;
    context.fillText(line,256,lines.length===1?96:62+i*69,495);
  });
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  // These are ink marks on the drawing. Their X/Z positions follow the model,
  // while the top annotation layer stays legible above the etched geometry.
  const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthTest:false,
    depthWrite:false,side:THREE.DoubleSide,toneMapped:false,opacity:1});
  const label=new THREE.Mesh(new THREE.PlaneGeometry(width,width*192/512),material);
  label.rotation.x=-Math.PI/2;label.position.set(...world(x,z,options.y??.055));
  label.renderOrder=8;scene.add(label);labelMaterials.push(material);return label;
}
for(const room of rooms) {
  const names={living:'LIVING / DINING',entry:'ACCESS BALCONY',recess:'AIR-CON LEDGE',masterbath:'BATH / W.C. 1',bath2:'BATH / W.C. 2',store:'STORE / PANTRY',service:'SERVICE BALCONY'};
  const widths={entry:1.52,recess:1.72,bedroom2:1.67,bedroom3:1.65,bath2:1.30,masterbath:1.30,service:1.62,store:1.35,balcony:1.50};
  textPlane(names[room.id]||room.name.toUpperCase(),...room.label,widths[room.id]??1.90);
}
const annotationMat=new THREE.LineBasicMaterial({color:red,transparent:true,opacity:.85});labelMaterials.push(annotationMat);
function line(points,m=annotationMat){const obj=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points.map(([x,z])=>new THREE.Vector3(...world(x,z,.07)))),m);scene.add(obj);}
// Locate the dimension baseline 0.38 m from the referenced face on every side.
// The red label reports the owner's approximate clear span inside the wall faces.
function dimension(axis, first, last, edge, direction, label) {
  const baseline=edge+direction*.38;
  const point=(along,across)=>axis==='x'?[along,across]:[across,along];
  line([point(first,baseline),point(last,baseline)]);
  for (const end of [first,last]) {
    line([point(end,edge+direction*.06),point(end,baseline+direction*.115)]);
    line([point(end-.06,baseline+.06),point(end+.06,baseline-.06)]);
  }
  const center=point((first+last)/2,baseline+direction*.16);
  const text=textPlane(label,center[0],center[1],1.55,{color:red});
  if (axis==='z') text.rotation.z=Math.PI/2;
}
// The dimension endpoints follow the overall chains printed on the supplied drawing.
dimension('x',0,11.20,0,-1,'11.20 m');
dimension('z',0,13.25,0,-1,'13.25 m');
// This graphic scale follows the geometry and is independent of browser zoom.
const scaleMaterial=[paper,ink].map(color=>new THREE.MeshBasicMaterial({color,toneMapped:false,transparent:true}));
for(let i=0;i<4;i++){
  const bar=new THREE.Mesh(new THREE.BoxGeometry(.50,.006,.075),scaleMaterial[(i+1)%2]);
  bar.position.set(...world(.36+i*.50,1.47,.045));scene.add(bar);
}
labelMaterials.push(...scaleMaterial);
textPlane('0       1       2 m',1.10,1.77,2.10);
let sectionHeight=1.2;let lastW=0,lastH=0,lastUnits=0;function render(units,{forceSheet=false}={}){lastUnits=units;const r=frame.getBoundingClientRect(),w=Math.max(1,Math.round(r.width)),h=Math.max(1,Math.round(r.height));if(w!==lastW||h!==lastH){renderer.setSize(w,h,false);camera.aspect=w/h;lastW=w;lastH=h;}const state=sample(units,camera.aspect);
for(const mesh of contextOnlyMeshes)mesh.visible=landingVisible(state);
camera.near=cameraNear(state.eye[1]);
const lens=frameLens(state,camera.aspect);
camera.fov=lens.fov;camera.position.set(...state.eye);camera.up.set(0,1,0);
camera.lookAt(state.eye[0]+lens.direction[0],state.eye[1]+lens.direction[1],state.eye[2]+lens.direction[2]);
camera.updateProjectionMatrix();camera.projectionMatrix.elements[9]+=lens.shift;
camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();camera.updateMatrixWorld();
const lift=smooth((units-110)/300),returnCut=1-smooth((units-(duration-290))/180);cut.value=1.2+(3.2-1.2)*Math.min(lift,returnCut);cut.value=THREE.MathUtils.lerp(cut.value,sectionHeight,state.sectionMix??0);if(forceSheet)cut.value=sectionHeight;scene.background.copy(paperColor).lerp(skyColor,(1-state.sheet)*.9);inkFade.value=.8+.2*state.sheet;
occupiedShade.value=occupiedMaterialBase(units);
for(const g of groups.values()){let best=-1,room;for(const id of g.ids){const rr=roomReveal(id,units);if(rr>best){best=rr;room=rooms.find(r=>r.id===id);}}g.radius.value=-1+best*9;g.origin.value.set(...world(...room.origin,.35));}
for (const cap of caps) {
  const clearance=cut.value-cap.wall.top;
  cap.mesh.visible=cut.value>cap.wall.bottom && clearance<.018;
  if (cap.mesh.visible) {
    cap.mesh.position.y=Math.min(cut.value,cap.wall.top)+.004;
    cap.mesh.material.opacity=1-smooth(clearance/.018);
  }
}
for(const m of labelMaterials)m.opacity=(m.userData.paperOpacity??1)*Math.max(state.sheet,state.sectionMix??0);const doorOpen=openingAmount('slider',units);for(const d of doors){
  const travel=d.swing*openingAmount(d.type,units)*(d.joint?86:90)*Math.PI/180;
  d.hinge.rotation.y=d.base+travel;
  if(d.joint)d.joint.rotation.y=-2*travel;
}
for(const s of sliders)s.pane.position.copy(s.base).addScaledVector(s.vector,doorOpen);
// Graphic scale uses standard materials but should stay an ink annotation in the final sheet.
renderer.shadowMap.autoUpdate=state.sheet<.95;photographicLight.update(state);bathroomReflections.update(camera,state);renderer.render(scene,camera);return state;}
const photographicLight=roomLighting(scene,bathroomReflections.materials,()=>render(lastUnits),small);
render(0);
return {renderer,scene,camera,capabilities,render,photographicLight,rooms,walls,blockers,cut,setSectionHeight(value){sectionHeight=value;},snapshot(){return {eye:camera.position.toArray(),target:sample(lastUnits,camera.aspect).target,cut:cut.value,doors:doors.map(d=>d.hinge.rotation.y),sliders:sliders.map(s=>s.pane.position.toArray()),reveals:[...groups.values()].map(g=>g.radius.value),caps:caps.filter(c=>c.mesh.visible).length};},get units(){return lastUnits;},dispose(){photographicLight.dispose();bathroomReflections.dispose();renderer.dispose();for(const m of materials)m.dispose();}};
}

import * as THREE from './three.module.min.js';
import {chapters,smooth,roomLightDeparture} from './model.mjs';
import {radianceViews} from './radiance-views.mjs';

// Each Cycles image records outgoing light from the actual chapter eye.
// Reproject through the world position of the currently rasterized surface.
// The tight eye gate prevents assigning old visibility across a doorway.
export function roomLighting(scene,extraMaterials,refresh,small) {
  const uniforms={
    photoMap:{value:null},photoMatrix:{value:new THREE.Matrix4()},
    photoEye:{value:new THREE.Vector3()},photoWeight:{value:0}
  };
  const include='varying vec3 r74PhotoWorld;';
  const code=include+'uniform sampler2D photoMap;uniform mat4 photoMatrix;uniform vec3 photoEye;uniform float photoWeight;';
  function attach(material) {
    if(material.userData.hasRoomLighting)return;
    material.userData.hasRoomLighting=true;
    const previous=material.onBeforeCompile, key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>key+'-room-light-v1';
    material.onBeforeCompile=function(shader,renderer) {
      previous.call(this,shader,renderer);
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader=include+'\n'+shader.vertexShader.replace(/}\s*$/,'r74PhotoWorld=(modelMatrix*vec4(position,1.)).xyz;\n}');
      const mask=shader.fragmentShader.includes('float archMask=')?'archMask':'1.';
      shader.fragmentShader=code+'\n'+shader.fragmentShader.replace('#include <colorspace_fragment>',`
      if(photoWeight>.0001 && distance(photoEye,cameraPosition)<.071){
        vec4 pp=photoMatrix*vec4(r74PhotoWorld,1.);
        if(pp.w>0. && ${mask}>.001){
          vec2 uv=pp.xy/pp.w*.5+.5;
          float border=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
          float weight=photoWeight*${mask}*smoothstep(.001,.04,border);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,texture2D(photoMap,uv).rgb,weight);
        }
      }
      #include <colorspace_fragment>`);
    };
  }
  scene.traverse(mesh=>{
    if(mesh.isMesh&&(mesh.material.userData.archKind||mesh.name==='Illustrative garden daylight'))attach(mesh.material);
  });
  for(const m of extraMaterials)attach(m);
  const views=chapters.filter(c=>c.ground).map(chapter=>{
    const id=chapter.chapterName==='Dining'?'dining':chapter.room;
    const data=radianceViews[id];
    if(!data)return null;
    const cam=new THREE.PerspectiveCamera(data.fov,data.aspect,.035,200);
    cam.matrixWorld.fromArray(data.matrix);cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    cam.projectionMatrix.elements[9]=data.shift;
    return {id,url:data.url,chapter,eye:new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld),
      matrix:cam.projectionMatrix.multiply(cam.matrixWorldInverse),status:'idle',texture:null,promise:null};
  }).filter(Boolean);
  let selected=null, disposed=false,lastUse=0;
  function load(view) {
    if(!view||view.status==='failed')return Promise.resolve();
    view.used=++lastUse;
    if(view.promise)return view.promise;
    view.status='loading';
    view.promise=new THREE.TextureLoader().loadAsync(view.url).then(texture=>{
      if(disposed){texture.dispose();return;}
      if(small&&texture.image.width>1536){
        const c=document.createElement('canvas');c.width=1536;c.height=Math.round(texture.image.height*1536/texture.image.width);
        c.getContext('2d').drawImage(texture.image,0,0,c.width,c.height);texture.image=c;
      }
      texture.colorSpace=THREE.SRGBColorSpace;texture.generateMipmaps=true;texture.needsUpdate=true;
      view.texture=texture;view.status='ready';
      const cached=views.filter(v=>v.texture&&v!==selected&&v!==view).sort((a,b)=>b.used-a.used);
      for(const v of cached.slice(small?1:3)){v.texture.dispose();v.texture=null;v.promise=null;v.status='idle';}
      if(view===selected)requestAnimationFrame(()=>{if(!disposed)refresh();});
    }).catch(()=>{view.status='failed';});
    return view.promise;
  }
  function nearest(units){
    return views.find(v=>units>=v.chapter.start && units<=v.chapter.end+roomLightDeparture+16);
  }
  function update(state){
    const v=selected=nearest(state.units);
    uniforms.photoWeight.value=0;
    if(!v||state.sectionMix>.001)return;
    load(v);if(!v.texture)return;
    const delta=v.eye.distanceTo(new THREE.Vector3(...state.eye));
    const settle=v.id==='entry' ? smooth((state.units-v.chapter.arrive-72)/24) : smooth((state.units-v.chapter.arrive+12)/53);
    const time=settle*(1-smooth((state.units-v.chapter.end)/roomLightDeparture));
    uniforms.photoWeight.value=time*(1-smooth((delta-.007)/.058));
    uniforms.photoMap.value=v.texture;uniforms.photoEye.value.copy(v.eye);uniforms.photoMatrix.value.copy(v.matrix);
  }
  return {update,prewarm:units=>load(nearest(units)),status:()=>({id:selected?.id,status:selected?.status,weight:uniforms.photoWeight.value}),
    dispose(){disposed=true;for(const v of views)v.texture?.dispose();}};
}

import * as THREE from './three.module.min.js';

// The field is a diffuse visibility approximation in apartment-world metres.
// Sampling three footprint sizes preserves narrow contact shadows and softens
// occlusion progressively around walls, bedsteads and cabinetry.
const lower = new THREE.Vector3(-6.45,-.36,-7.50);
const span = new THREE.Vector3(13.0,3.88,15.3);
export function prepareContactField(scene,small,cut) {
  const width=small?96:128, height=small?30:39, depth=small?96:128;
  const texture=new THREE.Data3DTexture(new Uint8Array(4),1,1,1);
  texture.format=THREE.RGBAFormat;texture.type=THREE.UnsignedByteType;
  texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.unpackAlignment=1;texture.needsUpdate=true;
  const before=scene.onBeforeRender;
  scene.onBeforeRender=function(...args){
    // The ceiling must occlude sunlight over the occupied rooms. In section
    // view its cut-away geometry also releases its shadow from the sheet.
    const roofs=[];
    scene.traverse(mesh=>{
      if(mesh.isMesh && mesh.geometry.type==='ShapeGeometry' && mesh.position.y>2.2 && mesh.material.isMeshStandardMaterial){
        mesh.material.shadowSide=THREE.DoubleSide;mesh.receiveShadow=true;roofs.push(mesh);
      }
    });
    const updateRoofs=()=>{for(const roof of roofs)roof.castShadow=cut.value>roof.position.y+.002;};
    updateRoofs();scene.onBeforeRender=function(...renderArgs){updateRoofs();before.apply(scene,renderArgs);};
    const dimensions=[width,height,depth], pitch=span.toArray().map((v,i)=>v/dimensions[i]);
    const base=lower.toArray();
    const voxels=new Uint8Array(width*height*depth), box=new THREE.Box3(), p=new THREE.Vector3();
    const size=new THREE.Vector3(),inv=new THREE.Matrix4();
    scene.updateMatrixWorld(true);
    scene.traverse(mesh=>{
      if(!mesh.isMesh || !mesh.material?.isMeshStandardMaterial || mesh.material.transparent || !mesh.geometry) return;
      if(mesh.parent?.userData?.movable || mesh.parent?.isGroup && mesh.geometry.type==='BoxGeometry' && mesh.parent.parent?.isScene) return;
      const geometry=mesh.geometry;geometry.computeBoundingBox();
      const local=geometry.boundingBox;box.copy(local).applyMatrix4(mesh.matrixWorld);box.getSize(size);
      // Ground and overhead sheets have polygon footprints and unilateral thickness.
      // Walls, skirtings and furniture contribute the remaining occlusion.
      if(size.y<.02 && (box.max.y<.04 || box.min.y>2.35)) return;
      if(size.lengthSq()<.025 || size.x*size.y*size.z>70) return;
      const lo=box.min.toArray().map((v,i)=>Math.max(0,Math.floor((v-base[i])/pitch[i]-.3)));
      const hi=box.max.toArray().map((v,i)=>Math.min(dimensions[i]-1,Math.floor((v-base[i])/pitch[i]+.3)));
      inv.copy(mesh.matrixWorld).invert();const e=inv.elements;
      const pad=[0,1,2].map(i=>.023*Math.hypot(e[i],e[4+i],e[8+i]));
      for(let z=lo[2];z<=hi[2];z++)for(let y=lo[1];y<=hi[1];y++)for(let x=lo[0];x<=hi[0];x++){
        const i=x+width*(y+height*z);if(voxels[i])continue;
        p.set(base[0]+(x+.5)*pitch[0],base[1]+(y+.5)*pitch[1],base[2]+(z+.5)*pitch[2]).applyMatrix4(inv);
        if(p.x<local.min.x-pad[0]||p.y<local.min.y-pad[1]||p.z<local.min.z-pad[2]||p.x>local.max.x+pad[0]||p.y>local.max.y+pad[1]||p.z>local.max.z+pad[2]) continue;
        if(geometry.type==='CylinderGeometry'){
          const xRadius=(local.max.x-local.min.x)*.5,zRadius=(local.max.z-local.min.z)*.5;
          if((p.x/xRadius)**2+(p.z/zRadius)**2>1.05)continue;
        }
        voxels[i]=1;
      }
    });
    // A summed volume makes each radius independent of the number of samples.
    const sy=width+1,sz=sy*(height+1),integral=new Int32Array(sz*(depth+1));
    for(let z=1;z<=depth;z++)for(let y=1;y<=height;y++){
      let row=0;
      for(let x=1;x<=width;x++){
        const i=x+y*sy+z*sz;
        row+=voxels[x-1+width*(y-1+height*(z-1))];
        integral[i]=row+integral[i-sy]+integral[i-sz]-integral[i-sy-sz];
      }
    }
    const rgba=new Uint8Array(width*height*depth*4),radii=small?[1,3,7]:[2,4,9];
    for(let z=0;z<depth;z++)for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const i=4*(x+width*(y+height*z));
      for(let k=0;k<3;k++){
        const r=radii[k],x0=Math.max(0,x-r),x1=Math.min(width,x+r+1),y0=Math.max(0,y-r),y1=Math.min(height,y+r+1),z0=Math.max(0,z-r),z1=Math.min(depth,z+r+1);
        const a=y0*sy,b=y1*sy,c=z0*sz,d=z1*sz;
        const count=integral[x1+b+d]-integral[x0+b+d]-integral[x1+a+d]-integral[x1+b+c]+integral[x0+a+d]+integral[x0+b+c]+integral[x1+a+c]-integral[x0+a+c];
        rgba[i+k]=255*count/((x1-x0)*(y1-y0)*(z1-z0));
      }
      rgba[i+3]=255;
    }
    texture.image={data:rgba,width,height,depth};texture.needsUpdate=true;
    before.apply(scene,args);
  };
  return texture;
}
export const contactGLSL=`
uniform highp sampler3D uContactField;
vec3 fieldUV(vec3 p){return (p-vec3(-6.45,-.36,-7.50))/vec3(13.0,3.88,15.3);}
float diffuseVisibility(vec3 p,vec3 n){
  float nearField=texture(uContactField,fieldUV(p+n*.105)).r;
  float midField=texture(uContactField,fieldUV(p+n*.27)).g;
  float wideField=texture(uContactField,fieldUV(p+n*.57)).b;
  return clamp(exp(-3.1*nearField-2.7*midField-1.55*wideField),.20,1.);
}
`;

async function readMap(url,srgb,renderer,small) {
  try {
    const tex=await new THREE.TextureLoader().loadAsync(url);
    if(small && tex.image.width>1024){
      const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*tex.image.height/tex.image.width);
      const ctx=c.getContext('2d');ctx.drawImage(tex.image,0,0,c.width,c.height);tex.image=c;tex.needsUpdate=true;
    }
    tex.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
    tex.anisotropy=Math.min(small?2:8,renderer.capabilities.getMaxAnisotropy());return tex;
  }catch{return null;}
}
export async function setupDaylight(scene,renderer,small,capabilities,cut) {
  const [veneer,boards,outside,veneerRough,boardsRough,veneerNormal,boardsNormal,stone,stoneRough,stoneNormal]=await Promise.all([
    readMap('assets/oak-veneer.webp',true,renderer,small),readMap('assets/oak-boards.webp',true,renderer,small),
    readMap('assets/daylight-garden.webp',true,renderer,small),readMap('assets/oak-veneer-rough.webp',false,renderer,small),
    readMap('assets/oak-boards-rough.webp',false,renderer,small),readMap('assets/oak-veneer-normal.webp',false,renderer,small),
    readMap('assets/oak-boards-normal.webp',false,renderer,small),readMap('assets/honed-stone.webp',true,renderer,small),
    readMap('assets/honed-stone-rough.webp',false,renderer,small),readMap('assets/honed-stone-normal.webp',false,renderer,small)]);
  const sky=new THREE.HemisphereLight('#e5edf3','#dfcbb1',1.06);scene.add(sky);
  const sun=new THREE.DirectionalLight('#fff1dc',2.12);sun.position.set(-4.8,6.3,-13);sun.castShadow=true;
  sun.shadow.mapSize.setScalar(small?1024:2048);Object.assign(sun.shadow.camera,{left:-8.3,right:8.3,top:8.3,bottom:-8.3,near:.3,far:34});
  sun.shadow.radius=3.8;sun.shadow.bias=-.00012;sun.shadow.normalBias=.012;scene.add(sun,sun.target);
  // A broad window contributes a cool sky component. Offsetting these sources
  // toward the aperture gives near and far surfaces different illuminance.
  for(const [x,z,power,distance] of [[-1.87,-6.30,5.6,7],[1.1,-6.30,5.8,7],[4.13,-3.73,8.2,9],[-4.3,-2.0,6.1,7],[-4.35,5.6,4.3,6]]){
    const light=new THREE.PointLight('#edf4ff',power,distance,2);light.position.set(x,2.28,z);scene.add(light);
  }
  for(const [x,z,power] of [[.05,5.18,5.3],[-1.35,1.54,4.0],[-1.48,3.25,3.8],[2.56,4.73,3.7],[2.68,.40,3.2]]){
    const fill=new THREE.PointLight('#ffe2bc',power,5,2);fill.position.set(x,2.20,z);scene.add(fill);
  }
  if(outside){
    outside.mapping=THREE.EquirectangularReflectionMapping;
    if(capabilities.halfFloat){scene.environment=outside;scene.environmentIntensity=.24;scene.environmentRotation.y=1.65;}
    const mat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{scenery:{value:outside},uShellCut:cut},
      vertexShader:`varying vec3 vSceneRay;void main(){vec4 w=modelMatrix*vec4(position,1.);vSceneRay=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader:`uniform sampler2D scenery;uniform float uShellCut;varying vec3 vSceneRay;void main(){if(cameraPosition.y>3.16||uShellCut<2.2)discard;vec3 d=normalize(vSceneRay+cameraPosition-vec3(0.,1.56,0.));vec2 uv=vec2(fract(.77+atan(d.x,-d.z)/6.2831853),clamp(.535+asin(d.y)/3.1415927,.03,.995));vec3 c=texture2D(scenery,uv).rgb;c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.73);float visibility=smoothstep(2.2,3.12,uShellCut);gl_FragColor=vec4(mix(vec3(.77,.80,.78),c*1.38+vec3(.075,.087,.094),visibility),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});
    const dome=new THREE.Mesh(new THREE.SphereGeometry(10.8,64,32),mat);dome.position.y=1.56;dome.name='Illustrative garden daylight';dome.renderOrder=-100;scene.add(dome);
  }
  return {veneer,boards,veneerRough,boardsRough,veneerNormal,boardsNormal,stone,stoneRough,stoneNormal};
}

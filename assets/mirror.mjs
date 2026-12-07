import * as THREE from './three.module.min.js';

// The two bathrooms have fixed, vertical mirrors. Render the same room from its
// reflected eye. An oblique near plane removes the wall behind the silvering.
export function prepareMirrors(scene, renderer, coarse) {
  const surfaces = [];
  scene.traverse(object => { if (object.userData.archMirror) surfaces.push(object); });
  const virtual = new THREE.PerspectiveCamera();
  const transform = new THREE.Matrix4();
  const reflectionClip = new THREE.Plane();
  const clip = new THREE.Vector4(), corner = new THREE.Vector4();
  const mirrorEye = new THREE.Vector3(), target = new THREE.Vector3(), position = new THREE.Vector3();
  const normal = new THREE.Vector3(0,0,-1), up = new THREE.Vector3(), direction = new THREE.Vector3();
  const targets = surfaces.map(() => {
    const extent = coarse ? 448 : 768;
    const target = new THREE.WebGLRenderTarget(extent,extent,{depthBuffer:true,generateMipmaps:false});
    target.texture.colorSpace = THREE.LinearSRGBColorSpace;
    return target;
  });
  const materials = targets.map(buffer => new THREE.ShaderMaterial({
    uniforms:{reflected:{value:buffer.texture},matrix:{value:new THREE.Matrix4()}},
    vertexShader:`uniform mat4 matrix; varying vec4 photoUV; void main(){vec4 world=modelMatrix*vec4(position,1.);photoUV=matrix*world;gl_Position=projectionMatrix*viewMatrix*world;}`,
    fragmentShader:`uniform sampler2D reflected;varying vec4 photoUV;void main(){vec3 light=texture2DProj(reflected,photoUV).rgb;gl_FragColor=vec4(light*vec3(.94,.96,.945)+vec3(.007),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
    side:THREE.DoubleSide
  }));
  const original=surfaces.map(mesh=>mesh.material);
  const bias = new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
  function update(camera, state) {
    const room = state.chapter.room;
    for(let index=0;index<surfaces.length;index++) {
      const mesh = surfaces[index];
      mesh.material = original[index];
      if(!['masterbath','bath2','entry'].includes(room) || state.sheet>.05 || state.sectionMix>.01 || camera.position.y>2.3) continue;
      mesh.getWorldPosition(position);
      normal.set(0,0,1).applyQuaternion(mesh.getWorldQuaternion(new THREE.Quaternion())).normalize();
      if (position.distanceTo(camera.position)>2.95 || direction.copy(camera.position).sub(position).dot(normal)<.02) continue;
      mirrorEye.copy(camera.position).sub(position).reflect(normal).add(position);
      camera.getWorldDirection(direction).reflect(normal);
      up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(normal);
      virtual.position.copy(mirrorEye);virtual.up.copy(up);virtual.lookAt(target.copy(mirrorEye).add(direction));
      virtual.near=camera.near;virtual.far=camera.far;virtual.updateMatrixWorld();virtual.projectionMatrix.copy(camera.projectionMatrix);
      transform.copy(bias).multiply(virtual.projectionMatrix).multiply(virtual.matrixWorldInverse);
      materials[index].uniforms.matrix.value.copy(transform);
      reflectionClip.setFromNormalAndCoplanarPoint(normal,position).applyMatrix4(virtual.matrixWorldInverse);
      clip.set(reflectionClip.normal.x,reflectionClip.normal.y,reflectionClip.normal.z,reflectionClip.constant);
      const p=virtual.projectionMatrix.elements;
      corner.set((Math.sign(clip.x)+p[8])/p[0],(Math.sign(clip.y)+p[9])/p[5],-1,(1+p[10])/p[14]);
      clip.multiplyScalar(2/clip.dot(corner));p[2]=clip.x;p[6]=clip.y;p[10]=clip.z+1-.0005;p[14]=clip.w;
      virtual.projectionMatrixInverse.copy(virtual.projectionMatrix).invert();
      const savedTarget=renderer.getRenderTarget(),savedShadows=renderer.shadowMap.autoUpdate;
      mesh.visible=false;renderer.shadowMap.autoUpdate=false;
      try {renderer.setRenderTarget(targets[index]);renderer.clear();renderer.render(scene,virtual);}
      finally {renderer.setRenderTarget(savedTarget);renderer.shadowMap.autoUpdate=savedShadows;mesh.visible=true;}
      mesh.material=materials[index];
    }
  }
  return {update,materials,dispose(){for(const t of targets)t.dispose();for(const m of materials)m.dispose();}};
}

// The components are drawn in local joinery axes. Each is placed once in
// the traced plan, with the same world transform applied to its collision bounds.
export function furnishHome({THREE,scene,world:planWorld,mat,meshBox:sceneBox,edges,blockers,small}) {
  const world=(u,v,y=0)=>[-u,y,v];
  function meshBox(x,z,w,d,h,kind,id,y=0,options={}){
    const part=sceneBox(0,0,w,d,h,kind,id,y,options);
    part.position.set(...world(x,z,y+h/2));return part;
  }
  function place(x,z,ox,oz,yaw,build,elevation=0) {
    const first=scene.children.length,firstBlock=blockers.length;build();
    const transform=new THREE.Matrix4().makeRotationY(yaw);
    transform.premultiply(new THREE.Matrix4().makeTranslation(...planWorld(x,z,elevation)));
    transform.multiply(new THREE.Matrix4().makeTranslation(ox,0,-oz));
    for(const mesh of scene.children.slice(first))mesh.applyMatrix4(transform);
    const origin=planWorld(0,0),c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw));
    for(const b of blockers.slice(firstBlock)){
      const p=new THREE.Vector3(...world(b.x,b.z)).applyMatrix4(transform);
      const w=b.w*c+b.d*s,d=b.w*s+b.d*c;
      Object.assign(b,{x:p.x-origin[0],z:p.z-origin[2],w,d,bottom:b.bottom+elevation,top:b.top+elevation});
    }
  }
  const PI=Math.PI, TAU=2*PI, up=new THREE.Vector3(0,1,0);
  const satin={color:'#c1beb7',metalness:.91,roughness:.26};
  const black={color:'#302e2a',metalness:.30,roughness:.38};
  const bone={color:'#f1ece1',roughness:.2,metalness:.02};
  const cache=new Map();
  function material(kind,id,properties={}) {
    const key=kind+':'+id+':'+JSON.stringify(properties);
    if(!cache.has(key))cache.set(key,mat(kind,[id],properties));
    return cache.get(key);
  }
  function asset(geom,kind,id,x,z,y,properties={},outline=false) {
    const m=new THREE.Mesh(geom,material(kind,id,properties));
    m.position.set(...world(x,z,y));m.castShadow=true;m.receiveShadow=true;scene.add(m);
    if(outline)edges(m,[id],45);
    return m;
  }
  function panel(x,z,w,d,h,kind,id,y,properties={},radius=.006,outline=false) {
    return meshBox(x,z,w,d,h,kind,id,y,{material:properties,radius,edges:outline});
  }
  function rowBounds(x,z,w,d,height,name) { blockers.push({x,z,w,d,bottom:0,top:height,name}); }
  function surfaceGeom(columns,rows,formula) {
    const coords=[],triangles=[];
    for(let v=0;v<=rows;v++)for(let u=0;u<=columns;u++)coords.push(...formula(u/columns,v/rows));
    for(let v=0;v<rows;v++)for(let u=0;u<columns;u++){
      const a=v*(columns+1)+u,b=a+columns+1;
      triangles.push(a,b,a+1,a+1,b,b+1);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));g.setIndex(triangles);g.computeVertexNormals();return g;
  }
  function spun(x,z,y,profile,kind,id,properties={},stretch=1) {
    const geometry=new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),small?32:48);
    const m=asset(geometry,kind,id,x,z,y,{side:THREE.DoubleSide,...properties});
    m.scale.z=stretch;
    const radius=Math.max(...profile.map(p=>p[0]));
    // Small smooth rims have no hard edge for EdgesGeometry. Mark contact
    // profiles for a projected plan outline from the very same vertices.
    m.userData.planOutline=(kind==='oak'&&y>.35&&y<.85&&radius>.14)||
      (kind==='travertine'&&radius>.18)||(kind==='ceramic'&&radius>.18&&(y>.4||y===0))||
      (kind==='linen'&&radius>.19&&y===0);
    return m;
  }
  function post(a,b,r0,r1,kind,id,properties={}) {
    const p=new THREE.Vector3(...world(a[0],a[1],a[2])),q=new THREE.Vector3(...world(b[0],b[1],b[2]));
    const direction=q.clone().sub(p);
    const grain=kind==='oak'&&Math.abs(direction.y)>.75*direction.length()?{...properties,userData:{longGrain:true}}:properties;
    const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,direction.length(),10),material(kind,id,grain));
    m.position.copy(p).lerp(q,.5);m.quaternion.setFromUnitVectors(up,direction.normalize());m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;
  }
  function lineTube(points,radius,kind,id,properties={},closed=false) {
    const line=new THREE.CatmullRomCurve3(points.map(([x,z,y])=>new THREE.Vector3(...world(x,z,y))),closed,'centripetal');
    const mesh=new THREE.Mesh(new THREE.TubeGeometry(line,Math.max(12,points.length*2),radius,6,closed),material(kind,id,properties));mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;
  }
  function ring(x,z,y,r,t,kind,id,properties={},axis='y') {
    const m=asset(new THREE.TorusGeometry(r,t,8,40),kind,id,x,z,y,properties);
    if(axis==='y')m.rotation.x=PI/2;if(axis==='x')m.rotation.y=PI/2;return m;
  }
  function book(x,z,w,d,id,y,color,angle=0) {
    const lower=panel(x,z,w,d,.003,'leather',id,y,{color,roughness:.94},.001);lower.rotation.y=angle;
    const paper=panel(x,z,w-.009,d-.006,.023,'paper',id,y+.003,{color:'#d7cdbb',roughness:.91},.001);paper.rotation.y=angle;
    const cover=panel(x,z,w,d,.003,'leather',id,y+.026,{color,roughness:.95},.001);cover.rotation.y=angle;
    const band=panel(x-.01*Math.sin(angle),z+.01*Math.cos(angle),w*.50,d*.035,.001,'ink',id,y+.029,{color:'#bbaa88',roughness:.72},0);band.rotation.y=angle;
  }
  // A closed, two-sided cotton envelope with a tapered flange and quilting creases.
  // The upper and lower faces meet along the piping line instead of a rigid vertical edge.
  function pillow(x,z,y,w,d,h,id,color,tilt=0,roll=0) {
    const pos=[],ind=[],seam=[];const nu=small?22:32,nv=small?16:22;
    function profile(u,v,face){
      const shape=Math.pow(Math.max(0,(1-u*u)*(1-v*v)),.47);
      const pinches=(.012*Math.cos(19*v+2*u)*Math.exp(-6*(1-Math.abs(u)))+.007*Math.sin(23*u-3*v)*Math.exp(-6*(1-Math.abs(v))))*shape;
      return [u*w*.5*(1-.055*v**6),face*(h*.50*shape+pinches),v*d*.5*(1-.065*u**6)];
    }
    for(const side of [1,-1]){
      const offset=pos.length/3;
      for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)pos.push(...profile(i/nu*2-1,j/nv*2-1,side));
      for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
        const a=offset+j*(nu+1)+i,b=a+nu+1;
        if(side===1)ind.push(a,b,a+1,a+1,b,b+1);else ind.push(a,a+1,b,a+1,b+1,b);
      }
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ind);g.computeVertexNormals();
    const m=asset(g,'linen',id,x,z,y,{color,side:THREE.DoubleSide});m.rotation.set(tilt,0,roll);
    for(let i=0;i<12;i++)seam.push(profile(-1+i/6,-1,1));for(let i=0;i<12;i++)seam.push(profile(1,-1+i/6,1));
    for(let i=0;i<12;i++)seam.push(profile(1-i/6,1,1));for(let i=0;i<12;i++)seam.push(profile(-1,1-i/6,1));
    const piping=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seam.map(p=>new THREE.Vector3(...p)),true),68,.0028,5,true),material('linen',id,{color}));m.add(piping);return m;
  }
  // Short, tapered creases have independent positions and widths. The throw samples
  // the duvet beneath it and adds its own thickness, including down the hanging sides.
  function clothCrease(x,z,ax,az,bx,bz,width) {
    const dx=bx-ax,dz=bz-az,lengthSquared=dx*dx+dz*dz;
    const along=((x-ax)*dx+(z-az)*dz)/lengthSquared;
    if(along<=0||along>=1)return 0;
    const cross=((x-ax)*dz-(z-az)*dx)/Math.sqrt(lengthSquared);
    return Math.sin(PI*along)**1.5*Math.exp(-((cross/width)**2));
  }
  function drape(x,z,w,d,id,y,color,under=null) {
    const sideWidth=w*.50,phase=id==='master'?.035:id==='bedroom2'?-.14:.12;
    function surface(su,sv) {
      const u=su*2-1,v=sv*2-1,absU=Math.abs(u),side=Math.max(0,(absU-.8)/.2);
      const foot=under?0:Math.max(0,(v-.8)/.2);
      const sideShift=.012*Math.sin(3.8*v+phase*11)+.006*Math.sin(9.3*v+.7);
      const lx=absU<=.8?sideWidth*u/.8:Math.sign(u)*(sideWidth+.058*Math.sin(side*PI/2)+side*sideShift);
      const lz=v<=.8||under?v*d*.5:d*.40+.071*Math.sin(foot*PI*.5);
      const q=u+phase;
      let top=0;
      if(under){
        const baseV=((z+lz-under.z)/(.5*under.d)+1)*.5;
        const bottom=under.surface(su,Math.max(0,Math.min(1,baseV)));
        const lip=Math.exp(-(((v+.86+.025*u)/.10)**2));
        const loft=.008+.007*lip+.004*clothCrease(q,v,-.8,-.8,.42,.7,.105);
        // A folded double layer sweeps round the edge, clearing the duvet on both faces.
        return [lx+Math.sign(u)*side*.019,bottom[1]+under.y-y+loft+.004*side,lz+.009*Math.sin(3*u+phase)*(1-v)*.5];
      }
      top+=.012*clothCrease(q,v,-1,.55,-.20,-.13,.077);
      top-=.006*clothCrease(q,v,-.99,.44,-.19,-.22,.114);
      top+=.009*clothCrease(q,v,.91,-.31,.18,.27,.10);
      top+=.005*clothCrease(q,v,-.31,.83,.51,.38,.20);
      top+=.004*clothCrease(q,v,-.68,-.77,.02,-.50,.16);
      top+=.014*Math.exp(-(((v+.88+.031*Math.sin(3*u+phase*7))/.055)**2));
      const hanging=Math.max(side**1.35*(.199+.014*Math.sin(3.4*v+phase*7)),foot**1.45*.209);
      const crown=.008*(1-Math.abs(u)**2)*(1-Math.abs(v)**2);
      return [lx,top+crown-hanging,lz+.009*side*Math.sin(6*v+phase)+.006*Math.cos(3*u+phase)*Math.abs(v)**4];
    }
    const geometry=surfaceGeom(small?38:68,small?24:44,surface);
    const fabric=asset(geometry,'linen',id,x,z,y,{color,side:THREE.DoubleSide});
    if(under){
      for(const sv of [.115,.145]){
        const pts=[];for(let k=0;k<=64;k++){const [xx,yy,zz]=surface(k/64,sv);pts.push(new THREE.Vector3(xx,yy+.0013,zz));}
        const yarn=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),64,.0018,4,false),material('linen',id,{color:'#b5b19b'}));fabric.add(yarn);
      }
    }
    return {surface,z,y,d};
  }
  function shelfFace(x,z,w,d,h,id,y) {return panel(x,z,w,d,h,'oak',id,y,{},.006,true);}
  function bedsideLamp(x,z,id,y) {
    spun(x,z,y,[[0,0],[.080,0],[.087,.015],[.072,.028],[.055,.036],[.053,.097],[.041,.13],[.024,.15],[0,.15]],'ceramic',id,{color:'#c8bc9e',roughness:.35});
    post([x,z,y+.13],[x,z,y+.23],.008,.008,'bronze',id,satin);
    spun(x,z,y+.19,[[.155,0],[.155,.006],[.107,.17],[.104,.175]],'linen',id,{color:'#fbecd9',emissive:'#d6a06a',emissiveIntensity:.12});
    ring(x,z,y+.193,.155,.0028,'linen',id,{color:'#d6b897'});
  }
  function windowCurtains(x,z,w,h,id) {
    const rodY=h+.095;
    post([x-w/2-.05,z+.11,rodY],[x+w/2+.05,z+.11,rodY],.009,.009,'bronze',id,black);
    for(const sign of [-1,1]){
      // Gather the curtain at its track, then let each pleat spread at the hem.
      const left=sign<0?x-w/2-.06:x+w/2+.06, width=w*(sign<0?.27:.21);
      const shape=(u,v)=>{const hanging=1-v,gather=1-.16*v;return [-sign*u*width*gather, .08+v*(h-.02)+.013*Math.cos(31*u)*hanging**4, .14+.048*Math.sin(39*u+.6*hanging)+.008*Math.sin(26*u+v*4)];};
      const g=surfaceGeom(small?36:52,12,shape);
      const cloth=asset(g,'linen',id,left,z,0,{color:'#f9f5e9',side:THREE.DoubleSide,transparent:true,opacity:.72,depthWrite:false,roughness:1});cloth.castShadow=false;
    }
  }
  function bedroom(x,z,w,d,id) {
    rowBounds(x,z,w,d,1,'bed');
    const wood={color:'#d3bf9f'};
    panel(x,z,w-.09,d-.09,.16,'oak',id,.08,wood,.018);
    for(const dx of [-w*.40,w*.40])for(const dz of [-d*.39,d*.39])post([x+dx,z+dz,.013],[x+dx,z+dz,.13],.032,.04,'oak',id,wood);
    panel(x,z,w,d,.12,'linen',id,.19,{color:'#bfb3a0'},.045,true);
    panel(x,z,w-.008,d-.015,.23,'linen',id,.295,{color:'#f1eee7'},.047,true);
    panel(x,z-d/2+.042,w+.05,.085,.94,'oak',id,.08,wood,.021,true);
    const headZ=z-d*.348;
    pillow(x-w*.23,headZ+.018,.644,w*.46,.58,.20,id,'#faf5e8',.30,-.035);
    pillow(x+w*.23,headZ-.012,.634,w*.46,.58,.20,id,'#f4ede0',.22,.023);
    const duvet=drape(x,z+d*.105,w,d*.84,id,.538,'#f6f0e5');
    const position={master:.263,bedroom2:.209,bedroom3:.285}[id],width={master:.225,bedroom2:.260,bedroom3:.195}[id];
    drape(x,z+d*position,w+.012,d*width,id,.548,{master:'#90917d',bedroom2:'#c0a18a',bedroom3:'#9aaba6'}[id],duvet);
  }
  function wardrobe(x,z,w,d,id) {
    panel(x,z,w,d,2.5,'oak',id,0,{color:'#c8b9a3'},.008,true);
    if(w>d){for(const dx of [-w*.25,w*.25]){panel(x+dx,z-d/2-.008,w*.5-.012,.018,2.43,'oak',id,.05,{},.003);panel(x+dx+.06,z-d/2-.024,.012,.018,.22,'bronze',id,.9,black);}}
    else{for(const dz of [-d*.25,d*.25])panel(x-w/2-.008,z+dz,.018,d*.5-.014,2.43,'oak',id,.05,{},.004);panel(x-w/2-.022,z-.04,.022,.012,.23,'bronze',id,.9,black);}
  }
  function sink(x,z,y,w,d,id,steel=false) {
    const power=steel?.34:.79, profile=steel?[[1,0],[.96,.005],[.92,-.005],[.89,-.026],[.82,-.147],[.21,-.16],[0,-.16]]:[[.13,0],[.59,.01],[.88,.056],[.98,.10],[1,.123],[.986,.13],[.95,.13],[.88,.108],[.72,.048],[.36,.022],[0,.017]];
    const props=steel?{...satin,roughness:.26}:bone;
    const bowl=asset(surfaceGeom(64,profile.length-1,(u,v)=>{
      const [rad,h]=profile[Math.round(v*(profile.length-1))],t=TAU*u;
      const rounded=n=>Math.sign(n)*Math.pow(Math.abs(n),power);
      return [rounded(Math.cos(t))*w*.5*rad,h,rounded(Math.sin(t))*d*.5*rad];
    }),'ceramic',id,x,z,y,{...props,side:THREE.DoubleSide});
    bowl.userData.planOutline=true;
    const drainY=y+(steel?-.158:.02);
    spun(x,z,drainY,[[0,0],[.032,0],[.033,.003],[0,.004]],'chrome',id,satin);
    for(let i=0;i<7;i++){const a=i*TAU/7;spun(x+.019*Math.cos(a),z+.019*Math.sin(a),drainY+.004,[[0,0],[.0035,0],[.0035,.001],[0,.001]],'metal',id,black);}
    return bowl;
  }
  function faucet(x,z,y,id,overX=0,overZ=-.145,tall=.25) {
    const points=[[x,z,y],[x,z,y+tall*.75],[x+overX*.20,z+overZ*.20,y+tall],[x+overX*.75,z+overZ*.75,y+tall],[x+overX,z+overZ,y+tall*.85]];
    spun(x,z,y,[[0,0],[.025,0],[.025,.012],[.015,.018],[0,.018]],'chrome',id,satin);
    lineTube(points,.0125,'chrome',id,satin);post([x+.012,z,y+.068],[x+.045,z+.022,y+.112],.008,.006,'chrome',id,satin);
  }
  function vanity(id,x,z){
    panel(x,z,.985,.433,.455,'oak',id,.30,{},.008,true);
    for(const yy of [.317,.535])panel(x,z-.227,.967,.028,.205,'oak',id,yy,{color:'#d0b99a'},.006,true);
    panel(x,z,1.035,.476,.048,'travertine',id,.758,stone,.011,true);
    sink(x,z-.012,.806,.49,.306,id,false);faucet(x+.079,z+.155,.807,id,-.035,-.124,.22);
    const mirrorZ=z+.20;
    panel(x,mirrorZ+.009,.846,.023,.784,'bronze',id,1.166,{color:'#a19070',metalness:.78,roughness:.3},.022,true);
    const mirror=asset(new THREE.PlaneGeometry(.825,.76),'chrome',id,x,mirrorZ-.005,1.558,{color:'#d0d4cc',roughness:.035,metalness:.93});
    mirror.rotation.y=PI;mirror.userData.archMirror=true;mirror.castShadow=false;
    panel(x,mirrorZ-.015,.45,.034,.022,'bronze',id,2.012,black,.006);
    panel(x,mirrorZ-.035,.428,.024,.015,'ceramic',id,2.006,{color:'#fff1db',emissive:'#ffd49c',emissiveIntensity:.72},.003);
    spun(x-.381,z, .806,[[0,0],[.039,0],[.042,.025],[.041,.102],[.021,.112],[.017,.12],[0,.12]],'glass',id,{color:'#8f7760',roughness:.24,metalness:.06});
    post([x-.381,z,.917],[x-.381,z,.946],.007,.007,'chrome',id,satin);post([x-.393,z,.947],[x-.35,z,.947],.005,.005,'chrome',id,satin);
  }
  function bathWall(id,left,right,towelX){
    // Porcelain field tile with a narrow physical grout joint. Its face lies behind
    // the mirror frame and the floating cabinet rather than occupying either volume.
    panel((left+right)/2,7.696,right-left,.019,2.42,'grout',id,0,{color:'#b8b1a2',roughness:.92},0);
    const tileW=.597,tileH=.397,joint=.0025,w=right-left;
    const cols=Math.ceil(w/.6),rows=Math.ceil(2.42/.4);
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
      const x=left+col*.6,y=row*.4,sw=Math.min(tileW,right-x-joint),sh=Math.min(tileH,2.42-y-joint);
      if(sw<.009||sh<.009)continue;
      panel(x+sw/2,7.681,sw,.014,sh,'ceramic',id,y,{color:['#e3ded0','#e1dccf','#e5e0d4'][(col*7+row*5)%3],roughness:.38},.0012);
    }
    for(const dx of [-.155,.155]){
      post([towelX+dx,7.674,1.235],[towelX+dx,7.607,1.235],.014,.009,'chrome',id,satin);
    }
    post([towelX-.17,7.607,1.235],[towelX+.17,7.607,1.235],.009,.009,'chrome',id,satin);
    const cloth=(u,v)=>{
      const x=(u-.5)*.229;let y,z;
      if(v<.33){const t=v/.33;y=1.032+.203*t;z=.015;}
      else if(v<.44){const a=(v-.33)/.11*PI;y=1.235+.015*Math.sin(a);z=.015*Math.cos(a);}
      else{const t=(v-.44)/.56;y=1.235-.344*t;z=-.015-.006*t;}
      const hanging=Math.min(1,Math.abs(v-.382)*4.0);
      y+=.005*Math.sin(8*u+.4)*hanging;z+=hanging*(.004*Math.cos(10*u-.5)+.0028*Math.sin(21*u));
      return [x,y,z];
    };
    const handTowel=asset(surfaceGeom(24,36,cloth),'linen',id,towelX,7.607,0,{color:'#e9e4d5',roughness:.99,side:THREE.DoubleSide});
    for(const v of [.928,.94]){
      const pts=[];for(let i=0;i<=20;i++){const [xx,yy,zz]=cloth(i/20,v);pts.push(new THREE.Vector3(xx,yy,zz-.0008));}
      const hem=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),25,.0013,4,false),material('linen',id,{color:'#c5bca7'}));handTowel.add(hem);
    }
  }
  function toilet(x,z,id){
    spun(x,z-.028,.018,[[0,0],[.139,.002],[.146,.027],[.143,.11],[.151,.19],[.181,.23],[.209,.302],[.205,.36],[.192,.374],[0,.374]],'ceramic',id,bone,1.41);
    spun(x,z-.048,.395,[[0,0],[.197,0],[.206,.012],[.201,.024],[.166,.033],[0,.032]],'ceramic',id,{...bone,color:'#deddd3'},1.42);
    spun(x,z-.048,.426,[[0,0],[.19,0],[.201,.01],[.196,.021],[.160,.026],[0,.026]],'ceramic',id,bone,1.42);
    panel(x,z+.214,.375,.145,.332,'ceramic',id,.388,bone,.037,true);
    panel(x,z+.214,.380,.155,.024,'ceramic',id,.718,bone,.01);
    for(const o of [-.015,.015])spun(x+o,z+.216,.742,[[0,0],[.015,0],[.015,.002],[0,.002]],'chrome',id,satin);
  }
  function shower(id,x,z,sign){
    const wall=z+sign*.372;
    panel(x,z,.737,.736,.032,'tile',id,.006,{},.012,true);
    panel(x,z+.235,.318,.062,.003,'chrome',id,.039,satin,.004);
    for(let s=-4;s<=4;s++)panel(x+s*.029,z+.235,.008,.043,.001,'metal',id,.042,black,.002);
    const screen=panel(x+.404,z,.012,.725,1.91,'glass',id,.039,{color:'#b9cfc6',roughness:.05,metalness:.04,opacity:.095,transparent:true,depthWrite:false},0,true);screen.castShadow=false;
    for(const y of [.19,1.72])panel(x+.404,wall-sign*.035,.035,.057,.051,'chrome',id,y,satin,.004);
    const armZ=wall-sign*.218;
    lineTube([[x,wall-sign*.02,.99],[x,wall-sign*.02,1.94],[x,wall-sign*.04,2.02],[x,armZ,2.02],[x,armZ-sign*.009,1.999]],.010,'chrome',id,satin);
    spun(x,armZ,1.972,[[0,0],[.103,0],[.116,.008],[.113,.016],[.082,.023],[.024,.026],[0,.026]],'chrome',id,satin);
    for(const dx of [-.12,.12])post([x+dx,wall,1.0],[x+dx,wall-sign*.055,1.0],.028,.022,'chrome',id,satin);
    post([x-.145,wall-sign*.073,1.0],[x+.145,wall-sign*.073,1.0],.025,.025,'chrome',id,satin);
    lineTube([[x+.11,wall-sign*.079,.996],[x+.152,wall-sign*.118,.668],[x+.233,wall-sign*.094,.61],[x+.24,wall-sign*.097, .92],[x+.21,wall-sign*.071,1.32]],.007,'chrome',id,satin);
    post([x+.209,wall-sign*.073,1.31],[x+.199,wall-sign*.099,1.455],.013,.022,'chrome',id,satin);
  }
  function diningChair(x,z,yaw) {
    const id='living',c=Math.cos(yaw),s=Math.sin(yaw);
    const pt=(dx,dz,h)=>[x+dx*c-dz*s,z+dx*s+dz*c,h];
    rowBounds(x,z,.44,.44,.79,'dining chair');
    for(const dx of [-.15,.15])for(const dz of [-.133,.133]){
      post(pt(dx*1.23,dz*1.29,.01),pt(dx,dz,.433),.014,.022,'oak',id);
      if(dz>0)post(pt(dx,dz,.425),pt(dx*1.17,dz+.039,.747),.017,.015,'oak',id);
    }
    const seat=spun(x,z,.417,[[0,0],[.173,.002],[.206,.013],[.211,.026],[.191,.035],[0,.034]],'oak',id,{},.93);seat.rotation.y=yaw;
    const seatPad=pillow(x,z,.461,.389,.362,.044,id,'#ac9e86');seatPad.rotation.y=yaw;
    const profile=(u,v)=>{
      const theta=(u-.5)*2.25;
      const dx=.224*Math.sin(theta),dz=.194*Math.cos(theta)+.032;
      const [px,pz]=pt(dx,dz,.0);
      return [x-px,.659+.120*v+.037*Math.cos(theta*1.17),pz-z];
    };
    const back=asset(surfaceGeom(32,4,profile),'oak',id,x,z,0,{color:'#cab193',side:THREE.DoubleSide});
    back.userData.planOutline=true;
    for(const v of [0,1]){
      const pts=[];for(let k=0;k<=18;k++){const [lx,yy,lz]=profile(k/18,v);pts.push([x-lx,z+lz,yy]);}
      lineTube(pts,.0065,'oak',id,{color:'#c1ac8b'});
    }
  }
  function upholsteredCushion(x,z,y,w,d,h,id,color,tilt=0,roll=0) {
    const points=[],indices=[],nu=small?24:34,nv=small?16:22;
    const shape=(u,v,side)=>{
      const cx=u*w*.5*(1-.085*Math.abs(v)**7),cz=v*d*.5*(1-.087*Math.abs(u)**7);
      const crown=Math.max(0,(1-u*u)*(1-v*v))**.65;
      const wrinkle=.0024*Math.sin(13*u+2*v)*Math.exp(-4*(1-Math.abs(v)))+.0021*Math.cos(12*v-u)*Math.exp(-4*(1-Math.abs(u)));
      return [cx,side*h*(.275+.225*crown)+wrinkle*crown,cz];
    };
    for(const side of [1,-1]){
      const offset=points.length/3;
      for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)points.push(...shape(i/nu*2-1,j/nv*2-1,side));
      for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
        const a=offset+j*(nu+1)+i,b=a+nu+1;
        indices.push(...(side>0?[a,b,a+1,a+1,b,b+1]:[a,a+1,b,a+1,b+1,b]));
      }
    }
    const perimeter=[];
    for(let k=0;k<nu;k++)perimeter.push([2*k/nu-1,-1]);
    for(let k=0;k<nv;k++)perimeter.push([1,2*k/nv-1]);
    for(let k=0;k<nu;k++)perimeter.push([1-2*k/nu,1]);
    for(let k=0;k<nv;k++)perimeter.push([-1,1-2*k/nv]);
    const sideStart=points.length/3;
    for(let j=0;j<=4;j++)for(const [u,v] of perimeter){
      const [xx,,zz]=shape(u,v,1),t=j/4,fullness=Math.sin(PI*t);
      points.push(xx+u*.007*fullness,(.5-t)*h*.55,zz+v*.008*fullness);
    }
    for(let j=0;j<4;j++)for(let k=0;k<perimeter.length;k++){
      const a=sideStart+j*perimeter.length+k,b=sideStart+j*perimeter.length+(k+1)%perimeter.length;
      indices.push(a,b,a+perimeter.length,b,b+perimeter.length,a+perimeter.length);
    }
    const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(points,3));geom.setIndex(indices);geom.computeVertexNormals();
    const m=asset(geom,'linen',id,x,z,y,{color,side:THREE.DoubleSide});m.rotation.set(tilt,0,roll);m.userData.planOutline=true;
    for(const side of [1,-1]){
      const path=new THREE.CatmullRomCurve3(perimeter.map(([u,v])=>new THREE.Vector3(...shape(u,v,side))),true);
      const seam=new THREE.Mesh(new THREE.TubeGeometry(path,perimeter.length,.002,5,true),material('linen',id,{color}));m.add(seam);
    }
    return m;
  }
  function print(x,z,y,id){
    panel(x,z,.041,1.15,.85,'oak',id,y,{color:'#b29a77'},.003,true);
    panel(x+.024,z,.012,1.12,.82,'paper',id,y+.015,{color:'#e4dbca',roughness:1},.001);
    const shapes=[
      {color:'#a8846a',coords:[[-.41,.13],[-.38,.54],[-.32,.615],[-.17,.64],[-.05,.56],[.02,.44],[-.03,.13]]},
      {color:'#777c6d',coords:[[-.12,.13],[.005,.379],[.27,.48],[.399,.42],[.396,.13]]},
      {color:'#c9b091',coords:[[-.38,.126],[-.22,.21],[-.03,.28],[.19,.215],[.4,.215],[.397,.12]]}
    ];
    for(const [i,layer] of shapes.entries()){
      const shape=new THREE.Shape();layer.coords.forEach(([x,y],n)=>n?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
      const m=asset(new THREE.ShapeGeometry(shape),'paper',id,x+.032+i*.0005,z,y,{color:layer.color,roughness:.98,side:THREE.DoubleSide});m.rotation.y=-PI/2;
    }
  }
  function plant(x,z,id,height,seed) {
    let state=seed;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
    const potR=height*.164,potH=height*.285;
    const profile=[[.59,0],[.71,.004],[.72,.025],[.88,.14],[1,.95],[1,.99],[.98,1],[.92,.99],[.92,.93],[.76,.10],[0,.10]];
    spun(x,z,0,profile.map(([r,h])=>[r*potR,h*potH]),'ceramic',id,{color:id==='balcony'?'#a7876c':'#c4b29a',roughness:.68});
    spun(x,z,potH*.9,[[0,0],[potR*.90,0],[potR*.91,.004],[0,.008]],'earth',id,{color:'#514739',roughness:.98});
    const coords=[],indices=[],tints=[],bark={color:'#806e57',roughness:.89};
    function twig(a,b,r0,r1){post([x-a.x,z+a.z,a.y],[x-b.x,z+b.z,b.y],r0,r1,'oak',id,bark);}
    function leaf(base,az,len,width,tone){
      const axis=new THREE.Vector3(Math.cos(az),0,Math.sin(az)),across=new THREE.Vector3(-Math.sin(az),0,Math.cos(az));
      const lift=(.23+random()*.53)*len, droop=(.08+random()*.5)*len,roll=(random()-.5)*.8;
      const offset=coords.length/3,col=new THREE.Color(tone);
      for(let i=0;i<=6;i++){const t=i/6,mid=base.clone().addScaledVector(axis,len*t);mid.y+=lift*t-droop*t*t;
        const envelope=Math.sin(t*PI)**.8;
        for(const side of [-1,0,1]){const p=mid.clone().addScaledVector(across,side*width*envelope);
          p.y+=(side===0?.15:side*roll-.2)*width*envelope;
          coords.push(...p.toArray());const brightness=side===0?1.08:.91+random()*.05;tints.push(col.r*brightness,col.g*brightness,col.b*brightness);
        }
      }
      for(let i=0;i<6;i++)for(let j=0;j<2;j++){const q=offset+i*3+j;indices.push(q,q+1,q+3,q+1,q+4,q+3);}
    }
    const root=new THREE.Vector3(0,potH*.91,0), stem=new THREE.Vector3(-.011*height,height*.78,.017*height);
    twig(root,stem,.012*height,.006*height);
    const colors=['#929a79','#849273','#9aa882','#acb790','#758466','#9da687'];
    for(let i=0;i<13;i++){
      const az=i*2.399+1.1*(random()-.5), t=.16+i*.05+.091*(random()-.5), a=root.clone().lerp(stem,t), reach=(.18+.14*Math.sin(i/13*PI)+random()*.063)*height;
      const elbow=a.clone().add(new THREE.Vector3(Math.cos(az)*reach*.50,(.115+random()*.09)*height,Math.sin(az)*reach*.50));
      const b=elbow.clone().add(new THREE.Vector3(Math.cos(az+.12)*reach*.47,(.12+random()*.12)*height,Math.sin(az+.12)*reach*.47));
      twig(a,elbow,.0055*height,.0035*height);twig(elbow,b,.0037*height,.0012*height);
      for(let k=0;k<5;k++){
        const side=k%2?1:-1, ca=az+side*(.54+random()*.5), node=elbow.clone().lerp(b,k/5), branch=node.clone().add(new THREE.Vector3(Math.cos(ca),.25+random()*.42,Math.sin(ca)).multiplyScalar(height*(.06+random()*.093)));
        twig(node,branch,.0018*height,.0008*height);
        for(let l=0;l<4;l++){const ss=l%2?1:-1, org=node.clone().lerp(branch,.18+l*.235);leaf(org,ca+ss*(.46+random()*.39),(.057+random()*.063)*height,(.012+random()*.009)*height,colors[Math.floor(random()*colors.length)]);}
      }
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));g.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));g.setIndex(indices);g.computeVertexNormals();asset(g,'foliage',id,x,z,0,{color:'#ffffff',vertexColors:true,side:THREE.DoubleSide,roughness:.67});
  }
  const kitchen='kitchen',living='living',bal='balcony',laundry='service';
  const stone={color:'#e2d4ba'},paleOak={color:'#e0d0b4'};
  const at=(x,z,build,yaw=0,elevation=0)=>place(x,z,0,0,yaw,build,elevation);
  for(const [x,z,w,d,id] of [[3.42,1.44,1.32,2.05,'bedroom3'],[7.04,1.48,1.43,2.04,'bedroom2'],[2.35,5.65,1.66,2.08,'master']])
    at(x,z,()=>bedroom(0,0,w,d,id));
  for(const [x,z,w,id] of [[3.76,0,1.60,'bedroom3'],[6.74,0,1.56,'bedroom2'],[1.19,4.40,1.62,'master']])
    at(x,z,()=>windowCurtains(0,0,w,2.31,id));
  for(const [x,z,w,d,id,yaw] of [[3.09,4.10,1.45,.41,'bedroom3',0],[7.99,3.26,.35,1.28,'bedroom2',PI],[5.095,6.22,.36,1.10,'master',PI]])
    at(x,z,()=>wardrobe(0,0,w,d,id),yaw);
  function bedside(x,z,id,lamp=true){
    at(x,z,()=>{
      panel(0,0,.43,.40,.30,'oak',id,.14,{},.014,true);
      panel(0,.205,.40,.018,.14,'oak',id,.27,{},.004);
      if(lamp)bedsideLamp(0,0,id,.44);else book(0,0,.21,.15,id,.44,'#8d745a',.08);
    });
  }
  bedside(1.23,4.98,'master');bedside(3.42,4.94,'master',false);
  bedside(6.03,.80,'bedroom2');bedside(4.39,.79,'bedroom3',false);
  // Desk, shelf, dimmable lamp, notebook, stool and framed botanical print.
  place(4.82,2.46,2.46,3.60,PI,()=>{
    shelfFace(2.46,3.6,.37,1.35,.047,'bedroom3',.71);
    bedsideLamp(2.46,3.1,'bedroom3',.757);
  {
    const room='bedroom3';
    panel(2.661,3.6,.10,1.35,.047,'oak',room,.71,{},.003);
    panel(2.665,3.60,.067,1.22,.067,'oak',room,.644,{color:'#a28e73'},.004);
    const sx=2.425,sz=3.76;
    spun(sx,sz,.413,[[0,0],[.130,0],[.151,.012],[.153,.026],[.146,.037],[0,.034]],'oak',room,{color:'#c3a780'});
    for(let leg=0;leg<3;leg++){
      const a=leg*TAU/3+.57,dx=Math.cos(a),dz=Math.sin(a);
      post([sx+dx*.157,sz+dz*.157,.008],[sx+dx*.096,sz+dz*.096,.418],.012,.020,'oak',room,{color:'#b59b7c'});
    }
    rowBounds(sx,sz,.319,.319,.448,'tucked writing stool');

    // A stitched, half-used A6 notebook. Individual leaves rise slightly at the binding.
    const cx=2.457,cz=3.80,y=.758,angle=-.19;
    const paperPos=(across,down,height=0)=>{
      const dx=down*Math.cos(angle)-across*Math.sin(angle),dz=down*Math.sin(angle)+across*Math.cos(angle);
      return [cx+dx,cz+dz,y+height];
    };
    const notebookCover=panel(cx,cz,.158,.222,.003,'leather',room,y,{color:'#8c7969',roughness:.86},.0017);
    notebookCover.rotation.y=angle;
    function pagePoint(side,u,v){
      const across=side*(.001+u*.105);
      const down=(v-.5)*.149;
      const rise=.007+.006*Math.exp(-u*9)+.003*Math.sin(PI*u)*(.65+.22*v);
      // The outer corner of the left-hand page has just begun to lift.
      const turn=side<0?.012*u**5*(1-v)**4:0;
      return paperPos(across,down,rise+turn+.0009*Math.sin(5*v+side)*u);
    }
    for(const side of [-1,1]){
      const vtx=(u,v)=>{const [px,pz,py]=pagePoint(side,u,v);return [cx-px,py-y,pz-cz];};
      const sheet=asset(surfaceGeom(27,16,vtx),'paper',room,cx,cz,y,{color:side<0?'#eee7d7':'#f2eddf',roughness:.91,side:THREE.DoubleSide});
      for(const level of [.0018,.0031,.0044]){
        const p=paperPos(side*.052,0,level);
        const leaves=panel(p[0],p[1],.147,.103,.0018,'paper',room,p[2],{color:'#d3c9b6',roughness:.93},.0007);
        leaves.rotation.y=angle;
      }
      const rules=[],indices=[];
      for(let row=0;row<11;row++){
        const center=.16+row*.065;
        for(let k=0;k<=15;k++){
          const u=.12+k*.78/15,offset=rules.length/3;
          for(const dv of [-.0014,.0014]){const [xx,hh,zz]=vtx(u,center+dv);rules.push(xx,hh+.00015,zz);}
          if(k<15)indices.push(offset,offset+2,offset+1,offset+1,offset+2,offset+3);
        }
      }
      const lines=new THREE.BufferGeometry();lines.setAttribute('position',new THREE.Float32BufferAttribute(rules,3));lines.setIndex(indices);lines.computeVertexNormals();
      asset(lines,'ink',room,cx,cz,y,{color:'#aaa99b',roughness:.92,side:THREE.DoubleSide});
      if(side<0){
        // A few short pencil marks suggest a used notebook without publishing writing.
        for(const [u0,u1,baseline] of [[.20,.49,.15],[.54,.79,.15],[.34,.63,.216],[.67,.80,.216]]){
          const pts=[];for(let k=0;k<13;k++){const u=u0+(u1-u0)*k/12;const v=baseline-.008*Math.sin(k*2.31)-.011*Math.max(0,Math.sin(k*3.66));
            const pt=pagePoint(side,u,v);pt[2]+=.00042;pts.push(pt);}
          lineTube(pts,.00040,'graphite',room,{color:'#696b61',roughness:.94});
        }
      }
    }
    const pencilStart=[2.342,3.680,.762],pencilEnd=[2.454,3.575,.762];
    post(pencilStart,pencilEnd,.0033,.0033,'lacquer',room,{color:'#707b68',roughness:.52});
    post(pencilEnd,[2.461,3.569,.762],.0033,.0009,'oak',room,{color:'#b8956f'});
    post([2.461,3.569,.762],[2.464,3.566,.762],.0009,.00015,'graphite',room,{color:'#53534b',metalness:.2,roughness:.55});

    // Original small botanical study on warm paper, framed behind the writing surface.
    const artZ=3.69,artY=1.32,artX=2.685;
    panel(artX,artZ,.023,.365,.477,'oak',room,artY-.2385,{color:'#aa9474'},.0038,true);
    panel(artX-.014,artZ,.005,.346,.460,'paper',room,artY-.230,{color:'#eee9dc',roughness:.94},.001);
    const inkX=artX-.018,inkColor='#65725f';
    function drawingPoint(u,v){return [inkX,artZ+u,artY+v];}
    lineTube([[-.068,-.151],[-.047,-.10],[-.023,-.063],[.006,-.011],[.034,.055],[.049,.119]].map(([u,v])=>drawingPoint(u,v)),.00095,'ink',room,{color:inkColor});
    for(let j=0;j<8;j++){
      const v=-.094+j*.028,u=-.046+j*.012,sign=j%2?1:-1;
      const du=sign*(.045-.002*j),dv=.045+j*.0009;
      lineTube([drawingPoint(u,v),drawingPoint(u+du*.44,v+dv*.30),drawingPoint(u+du,v+dv)],.00058,'ink',room,{color:inkColor});
      const leaf=new THREE.Shape();leaf.moveTo(0,0);leaf.quadraticCurveTo(-du*.37+.009,dv*.42,-du,dv);leaf.quadraticCurveTo(-du*.55-.010,dv*.48,0,0);
      const form=asset(new THREE.ShapeGeometry(leaf,13),'ink',room,inkX-.0004,artZ+u,artY+v,{color:j%3?'#8b957e':'#a2a58a',roughness:.91,side:THREE.DoubleSide});form.rotation.y=PI/2;
    }
  }
  });
  // The west and south worktops use a shared stone butt joint and an open sink.
  place(2.095,13.158,7.493,9.574,0,()=>{
  // The sink and hob runs butt across a common Z. Their closed stone solids cover the
  // complete L, including the blind corner beneath the far end of the splashback.
  const cabinetJoint=9.045, stoneJoint=9.005, wallX=7.493, wallZ=9.574;
  const cabinetFront=6.656, stoneFront=6.6095;
  // The kitchen assembly is offset +3.584 m along plan Z. Keep this return
  // 40 mm behind the service-door jamb at plan Z 11.580 m.
  const returnEnd=8.036, cabinetEnd=returnEnd+.015;
  const shelfStart=returnEnd+.012,shelfEnd=9.26;
  function cabinetPart(x0,z0,x1,z1,bottom,top,tint) {
    return panel((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,top-bottom,'oak',kitchen,bottom,tint,.0015);
  }
  rowBounds((6.656+wallX)/2,(cabinetEnd+cabinetJoint)/2,wallX-6.656,cabinetJoint-cabinetEnd,.911,'sink base');
  rowBounds((4.27+wallX)/2,(cabinetJoint+wallZ)/2,wallX-4.27,wallZ-cabinetJoint,.911,'hob and blind corner base');
  const toe={color:'#776e5e'};
  cabinetPart(4.31,9.094,wallX-.022,wallZ,0,.117,toe);
  cabinetPart(6.71,cabinetEnd+.013,wallX-.022,9.094,0,.117,toe);
  cabinetPart(4.27,cabinetJoint,wallX-.008,wallZ,.117,.863,paleOak);
  cabinetPart(cabinetFront,cabinetEnd,wallX-.008,cabinetJoint,.117,.674,paleOak);
  // The sink bowl has an unobstructed well. Its front, back and end rails support the stone.
  cabinetPart(cabinetFront,cabinetEnd,6.705,cabinetJoint,.674,.863,paleOak);
  cabinetPart(7.265,cabinetEnd,wallX-.008,cabinetJoint,.674,.863,paleOak);
  cabinetPart(6.705,cabinetEnd,7.265,8.205,.674,.863,paleOak);
  cabinetPart(6.705,8.722,7.265,cabinetJoint,.674,.863,paleOak);
  for(const x of [4.97,6.06])for(const [y,h] of [[.13,.33],[.469,.22],[.700,.15]])panel(x,9.040,.51,.026,h,'oak',kitchen,y,paleOak,.003,true);
  for(const [begin,end] of [[cabinetEnd+.004,8.2465],[8.2525,8.6715],[8.6765,8.9975]]){
    const width=end-begin,z=(begin+end)/2;
    panel(6.642,z,.026,width,.716,'oak',kitchen,.13,paleOak,.003,true);
    panel(6.621,z-Math.min(.080,width*.15),.025,.11,.012,'bronze',kitchen,.793,black,.003);
  }
  function counterSlab(x0,z0,x1,z1,withSink) {
    const cx=(x0+x1)/2,cz=(z0+z1)/2,shape=new THREE.Shape();
    const outline=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
    outline.forEach(([x,z],i)=>i?shape.lineTo(cx-x,cz-z):shape.moveTo(cx-x,cz-z));shape.closePath();
    if(withSink){
      // Trace the steel bowl profile under its rim. Only the bowl interrupts the top.
      const hole=new THREE.Path(),r=.949;
      const rounded=v=>Math.sign(v)*Math.pow(Math.abs(v),.34);
      for(let k=0;k<96;k++){
        const t=-TAU*k/96,x=6.977+r*.26*rounded(Math.cos(t)),z=8.466+r*.235*rounded(Math.sin(t));
        if(k)hole.lineTo(cx-x,cz-z);else hole.moveTo(cx-x,cz-z);
      }
      hole.closePath();shape.holes.push(hole);
    }
    const slab=new THREE.ExtrudeGeometry(shape,{depth:.048,bevelEnabled:false,curveSegments:16});
    slab.rotateX(-PI/2);return asset(slab,'travertine',kitchen,cx,cz,.863,stone,true);
  }
  counterSlab(4.195,stoneJoint,wallX,wallZ,false);
  counterSlab(stoneFront,returnEnd,wallX,stoneJoint,true);
  panel((stoneFront+wallX)/2,stoneJoint,wallX-stoneFront,.0012,.00035,'grout',kitchen,.9109,{color:'#c7bba4',roughness:.72},0);
  sink(6.977,8.466,.912,.52,.47,kitchen,true);faucet(7.274,8.48,.911,kitchen,-.216,0,.36);
  panel(wallX-.021,(returnEnd+wallZ)/2,.042,wallZ-returnEnd,.53,'travertine',kitchen,.911,stone,.002);
  panel((7.04+wallX)/2,(shelfStart+shelfEnd)/2,wallX-7.04,shelfEnd-shelfStart,.037,'oak',kitchen,1.54,{},.004,true);
  for(const z of [8.136,8.296,8.456])spun(7.18,z,1.577,[[0,0],[.043,0],[.047,.076],[.051,.097],[.046,.1],[.042,.092],[.038,.01],[0,.01]],'ceramic',kitchen,{color:'#d9d6c9',roughness:.22});
  for(let n=0;n<3;n++)spun(7.17,8.76,1.577+n*.014,[[0,0],[.069,0],[.12,.018],[.122,.022],[.112,.021],[.068,.007],[0,.007]],'ceramic',kitchen,bone);
  panel(5.55,9.29,.59,.452,.012,'glass',kitchen,.912,{...black,color:'#1e2424',roughness:.11},.014,true);
  for(const [dx,dz,r] of [[-.146,-.105,.078],[.14,-.109,.061],[-.145,.09,.064],[.135,.096,.076]])for(const off of [0,-.005])ring(5.55+dx,9.29+dz,.926,r+off,.0009,'chrome',kitchen,{color:'#bcbcb2',roughness:.4});
  panel(5.55,9.005,.575,.045,.622,'metal',kitchen,.212,{color:'#353c3c',metalness:.66,roughness:.27},.009,true);
  panel(5.55,8.980,.535,.010,.375,'glass',kitchen,.274,{color:'#252a27',roughness:.09,metalness:.47},.012);
  for(const y of [.347,.412,.476])panel(5.55,8.973,.407,.004,.003,'metal',kitchen,y,{color:'#61635a',roughness:.23},.001);
  panel(5.55,8.978,.565,.014,.095,'metal',kitchen,.724,satin,.004);
  panel(5.55,8.966,.16,.009,.052,'glass',kitchen,.746,black,.002);
  for(const x of [5.351,5.746])post([x,8.971,.775],[x,8.951,.775],.023,.023,'chrome',kitchen,satin);
  for(const x of [5.36,5.74])post([x,8.98,.674],[x,8.924,.674],.009,.009,'chrome',kitchen,satin);
  post([5.32,8.923,.674],[5.78,8.923,.674],.011,.011,'chrome',kitchen,satin);
  panel(4.45,9.31,.63,.59,2.10,'oak',kitchen,.025,paleOak,.007,true);
  for(const [y,h] of [[.070,.655],[.744,1.343]])panel(4.45,9.005,.606,.025,h,'metal',kitchen,y,{color:'#cbcbc0',roughness:.32,metalness:.64},.009,true);
  // An undermounted hood gives the cooking surface its own warm light.
  panel(5.54,9.5,.64,.27,.24,'oak',kitchen,1.75,paleOak,.006,true);
  panel(5.54,9.45,.61,.33,.024,'chrome',kitchen,1.725,satin,.004);
  panel(5.54,9.31,.44,.014,.008,'ceramic',kitchen,1.717,{color:'#ffeece',emissive:'#ffbc79',emissiveIntensity:.7},.002);
  const chopping=panel(6.13,9.36,.305,.25,.018,'oak',kitchen,.912,{color:'#a47d52'},.025);chopping.rotation.y=.17;
  });
  at(6.13,12.88,()=>{
    panel(0,0,1.25,.57,.11,'oak',kitchen,0,{color:'#756c5c'},.004);
    panel(0,0,1.28,.59,.755,'oak',kitchen,.11,paleOak,.008,true);
    for(const y of [.125,.371,.615])panel(0,-.308,1.25,.022,.225,'oak',kitchen,y,{},.006,true);
    panel(0,0,1.32,.62,.046,'travertine',kitchen,.865,stone,.008,true);
    spun(-.29,0,.911,[[0,0],[.068,0],[.13,.04],[.16,.072],[.157,.08],[.146,.081],[.113,.044],[.06,.018],[0,.013]],'ceramic',kitchen,{color:'#a39178',roughness:.49});
    book(.28,.08,.285,.19,kitchen,.911,'#817a62',.13);
  });
  // Separate the table, lounge, and media piece to leave a generous clear aisle.
  place(9.0,8.83,4.45,6.80,PI/2,()=>{
  rowBounds(4.45,6.80,1.05,1.5,.77,'dining table');
  spun(4.45,6.80,.733,[[0,0],[.469,0],[.510,.007],[.525,.023],[.525,.038],[.518,.044],[0,.044]],'oak',living,{color:'#c9ad89'},1.5/1.05);
  for(const dx of [-.28,.28])for(const dz of [-.42,.42])post([4.45+dx*1.24,6.8+dz*1.17,.008],[4.45+dx,6.8+dz,.736],.026,.049,'oak',living);
  for(const z of [6.35,7.25]){diningChair(3.68,z,PI/2);diningChair(5.22,z,-PI/2);}diningChair(4.45,5.82,PI);diningChair(4.45,7.78,0);
  spun(4.46,6.73,.777,[[0,0],[.072,0],[.079,.009],[.127,.025],[.165,.056],[.168,.064],[.162,.066],[.143,.051],[.089,.026],[0,.013]],'ceramic',living,{color:'#9b9b85',roughness:.35},.87);
  function pear(x,z,y,scale,color){
    const fruit=spun(x,z,y,[[0,0],[.031,.002],[.043,.031],[.044,.052],[.032,.075],[.022,.086],[.017,.102],[.008,.109],[0,.108]],'fruit',living,{color,roughness:.68});fruit.scale.multiplyScalar(scale);
    post([x,z,y+.104*scale],[x+.008,z-.003,y+.123*scale],.0024,.0018,'oak',living,{color:'#6f5a3e'});
  }
  pear(4.43,6.73,.794,.83,'#aa9848');pear(4.51,6.7,.80,.84,'#7d833f');pear(4.47,6.79,.80,.73,'#c2a255');
  const pendant=spun(4.45,6.80,2.02,[[.04,.171],[.081,.175],[.190,.143],[.274,.077],[.300,.034],[.296,.018],[.290,.015],[.242,.046],[.155,.105],[.055,.13],[0,.13]],'linen',living,{color:'#eadfc8',roughness:.81});
  post([4.45,6.80,2.19],[4.45,6.80,2.58],.0037,.0037,'metal',living,black);spun(4.45,6.80,2.566,[[0,0],[.049,0],[.049,.03],[0,.03]],'metal',living,black);
  spun(4.45,6.80,2.112,[[0,0],[.031,.010],[.043,.035],[.035,.061],[.015,.077],[0,.077]],'ceramic',living,{color:'#fff4d9',emissive:'#ffe1a6',emissiveIntensity:.75});
  });
  place(10.62,6.30,3.30,3.70,0,()=>{
  rowBounds(3.3,3.7,.82,2.20,.83,'sofa');
  panel(4.12,3.65,2.10,2.52,.012,'linen',living,.007,{color:'#bdb3a1',roughness:1},.014,true);
  for(const side of [-1,1])for(const off of [0,.019,.057]){
    panel(4.12,3.65+side*(1.21-off),2.04,.005,.0015,'linen',living,.019,{color:'#968776'},0);
  }
  for(const xx of [3.018,3.595])for(const zz of [2.78,4.61])post([xx,zz,.01],[xx,zz,.15],.026,.034,'oak',living,{color:'#77705c'});
  const oatmeal={color:'#cfc4ae'};
  panel(3.30,3.70,.82,2.22,.198,'linen',living,.126,oatmeal,.054,true);
  panel(2.99,3.70,.19,2.22,.52,'linen',living,.227,oatmeal,.073);
  for(const z of [2.685,4.712])panel(3.33,z,.82,.171,.37,'linen',living,.232,oatmeal,.078,true);
  for(const z of [3.19,4.20]){
    upholsteredCushion(3.38,z,.384,.676,.984,.168,living,'#e3d7bf',0,-.015);
    upholsteredCushion(3.125,z,.614,.508,.965,.169,living,'#e0d4bb',0,-1.23);
  }
  upholsteredCushion(3.278,2.99,.584,.366,.40,.152,living,'#a29d7f',.14,-1.09);
  upholsteredCushion(3.27,4.44,.596,.39,.42,.132,living,'#b5927b',-.18,-1.06);
  });
  place(9.37,6.26,4.34,3.65,0,()=>{
  spun(4.34,3.65,.03,[[0,0],[.153,0],[.16,.009],[.144,.19],[.138,.256],[.201,.29],[0,.29]],'oak',living,{color:'#9c8060'},1.12);
  spun(4.34,3.65,.306,[[0,0],[.337,.002],[.365,.014],[.369,.035],[.361,.048],[0,.048]],'travertine',living,{color:'#e5d9c0'},1.41);
  book(4.34,3.66,.243,.175,living,.354,'#8d6a58',.17);
  book(4.35,3.64,.213,.155,living,.383,'#75806c',-.04);
  spun(4.37,3.39,.354,[[0,0],[.039,0],[.058,.026],[.050,.067],[.039,.079],[.036,.076],[.044,.061],[.046,.029],[0,.012]],'ceramic',living,{color:'#c0a388',roughness:.25});
  });
  place(5.62,6.62,5.38,3.60,0,()=>{
  panel(5.38,3.60,.32,1.61,.24,'oak',living,.095,{color:'#bb9e7a'},.013,true);
  for(const z of [3.2,4.0])panel(5.210,z,.022,.785,.20,'oak',living,.12,{},.004,true);
  panel(5.522,3.60,.040,1.24,.707,'metal',living,.798,black,.014,true);
  panel(5.497,3.60,.007,1.214,.681,'glass',living,.811,{color:'#252a27',metalness:.29,roughness:.15},.010);
  });
  at(11.094,6.27,()=>print(0,0,1.04,living));
  at(10.90,4.77,()=>plant(0,0,'living',.74,4568));
  place(10.42,3.06,5.19,.65,PI,()=>{
  const chairX=5.19,chairZ=.65,yaw=-.36;
  const seatPoint=(x,z,y)=>[chairX+x*Math.cos(yaw)-z*Math.sin(yaw),chairZ+x*Math.sin(yaw)+z*Math.cos(yaw),y];
  for(const side of [-1,1]){
    post(seatPoint(side*.221,.211,.009),seatPoint(side*.174,.15,.413),.015,.025,'oak',bal);
    lineTube([seatPoint(side*.223,-.189,.009),seatPoint(side*.186,-.165,.411),seatPoint(side*.199,-.192,.696),seatPoint(side*.211,-.194,.741)],.016,'oak',bal,{color:'#af9574'});
    post(seatPoint(side*.177,.132,.415),seatPoint(side*.201,.12,.618),.013,.013,'oak',bal);
    lineTube([seatPoint(side*.206,.154,.620),seatPoint(side*.213,.041,.649),seatPoint(side*.216,-.092,.701),seatPoint(side*.214,-.184,.737)],.016,'oak',bal);
    post(seatPoint(side*.172,-.147,.369),seatPoint(side*.172,.154,.369),.017,.017,'oak',bal);
  }
  const seat=spun(chairX,chairZ,.400,[[0,0],[.189,0],[.224,.014],[.223,.025],[.212,.030],[0,.031]],'oak',bal,{color:'#a48b68'},.90);seat.rotation.y=yaw;
  // The cord weave sits in a recessed frame; one mesh holds all individual strands.
  const cordPts=[],cordFaces=[];
  for(let direction=0;direction<2;direction++)for(let k=-13;k<=13;k++){
    const fixed=k*.0144,edge=Math.sqrt(Math.max(0,1-(fixed/.204)**2))*.203;
    const segments=32;
    for(let j=0;j<=segments;j++){
      const run=-edge+2*edge*j/segments,dx=direction?fixed:run,dz=(direction?run:fixed)*.9;
      const h=.435+.0016*Math.cos(run/.0144*PI+k*PI+(direction?PI:0));
      const o=cordPts.length/3;
      for(const side of [-1,1]){
        const [xx,zz,yy]=seatPoint(dx+(direction?side*.0034:0),dz+(direction?0:side*.0032),h);
        cordPts.push(chairX-xx,yy,zz-chairZ);
      }
      if(j<segments)cordFaces.push(o,o+2,o+1,o+1,o+2,o+3);
    }
  }
  const cordMesh=new THREE.BufferGeometry();cordMesh.setAttribute('position',new THREE.Float32BufferAttribute(cordPts,3));cordMesh.setIndex(cordFaces);cordMesh.computeVertexNormals();
  asset(cordMesh,'linen',bal,chairX,chairZ,0,{color:'#ccb794',side:THREE.DoubleSide});
  const backRail=[];for(let k=0;k<=16;k++){const t=k/16*2-1;backRail.push(seatPoint(t*.213,-.227+.069*t*t,.755-.028*t*t));}
  lineTube(backRail,.021,'oak',bal,{color:'#c0a180'});
  for(const sign of [-1,1])lineTube([seatPoint(0,-.17,.419),seatPoint(sign*.044,-.201,.567),seatPoint(sign*.125,-.216,.728)],.014,'oak',bal);
  rowBounds(chairX,chairZ,.49,.46,.78,'balcony chair');
  const tableX=4.67,tableZ=.62,tableR=.198;
  spun(tableX,tableZ,.010,[[0,0],[.129,0],[.143,.009],[.142,.018],[.089,.026],[.019,.031],[.014,.47],[.036,.486],[0,.486]],'metal',bal,{color:'#555e50',metalness:.42,roughness:.44});
  spun(tableX,tableZ,.492,[[0,0],[tableR-.018,0],[tableR,.009],[tableR,.021],[tableR-.006,.026],[0,.026]],'travertine',bal,{color:'#ece2cc'});
  const cupX=tableX-.022,cupZ=tableZ+.009;
  spun(cupX,cupZ,.518,[[0,0],[.047,0],[.074,.007],[.077,.011],[.070,.013],[.044,.007],[0,.006]],'ceramic',bal,bone);
  spun(cupX,cupZ,.526,[[0,0],[.029,0],[.034,.011],[.044,.061],[.044,.074],[.041,.075],[.039,.069],[.031,.008],[0,.006]],'ceramic',bal,{color:'#e6dfce',roughness:.21});
  spun(cupX,cupZ,.585,[[0,0],[.041,0],[.041,.001],[0,.001]],'tea',bal,{color:'#51402e',roughness:.08});
  lineTube([[cupX+.039,cupZ,.583],[cupX+.063,cupZ,.580],[cupX+.062,cupZ,.557],[cupX+.040,cupZ,.546]],.004,'ceramic',bal,bone);
  rowBounds(tableX,tableZ,.40,.40,.52,'balcony table');
  },-.05);
  at(8.73,2.90,()=>plant(0,0,bal,.98,3419),0,-.05);
  function rail(id,width){
    const metal={color:'#5d6257',roughness:.49,metalness:.5};
    panel(0,0,width,.051,.043,'metal',id,.995,metal,.012,true);
    panel(0,0,width,.035,.033,'metal',id,.12,metal,.002);
    const count=Math.ceil(width/.123);
    for(let i=0;i<=count;i++)panel(-width/2+width*i/count,0,.016,.020,.865,'metal',id,.144,metal,.002);
  }
  at(9.725,2.47,()=>rail(bal,2.88),0,-.05);
  at(11.165,12.16,()=>rail('entry',1.94),PI/2,-.10);
  at(10.26,13.19,()=>rail('entry',1.76),0,-.10);
  at(9.72,4.25,()=>panel(0,0,2.69,.108,.05,'travertine',bal,-.05,stone,.002,true));
  at(10.48,11.15,()=>panel(0,0,1.02,.14,.10,'concrete','entry',-.10,{},.003,true));
  // Back-to-back WC cisterns follow the plumbing wall in the drawn plan.
  for(const [id,x,z,left,right,towel,yaw] of [
    ['masterbath',4.76,8.940,-.51,1.84,.56,0],
    ['bath2',3.46,9.060,-.54,1.80,1.16,PI]
  ]){
    place(x,z,0,7.696,yaw,()=>{bathWall(id,left,right,towel);vanity(id,0,7.46);});
  }
  at(4.04,8.63,()=>toilet(0,0,'masterbath'));
  at(4.17,9.37,()=>toilet(0,0,'bath2'),PI);
  at(3.31,8.56,()=>shower('masterbath',0,0,1));
  at(4.93,9.47,()=>shower('bath2',0,0,1),PI);
  // Rotate the appliance so its loading door faces the passage from the kitchen.
  place(.69,12.72,3.12,.55,-PI/2,()=>{
  rowBounds(3.12,.55,.63,.62,.89,'washer');
  panel(3.12,.55,.62,.60,.837,'metal',laundry,.04,{color:'#d7d6cd',metalness:.24,roughness:.38},.023,true);
  panel(3.431,.55,.022,.577,.767,'ceramic',laundry,.061,{color:'#d4d4ce',roughness:.38},.008);
  panel(3.449,.55,.014,.573,.139,'ceramic',laundry,.715,{color:'#e4e4dc'},.005);
  panel(3.459,.73,.003,.171,.076,'metal',laundry,.750,{color:'#bfc1b9',roughness:.39},.004);
  panel(3.461,.361,.006,.094,.039,'glass',laundry,.775,{color:'#3b4541',roughness:.15},.004);
  post([3.458,.522,.788],[3.48,.522,.788],.029,.028,'chrome',laundry,satin);
  post([3.445,.55,.443],[3.453,.55,.443],.198,.198,'metal',laundry,{color:'#797e74',roughness:.24,metalness:.48});
  ring(3.456,.55,.443,.201,.015,'chrome',laundry,satin,'x');
  post([3.455,.55,.443],[3.462,.55,.443],.172,.172,'glass',laundry,{color:'#394746',metalness:.40,roughness:.12});
  ring(3.465,.55,.443,.160,.007,'metal',laundry,{color:'#717c76',roughness:.23},'x');
  panel(3.475,.384,.038,.043,.079,'metal',laundry,.400,satin,.012);
  });
  at(.70,12.83,()=>{
    panel(0,.21,.80,.20,.054,'oak','service',1.34,{},.006,true);
    for(const x of [-.19,-.055])spun(x,.21,1.394,[[0,0],[.045,0],[.053,.006],[.052,.18],[.035,.19],[0,.19]],'ceramic','service',{color:'#d4cbb7',roughness:.48});
  });
  at(1.52,12.60,()=>{
    spun(0,0,0,[[0,0],[.19,0],[.215,.05],[.235,.42],[.227,.433],[.213,.421],[.175,.045],[0,.036]],'linen','service',{color:'#a28c6c',roughness:.91});
    for(const h of [.085,.16,.235,.31,.37])ring(0,0,h,.198+h*.083,.0032,'linen','service',{color:'#9b896d'});
    ring(0,0,.418,.229,.005,'linen','service',{color:'#796f57'});
  });
  function pantryRack(width,id){
    for(const x of [-width/2+.028,width/2-.028])for(const z of [-.169,.169])
      panel(x,z,.036,.036,2.04,'metal',id,.015,{color:'#6d7063',metalness:.52,roughness:.50},.004,true);
    for(const [tier,y] of [.16,.58,1.04,1.51,1.98].entries()){
      panel(0,0,width,.378,.032,'oak',id,y,{color:'#cbbc9f'},.005,true);
      if(tier===4)continue;
      if(tier===0||tier===2){
        for(const [j,tint] of ['#ad987c','#c5af8f'].entries()){
          const x=(j-.5)*width*.40;
          panel(x,0,width*.31,.285,.201,'linen',id,y+.035,{color:tint},.018,true);
          panel(x,-.144,width*.13,.006,.040,'leather',id,y+.154,{color:'#796b53'},.006);
        }
      }else{
        for(let j=0;j<4;j++){
          const x=width*(-.34+.225*j),h=.15+(j%3)*.036,r=.059+(j%2)*.01;
          spun(x,.02,y+.032,[[0,0],[r*.9,0],[r,.01],[r,h],[r*.94,h+.012],[0,h+.012]],'ceramic',id,{color:['#c7bbaa','#bcb5a5','#ddd2bd','#aba88f'][j],roughness:.36});
          spun(x,.02,y+.051+h,[[0,0],[r,0],[r,.021],[r*.96,.028],[0,.028]],'oak',id,{color:'#b19975'});
        }
      }
    }
  }
  at(8.38,12.925,()=>pantryRack(1.43,'store'));
  at(8.95,11.51,()=>pantryRack(1.28,'store'),PI/2);
  return [];
}

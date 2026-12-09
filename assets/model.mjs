// Metric trace of the supplied 5-room (point block-end) drawing.
// Plan (x,z) increases rightwards and downwards from the printed dimension datum.
// All centerlines, opening sizes, furnishings and ceiling heights are estimates.
export const MIRRORED=false;
export const world=(x,z,y=0)=>[x-5.60,y,z-6.625];
export const canonical=(x,z)=>[x+24.4,z+17.375];
export const toPlan=([x,y,z])=>[x+5.60,z+6.625,y];
export const cameraNear=eyeHeight=>Math.max(.035,(eyeHeight-5)*.70);
export const landingVisible=()=>true;
export const meta={
  name:'Ernest HDB',area:null,areaStatus:'Floor area unconfirmed',
  northAngle:null,northUncertainty:null,keyPlanNorthAngle:null,north:'Orientation unconfirmed',
  orientationStatus:'The supplied plan has no north reference',dimensions:'11.20 × 13.25 m drawing extents',
  lighting:'Illustrative daylight',typology:'5-room · point block-end'
};
const rect=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
const estimates={area:null,areaNote:'Net room area unconfirmed',heightEstimated:true,floorY:0};
export const rooms=[
  {id:'entry',name:'Access balcony & entrance',short:'Entrance',height:2.60,floorY:-.10,poly:rect(9.28,11.15,11.20,13.25),label:[10.35,12.65],origin:[10.58,11.30],finish:'concrete',code:'M-03',title:'At the threshold.',text:'The access balcony meets a timber entrance door at the 100 mm drop marked on the drawing.',dimensions:'100 mm entrance drop marked on plan'},
  {id:'living',name:'Living / dining',short:'Living',height:2.60,poly:[[4.16,4.40],[8.25,4.40],[8.25,4.25],[11.20,4.25],[11.20,11.15],[9.28,11.15],[9.28,10.52],[7.42,10.52],[7.42,10.70],[5.35,10.70],[5.35,5.60],[4.16,5.60]],label:[7.04,7.36],origin:[9.80,6.34],finish:'oak',code:'M-01',title:'The long room.',text:'A sofa, low oak table and dining setting occupy the long room between the access balcony and the balcony doors.',dimensions:'6.95 m on the longitudinal dimension chain'},
  {id:'balcony',name:'Balcony',short:'Balcony',height:2.60,floorY:-.05,poly:rect(8.25,2.45,11.20,4.25),label:[9.30,3.70],origin:[10.25,3.12],finish:'travertine',code:'M-04',title:'Open to the air.',text:'A small outdoor seat sits just beyond the sliding leaves. The floor is 50 mm below the main finish level.',dimensions:'1.60 m balcony depth marked on plan'},
  {id:'bedroom2',name:'Bedroom 2',short:'Bedroom 2',height:2.60,poly:rect(5.10,0,8.25,4.40),label:[6.65,3.10],origin:[7.03,1.43],finish:'oak',code:'M-01',title:'By the window.',text:'An oak-framed bed and soft linen sit beneath the bedroom window.',dimensions:'3.00 × 4.40 m on drawing dimension chains'},
  {id:'bedroom3',name:'Bedroom 3',short:'Bedroom 3',height:2.60,poly:rect(2.25,0,5.10,4.40),label:[3.65,3.05],origin:[3.44,1.48],finish:'oak',code:'M-01',title:'A quiet room.',text:'The second bedroom on this façade has a narrow entrance beside the main-bedroom door.',dimensions:'2.70 × 4.40 m on drawing dimension chains'},
  {id:'master',name:'Main bedroom',short:'Main bedroom',height:2.60,poly:[[.15,4.40],[4.16,4.40],[4.16,5.60],[5.35,5.60],[5.35,7.40],[.15,7.40]],label:[2.45,7.03],origin:[2.40,5.83],finish:'oak',code:'M-01',title:'The main bedroom.',text:'A window faces the air-con ledge. Its sill and head heights are estimated, and its opening mechanism is unconfirmed. Doors connect the bedroom to the recessed lobby and Bath / WC 1.',dimensions:'3.00 m on the main-bedroom depth chain'},
  {id:'masterbath',name:'Bath / WC 1',short:'Bath 1',height:2.40,poly:rect(2.85,7.40,5.35,9.00),label:[3.56,7.71],origin:[4.45,8.75],finish:'travertine',code:'M-02',title:'The adjoining bath.',text:'A compact en-suite uses pale mineral finishes and a folded door at the bedroom threshold.',dimensions:'1.60 m on the bath depth chain'},
  {id:'bath2',name:'Bath / WC 2',short:'Bath 2',height:2.40,poly:rect(2.85,9.00,5.35,10.70),label:[3.65,10.28],origin:[4.14,9.40],finish:'travertine',code:'M-02',title:'Off the kitchen.',text:'The second bath shares a plumbing wall with the en-suite and opens toward the kitchen.',dimensions:'1.70 m on the bath depth chain'},
  {id:'kitchen',name:'Kitchen',short:'Kitchen',height:2.40,poly:rect(2.00,10.70,7.42,13.25),label:[3.76,11.72],origin:[5.16,12.63],finish:'travertine',code:'M-02',title:'The working kitchen.',text:'Warm timber fronts and pale stone run along the back of the kitchen. The service balcony and shelter open off opposite ends.',dimensions:'2.40 m on the depth chain, plus the outer wall'},
  {id:'service',name:'Service balcony',short:'Service balcony',height:2.40,poly:rect(0,10.52,2.00,13.25),label:[1.10,11.73],origin:[.70,12.55],finish:'travertine',code:'M-04',title:'The service balcony.',text:'An opening off the kitchen leads to the separate utility area shown on the plan.',dimensions:'2.00 m on the service-bay width chain'},
  {id:'store',name:'Store / pantry',short:'Store',height:2.60,poly:rect(7.42,10.52,9.28,13.25),label:[8.31,12.26],origin:[8.91,12.40],finish:'concrete',code:'M-03',title:'The apartment shelter.',text:'The drawn shelter enclosure is fitted as an illustrative pantry with shallow storage shelves.',dimensions:'2.10 m on the shelter-bay width chain'},
  {id:'recess',name:'Air-con ledge',short:'Air-con ledge',height:1.00,poly:rect(.15,7.40,2.85,8.55),label:[1.54,8.03],origin:[1.48,8.04],finish:'concrete',code:'M-03',title:'The air-con ledge.',text:'The owner identified the air-con ledge and its window to the main bedroom. The window heights and parapet detail are estimated. Window operation is unconfirmed.',dimensions:'Ledge outline estimated from drawing'}
].map(room=>({...estimates,...room}));
const opening=(axis,fixed,a,b,room,type,extra={})=>({axis,fixed,a,b,sill:0,head:2.10,type,room,...extra});
export const openings=[
  opening('z',11.15,9.98,10.98,'entry','pivot',{hingeEnd:'b',swing:-1}),
  opening('x',11.20,11.15,13.25,'entry','gap',{head:2.60}),opening('z',13.25,9.28,11.20,'entry','gap',{head:2.60}),
  opening('z',4.25,8.38,11.06,'balcony','slider',{head:2.24}),opening('z',2.45,8.25,11.20,'balcony','gap',{head:2.60}),
  opening('z',4.40,5.42,6.28,'bedroom2','door',{hingeEnd:'a',swing:1}),
  opening('z',4.40,4.25,5.07,'bedroom3','door',{hingeEnd:'b',swing:-1}),
  opening('x',4.16,4.52,5.36,'master','door',{hingeEnd:'a',swing:-1}),
  opening('z',7.40,3.73,4.59,'masterbath','fold',{hingeEnd:'b',swing:1}),
  opening('z',10.70,4.20,5.10,'bath2','fold',{hingeEnd:'b',swing:-1}),
  opening('z',10.70,5.35,7.42,'kitchen','gap',{head:2.40}),
  opening('x',2.00,10.72,11.58,'service','door',{hingeEnd:'a',swing:1}),
  opening('x',7.42,11.27,12.02,'store','door',{hingeEnd:'b',swing:1}),
  // The owner confirmed a window onto the air-con ledge. Its closed glazing is illustrative.
  opening('z',7.40,.34,1.07,'recess','window',{sill:.85,head:2.20,heightsEstimated:true,operation:'unconfirmed'}),
  opening('z',0,2.96,4.56,'bedroom3','window',{sill:.85,head:2.25}),
  opening('z',0,5.96,7.52,'bedroom2','window',{sill:.85,head:2.25}),
  opening('x',2.25,.65,2.36,'bedroom3','window',{sill:.95,head:2.20}),
  opening('x',8.25,.65,2.22,'bedroom2','window',{sill:.95,head:2.20}),
  opening('z',4.40,.38,2.00,'master','window',{sill:.85,head:2.20}),
  opening('x',.15,4.99,6.72,'master','window',{sill:.85,head:2.20}),
  opening('x',2.85,7.77,8.47,'masterbath','window',{sill:1.57,head:2.18}),
  opening('x',2.85,9.37,10.05,'bath2','window',{sill:1.57,head:2.18}),
  opening('z',10.52,.35,1.53,'service','window',{sill:1.05,head:2.20}),
  opening('x',0,10.96,12.81,'service','window',{sill:1.05,head:2.20})
];
// Dark, locally widened bands visible in the supplied drawing. Thickness is
// estimated from the raster; the drawing alone does not establish structural function.
const wideBands=[
  {axis:'x',fixed:2.25,a:0,b:.56,width:.29},
  {axis:'x',fixed:2.25,a:3.20,b:4.40,width:.29},
  {axis:'x',fixed:5.10,a:0,b:.56,width:.30},
  {axis:'x',fixed:5.10,a:3.20,b:4.40,width:.30},
  {axis:'x',fixed:8.25,a:0,b:.56,width:.28},
  {axis:'x',fixed:8.25,a:2.29,b:4.40,width:.28},
  {axis:'x',fixed:.15,a:4.40,b:4.95,width:.30},
  {axis:'x',fixed:.15,a:6.80,b:7.40,width:.30},
  {axis:'z',fixed:7.40,a:1.69,b:2.85,width:.29},
  {axis:'z',fixed:13.25,a:.02,b:.91,width:.25}
];
const overlap=(edge,a,b)=>edge.a<b && edge.b>a;
export function wallSchedule(){
  const groups=new Map();
  for(const room of rooms){
    room.poly.forEach((p,i)=>{
      const q=room.poly[(i+1)%room.poly.length];
      const axis=p[0]===q[0]?'x':'z', j=axis==='x'?1:0;
      const fixed=p[1-j], key=axis+':'+fixed;
      if(!groups.has(key)) groups.set(key,[]);
      groups.get(key).push({axis,fixed,a:Math.min(p[j],q[j]),b:Math.max(p[j],q[j]),room});
    });
  }
  const result=[];
  for(const edges of groups.values()){
    const {axis,fixed}=edges[0];
    const onLine=e=>e.axis===axis && Math.abs(e.fixed-fixed)<.001;
    const doors=openings.filter(onLine),bands=wideBands.filter(onLine);
    const split=[...new Set([...edges,...doors,...bands].flatMap(e=>[e.a,e.b]))].sort((a,b)=>a-b);
    for(let i=1;i<split.length;i++){
      const a=split[i-1], b=split[i],adjacent=edges.filter(e=>overlap(e,a,b));
      if(!adjacent.length) continue;
      const owners=adjacent.map(e=>e.room.id);
      const height=Math.max(...adjacent.map(e=>e.room.height));
      const band=bands.find(e=>overlap(e,a,b));
      const thickness=band?.width ?? (owners.includes('store')?.24:owners.length>1?.10:.16);
      const wall={axis,fixed,a,b,owners,height,thickness};
      const opening=doors.find(e=>overlap(e,a,b));
      // Continue the wall down to a lower balcony slab at jambs and solid spans.
      // The entrance and sliding thresholds carry their own modeled level changes.
      const localFloor=Math.min(...adjacent.map(e=>e.room.floorY));
      if(localFloor<0 && (!opening || opening.sill>0)){
        result.push({...wall,bottom:localFloor,top:0});
      }
      if(!opening) result.push({...wall,bottom:0,top:height});
      else{
        if(opening.sill>0) result.push({...wall,bottom:0,top:Math.min(height,opening.sill)});
        if(opening.head<height-.001) result.push({...wall,bottom:opening.head,top:height});
      }
    }
  }
  return result;
}
const eyePose=(eye,look,extra={})=>{
const p=world(eye[0],eye[1],eye[2]??1.52),t=world(look[0],look[1],look[2]??1.45),dx=p[0]-t[0],dy=p[1]-t[1],dz=p[2]-t[2],distance=Math.hypot(dx,dy,dz);
return {eye:p,target:t,yaw:Math.atan2(dx,dz)*180/Math.PI,pitch:Math.asin(dy/distance)*180/Math.PI,fov:58,distance,hold:0,travel:65,ground:true,...extra};};
// Each held eye and target is expressed in traced plan coordinates. Intermediate
// positions clear door leaves and furniture, and turn before entering the next room.
const walk=(p,look,room,travel=65)=>eyePose(p,look,{room,travel});
const hold=(p,look,room,fov=61,extra={})=>eyePose(p,look,{room,fov,hold:110,travel:95,chapter:true,...extra});
const sheetCenter=world(5.60,6.60);
export const poses=[
 {target:sheetCenter,yaw:0,pitch:89.4,fov:3,frame:16.40,hold:110,travel:0,room:'plan',chapter:true},
 {target:world(10.53,12.28,.08),yaw:0,pitch:58,fov:38,distance:8.8,hold:35,travel:130,room:'entry',section:true},
 eyePose([10.72,12.97,1.48],[10.48,10.20,1.39],{room:'entry',threshold:true,hold:60,travel:115}),
 hold([10.76,12.80,1.36],[10.36,10.72,1.03],'entry',74),
 eyePose([10.45,10.62,1.46],[9.68,9.24,1.30],{room:'living',travel:98,crossedEntry:true}),
 walk([9.77,10.09],[7.13,9.94],'living'),
 hold([7.12,9.92,1.41],[8.97,8.79,1.05],'living',61,{chapterName:'Dining'}),
 walk([6.64,8.76],[6.60,7.28],'living'),
 walk([6.60,7.32],[9.95,6.28],'living'),
 {target:world(6.60,7.32),yaw:0,pitch:89.4,fov:35,frame:7.4,hold:60,travel:145,room:'living',section:true,localSection:true},
 hold([6.60,7.32,1.38],[10.16,6.20,1.03],'living',64),
 walk([7.20,5.55],[9.81,4.69],'living'),
 walk([9.98,4.74],[10.02,3.77],'living'),
 walk([10.04,3.98],[9.20,3.78],'balcony'),
 hold([8.67,3.98,1.38],[9.94,2.74,.87],'balcony',68),
 walk([10.03,3.98],[10.02,4.84],'balcony'),
 walk([10.03,4.88],[7.63,4.98],'living'),
 walk([6.21,5.12],[5.86,4.20],'living'),
 hold([5.86,3.94,1.43],[7.03,1.55,1.03],'bedroom2',63),
 walk([5.87,4.94],[4.63,4.95],'living'),
 walk([4.64,4.93],[4.63,3.83],'living'),
 walk([4.62,3.90],[3.95,3.92],'bedroom3',57),
 hold([3.98,3.93,1.42],[4.11,1.94,1.08],'bedroom3',65),
 walk([4.62,3.90],[4.63,4.94],'bedroom3',57),
 walk([4.63,4.94],[3.64,4.96],'living'),
 walk([3.80,4.96],[3.88,6.47],'master'),
 walk([3.87,6.54],[4.65,6.82],'master'),
 hold([4.73,6.83,1.41],[2.35,5.68,.98],'master',67),
 walk([4.09,7.10],[4.08,7.89],'master'),
 hold([4.14,7.45,1.40],[4.10,8.65,1.12],'masterbath',74),
 walk([4.11,7.03],[3.88,6.61],'master'),
 walk([3.87,6.51],[3.78,4.98],'master'),
 walk([3.82,4.96],[4.69,4.95],'master'),
 walk([4.79,4.99],[6.48,5.20],'living'),
 walk([6.60,5.38],[6.56,7.87],'living'),
 walk([6.58,8.39],[6.37,10.80],'living'),
 hold([6.70,11.10,1.43],[4.21,12.50,1.05],'kitchen',65),
 walk([4.68,11.43],[4.65,10.42],'kitchen'),
 hold([4.60,10.37,1.39],[3.71,9.40,1.10],'bath2',69),
 walk([4.59,11.34],[2.48,11.22],'kitchen'),
 walk([2.52,11.16],[1.43,11.20],'kitchen'),
 hold([1.70,11.18,1.42],[.68,12.53,1.04],'service',65),
 walk([2.52,11.18],[4.65,11.54],'kitchen'),
 walk([5.65,11.61],[7.60,11.63],'kitchen'),
 hold([7.66,11.62,1.43],[8.95,12.47,1.24],'store',68),
 walk([6.75,11.60],[6.35,10.4],'kitchen'),
 walk([6.27,10.03],[7.30,8.27],'living'),
 {target:world(6.42,8.37),yaw:0,pitch:66,fov:35,distance:13,hold:40,travel:145,room:'closing',section:true},
 {target:sheetCenter,yaw:0,pitch:89.4,fov:3,frame:16.40,hold:120,travel:145,room:'closing',chapter:true}
];
// Walkthrough waypoints look along the bisector of the adjoining passages.
// Held room views retain their composed gaze. Angles are unwrapped along the
// actual look-turn path, including the turn toward a room's exit.
const nearestAngle=(angle,reference)=>angle+360*Math.round((reference-angle)/360);
const heading=(a,b)=>Math.atan2(a.eye[0]-b.eye[0],a.eye[2]-b.eye[2])*180/Math.PI;
for(let i=1;i<poses.length-1;i++){
  const prev=poses[i-1],at=poses[i],next=poses[i+1];
  if(!prev.ground||!at.ground||!next.ground||at.hold)continue;
  const incoming=heading(prev,at),outgoing=nearestAngle(heading(at,next),incoming);
  at.yaw=(incoming+outgoing)*.5;
}
for(let i=1;i<poses.length;i++){
  const a=poses[i-1],b=poses[i];let reference=a.yaw;
  if(a.ground&&b.ground&&a.hold&&Math.hypot(b.eye[0]-a.eye[0],b.eye[2]-a.eye[2])>.24){
    const exit=nearestAngle(heading(a,b),a.yaw),turn=Math.abs(exit-a.yaw);
    if(turn>72){
      b.turnYaw=exit;b.turnPhase=.41;
      b.travel=Math.round(Math.max(b.travel,78)+.25*turn);
      reference=exit;
    }
  }
  b.yaw=nearestAngle(b.yaw,reference);
  if(!b.hold&&b.ground)b.yaw=Math.max(a.yaw-175,Math.min(a.yaw+175,b.yaw));
}
poses.at(-1).yaw=Math.round(poses.at(-2).yaw/360)*360;
// Give the registered room light time to ease out at its authored viewpoint.
// Travel includes the stationary departure for scroll/navigation accounting;
// movement duration and all geometric and lens endpoints retain their values.
export const roomLightDeparture=40;
let cursor=0;
export const timeline=poses.map((p,i)=>{
  const previous=poses[i-1];
  const departure=previous?.ground&&previous.chapter?roomLightDeparture:0;
  const moveStart=cursor+departure,arrive=moveStart+p.travel,end=arrive+p.hold;
  const item={...p,index:i,start:cursor,departure,moveStart,moveTravel:p.travel,travel:departure+p.travel,arrive,end};
  cursor=end;return item;
});
export const duration=cursor;
export const chapters=timeline.filter(p=>p.chapter).map((p,i)=>({...p,chapterIndex:i,name:p.chapterName||(p.room==='plan'?'The drawing':p.room==='closing'?'The whole home':rooms.find(r=>r.id===p.room).name)}));
export const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
const loglerp=(a,b,t)=>Math.exp(lerp(Math.log(a),Math.log(b),t));
// Tangents use timeline units. Keeping one velocity per portal provides C1
// motion across waypoints. Curves are bounded to a narrow corridor around
// each traced leg, including near right-angle changes of direction.
const eyeVelocities=timeline.map((at,i)=>{
  const prev=timeline[i-1],next=timeline[i+1];
  if(!at.ground||at.hold||!prev?.ground||!next?.ground)return [0,0,0];
  const d0=at.eye.map((v,k)=>v-prev.eye[k]),d1=next.eye.map((v,k)=>v-at.eye[k]);
  const l0=Math.hypot(...d0),l1=Math.hypot(...d1);
  if(Math.min(l0,l1)<.001)return [0,0,0];
  const n0=d0.map(v=>v/l0),n1=d1.map(v=>v/l1),sum=n0.map((v,k)=>v+n1[k]);
  const length=Math.hypot(...sum);if(length<.3)return [0,0,0];
  const n=sum.map(v=>v/length),angularSine=Math.sqrt(Math.max(0,1-(length*.5)**2));
  const dta=at.moveTravel*(1-(at.turnPhase||0)),dtb=next.moveTravel;
  const speed=Math.min(2/(dta/l0+dtb/l1),.36/Math.max(.001,angularSine*Math.max(dta,dtb)));
  return n.map(v=>v*speed);
});
function cubic(a,b,v0,v1,phase,travel){
  const q=phase*phase,h=q*phase;
  return (2*h-3*q+1)*a+(-2*h+3*q)*b+travel*((h-2*q+phase)*v0+(h-q)*v1);
}
const angleKeys=[];
for(const p of timeline){
  if(p.departure)angleKeys.push({t:p.moveStart,y:timeline[p.index-1].yaw});
  if(p.turnPhase)angleKeys.push({t:p.moveStart+p.moveTravel*p.turnPhase,y:p.turnYaw});
  angleKeys.push({t:p.arrive,y:p.yaw});
  if(p.hold)angleKeys.push({t:p.end,y:p.yaw});
}
for(let i=0;i<angleKeys.length;i++){
  const a=angleKeys[i-1],k=angleKeys[i],b=angleKeys[i+1];k.rate=0;
  if(!a||!b)continue;
  const m=(k.y-a.y)/(k.t-a.t),n=(b.y-k.y)/(b.t-k.t);
  if(m*n>0)k.rate=2*m*n/(m+n);
}
function groundYaw(t){
  let lo=0,hi=angleKeys.length-1;
  while(lo+1<hi){const mid=(lo+hi)>>1;if(angleKeys[mid].t<=t)lo=mid;else hi=mid;}
  const a=angleKeys[lo],b=angleKeys[hi],dt=b.t-a.t;
  return cubic(a.y,b.y,a.rate,b.rate,Math.max(0,Math.min(1,(t-a.t)/dt)),dt);
}
// The entrance pivot settles closed behind the visitor. Every phase is a
// timeline function so reversing returns the door to its threshold position.
const entryChapter=chapters.find(chapter=>chapter.room==='entry');
const insideThreshold=timeline.find(p=>p.crossedEntry);
export function openingAmount(type,units){
  const opened=smooth((units-190)/110)*(1-smooth((units-(duration-280))/160));
  return type==='pivot'?opened*(1-smooth((units-insideThreshold.arrive-8)/76)):opened;
}
export const occupiedMaterialBase=units=>.66*smooth((units-entryChapter.arrive)/74);
export function frameOf(p){return p.frame??2*p.distance*Math.tan(p.fov*Math.PI/360);}
export function sample(units,aspect=1){
const t=Math.max(0,Math.min(duration,units));let index=timeline.findIndex(p=>p.end>=t);if(index<0)index=timeline.length-1;
const b=timeline[index],a=timeline[Math.max(0,index-1)];
const phase=b.moveTravel?Math.min(1,Math.max(0,(t-b.moveStart)/b.moveTravel)):1;
const rise=Boolean(b.localSection),drop=Boolean(a.localSection);
const exitCut=b.room==='closing'&&a.room!=='closing';
const k=(rise||exitCut)?smooth((phase-.20)/.80):drop?smooth(phase/.8):smooth(phase);
const sectionMix=(rise||exitCut)?smooth(phase/.20):drop?1-smooth((phase-.8)/.2):a.room==='closing'?1:0;
const fov=loglerp(a.fov,b.fov,k),af=frameOf(a),bf=frameOf(b),fr=loglerp(af,bf,k),distance=fr/(2*Math.tan(fov*Math.PI/360));
let target=a.target.map((v,i)=>lerp(v,b.target[i],k));const yaw=a.ground&&b.ground?groundYaw(t):lerp(a.yaw,b.yaw,k),pitch=lerp(a.pitch,b.pitch,k),ya=yaw*Math.PI/180,pi=pitch*Math.PI/180;
// Bound width and depth independently at both sheet endpoints.
const sheetStart=1-smooth((t-110)/200),sheetEnd=smooth((t-(duration-250))/180),sheet=Math.max(sheetStart,sheetEnd),fit=Math.max(1,(13.45/aspect)/16.4),d=distance*lerp(1,fit,sheet);
let eye=[target[0]+d*Math.sin(ya)*Math.cos(pi),target[1]+d*Math.sin(pi),target[2]+d*Math.cos(ya)*Math.cos(pi)];
// Each ground-level leg is bounded by authored portal waypoints. Turn the view
// while moving along that leg, keeping the camera out of adjacent walls.
if(a.ground&&b.ground){
const pivot=b.turnPhase||0,positionPhase=Math.max(0,(phase-pivot)/(1-pivot));
const v0=eyeVelocities[a.index],v1=eyeVelocities[b.index];
eye=a.eye.map((v,i)=>cubic(v,b.eye[i],v0[i],v1[i],positionPhase,b.moveTravel*(1-pivot)));
target=[eye[0]-d*Math.sin(ya)*Math.cos(pi),eye[1]-d*Math.sin(pi),eye[2]-d*Math.cos(ya)*Math.cos(pi)];}
if(rise||drop){
  const groundEye=rise?a.eye:b.eye;
  const topPose=rise?b:a;
  const altitude=frameOf(topPose)/(2*Math.tan(topPose.fov*Math.PI/360));
  const height=rise?lerp(groundEye[1],altitude,k):lerp(altitude,groundEye[1],k);
  eye=[groundEye[0],height,groundEye[2]];
  target=[eye[0]-d*Math.sin(ya)*Math.cos(pi),height-d*Math.sin(pi),eye[2]-d*Math.cos(ya)*Math.cos(pi)];
}
let chapter=chapters[0];for(const c of chapters)if(t>=c.arrive-25)chapter=c;
return {eye,target,yaw,pitch,fov,frame:fr,sheet,sectionMix,index,chapter,units:t,hold:smooth((t-b.arrive)/Math.max(1,b.hold))};
}
// A held interior includes its visible neighbours. Windows, doorways and mirrors
// can see them before their own chapter begins. Each focal room still develops
// its radial material reveal as the visitor arrives.
export function roomReveal(id, t) {
  if (t >= duration-350) return 1;
  const chapter = chapters.find(c => c.room === id);
  const entrance = chapters.find(c => c.room === 'entry');
  const interior = smooth((t-entrance.start+20)/110);
  if (!chapter) return interior;
  const arriving = smooth((t-chapter.moveStart)/Math.max(1,chapter.moveTravel*.55));
  const revealed = smooth((t-chapter.arrive+25)/Math.max(75,chapter.hold*.76));
  return Math.max(revealed,interior*(1-arriving));
}
export function pointInPolygon(x,z,poly){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}

// Approved R4 asset adapter. Geometry remains in its own module; simulator
// reference origin is the driven/rear axle, not the midpoint of the body.
function makeUrbanwayR4(player=false,lod=0){
 const bus=new THREE.Group(),asset=URBAN.make(lod),offset=-URBAN.dimensions.axles[1];
 bus.add(asset.root);asset.root.position.z=offset;
 if(player)asset.root.getObjectByName('10_Mirrors').visible=false;
 const door=[0,0,0];let last='',phase=0;
 function update(s,dt,destination){
  bus.position.set(s.x,s.y||0,s.z);bus.rotation.set(Math.atan(s.grade||0),-s.yaw,Math.atan(s.roll||0),'YXZ');
  for(let i=0;i<3;i++)door[i]=approach(door[i],Number(!!s.doors[i]),dt*1.6);
  phase-=s.speed*dt/URBAN.dimensions.tyreRadius;
  for(const w of asset.control.spin)w.rotation.x=phase;
  asset.apply({doorPos:door,steer:(s.steer||0)*Math.PI/180/.43,marker:s.lightMode>=1,low:s.lightMode>=2,high:s.lightMode>=3,brake:s.pedal<-.1||s.retarderActual>5&&s.speed>.5,reverse:s.battery&&s.gear===-1,left:s.indicator===-1,right:s.indicator===1,hazard:s.indicator===3,blink:Math.floor(performance.now()/400)%2===0,saloon:s.battery&&s.interiorLights,wipers:!!s.wipers,time:s.elapsed||0});
  if(destination!==last){last=destination;const m=String(destination).match(/^(\d+|X)\s+(.*)$/);asset.updateDestination(m?m[1]:'',m?m[2]:destination)}
 }
 return {bus,update,asset,urbanR4:true,doorParts:asset.control.doors};
}
// Fixed 3D mounting of the unchanged original dashboard controls, display,
// computer and wheel. The approved R4 mount is shared with the preview.
function mountUrbanwayR4(model,c){
 c.layout(1.6,false);
 const mount=new THREE.Group();mount.name='Legacy_dashboard_spatial_mount';mount.position.set(-.57,1.91,-4.96);mount.scale.setScalar(.38);model.asset.cab.add(mount);
 for(const o of [...c.cab.children]){
  if(o===c.sorDeck||['Trip computer','Steering wheel','SOR lower console','SOR PC mounting bracket'].includes(o.name))mount.add(o);
 }
 c.worldMount=mount;
 return mount;
}

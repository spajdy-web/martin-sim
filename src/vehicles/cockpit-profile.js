// 022: chassis-local calibration, metres (+X right, +Y up, -Z forward).
// Eye/desk coordinates are independent of aspect ratio and mirror focus.
// Mirror mounts are on the front corner/header of the actual coachwork.
const COCKPIT22={
 urbanway:{eye:[-.65,1.94,-7.72],pitch:-.19,fov:57,hfov:75,mount:[-.60,1.98,-4.86,.40]},
 sor:{eye:[-.67,2.04,-7.43],pitch:-.20,fov:61,hfov:78,mount:[-.61,2.04,-7.29,.40]},
 crossway:{eye:[-.67,1.98,-7.62],pitch:-.18,fov:58,hfov:78,mount:[-.61,2.02,-7.48,.40]},
 sm11:{eye:[-.66,2.13,-6.49],pitch:-.37,fov:65,hfov:78},
 ik08:{eye:[-.69,2.16,-6.30],pitch:-.27,fov:61,hfov:78},
 ik10:{eye:[-.69,2.16,-6.30],pitch:-.27,fov:61,hfov:78}
};
function cockpitProfile22(id){return COCKPIT22[id]||COCKPIT22.urbanway}
function cockpitFov22(profile,aspect){
 // Keep a minimum useful horizontal field for portrait without moving the driver.
 return Math.min(108,Math.max(profile.fov,2*Math.atan(Math.tan(profile.hfov*Math.PI/360)/Math.max(.35,aspect))*180/Math.PI));
}
function mountCabin22(model,c,id){
 if(c.worldMount)return c.worldMount;
 const p=cockpitProfile22(id),[x,y,z,scale]=p.mount;
 c.layout(1.6,false,{x:.83,z:-2.08,y:-.32});
 const parent=model.urbanR4?model.asset.cab:model.bus;
 const mount=new THREE.Group();mount.name='Driver dashboard physical mount';mount.position.set(x,y,z);mount.scale.setScalar(scale);parent.add(mount);
 for(const o of [...c.cab.children])if(o===c.sorDeck||['Trip computer','Steering wheel','SOR lower console','SOR PC mounting bracket'].includes(o.name))mount.add(o);
 // Original model geometry remains the shell. A shallow steering column bridges the lower console.
 if(!model.urbanR4){
  const column=new THREE.Mesh(new THREE.CylinderGeometry(.072,.086,.36,12),new THREE.MeshStandardMaterial({color:0x282e2e,roughness:.8}));
  const wheel=mount.getObjectByName('Steering wheel');column.position.copy(wheel.position).add(new THREE.Vector3(0,-.06,-.20));column.rotation.x=Math.PI/2;mount.add(column);
 }
 c.worldMount=mount;c.cab.visible=false;return mount;
}

// 023: independent body-mounted mirror geometry. Metres in chassis coordinates.
// [anchor, elbow offset, head offset from elbow, horizontal optical field, downward aim]
// Mounted to fixed opaque coachwork, never the glazing or a moving door leaf.
const IK_MIRRORS23={
 left:[[-1.25,2.08,-6.60],[-.21,.04,-.35],[-.13,.02,-.14],19,-.09],
 right:[[1.13,2.88,-7.65],[.29,0,-.36],[.17,-.49,-.28],25,-.11]
};
const MIRROR23={
 urbanway:{
  left:[[-1.23,2.88,-8.45],[-.23,0,-.04],[-.10,-.46,-.03],19,-.10],
  right:[[1.24,2.88,-8.42],[.30,0,-.25],[.16,-.46,-.06],25,-.11]},
 sor:{
  left:[[-1.24,2.76,-8.10],[-.18,0,-.045],[-.18,-.24,-.035],22,-.12],
  right:[[1.15,2.76,-8.20],[.27,0,-.23],[.19,-.30,-.15],27,-.13]},
 crossway:{
  left:[[-1.28,2.88,-8.32],[-.20,0,-.04],[-.14,-.36,-.04],21,-.11],
  right:[[1.28,2.88,-8.52],[.24,0,-.25],[.20,-.44,-.12],25,-.12]},
 sm11:{
  left:[[-1.21,2.08,-7.45],[-.16,.13,-.02],[-.12,.09,.04],17,-.08],
  right:[[1.20,2.08,-7.45],[.19,.18,-.34],[.12,.08,-.21],23,-.10]},
 ik08:IK_MIRRORS23,ik10:IK_MIRRORS23
};
function mirrorProfile23(id,side){return (MIRROR23[id]||MIRROR23.urbanway)[side<0?'left':'right'];}

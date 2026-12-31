// 022: chassis-local calibration, metres (+X right, +Y up, -Z forward).
// Eye/desk coordinates are independent of aspect ratio and mirror focus.
// Mirror mounts are on the front corner/header of the actual coachwork.
const COCKPIT22={
 urbanway:{eye:[-.65,1.94,-7.72],pitch:-.19,fov:57,hfov:75,mount:[-.60,1.98,-4.86,.40],left:[-1.20,2.72,-8.46,.43,-.07],right:[1.21,2.72,-8.42,.45,-.36]},
 sor:{eye:[-.67,2.04,-7.43],pitch:-.20,fov:61,hfov:78,mount:[-.61,2.04,-7.29,.40],left:[-1.24,2.76,-8.10,.36,-.08],right:[1.15,2.76,-8.20,.46,-.38]},
 crossway:{eye:[-.67,1.98,-7.62],pitch:-.18,fov:58,hfov:78,mount:[-.61,2.02,-7.48,.40],left:[-1.25,2.76,-8.32,.37,-.08],right:[1.24,2.68,-8.52,.44,-.37]},
 sm11:{eye:[-.66,2.13,-6.49],pitch:-.37,fov:65,hfov:78,left:[-1.17,2.56,-7.32,.29,-.06],right:[1.17,2.56,-7.43,.28,-.48]},
 ik08:{eye:[-.69,2.16,-6.30],pitch:-.27,fov:61,hfov:78,left:[-1.19,2.72,-7.24,.27,-.10],right:[1.16,2.68,-7.65,.32,-.25]},
 ik10:{eye:[-.69,2.16,-6.30],pitch:-.27,fov:61,hfov:78,left:[-1.19,2.72,-7.24,.27,-.10],right:[1.16,2.68,-7.65,.32,-.25]}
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

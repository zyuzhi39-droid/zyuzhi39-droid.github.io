import * as THREE from 'three';

// Real mesh geometry keeps the portrait rotatable from every angle.
export function createMusician(base) {
  const musician = new THREE.Group();
  musician.name = 'Er Miao — cap and acoustic guitar';
  musician.add(base);
  const grainData=new Uint8Array(256*256*4);
  let seed=731;
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const value=Math.round(212+(seed/4294967296)*22+5*Math.sin(x*.07+Math.sin(y*.04)*2));
    const i=(y*256+x)*4;grainData[i]=grainData[i+1]=grainData[i+2]=value;grainData[i+3]=255;
  }
  const grain=new THREE.DataTexture(grainData,256,256);grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.magFilter=THREE.LinearFilter;grain.minFilter=THREE.LinearMipmapLinearFilter;grain.generateMipmaps=true;grain.needsUpdate=true;
  const stone = new THREE.MeshStandardMaterial({color:0xbac2c8,map:grain,bumpMap:grain,bumpScale:.0013,roughness:.88,metalness:0});
  const edgeStone = new THREE.MeshStandardMaterial({color:0xb1bdc7,roughness:.9,metalness:0});
  const insetStone = new THREE.MeshStandardMaterial({color:0x7e8b97,roughness:.88,metalness:0});
  const recess = new THREE.MeshStandardMaterial({color:0x283746,roughness:1});

  function mesh(geometry,material,parent,position=[0,0,0]) {
    const m=new THREE.Mesh(geometry,material);m.position.set(...position);parent.add(m);return m;
  }
  function line(points,radius,material,parent,closed=false) {
    return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),closed),Math.max(24,points.length*3),radius,6,closed),material,parent);
  }
  function box(w,h,d,material,parent,position) {
    return mesh(new THREE.BoxGeometry(w,h,d),material,parent,position);
  }
  function ellipse(rx,ry,cx,cy,z,count=96) {
    return Array.from({length:count},(_,i)=>{const a=i/count*Math.PI*2;return [cx+Math.cos(a)*rx,cy+Math.sin(a)*ry,z]});
  }

  const cap=new THREE.Group();cap.name='Baseball cap';cap.position.set(-.02,1.850,-.025);cap.scale.set(.94,.76,.95);musician.add(cap);
  const crown=mesh(new THREE.SphereGeometry(1,64,40,0,Math.PI*2,0,Math.PI/2),stone,cap);
  crown.scale.set(.108,.125,.128);
  const band=mesh(new THREE.CylinderGeometry(.108,.108,.012,64,1,true),stone,cap,[0,-.004,0]);band.scale.z=.128/.108;
  const underside=new THREE.RingGeometry(.070,.108,64);underside.rotateX(Math.PI/2);underside.scale(1,1,.128/.108);
  const undersideMaterial=stone.clone();undersideMaterial.side=THREE.DoubleSide;mesh(underside,undersideMaterial,cap,[0,-.009,0]);
  const rimPoints=Array.from({length:96},(_,i)=>{const a=i/96*Math.PI*2;return [.108*Math.cos(a),-.008,.128*Math.sin(a)]});
  line(rimPoints,.0015,edgeStone,cap,true);
  for(let seam=0;seam<6;seam++){
    const a=seam*Math.PI/3;
    const points=Array.from({length:25},(_,j)=>{const t=j/24*Math.PI/2;return [.1085*Math.sin(t)*Math.cos(a),.1255*Math.cos(t),.1285*Math.sin(t)*Math.sin(a)]});
    line(points,.00065,edgeStone,cap);
  }
  const button=mesh(new THREE.SphereGeometry(.006,20,12),stone,cap,[0,.126,0]);button.scale.y=.5;
  // A curved, solid visor, with a fine stitched edge.
  const positions=[],indices=[],segments=64;
  function visorPoint(i,t,lower=false){
    const a=-Math.PI/2+i/segments*Math.PI;
    return [(.105+.021*t)*Math.sin(a),-.007-.013*Math.sin(a)**2-.006*t-(lower?.006:0),.033+(.075+.112*t)*Math.cos(a)];
  }
  for(let layer=0;layer<2;layer++)for(let i=0;i<=segments;i++)for(let t=0;t<=1;t++)positions.push(...visorPoint(i,t,!!layer));
  const layerSize=(segments+1)*2;
  for(let i=0;i<segments;i++){
    const a=i*2,b=a+2;
    indices.push(a,a+1,b,a+1,b+1,b);
    const c=a+layerSize,d=b+layerSize;indices.push(c,d,c+1,c+1,d,d+1);
    indices.push(a+1,c+1,b+1,b+1,c+1,d+1,a,b,c,c,b,d);
  }
  indices.push(0,layerSize,1,1,layerSize,layerSize+1);
  const end=segments*2;indices.push(end,end+1,end+layerSize,end+1,end+layerSize+1,end+layerSize);
  const visorGeometry=new THREE.BufferGeometry();visorGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));visorGeometry.setIndex(indices);visorGeometry.computeVertexNormals();
  mesh(visorGeometry,stone,cap);
  line(Array.from({length:65},(_,i)=>visorPoint(i,.91)),.0008,edgeStone,cap);

  const guitar=new THREE.Group();guitar.name='Six-string acoustic guitar';guitar.position.set(.025,1.13,.105);guitar.rotation.z=.26;musician.add(guitar);
  function outline(){
    const s=new THREE.Shape();s.moveTo(0,.245);
    s.bezierCurveTo(.10,.25,.177,.19,.143,.092);
    s.bezierCurveTo(.122,.032,.083,.017,.119,-.04);
    s.bezierCurveTo(.158,-.087,.205,-.108,.194,-.18);
    s.bezierCurveTo(.182,-.267,.093,-.285,0,-.285);
    s.bezierCurveTo(-.093,-.285,-.182,-.267,-.194,-.18);
    s.bezierCurveTo(-.205,-.108,-.158,-.087,-.119,-.04);
    s.bezierCurveTo(-.083,.017,-.122,.032,-.143,.092);
    s.bezierCurveTo(-.177,.19,-.10,.25,0,.245);return s;
  }
  const body=outline(),soundhole=new THREE.Path();soundhole.absellipse(0,.068,.049,.049,0,Math.PI*2,true);body.holes.push(soundhole);
  mesh(new THREE.ExtrudeGeometry(body,{depth:.082,bevelEnabled:true,bevelThickness:.005,bevelSize:.005,bevelSegments:4,curveSegments:48}),stone,guitar);
  mesh(new THREE.ShapeGeometry(outline(),48),stone,guitar,[0,0,-.005]).rotation.y=Math.PI;
  const darkHole=mesh(new THREE.CircleGeometry(.049,64),recess,guitar,[0,.068,.037]);
  darkHole.name='Recessed sound hole';
  const border=outline().getPoints(144).map(p=>[p.x,p.y,.087]);line(border,.0016,edgeStone,guitar,true);
  line(ellipse(.053,.053,0,.068,.088),.0011,edgeStone,guitar,true);
  line(ellipse(.060,.060,0,.068,.088),.0010,edgeStone,guitar,true);
  // The neck is fully rounded behind a separate stone fingerboard.
  const neck=mesh(new THREE.CapsuleGeometry(.024,.37,8,20),stone,guitar,[0,.414,.043]);neck.scale.z=.72;
  box(.047,.395,.012,insetStone,guitar,[0,.407,.088]);
  const headShape=new THREE.Shape();headShape.moveTo(-.024,.595);headShape.lineTo(-.035,.705);headShape.quadraticCurveTo(0,.736,.035,.705);headShape.lineTo(.024,.595);headShape.closePath();
  mesh(new THREE.ExtrudeGeometry(headShape,{depth:.027,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:3,curveSegments:24}),stone,guitar,[0,0,.057]);
  const bridge=box(.116,.019,.012,insetStone,guitar,[0,-.157,.095]);bridge.name='Bridge';
  box(.067,.005,.007,stone,guitar,[0,-.15,.105]);box(.047,.004,.007,stone,guitar,[0,.602,.102]);
  // Real frets, six continuous strings, bridge pins and three tuners per side.
  for(let fret=1;fret<=18;fret++){
    const y=.602-.755*(1-Math.pow(2,-fret/12));
    if(y<.212)break;
    line([[-.024,y,.096],[.024,y,.096]],.0007,stone,guitar);
  }
  for(let i=0;i<6;i++){
    const x=(i-2.5)*.0072;
    line([[x,-.162,.105],[x,.601,.105],[i<3?-.020:.020,.63+(i%3)*.028,.095]],.00048,edgeStone,guitar);
    mesh(new THREE.SphereGeometry(.0024,10,8),stone,guitar,[x,-.168,.105]);
    const side=i<3?-1:1,y=.627+(i%3)*.029;
    const shaft=mesh(new THREE.CylinderGeometry(.002,.002,.023,10),edgeStone,guitar,[side*.038,y,.071]);shaft.rotation.z=Math.PI/2;
    const key=mesh(new THREE.SphereGeometry(1,16,10),stone,guitar,[side*.051,y,.071]);key.scale.set(.006,.009,.003);
    mesh(new THREE.CylinderGeometry(.003,.003,.008,12),edgeStone,guitar,[side*.02,y,.089]).rotation.x=Math.PI/2;
  }
  for(const fret of [3,5,7,9]){
    const y=.602-.755*(1-Math.pow(2,-(fret-.5)/12));
    mesh(new THREE.CircleGeometry(.002,12),stone,guitar,[0,y,.095]);
  }
  musician.traverse(o=>{if(o.isMesh)o.frustumCulled=false});
  return musician;
}

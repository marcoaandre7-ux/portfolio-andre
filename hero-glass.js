const hero=document.querySelector('.hero');
const canvas=document.querySelector('.hero-glass');
const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
if(hero && canvas && !reduce.matches && matchMedia('(pointer:fine)').matches){
 try{
  const THREE=await import('https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js');
  const {RoomEnvironment}=await import('https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/environments/RoomEnvironment.js');
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.toneMapping=THREE.ACESFilmicToneMapping;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(30,1,.1,10000),pmrem=new THREE.PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(new RoomEnvironment()).texture;scene.environmentIntensity=.42;
  scene.add(new THREE.HemisphereLight(0xd8e3ff,0x111128,1.3));const light=new THREE.DirectionalLight(0xd4ddff,3);light.position.set(-500,500,900);scene.add(light);
  const group=new THREE.Group();scene.add(group);const ray=new THREE.Raycaster(),pointer=new THREE.Vector2(2,2);let pieces=[],visible=true,raf=0,last=0,scale=1;
  const cells=[[[0,0],[.22,0],[.385,.72],[.34,1],[0,1]],[[.22,0],[.515,0],[.48,.62],[.385,.72]],[[.515,0],[.84,0],[.716,.49],[.48,.62]],[[.385,.72],[.48,.62],[.716,.49],[.865,1],[.34,1]],[[.84,0],[1,0],[1,1],[.865,1],[.716,.49]]];
  function resize(){const w=hero.clientWidth,h=hero.clientHeight;if(!w||!h)return;while(group.children.length){const m=group.children[0];group.remove(m);m.geometry.dispose();m.material.dispose()}pieces=[];renderer.setSize(w,h,false);camera.aspect=w/h;camera.position.z=h/(2*Math.tan(THREE.MathUtils.degToRad(15)));camera.updateProjectionMatrix();scale=w/1730;
   for(const polygon of cells){const raw=polygon.map(([x,y])=>[(x-.5)*w,(.5-y)*h]);const cx=raw.reduce((a,p)=>a+p[0],0)/raw.length,cy=raw.reduce((a,p)=>a+p[1],0)/raw.length;const shape=new THREE.Shape();raw.forEach(([x,y],i)=>{const xx=x+(cx-x)*Math.min(.025,7*scale/(Math.abs(cx-x)+1));const yy=y+(cy-y)*Math.min(.025,7*scale/(Math.abs(cy-y)+1));if(i)shape.lineTo(xx,yy);else shape.moveTo(xx,yy)});shape.closePath();const geometry=new THREE.ExtrudeGeometry(shape,{depth:13*scale,bevelEnabled:true,bevelThickness:2.6*scale,bevelSize:2.6*scale,bevelSegments:3});const material=new THREE.MeshPhysicalMaterial({color:0x171c35,roughness:.36,metalness:.25,clearcoat:.7,clearcoatRoughness:.12,iridescence:.55,iridescenceIOR:1.3,iridescenceThicknessRange:[250,650],envMapIntensity:1});const mesh=new THREE.Mesh(geometry,material);mesh.userData.lift=0;group.add(mesh);pieces.push(mesh)} }
  function draw(now){raf=0;if(!visible)return;const dt=Math.min(.05,(now-(last||now))/1000);last=now;ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(pieces)[0]?.object;const px=pointer.x===2?0:pointer.x,py=pointer.y===2?0:pointer.y;group.rotation.y+=(px*.09-group.rotation.y)*Math.min(1,dt*3);group.rotation.x+=(-py*.06-group.rotation.x)*Math.min(1,dt*3);for(const mesh of pieces){const selected=mesh===hit?1:0;mesh.userData.lift+=(selected-mesh.userData.lift)*Math.min(1,dt*9);mesh.position.z=mesh.userData.lift*35*scale;mesh.material.iridescence=.55+.45*mesh.userData.lift;mesh.material.envMapIntensity=1+.6*mesh.userData.lift}renderer.render(scene,camera);raf=requestAnimationFrame(draw)}
  hero.addEventListener('pointermove',e=>{const r=hero.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1))},{passive:true});hero.addEventListener('pointerleave',()=>pointer.set(2,2));
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible&&!raf){last=0;raf=requestAnimationFrame(draw)}else if(!visible&&raf){cancelAnimationFrame(raf);raf=0}},{threshold:0});observer.observe(hero);window.addEventListener('resize',resize,{passive:true});resize();raf=requestAnimationFrame(draw);
 }catch(error){console.warn('Efeito de vidro indisponível:',error)}
}

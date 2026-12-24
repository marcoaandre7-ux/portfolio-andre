const hero=document.querySelector('.hero');
const canvas=document.querySelector('.hero-glass');
const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
if(hero && canvas && !reduce.matches && matchMedia('(pointer:fine) and (min-width: 701px)').matches){
 try{
  const THREE=await import('https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js');
  const {RoomEnvironment}=await import('https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/environments/RoomEnvironment.js');
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.toneMapping=THREE.ACESFilmicToneMapping;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(30,1,.1,10000),pmrem=new THREE.PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(new RoomEnvironment()).texture;scene.environmentIntensity=.42;
  scene.add(new THREE.HemisphereLight(0xd8e3ff,0x111128,1.3));const light=new THREE.DirectionalLight(0xd4ddff,3);light.position.set(-500,500,900);scene.add(light);
  const inkHost=document.createElement('div');inkHost.className='glass-ink-host';inkHost.setAttribute('aria-hidden','true');hero.append(inkHost);
  const sourceNodes=[...hero.querySelectorAll(':scope > .hero-copy,:scope > .hero-mark,:scope > .hero-foot')];
  function makeInk(polygon){const layer=document.createElement('div');layer.className='glass-ink';layer.style.clipPath='polygon('+polygon.map(([x,y])=>`${x*100}% ${y*100}%`).join(',')+')';for(const source of sourceNodes){const clone=source.cloneNode(true);clone.removeAttribute('id');clone.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));clone.querySelectorAll('a,button').forEach(e=>e.tabIndex=-1);if(source.classList.contains('hero-copy')){clone.style.position='absolute';clone.style.left=source.offsetLeft+'px';clone.style.top=source.offsetTop+'px';clone.style.width=source.offsetWidth+'px'}layer.append(clone)}inkHost.append(layer);return layer}
  function mapInk(mesh){const w=hero.clientWidth,h=hero.clientHeight;const data=mesh.userData;const corners=[[0,0],[w,0],[w,h],[0,h]].map(([x,y])=>{const v=new THREE.Vector3(x-w/2-data.cx,h/2-y-data.cy,13*scale+.5);v.applyMatrix4(mesh.matrixWorld).project(camera);return [(v.x+1)*w/2,(1-v.y)*h/2]});const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=corners;const dx1=x1-x2,dx2=x3-x2,dx3=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,dy3=y0-y1+y2-y3;const denom=dx1*dy2-dx2*dy1;const g=Math.abs(denom)>1e-8?(dx3*dy2-dx2*dy3)/denom:0;const j=Math.abs(denom)>1e-8?(dx1*dy3-dx3*dy1)/denom:0;data.ink.style.transform=`matrix3d(${(x1-x0+g*x1)/w},${(y1-y0+g*y1)/w},0,${g/w},${(x3-x0+j*x3)/h},${(y3-y0+j*y3)/h},0,${j/h},0,0,1,0,${x0},${y0},0,1)`;data.ink.style.zIndex=String(Math.round(100+mesh.position.z))}
  const group=new THREE.Group();scene.add(group);const ray=new THREE.Raycaster(),pointer=new THREE.Vector2(2,2);let pieces=[],visible=true,raf=0,last=0,scale=1,scatterStart=0,scrollPending=0;
  const cells=[[[0,0],[.22,0],[.385,.72],[.34,1],[0,1]],[[.22,0],[.515,0],[.48,.62],[.385,.72]],[[.515,0],[.84,0],[.716,.49],[.48,.62]],[[.385,.72],[.48,.62],[.716,.49],[.865,1],[.34,1]],[[.84,0],[1,0],[1,1],[.865,1],[.716,.49]]];
  function resize(){const w=hero.clientWidth,h=hero.clientHeight;if(!w||!h)return;while(group.children.length){const m=group.children[0];group.remove(m);m.geometry.dispose();m.material.dispose()}pieces=[];inkHost.replaceChildren();renderer.setSize(w,h,false);camera.aspect=w/h;camera.position.z=h/(2*Math.tan(THREE.MathUtils.degToRad(15)));camera.updateProjectionMatrix();scale=w/1730;
   for(const polygon of cells){const raw=polygon.map(([x,y])=>[(x-.5)*w,(.5-y)*h]);const cx=raw.reduce((a,p)=>a+p[0],0)/raw.length,cy=raw.reduce((a,p)=>a+p[1],0)/raw.length;const shape=new THREE.Shape();raw.forEach(([x,y],i)=>{const xx=x+(cx-x)*Math.min(.025,7*scale/(Math.abs(cx-x)+1));const yy=y+(cy-y)*Math.min(.025,7*scale/(Math.abs(cy-y)+1));if(i)shape.lineTo(xx,yy);else shape.moveTo(xx,yy)});shape.closePath();const geometry=new THREE.ExtrudeGeometry(shape,{depth:13*scale,bevelEnabled:true,bevelThickness:2.6*scale,bevelSize:2.6*scale,bevelSegments:3});geometry.translate(-cx,-cy,0);const material=new THREE.MeshPhysicalMaterial({color:0x171c35,roughness:.36,metalness:.25,clearcoat:.7,clearcoatRoughness:.12,iridescence:.55,iridescenceIOR:1.3,iridescenceThicknessRange:[250,650],envMapIntensity:1});const mesh=new THREE.Mesh(geometry,material);mesh.position.set(cx,cy,0);mesh.userData={lift:0,cx,cy,ink:makeInk(polygon)};group.add(mesh);pieces.push(mesh)} }
  function draw(now){
   raf=0;if(!visible)return;
   const dt=Math.min(.05,(now-(last||now))/1000);last=now;
   const elapsed=scatterStart?now-scatterStart:0;
   const smooth=t=>t*t*(3-2*t);
   const scatter=elapsed<850?smooth(elapsed/850):elapsed<1100?1:elapsed<1700?1-smooth((elapsed-1100)/600):0;
   if(elapsed>=1700)scatterStart=0;
   ray.setFromCamera(pointer,camera);
   const hit=scatterStart?null:ray.intersectObjects(pieces)[0]?.object;
   const px=pointer.x===2?0:pointer.x,py=pointer.y===2?0:pointer.y;
   group.rotation.y+=(px*.09-group.rotation.y)*Math.min(1,dt*3);
   group.rotation.x+=(-py*.06-group.rotation.x)*Math.min(1,dt*3);
   for(const mesh of pieces){
    const selected=mesh===hit?1:0;
    mesh.userData.lift+=(selected-mesh.userData.lift)*Math.min(1,dt*9);
    const lift=mesh.userData.lift;
    const directionX=px*hero.clientWidth*.5-mesh.userData.cx,directionY=py*hero.clientHeight*.5-mesh.userData.cy;
    const targetY=selected?THREE.MathUtils.clamp(directionX/(hero.clientWidth*.28),-1,1)*.18:0;
    const targetX=selected?THREE.MathUtils.clamp(-directionY/(hero.clientHeight*.28),-1,1)*.14:0;
    const radialX=mesh.userData.cx/(hero.clientWidth*.5),radialY=mesh.userData.cy/(hero.clientHeight*.5),length=Math.hypot(radialX,radialY)||1;
    mesh.position.x=mesh.userData.cx+radialX/length*(hero.clientWidth*.5+90)*scatter;
    mesh.position.y=mesh.userData.cy+radialY/length*(hero.clientHeight*.5+70)*scatter;
    mesh.position.z=lift*85*scale+270*scale*scatter;
    mesh.rotation.x+=(targetX+radialY*.26*scatter-mesh.rotation.x)*Math.min(1,dt*8);
    mesh.rotation.y+=(targetY+radialX*.22*scatter-mesh.rotation.y)*Math.min(1,dt*8);
    mesh.rotation.z=radialX*.28*scatter;
    mesh.material.iridescence=.55+.45*lift;
    mesh.material.envMapIntensity=1+.9*lift;
   }
   renderer.render(scene,camera);
   for(const mesh of pieces)mapInk(mesh);
   hero.classList.add('glass-ready');
   raf=requestAnimationFrame(draw);
  }
  hero.addEventListener('click',event=>{const link=event.target.closest('a[href="#necessidades"]');if(!link||!hero.classList.contains('glass-ready'))return;event.preventDefault();if(scatterStart)return;scatterStart=performance.now();pointer.set(2,2);clearTimeout(scrollPending);scrollPending=window.setTimeout(()=>{const destination=document.querySelector('#necessidades');if(!destination)return;history.pushState(null,'','#necessidades');destination.scrollIntoView({behavior:'smooth',block:'start'})},850)});
  hero.addEventListener('pointermove',e=>{const r=hero.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1))},{passive:true});hero.addEventListener('pointerleave',()=>pointer.set(2,2));
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible&&!raf){last=0;raf=requestAnimationFrame(draw)}else if(!visible){scatterStart=0;if(raf){cancelAnimationFrame(raf);raf=0}}},{threshold:0});observer.observe(hero);window.addEventListener('resize',resize,{passive:true});resize();document.fonts.ready.then(resize);raf=requestAnimationFrame(draw);
 }catch(error){console.warn('Efeito de vidro indisponível:',error)}
}

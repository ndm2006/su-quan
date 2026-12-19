import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { escape as e, detailUrl, icon } from './catalog.js';

const material = (color, metalness=0, roughness=.82) => new T.MeshStandardMaterial({color,metalness,roughness});
function mesh(parent,geometry,mat,x=0,y=0,z=0) {
  const object = new T.Mesh(geometry,mat);
  object.position.set(x,y,z);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}
const box = (parent,mat,w,h,d,x,y,z) => mesh(parent,new T.BoxGeometry(w,h,d),mat,x,y,z);
const cylinder = (parent,mat,rt,rb,h,x,y,z,segments=48) => mesh(parent,new T.CylinderGeometry(rt,rb,h,segments),mat,x,y,z);

function temple(scene) {
  const ground = material(0xb6aa8d), brick = material(0x82543b), plinth = material(0xc0a98c);
  const redwood = material(0x67342b), slate = material(0x64483a), ridge = material(0x9b653e);
  const inner = material(0x3d2d24), green = material(0x3f5d43);
  box(scene,ground,12,.32,9,0,-.2,0);
  box(scene,plinth,9,.32,5.4,0,.13,-.28);
  for(let step=0;step<4;step++) box(scene,plinth,3.2-step*.08,.10,1.78-step*.25,0,.04+step*.08,3.1-step*.12);
  box(scene,brick,7.8,.15,4.85,0,.35,-.34);
  box(scene,redwood,7.1,1.7,.27,0,1.25,-2.22);
  for (const side of [-1,1]) box(scene,redwood,.23,1.6,3.45,side*3.43,1.25,-.44);
  for(let x=-3.35;x<=3.4;x+=1.34) {
    cylinder(scene,redwood,.105,.13,1.8,x,1.29,1.62,16);
    cylinder(scene,plinth,.155,.17,.15,x,.44,1.62,16);
  }
  for(const x of [-2.64,-1.32,0,1.32,2.64]) {
    box(scene,inner,1.21,1.47,.12,x,1.14,.6);
    for(const side of [-1,1]) box(scene,redwood,.065,1.5,.25,x+side*.58,1.16,.64);
  }
  box(scene,redwood,8.5,.16,.22,0,2.06,1.65);
  box(scene,ridge,2.18,.28,.14,0,1.88,1.71);
  const roof = [[-2.84,2.04],[-2.35,2.14],[-1.41,2.59],[-.37,3.17],[.65,2.59],[1.63,2.14],[2.21,2.04]];
  const bend = x => .24*Math.pow(Math.abs(x)/4.6,6);
  for(let row=1;row<roof.length;row++) {
    const [z0,y0] = roof[row-1], [z1,y1] = roof[row];
    const vertices = [];
    const positions = [-4.6,-4.1,-3.3,0,3.3,4.1,4.6];
    for(let i=1;i<positions.length;i++) {
      const x0=positions[i-1],x1=positions[i];
      vertices.push(x0,y0+bend(x0),z0,x1,y0+bend(x1),z0,x1,y1+bend(x1),z1,
        x0,y0+bend(x0),z0,x1,y1+bend(x1),z1,x0,y1+bend(x0),z1);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.computeVertexNormals();
    slate.side=T.DoubleSide;
    mesh(scene,geometry,slate);
  }
  for(let index=0;index<=46;index++) {
    const x=-4.6+index*.2;
    const curve = new T.CatmullRomCurve3(roof.map(([z,y]) => new T.Vector3(x,y+bend(x)+.022,z)),false,'centripetal');
    mesh(scene,new T.TubeGeometry(curve,12,.029,5),index%5===0?ridge:slate);
  }
  const crown = new T.CatmullRomCurve3([[-4.7,3.62],[-4.05,3.31],[0,3.22],[4.05,3.31],[4.7,3.62]].map(([x,y]) => new T.Vector3(x,y,-.37)));
  mesh(scene,new T.TubeGeometry(crown,34,.09,8),ridge);
  for(const x of [-4.65,4.65]) {
    box(scene,brick,.56,.20,.58,x,.12,2.94);
    cylinder(scene,green,.59,.42,.30,x,.38,2.94,10);
    mesh(scene,new T.IcosahedronGeometry(.66,1),green,x,.81,2.94);
  }
  return [[-1.7,.29,3.5],[.6,.42,2.76],[1.55,2.94,.44]];
}
function drum(scene) {
  const brass = material(0x957044,.47,.54), patina = material(0x526749,.28,.6);
  const detail = material(0xc19858,.36,.42);
  const profile = [[1.69,.13],[1.65,.23],[1.38,.49],[1.29,.97],[1.3,1.19],[1.45,1.41],[1.7,1.58],[1.72,1.65]];
  const geometry = new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),96);
  brass.side = T.DoubleSide;
  mesh(scene,geometry,brass);
  cylinder(scene,brass,1.73,1.70,.09,0,1.67,0,96);
  function ring(radius,tube,y,mat) { mesh(scene,new T.TorusGeometry(radius,tube,9,96),mat,0,y,0).rotation.x=Math.PI/2; }
  for(const radius of [.57,.68,.79,1.02,1.08,1.26,1.39,1.58,1.64]) ring(radius,.011,1.723,patina);
  for(const y of [.17,.25,1.59,1.65]) ring(y<.3?1.65:1.69,.019,y,detail);
  for(let side=0;side<2;side++) {
    for(const r of [-1,1]) {
      const x=r*1.36;
      const z=side===0?.3:-.3;
      mesh(scene,new T.TorusGeometry(.18,.039,7,32),brass,x,1.29,z).rotation.y=Math.PI/2;
    }
  }
  const star = new T.Shape();
  for(let i=0;i<28;i++) {
    const a=Math.PI*2*i/28, rad=i%2===0?.55:.2;
    if(i===0) star.moveTo(Math.cos(a)*rad,Math.sin(a)*rad);
    else star.lineTo(Math.cos(a)*rad,Math.sin(a)*rad);
  }
  star.closePath();
  mesh(scene,new T.ShapeGeometry(star),detail,0,1.727,0).rotation.x=-Math.PI/2;
  for(let i=0;i<56;i++) {
    const a=Math.PI*2*i/56;
    const stamp=box(scene,i%4===0?detail:patina,.038,.008,.1,Math.cos(a)*1.47,1.725,Math.sin(a)*1.47);
    stamp.rotation.y=-a;
  }
  const base = material(0x514940);
  cylinder(scene,base,2.06,2.19,.35,0,-.07,0,96);
  return [[0,1.75,.44],[.94,1.13,1.0],[-.68,.24,1.54]];
}
const makers = {temple,drum};
const control = (name,symbol,command) => `<button class="icon-button" type="button" aria-label="${name}" title="${name}" data-view="${command}">${icon(symbol)}</button>`;

export function mountViewer(root,item,relations) {
  const linked = relations.find(row=>row.type==='event') || relations.find(row=>row.type==='place');
  root.innerHTML = `<div class="model-view"><div class="model-stage" tabindex="0" aria-label="Mô hình 3D. Dùng phím mũi tên để xoay.">
  <div class="model-label eyebrow">Mô hình minh họa</div><div class="model-control">${control('Xoay trái','undo','left')}${control('Phóng to','plus','in')}${control('Thu nhỏ','minus','out')}${control('Đặt lại góc nhìn','compass','reset')}</div></div>
  <aside class="model-panel"><span class="eyebrow">ĐIỂM QUAN SÁT</span><div class="model-notes">${item.hotspots.map(([title],i)=>`<button type="button" data-note="${i}">${i+1}. ${e(title)}</button>`).join('')}</div><div aria-live="polite" id="hotspot-copy"></div>
  ${linked ? `<a class="text-link" href="${detailUrl(linked.id)}">Đọc tư liệu liên quan ${icon('arrow',16)}</a>` : ''}</aside></div>`;
  const stage = root.querySelector('.model-stage'), info = root.querySelector('#hotspot-copy');
  const markers = [], controlsBar = stage.querySelector('.model-control');
  function select(index) {
    const [title,copy] = item.hotspots[index];
    info.innerHTML = `<h2>${e(title)}</h2><p>${e(copy)}</p>`;
    for(const button of root.querySelectorAll('[data-note]')) button.setAttribute('aria-pressed',String(Number(button.dataset.note)===index));
  }
  root.addEventListener('click',event => {
    const button = event.target.closest('[data-note]');
    if(button) select(Number(button.dataset.note));
  });
  select(0);
  let renderer;
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2',{antialias:true});
    if(!context || !makers[item.model]) throw new Error('WebGL not available');
    renderer = new T.WebGLRenderer({canvas,context,antialias:true,alpha:false});
  } catch {
    stage.innerHTML = '<p class="model-message" role="status">WebGL 2 không khả dụng. Các chú giải vẫn có thể mở ở bên cạnh.</p>';
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.38;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  stage.prepend(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden','true');

  const scene = new T.Scene();
  scene.background = new T.Color(0x21352c);
  const camera = new T.PerspectiveCamera(37,1,.1,125);
  const controls = new OrbitControls(camera,renderer.domElement);
  controls.enablePan=false;
  controls.minPolarAngle=.20;
  controls.maxPolarAngle=1.49;
  controls.target.set(0,item.model==='drum'?.84:1.08,0);
  const initial = item.model==='drum' ? [4.1,3.8,5.4] : [8.8,6.8,10.8];
  camera.position.set(...initial);
  controls.minDistance=item.model==='drum'?3.2:6;
  controls.maxDistance=item.model==='drum'?11:26;
  controls.update();
  controls.saveState();
  scene.add(new T.HemisphereLight(0xffefd5,0x566d5a,2.25));
  const key = new T.DirectionalLight(0xffddac,3.35);
  key.position.set(-4,8,4);
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  key.shadow.bias=-.0002;
  key.shadow.camera.left=-8; key.shadow.camera.right=8;
  key.shadow.camera.top=8; key.shadow.camera.bottom=-8;
  scene.add(key);
  const rim = new T.DirectionalLight(0xd6e8da,1.7);
  rim.position.set(4,4,-5);
  scene.add(rim);
  const floor = mesh(scene,new T.PlaneGeometry(180,180),material(0x273c31),0,-.39);
  floor.rotation.x=-Math.PI/2; floor.castShadow=false;
  const points = makers[item.model](scene).map(coords => new T.Vector3(...coords));
  const projected = new T.Vector3();
  points.forEach((_,i) => {
    const button = document.createElement('button');
    button.className='model-marker';
    button.type='button';
    button.dataset.note=String(i);
    button.setAttribute('aria-label',item.hotspots[i][0]);
    button.textContent=String(i+1);
    button.tabIndex=-1;
    stage.append(button);
    markers.push(button);
  });
  select(0);
  function paint() {
    renderer.render(scene,camera);
    points.forEach((point,i) => {
      projected.copy(point).project(camera);
      const x=(projected.x+1)/2, y=(1-projected.y)/2;
      markers[i].hidden=projected.z>1||x<.035||x>.965||y<.045||y>.94;
      markers[i].style.left=(x*100)+'%';
      markers[i].style.top=(y*100)+'%';
    });
  }
  function resize() {
    const {clientWidth:w,clientHeight:h}=stage;
    if(!w || !h) return;
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
    paint();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  controls.addEventListener('change',paint);
  const offset = new T.Vector3(), spherical = new T.Spherical();
  function move(command) {
    if(command==='reset') { controls.reset(); return; }
    spherical.setFromVector3(offset.copy(camera.position).sub(controls.target));
    if(command==='left') spherical.theta-=.26;
    if(command==='right') spherical.theta+=.26;
    if(command==='up') spherical.phi-=.17;
    if(command==='down') spherical.phi+=.17;
    if(command==='in') spherical.radius*=.82;
    if(command==='out') spherical.radius*=1.22;
    spherical.phi=T.MathUtils.clamp(spherical.phi,controls.minPolarAngle,controls.maxPolarAngle);
    spherical.radius=T.MathUtils.clamp(spherical.radius,controls.minDistance,controls.maxDistance);
    camera.position.copy(offset.setFromSpherical(spherical).add(controls.target));
    controls.update();
  }
  controlsBar.addEventListener('click',event => {
    const button = event.target.closest('[data-view]');
    if(button) move(button.dataset.view);
  });
  stage.addEventListener('keydown',event => {
    if(event.target!==stage) return;
    const command = {ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down','+':'in','-':'out',Home:'reset'}[event.key];
    if(command) { event.preventDefault(); move(command); }
  });
  resize();
  return () => {
    observer.disconnect();
    controls.dispose();
    const materials=new Set();
    scene.traverse(object=>{ if(object.isMesh) { object.geometry.dispose(); materials.add(object.material); } });
    materials.forEach(mat=>mat.dispose());
    key.shadow.dispose();
    renderer.dispose();
  };
}

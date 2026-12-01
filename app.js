import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createMusician } from './musician-sculpture.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const intro = document.querySelector('.intro');
const progressLabel = document.querySelector('#load-progress');
document.querySelectorAll('img').forEach(img => {
  const loaded = () => { if(img.naturalWidth) img.dataset.loaded = 'true'; };
  img.addEventListener('load', loaded, {once:true});
  if(img.complete) loaded();
});
document.querySelectorAll('.family-label button').forEach(button => {
  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? '−' : '+';
    button.setAttribute('aria-label', button.getAttribute('aria-label').replace(/^(展开|收起)/, open ? '收起' : '展开'));
    document.getElementById(button.getAttribute('aria-controls')).hidden = !open;
    button.closest('.family-card').classList.toggle('expanded', open);
  });
});
document.querySelector('#back-top').addEventListener('click', () => window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' }));
const observer = new IntersectionObserver(entries => entries.forEach(entry => {
  if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
}), { threshold: .12 });
document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

let model, renderer, camera, mixer;
const scene = new THREE.Scene();
let previousTime = performance.now();
const canvas = document.querySelector('#portrait');
const mouse = new THREE.Vector2();
let drag = false, dragX = 0, dragRotation = 0, targetRotation = 0;
let scrollProgress = 0, smoothProgress = 0, visible = true;
const clamped = (v, a=0, b=1) => Math.max(a, Math.min(b, v));
function finishLoading() {
  progressLabel.textContent = '100%';
  intro.classList.add('done');
  document.body.dataset.ready = 'true';
}
function onScroll() {
  scrollProgress = clamped(window.scrollY / innerHeight);
  document.body.classList.toggle('is-scrolled', window.scrollY > 120);
  const strip = document.querySelector('.photo-strip');
  if (!reducedMotion) {
    const top = strip.getBoundingClientRect().top;
    strip.style.transform = `translateX(${clamped((innerHeight-top)/innerHeight,-1,2)*-24}px) rotate(-5deg)`;
  }
}
addEventListener('scroll', onScroll, {passive:true});
onScroll();
function resize() {
  if (!renderer) return;
  const width = innerWidth, height = document.querySelector('.scene').clientHeight;
  renderer.setSize(width, height, false);
  renderer.setPixelRatio(Math.min(devicePixelRatio, width < 700 ? 1.5 : 1.75));
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
addEventListener('pointermove', e => {
  mouse.x = e.clientX/innerWidth*2-1;
  mouse.y = e.clientY/innerHeight*2-1;
  if(drag){targetRotation = dragRotation+(e.clientX-dragX)*.006;}
}, {passive:true});
canvas.addEventListener('pointerdown', e => {if(e.pointerType==='touch')return; drag=true;dragX=e.clientX;dragRotation=targetRotation;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointerup',()=>drag=false);
canvas.addEventListener('pointercancel',()=>drag=false);
document.addEventListener('visibilitychange',()=>visible=!document.hidden);

try {
  renderer = new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.setClearColor(0,0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  camera = new THREE.PerspectiveCamera(32, innerWidth/innerHeight,.01,100);
  camera.position.set(0,1.45,2.2);
  camera.lookAt(0,1.45,0);
  scene.add(new THREE.HemisphereLight(0xddeeff,0x7590af,3.4));
  const key = new THREE.DirectionalLight(0xe7f3ff,2.1); key.position.set(-3,5,4); scene.add(key);
  const fill = new THREE.DirectionalLight(0xbad1ed,2.0); fill.position.set(3,2,1); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff,1.3); rim.position.set(1,3,-3);scene.add(rim);
  const ktx = new KTX2Loader().setTranscoderPath('./vendor/three/examples/jsm/libs/basis/').detectSupport(renderer);
  const loader = new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder);
  resize();
  loader.load('./assets/ermiao-musician-base.glb', gltf => {
    model = createMusician(gltf.scene);
    model.rotation.y = -.65;
    model.traverse(child => {
      if (!child.isMesh) return;
      child.frustumCulled=false;
      const materials=Array.isArray(child.material)?child.material:[child.material];
      materials.forEach(material=>{material.roughness=.77;material.metalness=0;});
    });
    scene.add(model);
    document.body.dataset.graphics = "loaded";
    document.body.dataset.sculpture = "musician";
    if(gltf.animations.length){mixer=new THREE.AnimationMixer(model);mixer.clipAction(gltf.animations[0]).play();}
    finishLoading();
    ktx.dispose();
  }, e => {if(e.total)progressLabel.textContent=Math.min(92,Math.round(e.loaded/e.total*92))+'%';}, error => {
    console.error('Portrait load failed',error);
    document.querySelector('.portrait-fallback').hidden=false;finishLoading();
  });
  renderer.setAnimationLoop(() => {
    const now=performance.now();
    const delta=Math.min((now-previousTime)/1000,.05);
    previousTime=now;
    if(!visible || window.scrollY>innerHeight*2.3)return;
    smoothProgress += (scrollProgress-smoothProgress)*.07;
    const mobile=innerWidth<600;
    const p=reducedMotion?scrollProgress:smoothProgress;
    const ease=p*p*(3-2*p);
    camera.position.z = mobile ? 2.85+ease*.75 : 2.15+ease*.9;
    camera.position.y = mobile ? 1.45-ease*.08 : 1.45-ease*.30;
    camera.lookAt(0,camera.position.y,0);
    if(model){
      model.rotation.y = -.48+ease*.9+targetRotation+(reducedMotion?0:mouse.x*.075);
      model.rotation.x = reducedMotion?0:mouse.y*.012;
      model.position.x = mobile ? ease*.27 : -ease*.55;
      model.position.y = mobile ? -.08+ease*.16 : 0;
    }
    if(mixer)mixer.update(delta);
    renderer.render(scene,camera);
  });
} catch(error) {
  console.error('WebGL unavailable',error);
  canvas.hidden=true;document.querySelector('.portrait-fallback').hidden=false;finishLoading();
}
// Keep the page usable even when a graphics driver or asset request stalls.
setTimeout(finishLoading,12000);
addEventListener('pagehide',()=>{renderer?.setAnimationLoop(null);renderer?.dispose();},{once:true});

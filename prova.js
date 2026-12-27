
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { InteractiveGroup } from 'three/addons/interactive/InteractiveGroup.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const asset = (file) => import.meta.env.BASE_URL + file;
/*import http from 'http';
import fs from 'fs/promises';

const hostname = '127.0.0.1';
const port = 80;
const server = http.createServer(async (req, res) => {
let htmlContent =await fs.readFile('../test/prova.html');
  res.writeHead(200,{'Contente-Type': 'text/html'});
  //res.write(``);
  res.end(htmlContent);
}).listen(port, () => {
  console.log(`Server running at http://${hostname}:${port}/`);
});*/

let regions = [new THREE.Color(),"europe","north_america","middle_america","south_america","middle_east","north_asia","south_east_asia","east_asia","oceania","australia","arctic","antarctic"];
let regionCoords=[new THREE.Vector3(Math.sin(-70* Math.PI / 180),Math.sin(10* Math.PI / 180),Math.sin(20* Math.PI / 180)),//africa
  new THREE.Vector3(Math.sin(-40* Math.PI / 180),Math.sin(50* Math.PI / 180),Math.sin(5* Math.PI / 180)),//europe
  new THREE.Vector3(),//north_america
  new THREE.Vector3(),//middle_america
  new THREE.Vector3(),//south_america
  new THREE.Vector3(),//middle_east
  new THREE.Vector3(),//north_asia
  new THREE.Vector3(),//south_east_asia
  new THREE.Vector3(),//east_asia
  new THREE.Vector3(),//oceania
  new THREE.Vector3(),//arctic
  new THREE.Vector3(),//antarctic
  ];

let mapMap= new Map();
mapMap.set("africa",0);//africa
mapMap.set("europe",1);//europe
mapMap.set("middle_east",2);//middle_east
mapMap.set("north_america",3);//north_america
mapMap.set("middle_america",4);//middle_america
mapMap.set("south_america",5);//south_america
mapMap.set("north_asia",6);//north_asia
mapMap.set("south_east_asia",7);//south_east_asia
mapMap.set("east_asia",8);//east_asia
mapMap.set("oceania",9);//oceania
mapMap.set("arctic",10);//arctic
mapMap.set("antarctic",11);//antarctic

let localUv= new THREE.Vector2();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
const camera = new THREE.PerspectiveCamera(45,window.innerWidth /window.innerHeight ,0.1,100);
camera.position.set(0,0,3.5);

const renderer = new THREE.WebGLRenderer({antialias: true});
renderer.setSize( window.innerWidth, window.innerHeight );
renderer.setPixelRatio(window.devicePixelRatio);
document.body.appendChild( renderer.domElement );
//renderer.setAnimationLoop( animate );
const orbitCtrl= new OrbitControls(camera, renderer.domElement);
orbitCtrl.enableDamping = true;

const textureLoader = new THREE.TextureLoader();
//const startSprite= new THREE.textureLoader.load();
const colorMap= textureLoader.load(asset("/overall/earthmap1k.jpg"));
const elevMap= textureLoader.load(asset("/overall/earthbump1k.jpg"));
const alphaMap=textureLoader.load(asset("/overall/earthspec1k.jpg"));
const tileMap=textureLoader.load(asset("/overall/final_maybe.jpg"));
const regionMap=[
  textureLoader.load(asset("/regions/africa.jpg")),//0
  textureLoader.load(asset("/regions/europe.jpg")),//1
  textureLoader.load(asset("/regions/middle_east.jpg")),//2
  textureLoader.load(asset("/regions/north_america.jpg")),//3
  textureLoader.load(asset("/regions/middle_america.jpg")),//4
  textureLoader.load(asset("/regions/south_america.jpg")),//5  
  textureLoader.load(asset("/regions/north_asia.jpg")),//6
  textureLoader.load(asset("/regions/south_east_asia.jpg")),//7
  textureLoader.load(asset("/regions/east_asia.jpg")),//8
  textureLoader.load(asset("/regions/oceania.jpg")),//9
  textureLoader.load(asset("/regions/arctic.jpg")),//10
  textureLoader.load(asset("/regions/antarctic.jpg"))];//11

const mapGroup = new THREE.Group();
scene.add(mapGroup);

const modelLoader = new GLTFLoader();
const regionsModel = await modelLoader.loadAsync(asset("/Untitled.glb"));
const map = regionsModel.scene;
map.traverse((child)=>{
  if(child.isMesh){
    child.visible=false;
    child.geometry.rotateY(Math.PI );
  }
});
console.log(map);
mapGroup.add(map);

const geo = new THREE.IcosahedronGeometry(1,10);
const mat = new THREE.MeshBasicMaterial( { 
  color: 0xffffff,
  wireframe: true,
  transparent: true,
  opacity: 0.0 } );
const cube = new THREE.Mesh( geo, mat );
mapGroup.add( cube );

const pointsGeo = new THREE.IcosahedronGeometry(1,100);

let canLoadTex=true;
let currentRegion=-1;
let mouse = new THREE.Vector2();
onmousemove = (e) => {
  mouse.setX(e.clientX/window.innerWidth * 2 - 1);
  mouse.setY(-(e.clientY/window.innerHeight * 2) + 1);
  let rayC =new THREE.Raycaster();

  rayC.setFromCamera(mouse, camera);
  let intersects = rayC.intersectObjects(map.children, true);
  if (intersects.length > 0) {
    let i =intersects[0].object.name;
    if(i!=currentRegion){
      canLoadTex=true;
      currentRegion=i; 
    }
  }
};

const vertexShader = `
  uniform float size;
  uniform sampler2D elevTexture;
  uniform sampler2D regionTexture;
  uniform vec2 mouseUV;

  varying vec2 vUv;
  varying float reg;
  varying float vVisible;
  void main(){
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );
    float elv = texture2D(elevTexture,vUv).r;
    reg = texture2D(regionTexture,vUv).r;
    if(reg>=0.4){
    mvPosition.z += 0.1;
    }
    vec3 vNormal = normalMatrix * normal;
    vVisible = step(0.0, dot( -normalize(mvPosition.xyz), normalize(vNormal)));
    mvPosition.z += 0.2 * elv;
    float dist = distance(mouseUV,vUv);
    float disp=0.;

    if(dist<=0.05){
      //disp=0.1;
    }
    mvPosition.z += disp;
    gl_PointSize = size;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const fragmentShader = `
  uniform sampler2D colorTexture;
  uniform sampler2D alphaTexture;
  uniform sampler2D tileTexture;
  uniform vec2 mouseUV;

  varying float reg;
  varying vec2 vUv;
  varying float vVisible;
  void main(){
    if (floor(vVisible + 0.1) == 0.0) discard;
    vec3 color;
    vec3 c=vec3(1.0,1.0,0.0);
    float alpha = 1.0-texture2D(alphaTexture,vUv).r;
    
    vec3 color1 = texture2D(colorTexture,vUv).rgb;
    if(reg>=0.4){
      vec3 color2 = texture2D(tileTexture,vUv).rgb;
      color1 = mix(color1, c, 0.3);
    }
    color=color1 = mix(color1, c, 0.15);;
    gl_FragColor = vec4(color, alpha);
  }
`;
//    color1 = mix(color1, color2, 0.25); alpha=alpha-0.9;

const uniforms = {
  size: {type:"f", value:3.0},
  colorTexture: {type:"t", value: colorMap},
  elevTexture: {type:"t", value:elevMap},
  alphaTexture:{type:"t", value:alphaMap},
  regionTexture:{type:"t", value:regionMap[0]},
  tileTexture:{type:"t", value:tileMap},
  mouseUV:{type:"v2", value:new THREE.Vector2(0.0,0.0)}
};

const pointMat = new THREE.ShaderMaterial({
  uniforms: uniforms,
  vertexShader,
  fragmentShader,
  transparent: true
});

const points = new THREE.Points(pointsGeo, pointMat);
mapGroup.add(points);

function doRcast(){
  let rayC =new THREE.Raycaster();
  rayC.setFromCamera(mouse, camera);
  let intersects = rayC.intersectObject(cube, true);
  if (intersects.length > 0) {
    //let object = intersects[0].object;
    localUv.set(intersects[0].uv.x,intersects[0].uv.y);
  }
  uniforms.mouseUV.value=localUv;
}

const hemilight = new THREE.HemisphereLight(0xffffff,0x080820,3);
scene.add(hemilight);
function animate() {  
  renderer.render(scene, camera);
  doRcast();
  let n=5;
  let fin=1;
  let fac = Math.sqrt(camera.position.x**2 + camera.position.y**2 + camera.position.z**2);
  if(fac>=n)
    { fin=1;}
  else
    {fin=fac-1.2;}
  uniforms.size.value=2.7+ 1.8/fin;
 
  if(canLoadTex && currentRegion!=-1){
    uniforms.regionTexture.value=regionMap[mapMap.get(currentRegion)] ;
    console.log(currentRegion);
  }
  requestAnimationFrame(animate);
  orbitCtrl.update();
}

animate();

window.addEventListener('resize', function () {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}, false);

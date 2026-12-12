import { CubeCamera,WebGLCubeRenderTarget,WebGLRenderer,Scene,Mesh,PlaneGeometry,ShaderMaterial,OrthographicCamera,PerspectiveCamera,AgXToneMapping,Vector3 } from "three";
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {createRoom} from "./space.js";
import {finishCampus} from "./cinema.js";
import {installLightField} from "./light-field.js";
RectAreaLightUniformsLib.init();
const r=new WebGLRenderer({preserveDrawingBuffer:true});
r.setSize(768,384);
document.body.style.margin=0;document.body.appendChild(r.domElement);
const world=createRoom(()=>{}),{scene,deckScene,receptionScene,entranceScene,plantScene,workshopSky,annexes}=world;
finishCampus(world,()=>{});installLightField(scene,r,()=>{});
const rt=new WebGLCubeRenderTarget(192),cam=new CubeCamera(.06,92,rt);
const shell=new Scene(),photo=new OrthographicCamera(-1,1,1,-1,.1,2);photo.position.z=1;
shell.add(new Mesh(new PlaneGeometry(2,2),new ShaderMaterial({
 uniforms:{cube:{value:rt.texture}},
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform samplerCube cube; varying vec2 v;
 void main(){float a=(v.x-.5)*6.2831853,b=(v.y-.5)*3.1415926;
 vec3 d=vec3(cos(a)*cos(b),sin(b),sin(a)*cos(b));
 gl_FragColor=vec4(textureCube(cube,d).rgb,1.);
 #include <colorspace_fragment>
 }`
})));
const locations={outside:[-4.65,1.61,-22],reception:[-5.7,1.56,-12.4],lab:[3.7,1.58,-12.8],deck:[3.86,1.72,-2.1],plant:[13.8,1.8,-3.8],lounge:[0,1.55,13.3],trophy:[10.2,1.55,5.7],pool:[-10,1.5,5.7]};
window.capture=room=>{
 deckScene.visible=['deck','plant','trophy'].includes(room);
 receptionScene.visible=['reception','lab','outside'].includes(room);
 entranceScene.visible=room==='outside';plantScene.visible=room==='deck'||room==='plant';
 for(const [id,g] of Object.entries(annexes))g.visible=id===room;
 workshopSky.visible=['pool','outside'].includes(room);
 cam.position.set(...locations[room]);
 cam.update(r,scene);r.render(shell,photo);
 return r.domElement.toDataURL('image/webp',.94);
}

// Appended only by bake-suite.cjs.
import {CubeCamera,WebGLCubeRenderTarget,Scene,Mesh,PlaneGeometry,ShaderMaterial,OrthographicCamera} from 'three';
const r=renderer;
r.setPixelRatio(1);r.setSize(1024,512);
floor.visible=false;
const matte=plane(12,8,0,0,0,pbr(0x605245,.1,.55,photo('materials/concrete-diff.webp',4,3)));
matte.rotation.x=-half;
const rt=new WebGLCubeRenderTarget(256),cam=new CubeCamera(.06,92,rt);
const shell=new Scene(),captureLens=new OrthographicCamera(-1,1,1,-1,.1,2);captureLens.position.z=1;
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

window.capture=x=>{
 cam.position.set(x,1.65,0);
 cam.update(r,scene);r.render(shell,captureLens);
 return r.domElement.toDataURL('image/webp',.96);
};

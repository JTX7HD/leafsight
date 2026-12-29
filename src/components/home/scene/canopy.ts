import * as T from 'three';

// UVs measure distance along and across each curved blade. Branching veins,
// cell texture and the tiny water lenses are shaded directly on that surface.
const vertex = `
varying vec2 v; varying vec3 n;
void main(){
  n=normalMatrix*normal; v=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fragment = `
varying vec2 v; varying vec3 n;
uniform float hue;
float hash(vec2 p){
  vec3 k=fract(p.xyx*vec3(.1031,.1030,.0973));
  k+=dot(k,k.yzx+33.33);
  return fract((k.x+k.y)*k.z);
}
float noise(vec2 p){
  vec2 f=fract(p),b=floor(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(b),hash(b+vec2(1,0)),f.x),mix(hash(b+vec2(0,1)),hash(b+1.),f.x),f.y);
}
void main(){
  float y=v.y,x=abs(v.x),w=sin(3.14159*y);
  float a=y*10.-x*(1.0+.6*w)-.7*x*x + step(0.,v.x)*.38;
  float line=abs(fract(a)-.5);
  float vein=(1.-smoothstep(.006,.057,line))*(1.-x*.9);
  float fine=abs(fract(a*4.+x*12.+noise(v*32.)*.7)-.5);
  float rib=1.-smoothstep(.003,.019,x*(.5+y));
  float grain=noise(v*vec2(88.,280.))-.5;
  vec3 N=normalize(n);
  float light=dot(N,normalize(vec3(-.38,.74,.58)));
  float m=clamp(.34+.36*light+.28*y-.17*x+.028*cos(a*6.28)+.086*grain+.1*noise(v*17.)+hue,0.,1.);
  vec3 c=mix(vec3(.015,.16,.073),vec3(.34,.68,.105),m);
  c=mix(c,vec3(.86,.99,.27),pow(m,4.)*.85);
  c+=vec3(.24,.25,.10)*(vein+.27*(1.-smoothstep(.0,.1,fine))+.2*grain);
  c=mix(c,vec3(.9,1.,.54),rib*.86);
  c+=vec3(.3,.44,.25)*pow(max(dot(N,normalize(vec3(-.24,.35,.9))),0.),18.)*.46;
  c+=vec3(.25,.29,.09)*smoothstep(.973,1.,x);
  // Seeded droplet positions stay attached when the stem sways.
  vec2 cell=v*vec2(3.,9.), id=floor(cell);
  vec2 p=(fract(cell)-.5)*vec2(1.,1.15);
  float seed=hash(id+hue);
  p+=.27*vec2(sin(seed*172.),cos(seed*97.));
  if(seed>.76 && x<.94 && y>.15 && y<.86){
    p/= .05+.16*pow(seed,8.);
    float d=length(p);
    c*=1.-.5*(1.-smoothstep(.86,1.3,length(p+vec2(0.,.24))));
    vec3 drop=c*1.05+vec3(.46,.6,.3)*smoothstep(.1,1.,-p.y);
    drop+=.36*smoothstep(.69,1.,d)+(1.-smoothstep(.05,.33,length(p-vec2(-.29,.49))));
    c=mix(c,drop,1.-smoothstep(.92,1.,d));
  }
  gl_FragColor=vec4(c,1.);
}`;

export function grow(host: HTMLElement, ready: (live:boolean)=>void) {
  const small=host.clientWidth<470;
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(small ? 1.35 : 1.75,devicePixelRatio));
  const canvas=renderer.domElement;
  canvas.style.opacity='0';
  const scene=new T.Scene(), plant=new T.Group();
  const camera=new T.OrthographicCamera(-2.5,2.5,2.5,-2.5,.1,20);
  camera.position.z=6;
  scene.add(plant);
  const points=[[-.55,-2.34,0],[-.13,-1.14,0],[-.04,-.55,0],[0,-.04,0],[.16,.46,0]];
  const stem=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  plant.add(new T.Mesh(new T.TubeGeometry(stem,32,.032,8),new T.MeshLambertMaterial({color:0x91bd40})));
  const sun=new T.DirectionalLight(0xffffda,2.4);
  sun.position.set(-2,4,3);
  scene.add(sun,new T.AmbientLight(0xf2ffe5,.65));

  function blade(node:number, length:number, width:number, direction:number, twist:number, hue:number) {
    const geo=new T.PlaneGeometry(1,1,26,54);
    const pos=geo.attributes.position, uv=geo.attributes.uv;
    for(let i=0;i<pos.count;i++) {
      const x=2*uv.getX(i)-1, y=uv.getY(i);
      const r=Math.sin(Math.PI*Math.pow(y,.84));
      const spread=width*x*Math.pow(Math.max(0,r),.91)*(1+.012*Math.sin(y*133));
      const arch=.17*Math.sin(y*Math.PI);
      const z=arch+.17*Math.abs(spread)+twist*spread*(1.6*y-.27)+.008*Math.cos(60*y-10*Math.abs(spread))*r-.23*y*y*y;
      pos.setXYZ(i,spread+arch*Math.sign(direction),length*y,z);
      uv.setX(i,x);
    }
    geo.computeVertexNormals();
    const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:{hue:{value:hue}},side:T.DoubleSide});
    const mesh=new T.Mesh(geo,material);
    mesh.position.fromArray(points[node]);
    mesh.rotation.z=direction;
    mesh.rotation.x=node===1 ? .26 : .02;
    plant.add(mesh);
    return mesh;
  }
  const blades=[blade(3,2.46,.69,.9,-.59,-.09),blade(4,2.22,.68,-.51,.67,.02),
    blade(2,2.26,.6,-1.29,-.7,-.03),blade(1,1.84,.49,1.31,.64,-.17)];
  const size=()=>{
    const {clientWidth:w,clientHeight:h}=host;
    if(!w||!h)return;
    renderer.setSize(w,h,false);
    const radius=Math.max(2.66,2.48*h/w);
    camera.top=radius; camera.bottom=-radius;
    camera.right=radius*w/h; camera.left=-camera.right;
    camera.updateProjectionMatrix();
  };
  size();
  const observer=new ResizeObserver(size);
  observer.observe(host);
  let x=0,y=0,frame=0,last=-100,shown=false,visible=false,disposed=false;
  const point=(e:PointerEvent)=>{
    const rect=host.getBoundingClientRect();
    x=(e.clientX-rect.left)/rect.width-.5;
    y=(e.clientY-rect.top)/rect.height-.5;
  };
  const reset=()=>{x=y=0;};
  const draw=(now:number)=>{
    frame=requestAnimationFrame(draw);
    if(now-last<(small?40:31))return;
    last=now;
    const t=now/1000;
    plant.rotation.y+=(x*1.05+.12*Math.sin(t*.68)-plant.rotation.y)*.11;
    plant.rotation.x+=(y*.54-plant.rotation.x)*.11;
    blades.forEach((leaf,i)=>{ leaf.rotation.y=.11*Math.sin(t*1.3+i); });
    renderer.render(scene,camera);
    if(!shown){shown=true; canvas.style.opacity='1'; ready(true);}
  };
  const refresh=()=>{
    cancelAnimationFrame(frame);
    if(visible&&!document.hidden&&!disposed)frame=requestAnimationFrame(draw);
  };
  const view=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh();});
  view.observe(host);
  const lost=()=>{visible=false;refresh();canvas.style.opacity='0';ready(false);};
  host.append(canvas);
  canvas.addEventListener('webglcontextlost',lost);
  host.addEventListener('pointermove',point);
  host.addEventListener('pointerleave',reset);
  host.addEventListener('pointerup',reset);
  document.addEventListener('visibilitychange',refresh);
  return ()=>{
    disposed=true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    view.disconnect();
    document.removeEventListener('visibilitychange',refresh);
    host.removeEventListener('pointermove',point);
    host.removeEventListener('pointerleave',reset);
    host.removeEventListener('pointerup',reset);
    canvas.removeEventListener('webglcontextlost',lost);
    plant.traverse(obj=>{
      if(obj instanceof T.Mesh){obj.geometry.dispose();obj.material.dispose();}
    });
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
}

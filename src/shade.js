import * as T from 'three'
export function makeShade(renderer,world,cam){
 const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples:4,colorSpace:T.SRGBColorSpace})
 const overlay=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const shader=new T.ShaderMaterial({
  depthWrite:false,depthTest:false,
  uniforms:{t:{value:target.texture},z:{value:target.depthTexture},pixel:{value:new T.Vector2()},meter:{value:1}},
  vertexShader:`varying vec2 coord;
  void main(){
    coord=uv;
    gl_Position=vec4(position.xy,0.,1.);
  }`,
  fragmentShader:`uniform sampler2D t,z;
    uniform vec2 pixel;
    uniform float meter;
    varying vec2 coord;
    float edge(float d,float r) {
     return clamp(d/(sqrt(d*d+r*r)), -1.,1.)*(1.-smoothstep(.52,1.64,abs(d)));
    }
    void main(){
      vec4 c=texture2D(t,coord);
      float depth=texture2D(z,coord).x;
      if(depth<.999){
        float occ=0.;
        vec2 axis=vec2(.6,.8);
        for(int i=0;i<11;i++){
          float f=(float(i)+.5)/11.;
          float r=.032+.51*f*f;
          vec2 dir=axis*max(1.12,r/meter)*pixel;
          float a=(depth-texture2D(z,coord+dir).x)*259.9;
          float b=(depth-texture2D(z,coord-dir).x)*259.9;
          float o=edge(a,r)+edge(b,r);
          occ+=max(0.,o-.035);
          axis=mat2(.362,.932,-.932,.362)*axis;
        }
        c.rgb*=max(.4,1.-.060*occ);
      }
      gl_FragColor=c;
      #include <colorspace_fragment>
    }`
 })
 overlay.add(new T.Mesh(new T.PlaneGeometry(2,2),shader))
 return function draw(){
  const w=renderer.domElement.width,h=renderer.domElement.height
  target.setSize(w,h)
  shader.uniforms.pixel.value.set(1/w,1/h);shader.uniforms.meter.value=(cam.right-cam.left)/w
  renderer.setRenderTarget(target);renderer.render(world,cam);renderer.setRenderTarget(null);renderer.render(overlay,camera)
 }
}

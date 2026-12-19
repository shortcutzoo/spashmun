// Project a rotating equirectangular Earth onto the opening shot's camera.
function startOrbit(canvas, movie) {
  const gl = canvas.getContext('webgl2', {alpha:false, antialias:false})
  if (!gl) return
  const program = gl.createProgram()
  function shader(type, source) {
    const part = gl.createShader(type)
    gl.shaderSource(part, source)
    gl.compileShader(part)
    if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(part))
    gl.attachShader(program, part)
    gl.deleteShader(part)
  }
  shader(gl.VERTEX_SHADER, `#version 300 es
    void main(){
      gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
    }`)
  shader(gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float;
    uniform sampler2D earth;
    uniform vec2 center;
    uniform float radius, longitude, latitude;
    out vec4 pixel;
    float randomStar(vec2 p){
      vec3 q=fract(p.xyx*.1031);
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    void main(){
      vec2 p=(gl_FragCoord.xy-center)/radius;
      float d=length(p);
      vec2 grid=gl_FragCoord.xy/8.;
      vec2 cell=fract(grid)-.5;
      vec3 sky=vec3(.004,.008,.021)+vec3(.73,.84,1.)*pow(randomStar(floor(grid)),19.)*exp(-48.*dot(cell,cell));
      vec3 blue=vec3(.29,.55,1.);
      float light=clamp(.53-dot(p,vec2(.48,-.31)),0.,1.);
      sky+=blue*light*(.48*exp(-max(d-1.,0.)*150.)+.11*exp(-max(d-1.,0.)*12.));
      vec3 color=sky;
      if(d<1.){
        float z=sqrt(1.-d*d),s=sin(latitude),c=cos(latitude);
        vec2 uv=vec2(.5+(longitude+atan(p.x,z*c-p.y*s))/6.2831853,
                     .5-asin(clamp(p.y*c+z*s,-1.,1.))/3.14159265);
        float sun=dot(vec3(p,z),normalize(vec3(-.69,.55,.69)));
        vec3 surface=textureLod(earth,uv,max(0.,log2(float(textureSize(earth,0).x)/(6.2831853*radius*max(z,.1))))).rgb;
        color=(surface*vec3(1.12,1.16,1.18)+vec3(.034,.086,.17))*smoothstep(-.32,.42,sun)*(.72+.35*sun);
        color+=blue*pow(1.-z,2.4)*light*1.1+vec3(.65,.82,1.)*exp(-z*16.)*light;
        color=mix(sky,color,smoothstep(0.,1.8,(1.-d)*radius));
      }
      pixel=vec4(color,1.);
    }`)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const loc = name=>gl.getUniformLocation(program,name)
  const center=loc('center'), radius=loc('radius'), longitude=loc('longitude'), latitude=loc('latitude')
  const image=new Image()
  image.src=textures[0]
  const ease=x=>x>=1?1:x*x*(3-2*x)
  let phase=.52, previous=performance.now(), offset
  function render(now) {
    if (movie.parentElement.inert || gl.isContextLost()) {
      canvas.hidden=true
      return
    }
    const t=movie.currentTime
    if(t>=1.85){
      canvas.hidden=true
      gl.deleteProgram(program)
      gl.deleteTexture(map)
      return
    }
    const dt=Math.min(.1,(now-previous)/1000)
    previous=now
    phase+=dt*.17
    // Match the film's eased rotation, optical zoom and cover crop before fading.
    const turn=ease(t/2.3), pan=ease(t/2.55)
    const target=.88+(105.725359*Math.PI/180-.88)*turn
    if(t>0 && offset===undefined) offset=Math.atan2(Math.sin(phase-target),Math.cos(phase-target))
    const angle=offset===undefined?phase:target+(offset+.17*t)*(1-ease(t/1.48))
    const scale=Math.min(devicePixelRatio,1920/innerWidth,1440/innerHeight)
    const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale)
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
    const cover=Math.max(w/1920,h/1080)
    const x=(960+405.27*(1-pan))*cover+(w-1920*cover)*(.71-.21*pan)
    const y=h/2-16.2*cover*(1-pan)
    const zoom=Math.pow((6378137*1920/535)/513,t*t/(2*2.16*6.84))
    gl.uniform2f(center,x,y)
    gl.uniform1f(radius,513*zoom*cover)
    gl.uniform1f(longitude,angle)
    gl.uniform1f(latitude,.32+(.36684-.32)*turn)
    gl.drawArrays(gl.TRIANGLES,0,3)
    canvas.style.opacity=1-ease(Math.max(0,(t-1.42)/.43))
    requestAnimationFrame(render)
  }
  const map=gl.createTexture()
  image.decode().then(()=>{
    if(movie.parentElement.inert || movie.currentTime>0) return
    gl.bindTexture(gl.TEXTURE_2D,map)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.generateMipmap(gl.TEXTURE_2D)
    requestAnimationFrame(render)
  }).catch(()=>{canvas.hidden=true})
}

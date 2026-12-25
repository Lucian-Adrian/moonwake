// Tide: hundreds of lines that carry a picture. thin lines -> ridges -> the picture itself.
// height(x 0..1920, y, i) is evaluated in JS into a small texture, so the shader stays cheap.
function Tide(cv,{pitch=10,extra=44,nx=256}={}){
 const g=cv.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:true});if(!g)return null;
 const NL=Math.ceil(1080/pitch)+extra,buf=new Float32Array(nx*NL*4);
 const vs=`#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0,1);}`;
 const fs=`#version 300 es
precision highp float;uniform vec2 R;uniform sampler2D H,A,B;uniform float mixAB,tint,pitch,NL,hmax,zoom;uniform vec3 ink,mono;uniform vec2 off,crop;uniform vec3 disc,mcol;uniform float refl,time;out vec4 o;
vec3 im(vec2 q){q=vec2(q.x/1920.,q.y/1080.);q=clamp(q,.001,.999);return mix(texture(A,q).rgb,texture(B,q).rgb,mixAB);}
void main(){vec2 s=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/R;vec2 p=(s-.5)*crop+vec2(960.,540.);p=(p-vec2(960.,540.))/zoom+vec2(960.,540.)+off;
 float px=crop.y/R.y/zoom;vec3 c=vec3(0);float rem=1.;
 float i0=min(NL-1.,ceil((p.y+hmax)/pitch));float u=clamp(p.x/1920.,.0,1.);
 for(int k=0;k<96;k++){float i=i0-float(k);if(i<0.||rem<.01)break;
  vec4 h=texture(H,vec2(u,(i+.5)/NL));if(h.g<.01)continue;float base=i*pitch;float d=p.y-(base-h.r);
  float cov=clamp(d/px+.5,0.,1.);if(cov<=0.)continue;
  float th=mix(h.a,pitch*1.06,h.b);float lc=1.-clamp((d-th)/px+.5,0.,1.);
  vec3 q=im(vec2(p.x,base+max(d,0.)));vec3 lit=q*1.25+.10+.25*dot(q,vec3(.33));vec3 col=mix(mono,mix(lit,q,smoothstep(.55,1.,h.b)),tint);
  float rx=abs(p.x-disc.x+18.*sin(base*.09+time*3.)+10.*sin(base*.23-time*5.)),rw=disc.z*(.95+.0011*max(0.,base-disc.y));col=mix(col,mcol,refl*(1.-smoothstep(rw*.72,rw,rx)));
  float on=h.g;c+=rem*cov*mix(ink,col,lc*on);rem*=1.-cov;}
 float dm=clamp((disc.z-length(p-disc.xy))/px+.5,0.,1.);c+=rem*mix(ink,mcol,dm);o=vec4(c,1);}`;
 const sh=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));return x};
 const pr=g.createProgram();g.attachShader(pr,sh(g.VERTEX_SHADER,vs));g.attachShader(pr,sh(g.FRAGMENT_SHADER,fs));g.linkProgram(pr);g.useProgram(pr);
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const l=g.getAttribLocation(pr,'p');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,g.FLOAT,false,0,0);
 const U=n=>g.getUniformLocation(pr,n),u={};['R','H','A','B','mixAB','tint','pitch','NL','hmax','zoom','ink','mono','off','crop','disc','mcol','refl','time'].forEach(n=>u[n]=U(n));
 const tex=(f)=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);[g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T].forEach(k=>g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE));g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,f);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,f);return t};
 const ht=tex(g.LINEAR),im={};
 g.uniform1i(u.H,0);g.uniform1i(u.A,1);g.uniform1i(u.B,2);
 const T={pitch,NL,cv,lost:()=>g.isContextLost(),add(name,img){const t=tex(g.LINEAR);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,img);im[name]=t},
  has:n=>!!im[n],
  // cell(x,y,i,c): c = [px up, visible, fill, line width]
  draw({a,b=a,mix=0,tint=1,ink=[.03,.035,.055],mono=[.95,.94,.91],hmax=320,zoom=1,off=[0,0],disc=[0,-9999,1],mcol=[.953,.937,.902],refl=0,time=0,cell}){
   const c=[0,0,0,1.4];for(let i=0,n=0;i<NL;i++){const y=i*pitch;for(let x=0;x<nx;x++,n+=4){c[0]=c[1]=c[2]=0;c[3]=1.4;cell(x/(nx-1)*1920,y,i,c);buf[n]=c[0];buf[n+1]=c[1];buf[n+2]=c[2];buf[n+3]=c[3]}}
   g.viewport(0,0,cv.width,cv.height);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,ht);g.texImage2D(g.TEXTURE_2D,0,g.RGBA16F,nx,NL,0,g.RGBA,g.FLOAT,buf);
   g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,im[a]);g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,im[b]);
   const ar=cv.width/cv.height,cr=ar>16/9?[1920,1920/ar]:[1080*ar,1080];
   g.uniform2f(u.R,cv.width,cv.height);g.uniform2f(u.crop,...cr);g.uniform1f(u.mixAB,mix);g.uniform1f(u.tint,tint);g.uniform1f(u.pitch,pitch);g.uniform1f(u.NL,NL);g.uniform1f(u.hmax,hmax);g.uniform1f(u.zoom,zoom);g.uniform3f(u.ink,...ink);g.uniform3f(u.mono,...mono);g.uniform2f(u.off,...off);g.uniform3f(u.disc,...disc);g.uniform3f(u.mcol,...mcol);g.uniform1f(u.refl,refl);g.uniform1f(u.time,time);g.drawArrays(g.TRIANGLES,0,3)}};
 return T}

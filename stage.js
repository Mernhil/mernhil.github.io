// The front stage: each world arrives with its own effect (0 burn, 1 pixels, 2 water, 3 shards).
window.Stage = canvas => {
  const gl = canvas.getContext('webgl', {alpha:false, antialias:false, powerPreference:'low-power'});
  if (!gl) return null;
  const vs = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const fs = `precision highp float;varying vec2 v;uniform sampler2D A,B;uniform vec2 sa,sb,m;uniform vec3 ac;uniform float t,p,asp;uniform int fx;
  float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  float f(vec2 q){return n(q)*.55+n(q*2.1)*.28+n(q*4.3)*.17;}
  vec3 a(vec2 u){return texture2D(A,(u-.5)*sa*.965+.5+m*.012).rgb;}
  vec3 b(vec2 u){return texture2D(B,(u-.5)*sb*.965+.5+m*.012).rgb;}
  void main(){vec2 u=v,q=vec2(v.x*asp,v.y);
   if(p>=1.){gl_FragColor=vec4(b(u),1.);return;} if(p<=0.){gl_FragColor=vec4(a(u),1.);return;}
   vec3 c;
   if(fx==0){float e=f(q*3.2+vec2(0.,-t*.12))*.62+v.y*.38,k=p*1.25-.1;float d=e-k;vec2 w=vec2(n(q*9.+t)-.5,-.4)*.03*smoothstep(.16,0.,d);
     c=d<0.?b(u):a(u+w);c=mix(c,vec3(0.),smoothstep(.13,.02,d)*step(0.,d)*.85);c+=ac*1.7*smoothstep(.035,0.,abs(d));c+=vec3(1.,.85,.6)*smoothstep(.01,0.,abs(d));}
   else if(fx==1){float s=sin(p*3.14159),g=mix(260.,16.,s);vec2 z=(floor(q*g)+.5)/g;z.x/=asp;float r=h(floor(q*16.));c=step(r,smoothstep(.2,.8,p))>.5?b(z):a(z);c+=ac*.25*s*step(.93,h(floor(q*16.)+floor(t*9.)));}
   else if(fx==2){vec2 o=u-vec2(.5,.35);o.x*=asp;float l=length(o),R=p*1.75,d=l-R;float w=sin(d*46.)*exp(-abs(d)*7.)*.035;vec2 y=o/max(l,.001)*w;y.x/=asp;c=mix(b(u+y),a(u+y),smoothstep(-.03,.03,d));c+=ac*.3*smoothstep(.05,0.,abs(d));}
   else{vec2 g=floor(q*6.),bi=vec2(0.);float md=9.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 k=g+vec2(float(i),float(j));vec2 o=k+vec2(h(k),h(k+7.));float d=distance(q*6.,o);if(d<md){md=d;bi=o;}}
     float s=clamp((p*1.7-h(floor(bi*9.))*.7),0.,1.);s=s*s*(3.-2.*s);float x=sin(s*3.14159);vec2 k=(u-bi/6./vec2(asp,1.))*(1.-x*.45)+bi/6./vec2(asp,1.);c=s<.5?a(k):b(k);c*=1.-x*.35;c+=ac*x*.22;}
   gl_FragColor=vec4(c,1.);}`;
  const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram();
  try { gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error('link'); }
  catch (e) { console.warn('Stage effects are off:', e.message); return null; }
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (const k of ['A','B','sa','sb','m','ac','t','p','asp','fx']) U[k] = gl.getUniformLocation(pr, k);
  gl.uniform1i(U.A, 0); gl.uniform1i(U.B, 1); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const slot = () => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, w] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER, gl.LINEAR],[gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, w); return {x, w:16, h:9, src:null, live:false}; };
  let A = slot(), B = slot(), start = 0, fx = 0, ac = [1,1,1], raf = 0, mx = 0, my = 0, sx = 0, sy = 0, on = true, ready = false; const DUR = 1300;
  const put = (s, src) => { gl.bindTexture(gl.TEXTURE_2D, s.x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); s.w = src.videoWidth || src.naturalWidth; s.h = src.videoHeight || src.naturalHeight; };
  const fit = (s, asp) => { const r = s.w / s.h; return r > asp ? [asp / r, 1] : [1, r / asp]; };
  function draw(now) {
    raf = 0; if (!on || !ready) return;
    const d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    for (const s of [A, B]) if (s.video && s.video.readyState >= 2) put(s, s.video);
    const asp = w / h, k = Math.min((now - start) / DUR, 1), e = k < .5 ? 2*k*k : 1 - (2 - 2*k) ** 2 / 2;
    sx += (mx - sx) * .06; sy += (my - sy) * .06;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.x); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.x);
    gl.uniform2fv(U.sa, fit(A, asp)); gl.uniform2fv(U.sb, fit(B, asp)); gl.uniform2f(U.m, sx, sy); gl.uniform3fv(U.ac, ac);
    gl.uniform1f(U.t, now / 1000 % 1000); gl.uniform1f(U.p, e); gl.uniform1f(U.asp, asp); gl.uniform1i(U.fx, fx);
    gl.drawArrays(gl.TRIANGLES, 0, 3); if (k >= 1) A.video = null;
    raf = requestAnimationFrame(draw);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };
  canvas.addEventListener('webglcontextlost', () => { on = false; canvas.classList.remove('on'); });
  return {
    show(img, o) { [A, B] = [B, A]; B.video = null; gl.activeTexture(gl.TEXTURE1); put(B, img); if (!ready) { gl.activeTexture(gl.TEXTURE0); put(A, img); } fx = o.fx; ac = o.ac; start = ready && !o.cut ? performance.now() : -1e6; ready = true; canvas.classList.add('on'); kick(); },
    video(v) { B.video = v; }, aim(x, y) { mx = x; my = y; }, run(x) { on = x; if (x) kick(); }
  };
};

(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,68472,e=>{"use strict";var t=e.i(43476),o=e.i(71645),a=e.i(9754),r=e.i(10749);let i=`
precision highp float;
uniform vec2 uRes, uLook;
uniform vec3 uInto;
uniform float uT, uZ, uY, uLit, uLamp, uFocal, uOpen;
uniform sampler2D uSign;

const float W = 1.3;    // mezza larghezza
const float SP = 1.2;   // imposta della volta
const float CY = 1.64;  // centro insegna
const vec2 SS = vec2(2.86, 1.882);
const float DW = 0.74;  // mezza larghezza della porta
const float DH = 1.04;  // altezza della porta
const float DZ = 0.55;

float hash(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ return noise(p)*0.55 + noise(p*2.13+7.1)*0.28 + noise(p*4.41+3.7)*0.17; }

vec3 signTex(vec2 p){
  vec2 uv = (p - vec2(0.0, CY)) / SS + 0.5;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec3(0.0);
  return texture2D(uSign, uv).rgb;
}

// altezza della pietra: blocchi con fughe, piu' grana
float stone(vec2 uv, vec2 size){
  vec2 w = vec2(fbm(uv * 2.3), fbm(uv * 2.3 + 17.0)) - 0.5;
  vec2 p = uv + w * 0.22;
  float row = floor(p.y / size.y);
  float k = 0.75 + 0.7 * hash(vec2(row, 9.0));
  vec2 g = vec2(p.x / (size.x * k) + hash(vec2(row, 3.0)) * 5.0, p.y / size.y);
  vec2 ff = fract(g), id = floor(g);
  vec2 e = min(ff, 1.0 - ff) * vec2(size.x * k, size.y);
  float joint = smoothstep(0.0, 0.07, min(e.x, e.y) + (fbm(uv * 9.0) - 0.5) * 0.05);
  float plaster = smoothstep(0.5, 0.62, fbm(uv * 0.8 + 11.0));
  float rough = fbm(uv * 6.0) * 0.6 + fbm(uv * 17.0) * 0.28;
  return mix(mix(0.62, 0.78 + 0.3 * hash(id), joint), 0.86, plaster * 0.75) + rough * 0.7;
}

vec3 redLight(vec3 p, vec3 n){
  float s = 0.0;
  for (int i = -1; i <= 1; i++) {
    vec3 d = vec3(float(i) * 0.62, CY, -0.12) - p;
    float q = dot(d, d);
    s += max(dot(n, d / sqrt(q)), 0.0) / (0.2 + q * (0.75 + q * 0.55));
  }
  return vec3(1.0, 0.055, 0.075) * s * 0.66 * uLit;
}
vec3 lampLight(vec3 p, vec3 n){
  vec3 d = vec3(0.5, 2.12, -2.35) - p;
  float q = dot(d, d);
  return vec3(1.0, 0.6, 0.19) * max(dot(n, d / sqrt(q)), 0.0) / (0.3 + q * (0.6 + q * 0.5)) * uLamp;
}

// il colore della pagina riportato in luce, prima della curva finale
vec3 intoLight(){ return -log(1.0 - pow(uInto, vec3(1.22))) / 1.6; }

// luce che esce da sotto la saracinesca
vec3 doorLight(vec3 p, vec3 n){
  vec3 d = vec3(clamp(p.x, -DW * 0.9, DW * 0.9), min(p.y, uOpen * DH * 0.8), DZ) - p;
  float q = dot(d, d) + 0.02;
  vec3 l = d / sqrt(q);
  float spread = max(l.z, 0.0) * (max(dot(n, l), 0.0) * 0.75 + 0.25);
  return intoLight() * 6.5 * uOpen * spread / (0.35 + q * 1.5);
}

void main(){
  vec2 q = (gl_FragCoord.xy * 2.0 - uRes) / uRes.y;
  vec3 ro = vec3(uLook.x * 0.3, uY + uLook.y * 0.1, uZ);
  vec3 rd = normalize(vec3(q.x - uLook.x * 0.09, q.y - 0.02 - uLook.y * 0.05, uFocal));

  float t = 1e5; int m = 0;
  float tf = -ro.y / rd.y; if (rd.y < 0.0 && tf < t) { t = tf; m = 1; }
  float tw = ((rd.x > 0.0 ? W : -W) - ro.x) / rd.x;
  if (tw > 0.0 && ro.y + rd.y * tw < SP && tw < t) { t = tw; m = 2; }
  // volta: cilindro di raggio W attorno a y = SP
  vec2 o2 = vec2(ro.x, ro.y - SP), d2 = rd.xy;
  float A = dot(d2, d2), B = dot(o2, d2), C = dot(o2, o2) - W * W, D = B * B - A * C;
  if (D > 0.0) { float tv = (-B + sqrt(D)) / A; if (tv > 0.0 && ro.y + rd.y * tv >= SP && tv < t) { t = tv; m = 3; } }
  float te = (DZ - ro.z) / rd.z; if (te > 0.0 && te < t) { t = te; m = 4; }

  vec3 p = ro + rd * t, n = vec3(0.0, 1.0, 0.0), col = vec3(0.0);
  vec2 uv; vec2 size = vec2(0.62, 0.3);
  vec3 tx = vec3(1.0, 0.0, 0.0), ty = vec3(0.0, 0.0, 1.0);
  if (m == 1) { uv = p.xz; size = vec2(0.3, 0.24); }
  else if (m == 2) { n = vec3(-sign(p.x), 0.0, 0.0); uv = p.zy; tx = vec3(0.0, 0.0, 1.0); ty = vec3(0.0, 1.0, 0.0); }
  else if (m == 3) { vec2 c = normalize(vec2(p.x, p.y - SP)); n = vec3(-c, 0.0); uv = vec2(p.z, atan(c.x, c.y) * W); tx = vec3(0.0, 0.0, 1.0); ty = vec3(c.y, -c.x, 0.0); }
  else { n = vec3(0.0, 0.0, -1.0); uv = p.xy; ty = vec3(0.0, 1.0, 0.0); }

  float far = smoothstep(9.0, 3.0, t);
  float h = stone(uv, size);
  float e = 0.012;
  vec2 gr = vec2(stone(uv + vec2(e, 0.0), size) - h, stone(uv + vec2(0.0, e), size) - h) / e;
  n = normalize(n - (tx * gr.x + ty * gr.y) * (m == 1 ? 0.035 : 0.05) * far);

  // costoloni di pietra ogni 2,4 metri
  float rib = 0.0;
  if (m == 2 || m == 3) { float k = abs(mod(p.z + 1.2, 2.4) - 1.2); rib = smoothstep(0.2, 0.17, k); n = normalize(n + vec3(0.0, 0.0, -0.6) * smoothstep(0.24, 0.2, k) * smoothstep(0.14, 0.18, k) * sign(mod(p.z + 1.2, 2.4) - 1.2)); }
  float alb = 0.02 + 0.27 * h * (0.75 + 0.45 * rib);
  if (m == 1) alb *= 0.62;
  vec3 tint = mix(vec3(0.92, 0.83, 0.68), vec3(0.8, 0.79, 0.76), fbm(uv * 1.7 + 5.0));
  // porta: telaio e saracinesca d'acciaio
  float inside = 0.0, gap = uOpen * DH, px = t * 1.6 / (uRes.y * uFocal);
  if (m == 4) {
    float frame = max(abs(p.x) - (DW + 0.07), p.y - (DH + 0.15));
    if (frame < 0.0) {
      float ax = abs(p.x);
      n = vec3(0.0, 0.0, -1.0);
      alb = 0.42 + 0.08 * fbm(p.xy * vec2(3.0, 40.0));
      tint = vec3(0.86, 0.88, 0.92);
      if (ax > DW || p.y > DH) {
        // telaio e cassonetto, con lo spigolo che prende luce
        float bev = ax > DW ? smoothstep(0.02, 0.0, ax - DW) : smoothstep(0.03, 0.0, p.y - DH);
        n = normalize(vec3(0.0, p.y > DH ? (p.y - DH - 0.075) * 5.0 : 0.0, -1.0));
        alb *= 0.8 - 0.55 * bev;
      } else {
        float y = p.y - gap;
        inside = smoothstep(px, -px, y);
        float k = fract(y / 0.085) - 0.5;
        n = normalize(vec3(0.0, k * 1.7, -1.0));
        alb *= 0.3 + 0.7 * smoothstep(0.5, 0.36, abs(k));
        if (y < 0.06) { n = vec3(0.0, 0.0, -1.0); alb = 0.6 * smoothstep(0.065, 0.045, y); }
        alb *= smoothstep(DW, DW - 0.05, ax) * 0.5 + 0.5; // ombra nelle guide
        alb *= smoothstep(DH, DH - 0.14, p.y) * 0.65 + 0.35;
      }
    }
  }
  col = alb * tint * (redLight(p, n) + lampLight(p, n) + (m == 4 ? vec3(0.0) : doorLight(p, n)) + vec3(0.016, 0.015, 0.016));

  // pavimento bagnato: riflette insegna e faro, con increspature
  if (m == 1) {
    float puddle = smoothstep(0.36, 0.66, fbm(p.xz * 1.3 + 4.0));
    vec2 rip = (vec2(fbm(p.xz * 5.0), fbm(p.xz * 5.0 + 31.0)) - 0.5) * mix(0.12, 0.045, puddle);
    vec3 rr = reflect(rd, normalize(vec3(rip.x * 0.4, 1.0, rip.y * 1.5)));
    float fres = 0.16 + 0.84 * pow(1.0 - max(-rd.y, 0.0), 2.4);
    if (rr.z > 0.0 && p.z < 0.0) {
      vec3 s = signTex((p + rr * (-p.z / rr.z)).xy);
      col += (vec3(1.0, 0.34, 0.34) * s.r * 0.16 * puddle + vec3(1.0, 0.07, 0.09) * (s.g * 0.95 + s.b * 0.34)) * uLit * fres * mix(0.5, 1.15, puddle);
    }
    // la porta aperta si specchia
    vec3 dp = p + rr * ((DZ - p.z) / max(rr.z, 0.02));
    float dm = smoothstep(DW + 0.03, DW - 0.03, abs(dp.x)) * smoothstep(gap + 0.03, gap - 0.03, dp.y) * step(p.z, DZ);
    col += intoLight() * dm * fres * mix(0.5, 1.0, puddle) * smoothstep(0.0, 0.05, gap);
    vec3 ld = normalize(vec3(0.5, 2.12, -2.35) - p);
    col += vec3(1.0, 0.63, 0.2) * pow(max(dot(rr, ld), 0.0), 26.0) * 0.1 * uLamp * (0.25 + puddle);
  }
  col *= exp(-t * 0.055);

  // insegna
  vec3 halo = vec3(0.0);
  float ts = -ro.z / rd.z;
  if (ts > 0.0 && ts < t + 0.02) {
    vec3 s = signTex((ro + rd * ts).xy);
    col = mix(col, vec3(0.16, 0.145, 0.14), s.r * (1.0 - uLit) * 0.8);
    halo = vec3(1.0, 0.05, 0.075) * (s.g * 0.8 + s.b * 0.26) * uLit;
    col += halo;
    col = mix(col, vec3(2.6, 2.1, 2.08), s.r * uLit);
  }
  // pulviscolo illuminato nell'aria
  col += vec3(1.0, 0.05, 0.07) * 0.016 * uLit * smoothstep(1.0, 0.0, length(q - vec2(0.0, 0.1)));

  col = 1.0 - exp(-col * 1.6);
  col = pow(col, vec3(0.82));
  col += (hash(gl_FragCoord.xy + fract(uT)) - 0.5) / 160.0;
  // oltre la porta il colore e' esattamente quello della pagina
  col = mix(col, uInto + (1.0 - exp(-halo)) * 0.6 * smoothstep(0.9, 2.6, t), inside);
  gl_FragColor = vec4(col, 1.0);
}`,n=e=>Math.min(1,Math.max(0,e)),c=e=>e*e*(3-2*e);e.s(["Passage",0,function(){let e=(0,o.useRef)(null);return(0,o.useLayoutEffect)(()=>{let t=e.current,o=t.getContext("webgl",{antialias:!1,alpha:!1,powerPreference:"low-power"});if(!o)return;let l=matchMedia("(prefers-reduced-motion: reduce)").matches,s=document.documentElement,p=(e,t)=>{let a=o.createShader(e);if(o.shaderSource(a,t),o.compileShader(a),!o.getShaderParameter(a,o.COMPILE_STATUS))throw Error(o.getShaderInfoLog(a)??"shader");return a},m=o.createProgram();try{o.attachShader(m,p(o.VERTEX_SHADER,"attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }")),o.attachShader(m,p(o.FRAGMENT_SHADER,i))}catch{return}if(o.linkProgram(m),!o.getProgramParameter(m,o.LINK_STATUS))return;o.useProgram(m),o.bindBuffer(o.ARRAY_BUFFER,o.createBuffer()),o.bufferData(o.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),o.STATIC_DRAW),o.enableVertexAttribArray(0),o.bindAttribLocation(m,0,"a");let f=o.getAttribLocation(m,"a");o.enableVertexAttribArray(f),o.vertexAttribPointer(f,2,o.FLOAT,!1,0,0);let v={res:o.getUniformLocation(m,"uRes"),look:o.getUniformLocation(m,"uLook"),t:o.getUniformLocation(m,"uT"),z:o.getUniformLocation(m,"uZ"),lit:o.getUniformLocation(m,"uLit"),lamp:o.getUniformLocation(m,"uLamp"),focal:o.getUniformLocation(m,"uFocal"),open:o.getUniformLocation(m,"uOpen"),into:o.getUniformLocation(m,"uInto"),y:o.getUniformLocation(m,"uY")},d=!l&&null!==r.W.from,u=l||r.W.seen&&!d,h=(0,r._)(r.W.from??"menu").map(e=>e/255),x=(0,r._)("menu").map(e=>e/255);r.W.from=null,r.W.seen=!0,d&&(o.clearColor(h[0],h[1],h[2],1),o.clear(o.COLOR_BUFFER_BIT),t.style.transition="none",t.style.opacity="1",s.dataset.door="");let g=0,y=!1,b=!1,L=0,z=0,E=0,D=0,T=+!!d,A=.8,R=0,_=[...h],S=[...h],w={x:0,y:0,tx:0,ty:0},W=+("closed"===s.dataset.pub),P=d,U=e=>{var a;let i,p,m;if(g=requestAnimationFrame(U),!b||document.hidden||e-z<(P?14:30))return;let f=e-z;z=e,L||=e;let y=(e-L)/1e3;y>1&&f>60&&++R>12&&A>.45&&(A-=.18,R=0),i=Math.min(devicePixelRatio||1,2)*A,p=Math.round(t.clientWidth*i),m=Math.round(t.clientHeight*i),(t.width!==p||t.height!==m)&&(t.width=p,t.height=m,o.viewport(0,0,p,m));let q="closed"===s.dataset.pub;W+=(!!q-W)*.05,w.x+=(w.tx-w.x)*.06,w.y+=(w.ty-w.y)*.06;let F=d||u?1:1-(1-n(y/3.6))**3.2,M=E?n((e-E)/r.X):0,k=d?n((e-L)/1300):1;P=E>0||k<1;let C=Math.max(c(n((M-.26)/.66)),1-c(n(k/.8)));d&&!E&&y>.35&&delete s.dataset.door;let I=d||u?1:(a=y-1.1)<.12?0:a<.24?.6:a<.62?.06:a<.84?.9:a<1.05?.35:.35+.65*n((a-1.05)/.35),B="open"===s.dataset.pub?.12*c(n((y-2.6)/.9)):0;T=E?D+(1-D)*c(n(M/.6)):d?1-(1-.12*("open"===s.dataset.pub))*c(n((y-.75)/.8)):u?.12*("open"===s.dataset.pub):B;let H=E||!d?0:n((y-1.2)/.35),O=E?h:x,Y=E?n(M/.18):d?H:1;for(let e=0;e<3;e++)S[e]=_[e]+(O[e]-_[e])*Y;let G=l?1:1-.28*Math.max(0,Math.sin(e/1730)*Math.sin(e/610)-.82)/.18,N=l?0:F*(1-C),X=t.width<t.height;o.uniform2f(v.res,t.width,t.height),o.uniform2f(v.look,w.x*(1-C)+.16*Math.sin(e/2900)*N,w.y*(1-C)+.12*Math.sin(e/2300)*N),o.uniform1f(v.t,e/1e3);let Z=-9.5+5.1*F;o.uniform1f(v.z,.55-(.55-Z)*(.48/(.55-Z))**C),o.uniform1f(v.y,.98+(.52-.98)*C),o.uniform1f(v.open,T),o.uniform3f(v.into,S[0],S[1],S[2]),o.uniform1f(v.lit,I*G*(1-.8*W)*(s.dataset.pub?1:.001)),o.uniform1f(v.lamp,.28+.5*W),o.uniform1f(v.focal,X?1.32:1.75),o.drawArrays(o.TRIANGLES,0,3),t.style.opacity="1"},q=new Image;q.onload=()=>{if(!y){for(let[e,t]of(o.bindTexture(o.TEXTURE_2D,o.createTexture()),o.pixelStorei(o.UNPACK_FLIP_Y_WEBGL,!0),o.texImage2D(o.TEXTURE_2D,0,o.RGB,o.RGB,o.UNSIGNED_BYTE,q),[[o.TEXTURE_WRAP_S,o.CLAMP_TO_EDGE],[o.TEXTURE_WRAP_T,o.CLAMP_TO_EDGE],[o.TEXTURE_MIN_FILTER,o.LINEAR],[o.TEXTURE_MAG_FILTER,o.LINEAR]]))o.texParameteri(o.TEXTURE_2D,e,t);b=!0,s.dataset.scene=""}},q.onerror=()=>{t.style.opacity="0",delete s.dataset.door},q.src=(0,a.x)("/media/sign-map.png");let F=e=>{w.tx=e.clientX/innerWidth*2-1,w.ty=1-e.clientY/innerHeight*2},M=e=>{null!==e.gamma&&null!==e.beta&&(w.tx=Math.max(-1,Math.min(1,e.gamma/28)),w.ty=Math.max(-1,Math.min(1,(e.beta-50)/40)))},k=e=>{E||(_=[...S],h=(0,r._)(e.detail).map(e=>e/255),D=T,E=performance.now(),s.dataset.door="")};addEventListener("pointermove",F,{passive:!0}),addEventListener(r.z,k),l||"function"==typeof DeviceOrientationEvent?.requestPermission||addEventListener("deviceorientation",M);let C=e=>{e.preventDefault(),cancelAnimationFrame(g),delete s.dataset.scene,delete s.dataset.door,t.style.opacity="0"};return t.addEventListener("webglcontextlost",C),g=requestAnimationFrame(U),()=>{y=!0,cancelAnimationFrame(g),removeEventListener("pointermove",F),removeEventListener(r.z,k),removeEventListener("deviceorientation",M),t.removeEventListener("webglcontextlost",C),delete s.dataset.scene,delete s.dataset.door,o.getExtension("WEBGL_lose_context")?.loseContext()}},[]),(0,t.jsx)("canvas",{ref:e,"aria-hidden":"true",className:"absolute inset-0 size-full opacity-0 transition-opacity duration-700"})}],68472)}]);
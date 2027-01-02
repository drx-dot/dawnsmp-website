/* Dawn SMP: alles, was sich auf der Seite bewegt. Die Links stehen in index.html ganz unten. */
{
const $=i=>document.getElementById(i), alle=(s,w=document)=>[...w.querySelectorAll(s)];
const TIPP=matchMedia('(hover:none)').matches, RUHE=matchMedia('(prefers-reduced-motion:reduce)').matches, HOCH=matchMedia('(max-aspect-ratio:23/20)');
const klemm=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), weich=x=>x*x*x*(x*(x*6-15)+10);

/* ===== Links, Menü, Hinweise ===== */
let hinweisUhr;
const sag=t=>{$('hinweis').textContent=t;clearTimeout(hinweisUhr);hinweisUhr=setTimeout(()=>$('hinweis').textContent='',3200)};
const kopiere=(was,ja,nein)=>(navigator.clipboard?navigator.clipboard.writeText(was):Promise.reject()).then(()=>sag(ja),()=>sag(nein));
alle('[data-link]').forEach(a=>{
  const ziel=LINKS[a.dataset.link];
  if(ziel){a.href=ziel;a.target='_blank';a.rel='noopener'}
  else a.addEventListener('click',e=>{e.preventDefault();sag('Der Link kommt bald.')});
});
if(LINKS.ip){
  $('adresse').textContent='Stehst du auf der Whitelist, joinst du über '+LINKS.ip;
  $('ipkopie').hidden=false;
  $('ipkopie').addEventListener('click',()=>kopiere(LINKS.ip,'Adresse kopiert.','Bitte von Hand kopieren: '+LINKS.ip));
}
const kopf=$('kopf'),menu=auf=>{kopf.classList.toggle('auf',auf);$('mbtn').setAttribute('aria-expanded',auf);$('mbtn').textContent=auf?'Zu':'Menü'};
$('mbtn').addEventListener('click',()=>menu(!kopf.classList.contains('auf')));
$('menue').addEventListener('click',()=>menu(false));
addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
const gescrollt=()=>kopf.classList.toggle('an',scrollY>40);
addEventListener('scroll',gescrollt,{passive:true});gescrollt();
new IntersectionObserver(e=>kopf.classList.toggle('ohne',e[0].isIntersecting),{rootMargin:'-76px 0px 0px'}).observe($('logo'));

/* ===== WebGL ===== */
const VS='#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}';
const RAUSCH=`float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}`;
/* Das Tal am Anfang: zwei Bilder (vor und nach Sonnenaufgang) und eine Datenkarte:
   rot = wie nah etwas ist, grün = Wasser, blau = Himmel. Z fährt beim Scrollen in das Bild hinein. */
const FS_TAL=`#version 300 es
precision highp float;
uniform sampler2D A,B,D;uniform vec4 K,S;uniform vec2 V,M;uniform float P,T,Y,Q,Z;out vec4 o;
${RAUSCH}
float sq(vec2 q,float r,float w){return 1.-smoothstep(r-w,r+w,max(abs(q.x),abs(q.y)));}
void main(){
 vec2 uv=(vec2(gl_FragCoord.x,V.y-gl_FragCoord.y)-K.xy)/K.zw,q=uv;
 for(int i=0;i<5;i++)q=S.xy+(uv-S.xy)*(1.-Z*(.07+.05*textureLod(D,q,4.).r))-M*textureLod(D,q,0.).r;
 vec3 d=textureLod(D,q,0.).rgb;float w=smoothstep(.45,.8,d.g),dy=max(q.y-Y,.004),z=.06/dy;
 vec2 a=vec2((q.x-S.x)*Q*z*22.,z*26.);
 float n1=n(a*vec2(1.,.7)+vec2(T*.3,T*.6))-.5,n2=n(a*vec2(2.6,1.9)+vec2(-T*.5,T*1.1))-.5;
 vec2 v=vec2(n1*1.3+n2*.7,n2+n1*.6)*w*min(dy*.05,.0042);v*=smoothstep(.4,.7,textureLod(D,q+v,0.).g);
 vec3 ca=texture(A,q+v).rgb,cb=texture(B,q+v).rgb;
 float gx=(q.x-S.x)/(S.z*1.1+dy*.42),gz=smoothstep(.22,.46,n2+n1*.5)*w*exp(-gx*gx);
 cb+=vec3(1.,.72,.38)*gz*.5;ca+=vec3(1.,.5,.4)*gz*.05;
 if(P<1.){
  vec2 k=(q-S.xy)/S.zw;float him=d.b*sq(k,1.62,.12);
  vec3 f=texture(B,vec2(S.x-S.z*2.05,min(q.y,S.y))).rgb;
  float u=1.-pow(1.-P,2.2);vec2 m=k-vec2(0.,(1.-u)*2.3);
  vec3 s=f+vec3(.10,.05,.0)*sq(m,1.42,.03)+vec3(.10,.07,.03)*sq(m,1.16,.03);s=mix(s,vec3(1.,.96,.78),sq(m,1.,.02));
  cb=mix(cb,mix(s,cb,smoothstep(.93,1.,P)),him);
 }
 float e=smoothstep(0.,1.,P*2.7-distance((q-S.xy)*vec2(Q,1.),vec2(0))*1.15);
 o=vec4(pow(mix(pow(ca,vec3(2.2)),pow(cb,vec3(2.2)),e),vec3(1./2.2)),1.);
}`;
/* VIP: ein Bild mit Tiefe. Z fährt hinein, M folgt der Maus. */
const FS_VIP=`#version 300 es
precision highp float;
uniform sampler2D A,D;uniform vec4 K;uniform vec2 V,M,C;uniform float Z;out vec4 o;
void main(){
 vec2 uv=(vec2(gl_FragCoord.x,V.y-gl_FragCoord.y)-K.xy)/K.zw,q=uv;
 for(int i=0;i<5;i++){float r=texture(D,clamp(q,0.,1.)).r;q=C+(uv-C)*(1.-Z*(.07+.05*r))-M*r;}
 o=vec4(textureGrad(A,q,vec2(.9/K.z,0),vec2(0,-.9/K.w)).rgb,1.);
}`;
function kontext(cv){const gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power'});if(!gl)throw Error('kein WebGL2');gl.bindVertexArray(gl.createVertexArray());return gl}
function programm(gl,fs,namen){
  const p=gl.createProgram();
  for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]]){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));gl.attachShader(p,x)}
  gl.linkProgram(p);gl.useProgram(p);const u={};for(const n of namen)u[n]=gl.getUniformLocation(p,n);['A','B','D'].forEach((n,i)=>u[n]!==undefined&&gl.uniform1i(u[n],i));return{p,u}
}
function textur(gl,bild,alt,mip=true){
  const t=alt||gl.createTexture();gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,t);
  for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,bild);if(mip)gl.generateMipmap(gl.TEXTURE_2D);return t
}
const an=(gl,i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)};
const laden=u=>new Promise((ja,nein)=>{const i=new Image();i.onload=()=>(i.decode?i.decode().catch(()=>{}):Promise.resolve()).then(()=>ja(i));i.onerror=()=>nein(Error('fehlt: '+u));i.src=u});
const auspacken=i=>createImageBitmap(i,{premultiplyAlpha:'none',colorSpaceConversion:'none'}).catch(()=>i);
const fertig=i=>i.complete&&i.naturalWidth?Promise.resolve():new Promise((ja,nein)=>{i.addEventListener('load',ja,{once:true});i.addEventListener('error',()=>nein(Error('Bild')),{once:true})});
/* Bild formatfüllend in eine Fläche legen */
const deck=(s,W,H,z=1.03)=>{const f=Math.max(W/s.w,H/s.h)*z,iw=s.w*f,ih=s.h*f;return{W,H,iw,ih,x:(W-iw)*s.ax,y:(H-ih)*s.ay}};
/* Wo landet ein Punkt (u,v) der Welt auf dem Schirm, wenn er so nah ist wie r? */
const punkt=(d,c,Z,M,u,v,r)=>{const k=1-Z*(.07+.05*r);return[d.x+(c[0]+(u+M[0]*r-c[0])/k)*d.iw,d.y+(c[1]+(v+M[1]*r-c[1])/k)*d.ih,1/k]};
const schaerfe=(W,H,max)=>Math.min(devicePixelRatio||1,2,Math.sqrt(max/(W*H)));
const maus=[0,0],mausziel=[0,0];let bewegt=0;
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mausziel[0]=e.clientX/innerWidth*2-1;mausziel[1]=e.clientY/innerHeight*2-1;bewegt=performance.now()}},{passive:true});
addEventListener('scroll',()=>{bewegt=performance.now()},{passive:true});

/* ===== Der Start: Sonnenaufgang über dem Tal ===== */
const WELT={
 weit:{w:2400,h:1350,ax:.72,ay:.85,sonne:[.65132,.62187,.04544,.07927],nabe:[.53949,.60882,.11471],hor:.67,ballon:[[.585,.225,.052],[.722,.335,.022]],daten:'bild/tal-weit-daten.jpg'},
 hoch:{w:1200,h:1667,ax:.5,ay:.45,sonne:[.5,.61606,.08834,.06361],nabe:[.27884,.60515,.23078],hor:.655,ballon:[[.725,.57,.075],[.635,.535,.032]],daten:'bild/tal-hoch-daten.jpg'}};
const welt=$('welt'),kino=$('kino'),cv=$('szene'),b1=$('b1'),b2=$('b2'),fl=$('fluegel'),ba=[$('ballon1'),$('ballon2')];
let art=HOCH.matches?'hoch':'weit',S=WELT[art],D=deck(S,innerWidth,innerHeight),gl=null,tal,tx={},zeigt=false,P=RUHE?1:0,start=0,sicht=true,tief=0;
const masse=()=>{S=WELT[art];D=deck(S,kino.clientWidth,kino.clientHeight)};
async function talLaden(){
  await Promise.all([fertig(b1),fertig(b2)]);if(RUHE)return;
  const neu=b1.currentSrc.includes('hoch')?'hoch':'weit',dk=await laden(WELT[neu].daten);
  if(!gl){gl=kontext(cv);tal=programm(gl,FS_TAL,['A','B','D','K','S','V','M','P','T','Y','Q','Z'])}
  tx.a=textur(gl,b1,tx.a);tx.b=textur(gl,b2,tx.b);tx.d=textur(gl,dk,tx.d);art=neu;masse();zeigt=true;
}
const statisch=()=>{gl=null;zeigt=false;cv.hidden=true;welt.classList.add('statisch');P=1;teile(0)};
/* Mühlenflügel und Ballons sitzen an festen Punkten der Welt */
function teile(t){
  const hell=RUHE||!zeigt?1:klemm(P*1.5-.1),tz=zeigt?tief:0;
  const setz=(e,u,v,b,r,rot,dunkel,op)=>{
    const[x,y,k]=punkt(D,S.sonne,tz,maus,u,v,r),w=b*D.iw*k;
    e.style.width=w+'px';e.style.visibility='visible';e.style.opacity=op;e.style.transform=`translate(${x-w/2}px,${y}px) translateY(-50%) rotate(${rot}deg)`;e.style.filter=`brightness(${dunkel+(1-dunkel)*hell})`};
  setz(fl,S.nabe[0],S.nabe[1],S.nabe[2],.13,20+t*9,.34,.8);
  S.ballon.forEach(([u,v,b],i)=>setz(ba[i],u+Math.sin(t*.11+i*2)*.004,v+Math.sin(t*.35+i*1.7)*.006,b,.1,Math.sin(t*.3+i)*1.2,.42,.94));
}
/* Blätter im Wind */
const lc=$('luft'),lx=lc.getContext('2d'),ROSA=['#f0895c','#e2608a','#ffc27a','#d1487c'],zuf=(a=1,b=0)=>b+Math.random()*a;
const blatt=neu=>({x:zuf(.55,.55),y:neu?-.05:zuf(),s:zuf(6,4),v:zuf(.035,.03),w:zuf(.03,.02),p:zuf(7),c:ROSA[zuf(4)|0]});
const blaetter=Array.from({length:innerWidth<600?14:26},()=>blatt());
function luft(t,dt){
  const r=Math.min(2,devicePixelRatio||1),W=D.W,H=D.H;if(lc.width!==Math.round(W*r)||lc.height!==Math.round(H*r)){lc.width=W*r;lc.height=H*r}
  lx.setTransform(r,0,0,r,0,0);lx.clearRect(0,0,W,H);
  const tag=klemm(P*2-.7)*.92;
  if(tag>.01){lx.globalAlpha=tag;for(const b of blaetter){b.y+=b.v*dt;b.x-=b.w*dt;if(b.y>1.02||b.x<-.03)Object.assign(b,blatt(1));const k=Math.cos(t*1.7+b.p);lx.fillStyle=b.c;lx.save();lx.translate((b.x+Math.sin(t*.8+b.p)*.012)*W,b.y*H);lx.rotate(t*.6+b.p);lx.fillRect(-b.s/2,-b.s*Math.abs(k)/2,b.s,Math.max(1.5,b.s*Math.abs(k)));lx.restore()}}
}
function zeichnen(t){
  const q=schaerfe(D.W,D.H,3.8e6),W=Math.round(D.W*q),H=Math.round(D.H*q);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
  const u=tal.u;gl.viewport(0,0,W,H);
  gl.useProgram(tal.p);an(gl,0,tx.a);an(gl,1,tx.b);an(gl,2,tx.d);gl.uniform4f(u.K,D.x*q,D.y*q,D.iw*q,D.ih*q);gl.uniform4f(u.S,...S.sonne);gl.uniform2f(u.V,W,H);gl.uniform2f(u.M,...maus);gl.uniform1f(u.P,P);gl.uniform1f(u.T,t%1000);gl.uniform1f(u.Y,S.hor);gl.uniform1f(u.Q,S.w/S.h);gl.uniform1f(u.Z,tief);gl.drawArrays(gl.TRIANGLES,0,3);
  cv.hidden=false;
}
let vorher=0;
function lauf(ms){
  requestAnimationFrame(lauf);if(!sicht||document.hidden){vorher=ms;return}
  if(ms-vorher<(ms-bewegt<1500?6:P>=1?15:0))return;
  const dt=Math.min(.05,(ms-vorher)/1000),t=ms/1000,k=1-Math.exp(-dt*13);vorher=ms;
  tief+=(klemm(-kino.getBoundingClientRect().top/(D.H*1.1))-tief)*k;
  if(TIPP){mausziel[0]=Math.sin(t*.22)*.6;mausziel[1]=0}
  maus[0]+=(mausziel[0]*.010-maus[0])*Math.min(1,dt*3);maus[1]+=(mausziel[1]*.006-maus[1])*Math.min(1,dt*3);
  if(zeigt){if(!start)start=ms+500;P=weich(klemm((ms-start)/6500));zeichnen(t)}
  teile(t);luft(t,dt);
}
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();statisch()});
new ResizeObserver(()=>{masse();if(RUHE)teile(0)}).observe(kino);
new IntersectionObserver(e=>{sicht=e[0].isIntersecting}).observe(kino);
HOCH.addEventListener('change',()=>{art=HOCH.matches?'hoch':'weit';setTimeout(()=>gl?talLaden().catch(statisch):(masse(),teile(0)),60)});
talLaden().then(()=>{if(RUHE)statisch();else requestAnimationFrame(lauf)}).catch(()=>{statisch();requestAnimationFrame(lauf)});

/* ===== PvP-Schalter: nur zum Ausprobieren, wie im Spiel ===== */
$('schalter').addEventListener('click',()=>{const feld=$('pvp'),an=feld.classList.contains('aus');feld.classList.toggle('aus',!an);feld.classList.toggle('klirr',an);$('schalter').setAttribute('aria-checked',an);$('schalter').querySelector('span').textContent=an?'PvP an':'PvP aus'});

/* ===== Dein Name: im Beispiel-Fenster und über der VIP-Figur ===== */
const SAUBER=s=>s.replace(/[^A-Za-z0-9_]/g,'').slice(0,16),felder=[$('probename'),$('spielername')];let dein='DeinName';
function benenne(roh,von){dein=SAUBER(roh)||'DeinName';alle('.dein').forEach(e=>e.textContent=dein);$('schildname').textContent='[VIP] '+dein;for(const f of felder)if(f!==von)f.value=roh;schildbreite=0}
let schildbreite=0;
felder.forEach(f=>f.addEventListener('input',()=>{benenne(f.value,f);if(f.id==='spielername')jubel()}));

/* ===== So läuft es ab: drei Schritte zum Abspielen ===== */
const fenster=$('fenster'),FB=alle('.fb>div',fenster),SCH=alle('.schritt'),TITEL=['Einladung','Ticket','Im Spiel'],NR=alle('.nr',fenster),getippt=NR[1].querySelector('span');let marke=0,lief=false;
const warte=(ms,m)=>new Promise(r=>setTimeout(r,ms)).then(()=>{if(m!==marke)throw 0});
const zeige=i=>{FB.forEach((f,k)=>f.classList.toggle('da',k===i));SCH.forEach((b,k)=>b.setAttribute('aria-pressed',k===i));$('ftitel').textContent=TITEL[i];if(i===2)tagSetzen()};
const ruhig=()=>{FB[1].classList.remove('spielt');FB[0].classList.remove('klick');getippt.textContent=dein};
async function abspielen(von,bis){
  const m=++marke;lief=true;ruhig();if(RUHE){zeige(bis);return}
  try{
    if(von<1){zeige(0);if(bis>0){await warte(1700,m);FB[0].classList.add('klick');await warte(480,m);FB[0].classList.remove('klick')}}
    if(von<2&&bis>0){
      NR.forEach(n=>n.classList.remove('an'));FB[1].classList.add('spielt');zeige(1);
      await warte(500,m);NR[0].classList.add('an');await warte(1100,m);getippt.textContent='';NR[1].classList.add('an');
      for(let i=1;i<=dein.length;i++){getippt.textContent=dein.slice(0,i);await warte(60,m)}
      await warte(750,m);NR[2].classList.add('an');if(bis>1)await warte(2000,m)}
    if(bis>1)zeige(2);
  }catch{}
}
SCH.forEach((b,i)=>b.addEventListener('click',()=>abspielen(i,i)));
$('probe').addEventListener('submit',e=>{e.preventDefault();benenne($('probename').value,$('probename'));$('probename').blur();abspielen(1,2)});
function tagSetzen(){const k=FB[2],W=k.clientWidth,H=k.clientHeight,f=Math.max(W/1400,H/1050);$('ftag').style.left=(W-1400*f)*.40+1400*f*.492+'px';$('ftag').style.top=(H-1050*f)*.72+1050*f*.592+'px'}
new ResizeObserver(tagSetzen).observe(FB[2]);
new IntersectionObserver((e,o)=>{if(e[0].isIntersecting){o.disconnect();if(!lief&&!RUHE)abspielen(0,2)}},{threshold:.45}).observe(fenster);

/* ===== VIP: die Figur im Sonnenaufgang ===== */
const VIP={weit:{w:2304,h:1296,ax:.73,ay:.92,c:[.728,.3],tag:[.7279,.2016],fuss:[.728,.872],br:.118},hoch:{w:1100,h:1528,ax:.5,ay:1,c:[.5,.46],tag:[.5,.4756],fuss:[.5,.884],br:.2}};
const vip=$('vip'),vc=$('vszene'),v1=$('v1'),schild=$('schild'),fc=$('funken'),fx=fc.getContext('2d'),FARB=['#ffe3a0','#ffc95a','#ff9d3d','#ff7630'];
let vg=null,vp,vt={},vart='weit',vz=0,vzeigt=false,vda=false,funken=[],ort=[0,0,1];
async function vipLaden(){
  const a=HOCH.matches?'hoch':'weit',[b,d]=await Promise.all([laden(`bild/vip-${a}.webp`),laden(`bild/vip-${a}-tiefe.jpg`)]);
  if(!vg){vg=kontext(vc);vp=programm(vg,FS_VIP,['A','D','K','V','M','C','Z'])}
  const p=await auspacken(b);vt.b=textur(vg,p,vt.b);p.close?.();vt.d=textur(vg,d,vt.d,false);vart=a;vzeigt=true;
}
const funke=(x,y,vx,vy,l)=>funken.push({x,y,vx,vy,l,m:l,s:zuf(4,2.5),c:FARB[zuf(FARB.length)|0]});
const jubel=()=>{if(!RUHE)for(let i=0;i<8;i++)funke(ort[0]+zuf(220,-110),ort[1]+10,zuf(40,-20),-zuf(70,30),1)};
function vipBild(t,dt){
  const W=vip.clientWidth,H=vip.clientHeight,r=vip.getBoundingClientRect(),s=VIP[vzeigt?vart:HOCH.matches?'hoch':'weit'],d=deck(s,W,H,vzeigt?1.03:1),Z=vzeigt?vz*.7:0,M=vzeigt?maus:[0,0];
  vz+=(klemm((innerHeight-r.top)/(innerHeight+H))-vz)*(1-Math.exp(-dt*13));
  if(vzeigt){const q=schaerfe(W,H,3.4e6),w=Math.round(W*q),h=Math.round(H*q),u=vp.u;if(vc.width!==w||vc.height!==h){vc.width=w;vc.height=h}
    vg.viewport(0,0,w,h);an(vg,0,vt.b);an(vg,2,vt.d);vg.uniform4f(u.K,d.x*q,d.y*q,d.iw*q,d.ih*q);vg.uniform2f(u.V,w,h);vg.uniform2f(u.M,...M);vg.uniform2f(u.C,...s.c);vg.uniform1f(u.Z,Z);vg.drawArrays(vg.TRIANGLES,0,3);vc.hidden=false}
  ort=punkt(d,s.c,Z,M,...s.tag,.8);if(!schildbreite)schildbreite=schild.offsetWidth;
  const x=klemm(ort[0]-schildbreite/2,8,W-schildbreite-8);schild.style.transform=`translate(${x}px,${Math.max(74,ort[1]-schild.offsetHeight-8)}px)`;
  if(RUHE)return;
  const g=Math.min(2,devicePixelRatio||1);if(fc.width!==Math.round(W*g)||fc.height!==Math.round(H*g)){fc.width=W*g;fc.height=H*g}
  const[bx,by,k]=punkt(d,s.c,Z,M,...s.fuss,.85),R=s.br*d.iw*k;
  for(let i=0;i<2;i++){const a=t*1.9+i*Math.PI,vorn=Math.sin(a)>-.25||Math.abs(Math.cos(a))>.6;if(vorn&&Math.random()<.75)funke(bx+Math.cos(a)*R,by+Math.sin(a)*R*.18,zuf(14,-7),-zuf(50,36),zuf(1.5,1.4))}
  fx.setTransform(g,0,0,g,0,0);fx.clearRect(0,0,W,H);
  funken=funken.filter(p=>{p.l-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.l<=0)return false;fx.globalAlpha=Math.min(1,p.l/p.m*1.6);fx.fillStyle=p.c;const q=p.s*(.4+.6*p.l/p.m);fx.fillRect(p.x-q/2,p.y-q/2,q,q);return true});
}
let vv=0;function vlauf(ms){requestAnimationFrame(vlauf);if(!vda||document.hidden){vv=ms;return}if(ms-vv<(ms-bewegt<1500?6:15))return;const dt=Math.min(.05,(ms-vv)/1000);vv=ms;if(!sicht){maus[0]+=((TIPP?Math.sin(ms*.00022)*.6:mausziel[0])*.010-maus[0])*Math.min(1,dt*3);maus[1]+=((TIPP?0:mausziel[1])*.006-maus[1])*Math.min(1,dt*3)}vipBild(ms/1000,dt)}
new IntersectionObserver(e=>{vda=e[0].isIntersecting;if(vda&&RUHE)vipBild(0,1)}).observe(vip);
new ResizeObserver(()=>{schildbreite=0;if(RUHE)vipBild(0,1)}).observe(vip);
vc.addEventListener('webglcontextlost',e=>{e.preventDefault();vzeigt=false;vc.hidden=true});
if(!RUHE){requestAnimationFrame(vlauf);new IntersectionObserver((e,o)=>{if(e[0].isIntersecting){o.disconnect();vipLaden().catch(()=>{})}},{rootMargin:'1200px 0px'}).observe(vip);HOCH.addEventListener('change',()=>{if(vg)vipLaden().catch(()=>{})})}
document.fonts?.ready.then(()=>{schildbreite=0;if(RUHE)vipBild(0,1)});
benenne('');

/* ===== Zum Schluss wird es über dem Dorf wieder hell ===== */
const ende=$('ende'),dorf=$('dorf');let dunkel=false;
const hell=()=>{if(RUHE||dunkel)return;const r=dorf.getBoundingClientRect();if(r.top<innerHeight*1.2&&r.bottom>-50)ende.style.setProperty('--t',weich(klemm((innerHeight*.78-r.top)/(innerHeight*.62))).toFixed(3))};
if(!RUHE){ende.style.setProperty('--t',0);addEventListener('scroll',hell,{passive:true});addEventListener('resize',hell);hell()}

/* ===== Abspann: Klick auf den Namen in der Fußzeile. Nacht, Feuerwerk, Name aus Blöcken, Sonnenaufgang ===== */
const himmel=$('abspann'),hx=himmel.getContext('2d'),BUNT=[[255,207,74],[255,138,53],[255,82,92],[255,125,180],[178,132,255]];
const ton=(c,h=0)=>`rgb(${c.map(v=>Math.round(h>0?v+(255-v)*h:v*(1+h)))})`;
const BLOCK=[];let breit=0;
['#######.|##.##.##|##.##.##|##.##.##|##.##.##|##.##.##','.####.|....##|.#####|##..##|##..##|.#####','##..##|##..##|.####.|.####.|##..##|##..##','....##|....##|....##|.#####|##..##|##..##|##..##|##..##|.#####','##.##|#####|###..|##...|##...|##...','##..##|##..##|.####.|.####.|##..##|##..##'].forEach(b=>{const z=b.split('|');z.forEach((r,y)=>[...r].forEach((c,x)=>c==='#'&&BLOCK.push([breit+x,9-z.length+y])));breit+=z[0].length+1});breit--;
const SPALTE=Array.from({length:breit},(_,i)=>{const F=[[255,218,98],[255,158,70],[255,128,176],[190,150,255]],q=i/(breit-1)*3,k=Math.min(2,q|0),c=F[k].map((v,j)=>v+(F[k+1][j]-v)*(q-k));return[ton(c),ton(c,.6),ton(c,-.34)]});
let show=null;
function buehne(){
  const W=himmel.clientWidth,H=himmel.clientHeight,g=Math.min(2,devicePixelRatio||1),r=himmel.getBoundingClientRect(),w=Math.round(W*g),h=Math.round(H*g);
  if(himmel.width!==w||himmel.height!==h){himmel.width=w;himmel.height=h}
  return{W,H,g,k:klemm(W/1440,.6,1.35),p:Math.floor(Math.min(W*.86,Math.max(760,W*.5))/breit),oben:klemm(84-r.top,H*.12,H*.6),unten:klemm(innerHeight-r.top,H*.5,H)-H*.07};
}
function rakete(ax,ay,art,i=zuf(5)|0){
  const b=buehne();
  show.raketen.push({x:b.W*(ax*.5+.25),y:b.unten,zx:b.W*ax,zy:b.oben+(b.unten-b.oben)*ay,l:0,d:art==='name'?.9:zuf(.2,.62),c:BUNT[i],c2:BUNT[(i+4)%5],art});
}
const spruehe=(x,y,vx,vy,l,s,c,g=60,r=1.8)=>show.funken.push({x,y,vx,vy,l,m:l,s,c,g,r});
function platz(o,k){
  const gold=o.art==='gold',v=(gold?390:470)*k;
  show.blitze.push({x:o.zx,y:o.zy,l:1,c:o.c,R:(o.art==='name'?560:400)*k});
  for(let i=0;i<150;i++){const u=zuf(2,-1),f=zuf(6.283),q=Math.sqrt(1-u*u),w=v*zuf(.2,.86);spruehe(o.zx,o.zy,Math.cos(f)*q*w,u*w,gold?zuf(1,1.3):zuf(.8,.95),zuf(3.5,4)*k,gold?ton(BUNT[0],zuf(.5)):ton(i%4?o.c:o.c2,i%7?0:.7),gold?170:80,gold?1.9:2.3)}
  if(o.art==='ring'){const n=zuf(3);for(let i=0;i<54;i++){const a=i/54*6.283,x=Math.cos(a)*v*1.35,y=Math.sin(a)*v*.42;spruehe(o.zx,o.zy,x*Math.cos(n)-y*Math.sin(n),x*Math.sin(n)+y*Math.cos(n),1.35,6*k,ton(o.c2,.35),60,2.3)}}
  if(o.art==='name'){show.mitte=[o.zx,o.zy];show.n=0;show.bloecke=BLOCK.map(([x,y])=>({x,y,v:zuf(.34),ox:0,oy:0}))}
}
function takt(ms){
  const s=show,b=buehne(),{W,H,g,k,p}=b,dt=Math.min(.04,(ms-(s.ms||ms))/1000);s.ms=ms;s.t+=dt;
  while(s.plan.length&&s.plan[0][0]<=s.t)s.plan.shift()[1](k);
  s.d+=((s.nacht?1:0)-s.d)*(1-Math.exp(-dt*(s.nacht?3.4:1.9)));
  hx.setTransform(g,0,0,g,0,0);hx.globalCompositeOperation='source-over';hx.globalAlpha=s.d;hx.clearRect(0,0,W,H);
  let f=hx.createLinearGradient(0,0,0,H);f.addColorStop(0,'#120528d0');f.addColorStop(.52,'#120528b8');f.addColorStop(1,'#12052840');hx.fillStyle=f;hx.fillRect(0,0,W,H);
  hx.globalAlpha=1;hx.globalCompositeOperation='lighter';
  s.blitze=s.blitze.filter(o=>{o.l-=dt*1.25;if(o.l<=0)return false;f=hx.createRadialGradient(o.x,o.y,0,o.x,o.y,o.R);f.addColorStop(0,`rgba(${o.c},${(.5*o.l*o.l).toFixed(3)})`);f.addColorStop(.4,`rgba(${o.c},${(.17*o.l*o.l).toFixed(3)})`);f.addColorStop(1,`rgba(${o.c},0)`);hx.fillStyle=f;hx.fillRect(o.x-o.R,o.y-o.R,o.R*2,o.R*2);return true});
  hx.globalCompositeOperation='source-over';
  s.raketen=s.raketen.filter(r=>{r.l+=dt;const q=klemm(r.l/r.d),e=1-(1-q)**2,x=r.x+(r.zx-r.x)*e+Math.sin(q*13)*3*k,y=r.y+(r.zy-r.y)*e;
    for(let i=0;i<3;i++)spruehe(x+zuf(6,-3)*k,y+zuf(8)*k,zuf(30,-15)*k,zuf(90,30)*k,zuf(.45,.3),zuf(3,3)*k,ton(r.c,zuf(.7)),90);
    if(q<1){hx.globalAlpha=1;hx.fillStyle='#fff6e0';hx.fillRect(x-4*k,y-8*k,8*k,16*k);return true}platz(r,k);return false});
  s.funken=s.funken.filter(o=>{o.l-=dt;if(o.l<=0)return false;const z=Math.exp(-o.r*dt),q=o.l/o.m,w=o.s*(.4+.6*q),n=Math.min(1,q*2)*(q<.5&&Math.random()<.3?.35:1);o.vx*=z;o.vy=o.vy*z+o.g*k*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;hx.fillStyle=o.c;
    for(let i=2;i>=0;i--){const v=w*(1-i*.22);hx.globalAlpha=n*(1-i*.36);hx.fillRect(o.x-o.vx*.032*i-v/2,o.y-o.vy*.032*i-v/2,v,v)}return true});
  if(s.bloecke){
    s.n+=dt;const[mx,my]=s.mitte,X=(W-breit*p)/2+p/2,Y=my-4*p,glanz=(s.n-1.3)*56-6,da=[];
    s.bloecke=s.bloecke.filter(o=>{
      const e=RUHE?1:klemm((s.n-o.v)/.6);if(e<=0)return true;
      let x=X+o.x*p,y=Y+o.y*p,a=1,G=p-1;
      if(RUHE){if(s.n>3.6)return false;a=klemm(Math.min(s.n/.4,(3.6-s.n)/.6))}
      else if(e<1){const q=1+2.5*(e-1)**3+1.5*(e-1)**2;x=mx+(x-mx)*q;y=my+(y-my)*q;G*=.35+.65*e}
      if(o.vy!==undefined&&(o.w-=dt)<0){o.vy+=700*k*dt;o.ox+=o.vx*dt;o.oy+=o.vy*dt;o.l-=dt;if(o.l<=0)return false;a=Math.min(1,o.l*1.7)}
      da.push([x+o.ox-G/2,y+o.oy-G/2,G,a,o.x,RUHE?0:1-Math.abs(o.x+o.y*.6-glanz)/3.4]);return true});
    hx.fillStyle='#1b0929';for(const[x,y,G,a]of da){const r=G*.36;hx.globalAlpha=a;hx.fillRect(x-r,y-r,G+2*r,G*1.55+r)}
    for(const[x,y,G,a,i,w]of da){const[c,h,d]=SPALTE[i];hx.globalAlpha=a;hx.fillStyle=c;hx.fillRect(x,y,G,G);hx.fillStyle=h;hx.fillRect(x,y,G,G*.18);hx.fillStyle=d;hx.fillRect(x,y+G*.76,G,G*.24);if(w>0){hx.globalAlpha=a*w*.85;hx.fillStyle='#fff';hx.fillRect(x,y,G,G)}}
  }
  if(s.plan.length||s.raketen.length||s.funken.length||s.blitze.length||s.bloecke?.length||s.d>.02)requestAnimationFrame(takt);
  else{show=null;himmel.hidden=true}
}
$('von').addEventListener('click',()=>{
  if(show){if(!RUHE&&show.nacht&&show.raketen.length<6)rakete(zuf(.8,.1),zuf(.4,.06),['kugel','ring','gold'][zuf(3)|0]);return}
  himmel.hidden=false;const r=himmel.getBoundingClientRect(),hoch=Math.min(r.bottom,innerHeight)-Math.max(r.top,84)<240;   // auf flachen Bildschirmen erst zum Dorf scrollen
  if(hoch)himmel.scrollIntoView({block:'end',behavior:RUHE?'auto':'smooth'});
  show={t:hoch?-.7:0,n:0,d:0,nacht:true,raketen:[],funken:[],blitze:[],bloecke:null,plan:[]};
  if(RUHE){const b=buehne();show.mitte=[b.W/2,b.oben+(b.unten-b.oben)*.3];show.bloecke=BLOCK.map(([x,y])=>({x,y,v:0,ox:0,oy:0}));show.plan=[[3,()=>show.nacht=false]]}
  else{
    dunkel=true;ende.classList.remove('morgen');ende.classList.add('dunkel');ende.style.setProperty('--t',0);
    show.plan=[[.35,()=>rakete(.5,.3,'name',1)],[1.55,()=>rakete(.15,.36,'kugel',4)],[1.95,()=>rakete(.86,.24,'gold',0)],[2.5,()=>rakete(.3,.08,'ring',3)],[2.95,()=>rakete(.72,.12,'kugel',2)],[3.5,()=>rakete(.1,.16,'gold',0)],[3.8,()=>rakete(.9,.4,'ring',4)],
      [4.55,()=>{rakete(.24,.2,'kugel',3);rakete(.77,.2,'kugel',1);rakete(.5,.1,'gold',0)}],
      [5.35,k=>{show.bloecke?.forEach(o=>{o.w=o.x*.009+zuf(.08);o.vx=zuf(140,-70)*k;o.vy=-zuf(150,60)*k;o.l=1.3});show.nacht=dunkel=false;ende.classList.replace('dunkel','morgen');hell()}],
      [8.2,()=>ende.classList.remove('morgen')]];
  }
  requestAnimationFrame(takt);
});
}

const FT=3.28084,YD3=1.30795,GAL=0.264172;
const U={m:1,cm:.01,mm:.001,ft:.3048,in:.0254,yd:.9144};
const STEP={m:.01,cm:.5,mm:5,ft:.01,in:.25,yd:.01};
const DEF={m:{L:'m',S:'cm'},ft:{L:'ft',S:'in'}};
const MODES={
 slab:{name:'Slab',t:'box',map:[0,1,2],f:[['Length',6,1,30,'L'],['Width',4,1,30,'L'],['Thickness',.15,.05,.6,'S']]},
 wall:{name:'Wall',t:'box',map:[0,2,1],f:[['Length',8,1,40,'L'],['Height',2.4,.5,6,'L'],['Thickness',.2,.1,.6,'S']]},
 footing:{name:'Footing',t:'box',map:[0,1,2],f:[['Length',5,1,20,'L'],['Width',.3,.15,1,'S'],['Depth',.45,.15,1.2,'S']]},
 column:{name:'Column',t:'col',f:[['Diameter',.4,.15,1.5,'S'],['Height',3,.5,10,'L']]},
 tube:{name:'Tube',t:'tube',f:[['Outer diameter',.6,.2,2,'S'],['Inner diameter',.4,.1,1.9,'S'],['Length',3,.5,10,'L']]},
 curb:{name:'Curb',t:'curb',f:[['Curb depth',.15,.05,.4,'S'],['Gutter width',.5,.2,1.5,'S'],['Curb height',.15,.05,.6,'S'],['Flag thickness',.12,.05,.4,'S'],['Length',10,1,100,'L']]},
 stairs:{name:'Stairs',t:'stairs',f:[['Run (tread)',.3,.2,.5,'S'],['Rise',.17,.1,.25,'S'],['Width',1.2,.5,4,'L'],['Platform depth',1,.3,3,'L'],['Risers',5,2,30,'N']]}
};
const GRADES=[{c:1,s:2,a:4,wc:.55},{c:1,s:1.5,a:3,wc:.5},{c:1,s:1,a:2,wc:.45},{c:1,s:.75,a:1.5,wc:.4}];
const st={mode:'slab',sys:'m',vals:{},fu:{},qty:1,waste:5,grade:1};
Object.entries(MODES).forEach(([k,m])=>st.vals[k]=m.f.map(f=>f[1]));
function resetUnits(){Object.entries(MODES).forEach(([k,m])=>st.fu[k]=m.f.map(f=>DEF[st.sys][f[4]]||''))}
resetUnits();
const NUL=new Proxy({style:{},dataset:{},classList:{toggle(){},add(){},remove(){},contains(){return false}},value:''},{get:(t,k)=>k in t?t[k]:()=>{},set:(t,k,v)=>{t[k]=v;return true}});
const $=id=>document.getElementById(id)||NUL;
const fmt=(n,d=0)=>n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const lb=(mt,i)=>{const u=st.fu[st.mode][i];return fmt(mt/U[u],2)+' '+u};
const lab=i=>lb(tgt.vals[i],i);
let cur={g:[],mode:''},tgt={g:[],vals:[],vol:0,n:0},raf=0,curNum=0;

function buildModes(){
  $('modes').innerHTML=Object.entries(MODES).filter(([k,m])=>!m.page).map(([k,m])=>`<button type="button" data-m="${k}" aria-pressed="${k===st.mode}">${m.name}</button>`).join('');
}
function buildFields(){
  const m=MODES[st.mode],vs=st.vals[st.mode],us=st.fu[st.mode];
  $('fields').innerHTML=m.f.map((f,i)=>{
    const kd=f[4],l0=typeof f[0]==='function'?f[0]():f[0];
    if(kd==='O')return `<div class="field"><label for="n${i}">${l0}</label><select id="n${i}" data-o="${i}">${f[5].map(o=>`<option value="${o[1]}"${+o[1]===vs[i]?' selected':''}>${o[0]}</option>`).join('')}</select></div>`;
    const raw=kd==='N'||kd==='P',k=raw?1:U[us[i]],v=vs[i]/k,mn=f[2]/k,mx=f[3]/k,step=raw?1:STEP[us[i]];
    const sel=raw?'':`<select class="us" data-u="${i}" aria-label="${l0} unit">${['m','cm','mm','ft','in','yd'].map(x=>`<option${x===us[i]?' selected':''}>${x}</option>`).join('')}</select>`;
    return `<div class="field"><label for="n${i}">${l0}<span class="num"><input id="n${i}" data-i="${i}" type="number" step="${step}" min="${+mn.toFixed(2)}" value="${+v.toFixed(2)}">${sel}</span></label>
    <input data-i="${i}" id="r${i}" type="range" min="${mn}" max="${mx}" step="${step}" value="${v}" aria-label="${l0}"></div>`}).join('')
    +(m.chips?`<div class="chips">${m.chips[1].map(c=>`<button type="button" data-c="${c}">${c} in</button>`).join('')}</div>`:'');
  const q=s=>$('fields').querySelectorAll(s);
  q('input').forEach(el=>el.addEventListener('input',()=>{
    const i=+el.dataset.i,kd=m.f[i][4],raw=kd==='N'||kd==='P',k=raw?1:U[us[i]];let v=parseFloat(el.value);
    if(!(v>0)&&!((kd==='P'||m.f[i][2]===0)&&v>=0))return;
    if(kd==='N')v=Math.round(v);
    vs[i]=v*k;
    const o=$((el.type==='range'?'n':'r')+i);if(o)o.value=el.type==='range'?+v.toFixed(2):v;
    update();
  }));
  q('select.us').forEach(el=>el.addEventListener('change',()=>{us[+el.dataset.u]=el.value;buildFields();update()}));
  q('[data-o]').forEach(el=>el.addEventListener('change',()=>{vs[+el.dataset.o]=+el.value;update()}));
  q('[data-c]').forEach(el=>el.addEventListener('click',()=>{vs[m.chips[0]]=+el.dataset.c*.0254;buildFields();update()}));
}
function calc(){
  const m=MODES[st.mode],v=st.vals[st.mode];let a;
  if(m.vol)a=m.vol(v);else if(m.t==='box')a=v[0]*v[1]*v[2];
  else if(m.t==='col')a=Math.PI*(v[0]/2)**2*v[1];
  else if(m.t==='tube'){const o=v[0],i=Math.min(v[1],o*.98);a=Math.PI/4*(o*o-i*i)*v[2]}
  else if(m.t==='curb')a=(v[0]*v[2]+v[1]*v[3])*v[4];
  else{const[T,R,W,P,N]=v;a=W*(T*R*N*(N-1)/2+P*N*R)}
  const net=a*st.qty,tot=net*(1+st.waste/100);
  const g=st.cust||GRADES[st.grade],sum=g.c+g.s+g.a,dry=tot*1.54;
  const cem=dry*g.c/sum*1440,sand=dry*g.s/sum*1600,agg=dry*g.a/sum*1500,wat=cem*g.wc;
  return{net,tot,cem,sand,agg,wat,g,sum,v};
}
function update(){
  const r=calc(),m=MODES[st.mode],imp=st.sys==='ft',v=r.v;
  $('mixwarning').hidden=!(location.pathname||'').match(/\/mix\/?$/);
  if(m.t==='box')tgt.g=m.map.map(i=>v[i]);
  else if(m.t==='col')tgt.g=[v[0]/2,v[1]];
  else if(m.t==='tube')tgt.g=[v[0]/2,Math.min(v[1],v[0]*.98)/2,v[2]];
  else if(m.t==='curb'||m.t==='retain'||m.t==='trench'||m.t==='ramp'||m.t==='plan')tgt.g=v.slice();
  else tgt.g=v.slice(0,4);
  tgt.vals=v;tgt.vol=r.tot;tgt.n=v[4];tgt.r=r;tgt.big=null;tgt.dec=null;
  $('volu').textContent=imp?'yd³':'m³';
  $('volalt').textContent=(imp?fmt(r.tot,2)+' m³':fmt(r.tot*YD3,2)+' yd³')+' including '+st.waste+'% waste'+(st.qty>1?' · '+st.qty+' pieces':'');
  const bagKg=imp?42.64:50,bags=Math.ceil(r.cem/bagKg);
  const wt=x=>imp?[fmt(x/907.18,1),'short tons']:[fmt(x/1000,1),'tonnes'];
  const trucks=r.tot/6;
  const S=[[fmt(bags),`cement bags (${imp?'94 lb':'50 kg'})`,'var(--cement)'],[wt(r.sand)[0],`sand, ${wt(r.sand)[1]}`,'var(--sand)'],[wt(r.agg)[0],`stone, ${wt(r.agg)[1]}`,'var(--agg)'],[imp?fmt(r.wat*GAL):fmt(r.wat),imp?'water, gallons':'water, litres','var(--water)']];
  $('stats').innerHTML=S.map(s=>`<div class="stat"><b>${s[0]}</b><span><i class="sw" style="background:${s[2]}"></i>${s[1]}</span></div>`).join('');
  const g=r.g,cv=g.c/r.sum,sv=g.s/r.sum,av=g.a/r.sum;
  $('mixbar').innerHTML=[[cv,'--cement'],[sv,'--sand'],[av,'--agg']].map(x=>`<i style="flex-basis:${x[0]*100}%;background:var(${x[1]})"></i>`).join('');
  $('legend').innerHTML=`<span><i class="sw" style="background:var(--cement)"></i>Cement <b>${fmt(cv*100)}%</b></span><span><i class="sw" style="background:var(--sand)"></i>Sand <b>${fmt(sv*100)}%</b></span><span><i class="sw" style="background:var(--agg)"></i>Stone <b>${fmt(av*100)}%</b></span>`;
  $('mixnote').textContent=`Shares are by dry volume. Add about ${fmt(g.wc*100)}% water by cement weight (${fmt(r.wat)} L), less if your sand is damp.`;
  const max=48,n=Math.min(bags,max);
  $('bags').innerHTML=Array.from({length:n},()=>'<div class="bag"></div>').join('')+(bags>max?`<div class="bag more">+${fmt(bags-max)}</div>`:'');
  $('bagt').textContent=bags+(bags===1?' bag of cement':' bags of cement');
  $('bagn').textContent=trucks>=1?`That is about ${fmt(trucks,1)} ready-mix truck loads at 6 m³. Ordering a truck will usually cost less than mixing on site.`:`Small enough to mix on site. A ready-mix truck carries 6 m³.`;
  $('viz').style.display=m.noviz?'none':'';if(m.out)m.out(r,v,imp);
  tick();
}
function tick(){
  cancelAnimationFrame(raf);const k=.22;let mv=false;
  if(cur.mode!==st.mode||cur.g.length!==tgt.g.length){cur.g=tgt.g.map(x=>x*.6);cur.mode=st.mode}
  cur.g=cur.g.map((x,i)=>{const d=tgt.g[i]-x;if(Math.abs(d)>1e-4){mv=true;return x+d*k}return tgt.g[i]});
  const T=tgt.big!=null?tgt.big:(st.sys==='ft'?tgt.vol*YD3:tgt.vol),dn=T-curNum;
  if(Math.abs(dn)>.005){curNum+=dn*k;mv=true}else curNum=T;
  $('vol').textContent=fmt(curNum,tgt.dec!=null?tgt.dec:(curNum<10?2:1));
  draw();
  if(mv)raf=requestAnimationFrame(tick);
}
const C30=Math.cos(Math.PI/6);
function P(x,y,z){return[(x-y)*C30,(x+y)*.5-z]}
function geo(){
  const m=MODES[st.mode],g=cur.g,v=tgt.vals,t=m.t,mn=.045;
  if(t==='box'){const s=1/Math.max(...g),x=Math.max(g[0]*s,mn),y=Math.max(g[1]*s,mn),z=Math.max(g[2]*s,mn);
    return{s,prof:[[0,0],[y,0],[y,z],[0,z]],T:x,axis:'x',a:x,b:y,c:z,labs:[lab(m.map[0]),lab(m.map[1]),lab(m.map[2])]}}
  if(t==='retain'){const[L,H,Ts0,B,Tb]=g,Ts=Math.min(Ts0,B),tl=Math.max(0,Math.min(B*.28,B-Ts)),s=1/Math.max(L,B,H+Tb);
    return{s:s,prof:[[0,0],[B,0],[B,Tb],[tl+Ts,Tb],[tl+Ts,Tb+H],[tl,Tb+H],[tl,Tb],[0,Tb]].map(p=>[p[0]*s,p[1]*s]),T:L*s,axis:'x',a:L*s,b:B*s,c:(Tb+H)*s,labs:[lab(0),lab(3),lb(v[1]+v[4],1)]}}
  if(t==='plan'){const[P,X,Y,Z]=m.pl(g),s=1/Math.max(X,Y,Z);return{s:s,prof:P.map(p=>[p[0]*s,p[1]*s]),T:Z*s,axis:'z',a:X*s,b:Y*s,c:Z*s,labs:m.lb(v)}}
  if(t==='ramp'){const[Lr,H,W]=g,s=1/Math.max(Lr,H,W);
    return{s:s,prof:[[0,0],[Lr*s,0],[0,H*s]],T:W*s,axis:'y',a:Lr*s,b:W*s,c:H*s,labs:[lab(0),lab(2),lab(1)]}}
  if(t==='trench'){const[L,wb,wt0,D]=g,wt=Math.max(wt0,wb),o=(wt-wb)/2,s=1/Math.max(L,wt,D);
    return{s:s,prof:[[o,0],[o+wb,0],[wt,D],[0,D]].map(p=>[p[0]*s,p[1]*s]),T:L*s,axis:'x',a:L*s,b:wt*s,c:D*s,labs:[lab(0),lab(2),lab(3)]}}
  if(t==='curb'){const[Cd0,Gw,Ch,Ft,L]=g,Cd=Math.min(Cd0,Gw),s=1/Math.max(L,Gw,Ft+Ch);
    return{s:s,prof:[[0,0],[Gw,0],[Gw,Ft],[Cd,Ft],[Cd,Ft+Ch],[0,Ft+Ch]].map(p=>[p[0]*s,p[1]*s]),T:L*s,axis:'x',a:L*s,b:Gw*s,c:(Ft+Ch)*s,labs:[lab(4),lab(1),lb(v[2]+v[3],2)]}}
  const[Tr,R,W,P0]=g,N=tgt.n,Ut=P0+(N-1)*Tr,s=1/Math.max(Ut,W,N*R);
  const top=[[0,N*R],[P0,N*R]];
  for(let k=N-1;k>=1;k--)top.push([P0+(N-1-k)*Tr,k*R],[P0+(N-k)*Tr,k*R]);
  return{s:s,prof:[...top,[Ut,0],[0,0]].map(p=>[p[0]*s,p[1]*s]),T:W*s,axis:'y',a:Ut*s,b:W*s,c:N*R*s,labs:[lb(v[3]+(N-1)*v[0],3),lab(2),lb(N*v[1],1)]};
}
function draw(){
  const m=MODES[st.mode],g=cur.g,W=560,H=340,boxW=360,boxH=210;let svg='';if(m.scene){$('model').innerHTML=m.scene(tgt.r,tgt.vals);return}
  if(m.t==='col'||m.t==='tube'){
    const tb=m.t==='tube',R0=g[0],h=tb?g[2]:g[1],s=1/Math.max(2*R0,h);
    const rx=R0*s*1.2247,ry=R0*s*.7071,hh=h*s,bw=2*rx,bh=hh+2*ry,f=Math.min(boxW/bw,boxH/bh)*.92;
    const cx=W/2+10,top=(H-bh*f)/2+ry*f+8,R=rx*f,RY=ry*f,bot=top+hh*f;
    svg+=`<ellipse cx="${cx}" cy="${bot+RY*.2}" rx="${R*1.25}" ry="${RY*1.3}" fill="var(--edge)" opacity=".1"/>`;
    svg+=`<path d="M${cx-R} ${top} L${cx-R} ${bot} A${R} ${RY} 0 0 0 ${cx+R} ${bot} L${cx+R} ${top} Z" fill="var(--left)" stroke="var(--edge)" stroke-width="1.5"/>`;
    svg+=`<path d="M${cx+R*.15} ${top+RY} L${cx+R*.15} ${bot+RY*.99} A${R} ${RY} 0 0 0 ${cx+R} ${bot} L${cx+R} ${top} Z" fill="var(--right)" opacity=".55"/>`;
    svg+=tubeFx(cx,top,bot,R,RY,m);svg+=`<ellipse cx="${cx}" cy="${top}" rx="${R}" ry="${RY}" fill="var(--top)" stroke="var(--edge)" stroke-width="1.5"/>`;
    if(tb){const q=g[1]/R0;svg+=`<ellipse cx="${cx}" cy="${top}" rx="${R*q}" ry="${RY*q}" fill="var(--right)" stroke="var(--edge)" stroke-width="1.5"/>`}
    svg+=dim(cx-R-14,top,cx-R-14,bot,lab(tb?2:1),'end',-10)+dim(cx-R,bot+RY+14,cx+R,bot+RY+14,'Ø '+lab(0)+(tb?' / '+lab(1):''),'middle',20);svg+=scaleRef(s*f);
  }else{
    const G=geo(),{prof,T,axis,a,b,c,labs,s:ns}=G;
    const pts=[[0,0,0],[a,0,0],[0,b,0],[a,b,0],[0,0,c],[a,0,c],[0,b,c],[a,b,c]].map(p=>P(...p));
    const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
    const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    const f=Math.min(boxW/(x1-x0),boxH/(y1-y0))*.9,ox=W/2+10-(x0+x1)/2*f,oy=H/2-8-(y0+y1)/2*f;
    const Q=(x,y,z)=>{const p=P(x,y,z);return[(p[0]*f+ox).toFixed(1),(p[1]*f+oy).toFixed(1)]};
    const E=(p,t)=>axis==='x'?Q(t,p[0],p[1]):axis==='y'?Q(p[0],t,p[1]):Q(p[0],p[1],t);
    const poly=(ps,fill)=>`<polygon points="${ps.map(p=>p.join(',')).join(' ')}" fill="${fill}" stroke="var(--edge)" stroke-width="1.5" stroke-linejoin="round"/>`;
    const gs=Q(a,b,0);
    svg+=`<ellipse cx="${gs[0]}" cy="${+gs[1]+6}" rx="${(x1-x0)*f*.55}" ry="${(y1-y0)*f*.12}" fill="var(--edge)" opacity=".1"/>`;
    const qs=[];const area=prof.reduce((t,p,i)=>{const q=prof[(i+1)%prof.length];return t+p[0]*q[1]-q[0]*p[1]},0);
    prof.forEach((p,i)=>{
      const q=prof[(i+1)%prof.length],du=q[0]-p[0],dv=q[1]-p[1];
      if(Math.abs(du)+Math.abs(dv)<1e-9)return;
      let nu=dv,nv=-du;if(area<0){nu=-nu;nv=-nv}
      if(nu>1e-9||nv>1e-9){const col=axis==='z'?(nu>1e-9?'var(--right)':'var(--left)'):(nv>1e-9?'var(--top)':(axis==='x'?'var(--left)':'var(--right)'));qs.push([p[0]+q[0]+p[1]+q[1],poly([E(p,0),E(q,0),E(q,T),E(p,T)],col)])}
    });
    if(axis==='z')qs.sort((x,y)=>x[0]-y[0]);qs.forEach(x=>svg+=x[1]);svg+=poly(prof.map(p=>E(p,T)),axis==='z'?'var(--top)':axis==='x'?'var(--right)':'var(--left)');
    svg+=deco(m,Q,a,b,c,ns);svg+=scaleRef(ns*f);const q0=Q(0,b,0),q1=Q(a,0,0),q2=Q(a,0,c);
    svg+=dim(+q0[0]-8,+q0[1]+14,+gs[0]-8,+gs[1]+14,labs[0],'middle',18);
    svg+=dim(+gs[0]+10,+gs[1]+8,+q1[0]+10,+q1[1]+8,labs[1],'start',14);
    svg+=dim(+q1[0]+18,+q1[1],+q2[0]+18,+q2[1],labs[2],'start',-4,true);
  }
  $('model').innerHTML=svg;
}
function scaleRef(pm){
  if(!(pm>0))return '';
  const imp=st.sys==='ft',ppu=imp?pm*.3048:pm,u=imp?'ft':'m',N=[.1,.2,.5,1,2,5,10,20,50,100,200,500,1000,2000,5000],n=N.filter(x=>x*ppu<=100).pop()||N[0],L=n*ppu,y0=318,ph=1.75*pm;
  let o=`<path d="M30 ${y0}v${-L}M23 ${y0}h14M23 ${y0-L}h14" stroke="var(--ink)" stroke-width="2.5" fill="none"/>`+txt(44,y0-L/2+5,fmt(n,n<1?1:0)+' '+u,'start',13);
  if(ph>=12&&ph<=250)o+=`<g fill="var(--ink)" opacity=".6"><circle cx="118" cy="${y0-ph+ph*.07}" r="${Math.max(2,ph*.07)}"/><rect x="${118-ph*.09}" y="${y0-ph*.84}" width="${ph*.18}" height="${ph*.84}" rx="${ph*.05}"/></g>`+txt(118,y0-ph-6,'person','middle',11);
  return o}
function dim(x1,y1,x2,y2,t,anchor,off,vert){
  const mx=(x1+x2)/2,my=(y1+y2)/2;
  let tx=mx,ty=my+off,al=anchor;
  if(anchor==='end'){tx=x1-6;ty=my+4}
  if(vert){tx=x1+8;ty=my+4;al='start'}
  if(anchor==='start'&&!vert){tx=mx+10;ty=my+16;al='start'}
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--accent)" stroke-width="1.5"/><circle cx="${x1}" cy="${y1}" r="2.5" fill="var(--accent)"/><circle cx="${x2}" cy="${y2}" r="2.5" fill="var(--accent)"/><text x="${tx}" y="${ty}" text-anchor="${al}" font-size="14" font-weight="700" fill="var(--accent)" paint-order="stroke" stroke="var(--stage)" stroke-width="4" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif">${t}</text>`;
}
$('modes').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;st.mode=b.dataset.m;buildModes();buildFields();update()});
$('units').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;st.sys=b.dataset.u;resetUnits();
  $('units').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));buildFields();curNum=0;update()});
$('qty').addEventListener('input',e=>{const v=parseInt(e.target.value);if(v>0){st.qty=Math.min(v,500);update()}});
$('waste').addEventListener('input',e=>{st.waste=+e.target.value;$('wv').textContent=st.waste+'%';update()});
$('theme').addEventListener('click',()=>{
  const r=document.documentElement,dark=r.dataset.theme==='dark';
  r.dataset.theme=dark?'light':'dark';try{localStorage.setItem('cc-theme',r.dataset.theme)}catch(e){}if(document.getElementById('model'))draw()});

const cap=s=>s[0].toUpperCase()+s.slice(1);
let CAPT=null;const cards=a=>{if(CAPT){CAPT.push(a);return}$('stats').innerHTML=a.map(s=>`<div class="stat"><b>${s[0]}</b><span><i class="sw" style="background:${s[2]||'var(--cement)'}"></i>${s[1]}</span></div>`).join('')};
const txt=(x,y,t,a,sz)=>`<text x="${x}" y="${y}" text-anchor="${a||'middle'}" font-size="${sz||14}" font-weight="700" fill="var(--ink)" paint-order="stroke" stroke="var(--stage)" stroke-width="4">${t}</text>`;
const costCalc=(r,v)=>{const u=st.sys==='ft'?r.tot*YD3:r.tot,c=u*v[3];return{u,c,d:v[4],tot:c+v[4]}};
const cube=(cx,cy,s,h)=>{const a=.87*s;return `<polygon points="${cx},${cy} ${cx-a},${cy-s/2} ${cx-a},${cy-s/2-h} ${cx},${cy-h}" fill="var(--left)" stroke="var(--edge)"/><polygon points="${cx},${cy} ${cx+a},${cy-s/2} ${cx+a},${cy-s/2-h} ${cx},${cy-h}" fill="var(--right)" stroke="var(--edge)"/><polygon points="${cx},${cy-h} ${cx-a},${cy-s/2-h} ${cx},${cy-s-h} ${cx+a},${cy-s/2-h}" fill="var(--top)" stroke="var(--edge)"/>`};
function tubeFx(cx,top,bot,R,RY,m){
  if(m.deco!=='tube')return '';
  let o=`<path d="M${cx-R} ${top} L${cx-R} ${bot} A${R} ${RY} 0 0 0 ${cx+R} ${bot} L${cx+R} ${top} Z" fill="#b48f58" stroke="var(--edge)" stroke-width="1.5"/>`;
  for(let i=1;i<8;i++){const y=top+(bot-top)*i/8;o+=`<path d="M${cx-R} ${y} A${R} ${RY} 0 0 0 ${cx+R} ${y}" fill="none" stroke="#7d6137" stroke-width="1.2" opacity=".6"/>`}
  return o}
function deco(m,Q,a,b,c,s){
  let o='';const L=(p,q,d)=>`<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="var(--edge)" stroke-width="1.2"${d?' stroke-dasharray="6 4"':' opacity=".5"'}/>`;
  if(m.deco==='tracks')[.25,.75].forEach(f=>o+=L(Q(0,b*f,c),Q(a,b*f,c),1));
  if(m.deco==='rebar')[[.22,.28],[.22,.72],[.78,.28],[.78,.72]].forEach(p=>{const q=Q(a,b*p[0],c*p[1]);o+=`<circle cx="${q[0]}" cy="${q[1]}" r="3.5" fill="var(--accent)"/>`});
  if(m.deco==='units'){
    const u=(st.sys==='ft'?.3048:1)*s,tk=d=>{const k=Math.max(1,Math.ceil(Math.floor(d/u)/18)),r=[];for(let i=k;i*u<d-1e-6;i+=k)r.push(i*u);return r};
    tk(a).forEach(x=>{o+=L(Q(x,0,c),Q(x,b,c))+L(Q(x,b,0),Q(x,b,c))});
    tk(b).forEach(y=>{o+=L(Q(0,y,c),Q(a,y,c))+L(Q(a,y,0),Q(a,y,c))});
    tk(c).forEach(z=>{o+=L(Q(0,b,z),Q(a,b,z))+L(Q(a,0,z),Q(a,b,z))});
  }
  if(m.deco==='joints'){const js=tgt.vals[3]*s;if(js>0)for(let x=js;x<a-1e-6;x+=js)o+=L(Q(x,0,c),Q(x,b,c),1)}
  if(m.deco==='cars'){const n=tgt.vals[3];for(let i=0;i<n;i++){const y0=b*(i/n)+b/n*.16,y1=b*((i+1)/n)-b/n*.16,p=[Q(a*.12,y0,c),Q(a*.88,y0,c),Q(a*.88,y1,c),Q(a*.12,y1,c)];o+=`<polygon points="${p.map(q=>q.join(',')).join(' ')}" fill="none" stroke="var(--edge)" stroke-width="2" stroke-dasharray="7 4"/>`}}
  if(m.deco==='ties'){for(let i=1;i<8;i++){const z=c*i/8;o+=L(Q(0,b,z),Q(a,b,z))+L(Q(a,0,z),Q(a,b,z))}}
  if(m.deco==='window'){const v=tgt.vals,w=Math.min(v[3]*s,a*.9),h=Math.min(v[4]*s,c*.8),x0=(a-w)/2,z0=c*.25,p=[Q(x0,b,z0),Q(x0+w,b,z0),Q(x0+w,b,z0+h),Q(x0,b,z0+h)];o+=`<polygon points="${p.map(q=>q.join(',')).join(' ')}" fill="var(--stage)" stroke="var(--edge)" stroke-width="1.5"/>`}
  return o}
const sub=(kw,o)=>{const id='p_'+kw.replace(/ /g,'-');MODES[id]={page:1,kw,slug:kw.replace(/ ?concrete calculator ?/,'').replace(/ /g,'-'),name:kw,...o};st.vals[id]=o.f.map(f=>f[1])};
const BOX=[['Length',6,1,30,'L'],['Width',4,1,30,'L'],['Thickness',.1,.05,.6,'S']];
const BAGS=[['40 lb',18.14],['50 lb',22.68],['60 lb',27.22],['80 lb',36.29],['25 kg',25],['40 kg',40]];

sub('concrete calculator for slab',{t:'box',map:[0,1,2],f:BOX,chips:[2,[2,4,5,6,8]],
 d:'Enter the length, width and thickness of your slab to get the concrete volume plus the cement, sand, stone and water to order. Tap a thickness such as 2 inch or 6 inches to see the slab change.',
 fm:'volume = length × width × thickness',
 q:[['How thick should a concrete slab be?','Patios and walkways are commonly 4 in (100 mm) thick. Driveways and garage floors are usually 5–6 in (125–150 mm). A 2 inch slab suits thin overlays only.']]});
sub('concrete calculator cubic yards',{t:'box',map:[0,1,2],f:BOX,noviz:1,
 d:'Concrete is ordered by the yard. See your pour as 3 ft × 3 ft × 3 ft cubes: each full cube is one cubic yard, and the last cube fills to show the remainder.',
 fm:'cubic yards = length (ft) × width (ft) × thickness (ft) ÷ 27',
 q:[['How many yards of concrete do I need?','Multiply length × width × thickness in feet, divide by 27 to get yards, then add 5–10% for waste. Suppliers sell in quarter-yard steps, so round up.']],
 scene:r=>{const y=r.tot*YD3,n=Math.ceil(y-1e-9),sh=Math.min(n,16),per=Math.min(sh,8),s=Math.min(44,470/(per*1.75+1)),dx=1.75*s;let o='';
  for(let i=0;i<sh;i++){const cx=280+(i%per-(per-1)/2)*dx,cy=150+Math.floor(i/per)*s*1.15+s*.5,fr=(i===n-1&&y%1>1e-9)?y%1:1;
   o+=fr<1?`<g opacity=".3">${cube(cx,cy,s,s)}</g>`+cube(cx,cy,s,s*fr):cube(cx,cy,s,s)}
  return o+txt(280,322,'1 cube = 1 cubic yard = 27 ft³'+(n>sh?' · +'+(n-sh)+' more':''))},
 out:r=>{const y=r.tot*YD3;tgt.big=y;$('volu').textContent='yd³';$('volalt').textContent=fmt(y*27,1)+' ft³ · '+fmt(r.tot,2)+' m³ including '+st.waste+'% waste';
  cards([[fmt(y,2),'cubic yards'],[fmt(Math.ceil(y*4-1e-9)/4,2),'cubic yards to order, in quarter-yard steps','var(--accent)'],[fmt(y*27,1),'cubic feet','var(--sand)'],[fmt(r.tot,2),'cubic metres','var(--water)']])}});
sub('concrete calculator bags',{t:'box',map:[0,1,2],f:[...BOX,['Bag size',36.29,0,0,'O',BAGS]],noviz:1,
 d:'Find the number of bags of concrete for your job. Choose the bag size and the calculator divides your volume by the yield of one bag, then shows every bag.',
 fm:'number of bags = volume ÷ yield per bag',
 q:[['How many bags of concrete do I need?','Divide the volume by the yield of one bag. An 80 lb bag yields about 0.6 ft³, a 60 lb bag about 0.45 ft³ and a 40 lb bag about 0.3 ft³. Round up to whole bags.']],
 scene:(r,v)=>{const b=Math.ceil(r.tot/(v[3]*.00047)),n=Math.min(b,40);let o='';
  for(let i=0;i<n;i++){const x=30+(i%10)*51,y=48+Math.floor(i/10)*68;o+=`<rect x="${x}" y="${y}" width="42" height="54" rx="6" fill="var(--cement)" stroke="var(--edge)"/><rect x="${x+5}" y="${y+16}" width="32" height="20" rx="3" fill="var(--top)"/><rect x="${x+8}" y="${y-5}" width="26" height="8" rx="3" fill="var(--cement)" stroke="var(--edge)"/>`}
  return o+(b>n?txt(280,328,'+'+fmt(b-n)+' more bags'):'')},
 out:(r,v)=>{const y=v[3]*.00047,b=Math.ceil(r.tot/y),imp=st.sys==='ft',nm=BAGS.find(o=>o[1]===v[3])[0];tgt.big=b;tgt.dec=0;
  $('volu').textContent='bags';$('volalt').textContent=nm+' bags for '+fmt(r.tot,2)+' m³ ('+fmt(r.tot*YD3,2)+' yd³) including '+st.waste+'% waste';
  cards([[fmt(b),'bags of '+nm],[fmt(y*35.3147,2),'ft³ yield per bag','var(--sand)'],[fmt(y*1000,1),'litres yield per bag','var(--water)'],[fmt(imp?b*v[3]*2.20462:b*v[3]),imp?'lb of bags in total':'kg of bags in total','var(--agg)']])}});
sub('concrete calculator volume',{t:'box',map:[0,1,2],deco:'units',f:[['Length',3,1,30,'L'],['Width',2,1,30,'L'],['Height',1,.2,6,'L']],noviz:1,
 d:'Get the volume of any rectangular pour in cubic metres, cubic yards, cubic feet and litres. The grid on the model marks every cubic metre or cubic foot.',
 fm:'volume = length × width × height',
 q:[['How do I convert concrete volume between units?','1 cubic yard = 27 cubic feet = 0.7646 cubic metres. The calculator shows every unit at once.']],
 out:r=>{cards([[fmt(r.tot,2),'cubic metres'],[fmt(r.tot*YD3,2),'cubic yards','var(--accent)'],[fmt(r.tot*35.3147,1),'cubic feet','var(--sand)'],[fmt(r.tot*1000),'litres','var(--water)']])}});
sub('concrete calculator cost',{t:'box',map:[0,1,2],f:[...BOX,[()=>st.sys==='ft'?'Price per yd³ ($)':'Price per m³ ($)',150,0,600,'P'],['Delivery fee ($)',75,0,500,'P']],noviz:1,
 d:'Estimate what your pour will cost from the volume, your supplier price and the delivery fee. The result also gives the price per square foot and per square metre.',
 fm:'cost = volume × price per unit + delivery fee',
 q:[['How much does concrete cost?','Ready-mix is priced per cubic yard or cubic metre plus delivery. Enter your local quote to see the total and the price per square foot.']],
 scene:(r,v)=>{const k=costCalc(r,v),n=Math.min(14,Math.max(1,Math.ceil(k.tot/150))),w=k.tot>0?260*k.c/k.tot:260;let o='';
  for(let i=0;i<n;i++){const y=290-i*14;o+=`<ellipse cx="150" cy="${y+8}" rx="62" ry="17" fill="var(--sand)" stroke="var(--edge)"/><rect x="88" y="${y-6}" width="124" height="14" fill="var(--sand)"/><line x1="88" y1="${y-6}" x2="88" y2="${y+8}" stroke="var(--edge)"/><line x1="212" y1="${y-6}" x2="212" y2="${y+8}" stroke="var(--edge)"/><ellipse cx="150" cy="${y-6}" rx="62" ry="17" fill="var(--sand)" stroke="var(--edge)"/>`}
  return o+`<rect x="260" y="130" width="${w}" height="40" fill="var(--cement)"/><rect x="${260+w}" y="130" width="${260-w}" height="40" fill="var(--accent)"/><rect x="260" y="130" width="260" height="40" fill="none" stroke="var(--edge)" stroke-width="1.5"/>`+txt(260,196,'Concrete $'+fmt(k.c),'start')+txt(520,218,'Delivery $'+fmt(k.d),'end')},
 out:(r,v)=>{const k=costCalc(r,v),imp=st.sys==='ft',a=v[0]*v[1]*st.qty*(imp?10.7639:1);tgt.big=k.tot;tgt.dec=0;
  $('volu').textContent='USD';$('volalt').textContent=fmt(k.u,2)+(imp?' yd³':' m³')+' of concrete including '+st.waste+'% waste';
  cards([[fmt(k.tot),'total cost'],[fmt(k.c),'concrete','var(--sand)'],[fmt(k.tot/a,2),imp?'cost per ft²':'cost per m²','var(--accent)'],[fmt(k.tot/k.u,2),imp?'cost per yd³ delivered':'cost per m³ delivered','var(--agg)']])}});
sub('concrete calculator for footings',{t:'box',map:[0,1,2],deco:'rebar',f:[['Length',5,1,20,'L'],['Width',.4,.15,1,'S'],['Depth',.3,.15,1.2,'S']],
 d:'Size a strip footing and see the concrete volume. The blue dots on the end face show where the reinforcing bars sit. Use it for footers as well as footings: the volume is the same.',
 fm:'volume = length × width × depth',
 q:[['How wide should a footing be?','A common rule is a footing twice as wide as the wall it carries and as deep as the wall is thick. Check your local code.']]});
sub('concrete calculator driveway',{t:'box',map:[0,1,2],deco:'tracks',f:[['Length',10,2,40,'L'],['Width',3.5,2,10,'L'],['Thickness',.125,.05,.4,'S']],
 d:'Enter the length, width and thickness of your driveway. The dashed lines show the wheel tracks while the model grows with your numbers.',
 fm:'volume = length × width × thickness',
 q:[['How thick should a concrete driveway be?','4 in (100 mm) is the minimum for cars; 5–6 in (125–150 mm) is better if trucks or heavy vehicles use it.']]});
sub('concrete calculator sonotube',{t:'col',deco:'tube',chips:[0,[8,10,12,14,16,18,24]],f:[['Diameter',.3048,.15,1.5,'S'],['Height',1.2,.3,6,'L']],
 d:'Pick a sonotube diameter, such as a 12 inch or 18 inch tube, and its height to see how much concrete fills the form.',
 fm:'volume = π × (diameter ÷ 2)² × height',
 q:[['How much concrete fills a 12 inch sonotube?','A 12 in tube holds about 0.785 ft³ per foot of height, so a 4 ft tube needs about 3.1 ft³. An 18 in tube holds about 1.77 ft³ per foot.']]});
sub('concrete calculator for post holes',{t:'post',noviz:0,f:[['Hole diameter',.25,.1,.6,'S'],['Hole depth',.9,.3,2,'L'],['Post size',.09,.04,.3,'S']],
 vol:v=>Math.max(0,Math.PI*(v[0]/2)**2-v[2]**2)*v[1],
 d:'Enter the hole size, depth and the size of your fence post to find the concrete that fills around it. Set the quantity for the number of posts.',
 fm:'volume = (π × (hole diameter ÷ 2)² − post size²) × depth',
 q:[['How many bags of concrete for a fence post?','A 10 in wide, 36 in deep hole around a 4×4 post takes roughly 1.4 cubic feet, about four 50 lb bags. Use the quantity field for the number of posts.']],
 scene:(r,v)=>{const dia=v[0],dep=v[1],k=Math.min(190/dep,210/dia),hw=dia*k,hd=dep*k,x=280-hw/2,gy=90,pw=Math.max(v[2]*k,8);
  return `<rect x="100" y="${gy}" width="360" height="240" fill="#8a6e4b" opacity=".6"/><rect x="${x}" y="${gy}" width="${hw}" height="${hd}" fill="var(--top)" stroke="var(--edge)" stroke-width="1.5"/><rect x="${280-pw/2}" y="30" width="${pw}" height="${gy-30+hd-6}" fill="#c9a367" stroke="var(--edge)" stroke-width="1.5"/><line x1="100" y1="${gy}" x2="460" y2="${gy}" stroke="var(--edge)" stroke-width="2"/>`+dim(x-14,gy,x-14,gy+hd,lab(1),'end',0)+dim(x,gy+hd+14,x+hw,gy+hd+14,'Ø '+lab(0),'middle',20)},
 out:(r)=>{const b=x=>Math.ceil(x/(22.68*.00047)),q=st.qty;
  cards([[fmt(b(r.tot/q)),'50 lb bags per hole'],[fmt(b(r.tot)),'50 lb bags in total','var(--accent)'],[fmt(r.tot/q*1000,1),'litres per hole','var(--water)'],[fmt(r.tot,3),'cubic metres in total','var(--sand)']])}});
sub('concrete calculator weight',{t:'box',map:[0,1,2],f:[...BOX,['Concrete type',2400,0,0,'O',[['Normal weight · 2,400 kg/m³',2400],['Lightweight · 1,800 kg/m³',1800],['Heavy · 3,500 kg/m³',3500]]]],noviz:1,
 d:'Find how much your concrete weighs in kg, tonnes, pounds and tons. Pick the concrete type and the gauge shows the load.',
 fm:'weight = volume × density',
 q:[['How much does concrete weigh?','Normal concrete weighs about 2,400 kg per cubic metre, or 150 lb per cubic foot. One cubic yard weighs roughly 4,000 lb, or 2 tons.']],
 scene:(r,v)=>{const t=r.tot*v[3]/1000,mx=[1,2,5,10,20,50,100,200,500].find(x=>x>=t*1.15)||1000,f=Math.min(1,t/mx),c=Math.cos(Math.PI*f),s=Math.sin(Math.PI*f);
  return `<path d="M110 260 A170 170 0 0 1 450 260" fill="none" stroke="var(--line)" stroke-width="22" stroke-linecap="round"/><path d="M110 260 A170 170 0 0 1 ${280-170*c} ${260-170*s}" fill="none" stroke="var(--accent)" stroke-width="22" stroke-linecap="round"/><line x1="280" y1="260" x2="${280-135*c}" y2="${260-135*s}" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/><circle cx="280" cy="260" r="10" fill="var(--ink)"/>`+txt(110,296,'0')+txt(450,296,fmt(mx)+' t')+txt(280,318,fmt(t,2)+' tonnes · '+fmt(t*2204.62)+' lb')},
 out:(r,v)=>{const kg=r.tot*v[3],imp=st.sys==='ft';tgt.big=imp?kg*2.20462/2000:kg/1000;$('volu').textContent=imp?'tons':'tonnes';$('volalt').textContent=fmt(kg)+' kg · '+fmt(kg*2.20462)+' lb including '+st.waste+'% waste';
  cards([[fmt(kg),'kilograms'],[fmt(kg/1000,2),'tonnes','var(--accent)'],[fmt(kg*2.20462),'pounds','var(--sand)'],[fmt(kg*2.20462/2000,2),'US tons','var(--agg)']])}});

const vv=x=>st.sys==='ft'?fmt(x*YD3,2)+' yd³':fmt(x,2)+' m³',A2=()=>st.sys==='ft'?[' ft²',10.7639]:[' m²',1];
const wf=r=>(1+st.waste/100)*st.qty;
const aggT=(r,v)=>{const dry=r.tot*1.54;return{gr:dry*r.g.a/r.sum*v[3]/1000,sd:dry*r.g.s/r.sum*1600*(1+v[4]/100)/1000}};
const NV=1;
sub('concrete calculator for walls',{t:'box',map:[0,2,1],deco:'window',noviz:NV,f:[['Length',8,1,40,'L'],['Height',2.4,.5,6,'L'],['Thickness',.2,.1,.6,'S'],['Opening width',1.2,0,4,'L'],['Opening height',1.2,0,3,'L']],
 vol:v=>Math.max(0,v[0]*v[1]-v[3]*v[4])*v[2],
 d:'Enter the wall length, height and thickness, then the size of a door or window opening. The opening is cut out of the model and deducted from the concrete.',
 fm:'volume = (length × height − opening width × opening height) × thickness',
 q:[['Do I subtract door and window openings?','Yes. Deduct the opening area times the wall thickness. A 3 ft × 7 ft door in a 6 in wall saves about 10.5 ft³ of concrete.']],
 out:(r,v)=>{const[a,k]=A2();cards([[vv(r.tot),'concrete'],[fmt((v[0]*v[1]-v[3]*v[4])*k,1)+a,'net wall face','var(--accent)'],[fmt(v[3]*v[4]*k,1)+a,'opening deducted','var(--sand)'],[fmt(Math.ceil(r.cem/(st.sys==='ft'?42.64:50))),'cement bags']])}});
sub('concrete calculator stairs',{t:'stairs',noviz:NV,f:[['Run (tread)',.3,.2,.5,'S'],['Rise',.17,.1,.25,'S'],['Width',1.2,.5,4,'L'],['Platform depth',1,.3,3,'L'],['Risers',5,2,30,'N']],
 d:'Enter the tread run, riser height, stair width, platform depth and number of risers. The model builds the staircase step by step as solid concrete, so it also works as a concrete steps calculator for a short flight.',
 fm:'volume = width × (run × rise × risers × (risers − 1) ÷ 2 + platform depth × rise × risers)',
 q:[['What is a comfortable stair rise and run?','Most codes allow a rise of 4–7¾ in and a run of at least 10 in. Rise plus run of about 17–18 in feels natural.']],
 out:(r,v)=>{cards([[v[4],'risers'],[lb(v[4]*v[1],1),'total rise','var(--accent)'],[lb(v[3]+(v[4]-1)*v[0],3),'total run','var(--sand)'],[vv(r.tot),'concrete','var(--cement)']])}});
sub('concrete calculator block fill',{t:'none',noviz:NV,f:[['Wall length',8,1,40,'L'],['Wall height',2.4,.4,6,'L'],['Block width',.2032,0,0,'O',[['6 in',.1524],['8 in',.2032],['10 in',.254],['12 in',.3048]]],['Cores filled',1,0,0,'O',[['Every core',1],['Every other core',.5],['Every third core',.33]]]],
 vol:v=>v[0]*v[1]*v[2]*({.1524:.45,.2032:.53,.254:.58,.3048:.62}[v[2]]||.5)*v[3],
 d:'Find how much concrete fill goes into hollow blocks. Choose the block width and how many cores are grouted; filled cores show in blue on the wall.',
 fm:'fill volume = wall length × wall height × block width × hollow share × share of cores filled',
 q:[['How much concrete fills a block wall?','A fully grouted 8 in block wall takes roughly 0.5 ft³ of fill per square foot of wall. Hollow share is an estimate; check your block supplier.']],
 scene:(r,v)=>{const cols=Math.min(Math.ceil(v[0]/.4064),20),rows=Math.min(Math.ceil(v[1]/.2032),12),w=Math.min(48,500/(cols+.5)),h=w/2,x0=280-(cols+.5)*w/2,y0=165-rows*h/2,sp=Math.round(1/v[3]);let o='',k=0;
  for(let i=0;i<rows;i++)for(let c=0;c<cols;c++){const x=x0+c*w+(i%2?w/2:0),y=y0+(rows-1-i)*h;o+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="var(--cement)" stroke="var(--edge)"/>`;
   for(let j=0;j<2;j++)o+=`<rect x="${x+w*(.14+.4*j)}" y="${y+h*.2}" width="${w*.32}" height="${h*.6}" fill="${k++%sp===0?'var(--accent)':'var(--stage)'}"/>`}
  return o+txt(280,325,'Filled cores in blue · '+cols+' × '+rows+' blocks shown')},
 out:(r,v)=>{const bl=Math.ceil(v[0]/.4064)*Math.ceil(v[1]/.2032);cards([[fmt(bl),'blocks in the wall'],[fmt(bl*2*v[3]),'cores to fill','var(--accent)'],[vv(r.tot),'of fill'],[fmt(r.tot*1000),'litres of fill','var(--water)']])}});
sub('concrete calculator cylinder',{t:'none',noviz:NV,f:[['Radius',.15,.05,.75,'S'],['Height',.6,.1,3,'L']],
 vol:v=>Math.PI*v[0]**2*v[1],
 d:'Enter the radius and height of a cylinder to get its concrete volume. The unrolled side beside it gives the formwork area you need to wrap it.',
 fm:'volume = π × radius² × height',
 q:[['How do I find the volume of a cylinder?','Multiply π by the radius squared, then by the height. A cylinder 6 in in radius and 2 ft tall holds about 1.57 ft³.']],
 scene:(r,v)=>{const R=v[0],h=v[1],k=Math.min(250/(2*Math.PI*R),200/h),rx=R*k,ry=rx*.45,H=h*k,cx=100,ty=290-ry-H,by=290-ry;
  return `<path d="M${cx-rx} ${ty} L${cx-rx} ${by} A${rx} ${ry} 0 0 0 ${cx+rx} ${by} L${cx+rx} ${ty} Z" fill="var(--left)" stroke="var(--edge)" stroke-width="1.5"/><ellipse cx="${cx}" cy="${ty}" rx="${rx}" ry="${ry}" fill="var(--top)" stroke="var(--edge)" stroke-width="1.5"/><line x1="${cx}" y1="${ty}" x2="${cx+rx}" y2="${ty}" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 3"/><rect x="210" y="${290-H}" width="${2*Math.PI*R*k}" height="${H}" fill="var(--left)" stroke="var(--edge)" stroke-width="1.5"/>`+txt(cx,ty-ry-8,'r = '+lab(0))+txt(210+Math.PI*R*k,290-H/2+5,'unrolled side')+txt(210+Math.PI*R*k,312,'2πr = '+lb(2*Math.PI*R,0))+txt(204,290-H/2,lab(1),'end')},
 out:(r,v)=>{const[a,k]=A2(),R=v[0],h=v[1],q=st.qty;cards([[vv(r.tot),'concrete'],[fmt(2*Math.PI*R*h*k*q,2)+a,'side area for formwork','var(--accent)'],[fmt(2*Math.PI*R*R*k*q,2)+a,'top and bottom area','var(--sand)'],[lb(2*Math.PI*R,0),'circumference','var(--agg)']])}});
sub('concrete calculator mix',{t:'none',noviz:0,f:[[()=>st.sys==='ft'?'Volume (yd³)':'Volume (m³)',1,.1,60,'P']],
 vol:v=>st.sys==='ft'?v[0]/YD3:v[0],
 d:'Enter the volume of concrete you need and choose illustrative nominal mix proportions. The results show how much cement, sand and stone go in, with the water on top. These ratios do not guarantee a particular concrete strength or grade.',
 fm:'dry volume = wet volume × 1.54, split by the mix ratio',
 q:[['What is the 1:2:4 concrete mix?','It is one part cement, two parts sand and four parts stone by volume. It is an illustrative nominal proportion for estimation, not a guarantee of a particular concrete strength or grade.']],
 scene:r=>{const g=r.g,S=r.sum,H=250,ha=H*g.a/S,hs=H*g.s/S,hc=H*g.c/S;
  return `<rect x="200" y="${40+H-ha}" width="160" height="${ha}" fill="var(--agg)"/><rect x="200" y="${40+H-ha-hs}" width="160" height="${hs}" fill="var(--sand)"/><rect x="200" y="40" width="160" height="${hc}" fill="var(--cement)"/><rect x="200" y="40" width="160" height="${H}" rx="10" fill="none" stroke="var(--edge)" stroke-width="2.5"/>`+txt(375,40+hc/2+5,'Cement '+fmt(r.cem)+' kg','start')+txt(375,40+hc+hs/2+5,'Sand '+fmt(r.sand)+' kg','start')+txt(375,40+H-ha/2+5,'Stone '+fmt(r.agg)+' kg','start')+txt(280,26,'+ '+fmt(r.wat)+' L water ('+g.wc+' water-cement ratio)')}});
sub('concrete calculator aggregate',{t:'box',map:[0,1,2],noviz:NV,f:[...BOX,['Aggregate size',1550,0,0,'O',[['10 mm · 1,600 kg/m³',1600],['20 mm · 1,550 kg/m³',1550],['40 mm · 1,500 kg/m³',1500]]],['Sand moisture (%)',5,0,25,'P']],
 d:'Order stone and sand by weight. Pick the aggregate size and the moisture in your sand to get tonnes of each, and the tipper loads to deliver them.',
 fm:'aggregate weight = dry volume × aggregate share × bulk density',
 q:[['How much aggregate do I need for concrete?','About 1.54 m³ of dry material per m³ of wet concrete. In a 1:2:4 mix, four parts of every seven are stone.']],
 scene:(r,v)=>{const q=aggT(r,v),m=Math.max(q.gr,q.sd)||1,hs=40+140*Math.sqrt(q.gr/m),ha=40+140*Math.sqrt(q.sd/m),n=Math.min(8,Math.ceil((q.gr+q.sd)/8)),pile=(x,h,c)=>`<path d="M${x-95} 250 Q${x-30} 250 ${x} ${250-h} Q${x+30} 250 ${x+95} 250 Z" fill="${c}" stroke="var(--edge)" stroke-width="1.5"/>`;let o=pile(170,hs,'var(--agg)')+pile(390,ha,'var(--sand)');
  for(let i=0;i<n;i++)o+=`<rect x="${280-n*25+i*50}" y="268" width="40" height="18" rx="3" fill="var(--accent)"/>`;
  return o+txt(170,242-hs,'Stone '+fmt(q.gr,1)+' t')+txt(390,242-hs*0+ -ha+0,'Sand '+fmt(q.sd,1)+' t')+txt(280,316,Math.ceil((q.gr+q.sd)/8)+' tipper loads of 8 t')},
 out:(r,v)=>{const q=aggT(r,v),imp=st.sys==='ft',f=imp?1.10231:1,u=imp?'short tons':'tonnes',t=q.gr+q.sd;tgt.big=t*f;$('volu').textContent=imp?'tons':'tonnes';$('volalt').textContent='stone and damp sand in total';
  cards([[fmt(q.gr*f,2),'stone, '+u,'var(--agg)'],[fmt(q.sd*f,2),'damp sand, '+u,'var(--sand)'],[fmt(t*f,2),'total, '+u,'var(--accent)'],[Math.ceil(t/8),'tipper loads of 8 tonnes']])}});
sub('concrete calculator patio',{t:'none',noviz:NV,f:[['Length',5,2,15,'L'],['Width',4,2,12,'L'],['Thickness',.1,.05,.3,'S'],['Joint spacing',2,1,4,'L'],['Gravel base',.1,.05,.3,'S']],
 vol:v=>v[0]*v[1]*v[2],
 d:'Plan your patio from above. Enter the size, slab thickness, control joint spacing and gravel base depth to get the concrete, the joint layout and the base material.',
 fm:'concrete = length × width × thickness; gravel base = length × width × base depth',
 q:[['How far apart should patio control joints be?','Space joints at about 24–36 times the slab thickness, so roughly 8–12 ft for a 4 in patio. Keep panels close to square.']],
 scene:(r,v)=>{const[L,W,T,js,B]=v,k=Math.min(440/L,215/W),w=L*k,h=W*k,x0=280-w/2,y0=20,sh=Math.max(8,28*T/(T+B)),gh=Math.max(8,28*B/(T+B));let o=`<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="var(--top)" stroke="var(--edge)" stroke-width="2"/>`;
  for(let x=js;x<L-1e-6;x+=js)o+=`<line x1="${x0+x*k}" y1="${y0}" x2="${x0+x*k}" y2="${y0+h}" stroke="var(--edge)" stroke-dasharray="6 4"/>`;
  for(let y=js;y<W-1e-6;y+=js)o+=`<line x1="${x0}" y1="${y0+y*k}" x2="${x0+w}" y2="${y0+y*k}" stroke="var(--edge)" stroke-dasharray="6 4"/>`;
  return o+`<rect x="200" y="270" width="100" height="${sh}" fill="var(--top)" stroke="var(--edge)"/><rect x="200" y="${270+sh}" width="100" height="${gh}" fill="var(--agg)" stroke="var(--edge)"/>`+txt(310,270+sh/2+5,'Slab '+lb(T,2),'start')+txt(310,270+sh+gh/2+5,'Gravel base '+lb(B,4),'start')+txt(x0+w/2,y0+h+18,lab(0)+' × '+lab(1))},
 out:(r,v)=>{const px=Math.ceil(v[0]/v[3]),py=Math.ceil(v[1]/v[3]),imp=st.sys==='ft',j=(px-1)*v[1]+(py-1)*v[0];cards([[vv(r.tot),'concrete'],[px*py,'slab panels','var(--accent)'],[fmt(j*(imp?3.28084:1),1)+(imp?' ft':' m'),'control joint length','var(--sand)'],[vv(v[0]*v[1]*v[4]*wf(r)),'gravel base','var(--agg)']])}});
sub('concrete calculator retaining wall',{t:'retain',noviz:NV,f:[['Length',8,1,40,'L'],['Wall height',1.2,.3,4,'L'],['Stem thickness',.25,.15,.6,'S'],['Base width',.9,.4,2.5,'S'],['Base thickness',.25,.15,.6,'S']],
 vol:v=>v[0]*(v[2]*v[1]+v[3]*v[4]),
 d:'A retaining wall is an upright stem on a wide base. Enter both parts and see the stem and the base add up in one model.',
 fm:'volume = length × (stem thickness × wall height + base width × base thickness)',
 q:[['How wide should the base of a retaining wall be?','A common starting point is a base 50–70% as wide as the wall is tall. Walls over 4 ft need an engineer.']],
 out:(r,v)=>{const f=wf(r);cards([[vv(v[0]*v[2]*v[1]*f),'stem'],[vv(v[0]*v[3]*v[4]*f),'base','var(--accent)'],[vv(r.tot),'total concrete','var(--cement)'],[fmt(r.tot*2.4,2)+' t','weight of concrete','var(--agg)']])}});
sub('concrete calculator trench',{t:'trench',noviz:NV,f:[['Length',10,1,100,'L'],['Bottom width',.3,.1,1.5,'S'],['Top width',.5,.1,2,'S'],['Depth',.6,.2,3,'L']],
 vol:v=>v[0]*(v[1]+Math.max(v[1],v[2]))/2*v[3],
 d:'Trenches rarely have straight sides. Enter the bottom width, top width and depth to fill a sloped trench exactly.',
 fm:'volume = length × (bottom width + top width) ÷ 2 × depth',
 q:[['How do I calculate concrete for a trench?','Average the bottom and top widths, then multiply by depth and length. For straight sides, enter the same width for both.']],
 out:(r,v)=>{const[a,k]=A2(),w=Math.max(v[1],v[2]);cards([[vv(r.tot),'concrete'],[fmt((v[1]+w)/2*v[3]*k*k*(st.sys==='ft'?1:1),2)+a,'cross-section area','var(--accent)'],[fmt(v[0]*w*k,1)+a,'top surface area','var(--sand)'],[fmt(Math.ceil(r.cem/(st.sys==='ft'?42.64:50))),'cement bags']])}});
sub('concrete calculator round column',{t:'none',noviz:NV,f:[['Diameter',.4,.2,1.2,'S'],['Height',3,1,8,'L'],['Vertical bars',6,4,16,'N'],['Bar size',.016,0,0,'O',[['12 mm',.012],['16 mm',.016],['20 mm',.02],['25 mm',.025]]]],
 vol:v=>(Math.PI*(v[0]/2)**2-v[2]*Math.PI*(v[3]/2)**2)*v[1],
 d:'Enter the column diameter and height, then the number and size of vertical bars. The plan and the elevation show the steel cage inside the concrete.',
 fm:'volume = (π × (diameter ÷ 2)² − bars × bar area) × height',
 q:[['How many bars does a round column need?','Codes usually require at least six vertical bars in a round column, with steel between 1% and 8% of the section area.']],
 scene:(r,v)=>{const D=v[0],n=v[2],cx=150,cy=165,Rr=105,rb=Math.max(4,Rr*v[3]/D),bs=[...Array(n).keys()].map(i=>[Math.cos(2*Math.PI*i/n),Math.sin(2*Math.PI*i/n)]);
  let o=`<circle cx="${cx}" cy="${cy}" r="${Rr}" fill="var(--top)" stroke="var(--edge)" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${Rr*.82}" fill="none" stroke="var(--edge)" stroke-dasharray="6 4"/>`;
  bs.forEach(b=>o+=`<circle cx="${cx+b[0]*Rr*.8}" cy="${cy+b[1]*Rr*.8}" r="${rb}" fill="var(--accent)"/>`);
  const ew=90,eh=Math.min(240,Math.max(100,ew*v[1]/D)),x0=370,y0=300-eh;
  o+=`<rect x="${x0}" y="${y0}" width="${ew}" height="${eh}" fill="var(--left)" stroke="var(--edge)" stroke-width="2"/>`;
  bs.forEach(b=>{const x=x0+ew/2+b[0]*ew*.4;o+=`<line x1="${x}" y1="${y0+4}" x2="${x}" y2="${y0+eh-4}" stroke="var(--accent)" stroke-width="2"/>`});
  for(let y=y0+14;y<y0+eh;y+=22)o+=`<line x1="${x0+4}" y1="${y}" x2="${x0+ew-4}" y2="${y}" stroke="var(--edge)"/>`;
  return o+txt(cx,300,'Ø '+lab(0)+' · '+n+' bars')+txt(x0+ew+8,y0+eh/2,lab(1),'start')},
 out:(r,v)=>{const imp=st.sys==='ft',kg=v[2]*(v[1]+.6)*Math.PI*(v[3]/2)**2*7850*st.qty;cards([[vv(r.tot),'concrete'],[fmt(imp?kg*2.20462:kg),imp?'lb of vertical steel':'kg of vertical steel','var(--accent)'],[fmt(v[2]*(v[1]+.6)*st.qty*(imp?3.28084:1),1)+(imp?' ft':' m'),'bar length including laps','var(--sand)'],[fmt(Math.ceil(r.cem/(imp?42.64:50))),'cement bags']])}});

sub('concrete calculator sidewalk',{t:'box',map:[0,1,2],deco:'joints',noviz:NV,f:[['Length',10,1,60,'L'],['Width',1.2,.6,3,'L'],['Thickness',.1,.05,.2,'S'],['Joint spacing',1.5,.6,3,'L']],
 vol:v=>v[0]*v[1]*v[2],
 d:'Enter the length, width and thickness of your sidewalk and how far apart you cut the control joints. The dashed lines on the model show each joint.',
 fm:'volume = length × width × thickness; joints = length ÷ joint spacing',
 q:[['How wide and thick should a concrete sidewalk be?','Residential sidewalks are usually 3–4 ft (0.9–1.2 m) wide and 4 in (100 mm) thick. Cut control joints about as far apart as the sidewalk is wide.']],
 out:(r,v)=>{const[a,k]=A2();cards([[vv(r.tot),'concrete'],[Math.floor(v[0]/v[3]),'control joints','var(--accent)'],[fmt(v[0]*v[1]*k*st.qty,1)+a,'sidewalk area','var(--sand)'],[fmt(Math.ceil(r.cem/(st.sys==='ft'?42.64:50))),'cement bags']])}});
sub('concrete calculator ramp',{t:'ramp',noviz:NV,f:[['Ramp length',3.6,.5,12,'L'],['Rise',.3,.05,1,'S'],['Width',1.2,.6,3,'L']],
 vol:v=>v[0]*v[1]*v[2]/2,
 d:'Enter the ramp length, rise and width. The wedge shows the solid concrete, and the slope tells you whether it meets the usual 1:12 accessibility limit.',
 fm:'volume = ½ × length × rise × width; slope = rise ÷ length',
 q:[['What slope can a concrete ramp have?','Accessible ramps are limited to 1:12 (8.3%): 1 in of rise for every 12 in of length. Steeper ramps suit short vehicle runs only.']],
 out:(r,v)=>{const sl=v[1]/v[0],ok=sl<=1/12+1e-9;cards([[vv(r.tot),'concrete'],[fmt(sl*100,1)+'%','slope','var(--accent)'],['1 : '+fmt(1/sl,1),'rise to length','var(--sand)'],[ok?'Within 1:12':'Steeper','than the 1:12 limit',ok?'var(--water)':'var(--agg)']])}});
sub('concrete calculator curb and gutter',{t:'curb',noviz:NV,f:[['Curb depth',.15,.05,.4,'S'],['Gutter width',.5,.2,1.5,'S'],['Curb height',.15,.05,.6,'S'],['Flag thickness',.12,.05,.4,'S'],['Length',10,1,100,'L']],
 d:'Enter the curb depth and height, the gutter width and flag thickness, and the length. The model shows the L-shaped section running along the road edge.',
 fm:'volume = (curb depth × curb height + gutter width × flag thickness) × length',
 q:[['How much concrete is in a curb and gutter?','A 6 in curb on a 24 in gutter with a 6 in flag takes about 1.25 ft³ per foot of length, so one cubic yard builds roughly 21 ft.']],
 out:(r,v)=>{const imp=st.sys==='ft',ar=v[0]*v[2]+v[1]*v[3],k=imp?10.7639:1;cards([[vv(r.tot),'concrete'],[fmt(ar*k,3)+(imp?' ft²':' m²'),'cross-section area','var(--accent)'],[fmt(imp?27/(ar*k):1/ar,1)+(imp?' ft':' m'),imp?'of curb per cubic yard':'of curb per cubic metre','var(--sand)'],[fmt(Math.ceil(r.cem/(imp?42.64:50))),'cement bags']])}});
sub('concrete calculator for garage',{t:'box',map:[0,1,2],deco:'cars',noviz:NV,f:[['Length',6,3,12,'L'],['Width',6,3,12,'L'],['Thickness',.125,.1,.3,'S'],['Cars',2,1,4,'N']],
 vol:v=>v[0]*v[1]*v[2],
 d:'Enter the garage length, width, floor thickness and the number of cars. Dashed outlines show a parking bay for each car on the slab.',
 fm:'volume = length × width × thickness',
 q:[['How thick should a garage floor be?','Garage floors are usually 4–6 in (100–150 mm) thick; use 5–6 in for trucks and SUVs. Slope the slab about 1/8 in per foot toward the door.']],
 out:(r,v)=>{const[a,k]=A2();cards([[vv(r.tot),'concrete'],[fmt(v[0]*v[1]*k*st.qty,1)+a,'floor area','var(--accent)'],[fmt(v[0]*v[1]*k/v[3],1)+a,'floor area per car','var(--sand)'],[fmt(Math.ceil(r.cem/(st.sys==='ft'?42.64:50))),'cement bags']])}});
sub('concrete calculator piers',{t:'none',noviz:NV,f:[['Shaft diameter',.4,.2,1,'S'],['Pier depth',2,.6,6,'L'],['Bell diameter',.8,.3,2,'S'],['Bell height',.3,.1,.8,'S']],
 vol:v=>{const bh=Math.min(v[3],v[1]);return Math.PI*(v[0]/2)**2*(v[1]-bh)+Math.PI*(Math.max(v[2],v[0])/2)**2*bh},
 d:'A pier is a deep shaft with a wider bell at the bottom that spreads the load. Enter both diameters, the depth and the bell height to find the concrete for each pier.',
 fm:'volume = π × (shaft ÷ 2)² × (depth − bell height) + π × (bell ÷ 2)² × bell height',
 q:[['Why do piers have a bell at the bottom?','The wider base spreads the load over more soil, so the pier bears on a larger area than the shaft alone.']],
 scene:(r,v)=>{const ds=v[0],D=v[1],db=Math.max(v[2],ds),bh=Math.min(v[3],D),k=Math.min(190/D,230/db),gy=60,x=280,by=gy+D*k;
  return `<rect x="100" y="${gy}" width="360" height="260" fill="#8a6e4b" opacity=".6"/><rect x="${x-ds*k/2}" y="${gy}" width="${ds*k}" height="${(D-bh)*k}" fill="var(--top)" stroke="var(--edge)" stroke-width="1.5"/><rect x="${x-db*k/2}" y="${gy+(D-bh)*k}" width="${db*k}" height="${bh*k}" fill="var(--top)" stroke="var(--edge)" stroke-width="1.5"/><line x1="100" y1="${gy}" x2="460" y2="${gy}" stroke="var(--edge)" stroke-width="2"/><line x1="${x}" y1="12" x2="${x}" y2="${gy-12}" stroke="var(--accent)" stroke-width="3"/><polygon points="${x-8},${gy-14} ${x+8},${gy-14} ${x},${gy-2}" fill="var(--accent)"/>`+dim(x+db*k/2+16,gy,x+db*k/2+16,by,lab(1),'start',0,true)+dim(x-db*k/2,by+14,x+db*k/2,by+14,'Bell Ø '+lab(2),'middle',20)},
 out:(r,v)=>{const[a,k]=A2();cards([[vv(r.tot),'concrete'],[fmt(r.tot/st.qty*1000),'litres per pier','var(--water)'],[fmt(Math.PI*(Math.max(v[2],v[0])/2)**2*k,2)+a,'bearing area of the bell','var(--accent)'],[fmt(Math.ceil(r.cem/(st.sys==='ft'?42.64:50))),'cement bags']])}});
sub('concrete calculator deck footings',{t:'none',noviz:NV,f:[['Deck length',4.8,2,12,'L'],['Deck width',3.6,2,10,'L'],['Post spacing',1.8,1,3,'L'],['Footing diameter',.3,.2,.6,'S'],['Footing depth',.9,.3,1.8,'L']],
 vol:v=>Math.PI*(v[3]/2)**2*v[4]*(Math.ceil(v[0]/v[2])+1)*(Math.ceil(v[1]/v[2])+1),
 d:'Enter your deck size and the post spacing to find how many footings you need, then the footing size to get the total concrete. The plan shows every footing.',
 fm:'footings = (⌈length ÷ spacing⌉ + 1) × (⌈width ÷ spacing⌉ + 1); volume = footings × π × (diameter ÷ 2)² × depth',
 q:[['How deep should deck footings be?','Below the local frost line, often 36–48 in (0.9–1.2 m) in cold climates and 12 in or more in warm ones. Check your local code.']],
 scene:(r,v)=>{const[L,W,ps,d]=v,nx=Math.ceil(L/ps)+1,ny=Math.ceil(W/ps)+1,k=Math.min(440/L,200/W),w=L*k,h=W*k,x0=280-w/2,y0=30,rr=Math.max(5,Math.min(14,d*k/2));
  let o=`<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="var(--top)" stroke="var(--edge)" stroke-width="2"/>`;
  for(let j=0;j<ny;j++)o+=`<line x1="${x0}" y1="${y0+j*h/(ny-1)}" x2="${x0+w}" y2="${y0+j*h/(ny-1)}" stroke="var(--edge)" stroke-width="3" opacity=".5"/>`;
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)o+=`<circle cx="${x0+i*w/(nx-1)}" cy="${y0+j*h/(ny-1)}" r="${rr}" fill="var(--accent)" stroke="var(--edge)" stroke-width="1.5"/>`;
  return o+txt(280,y0+h+28,nx*ny+' footings · Ø '+lab(3)+' × '+lab(4)+' deep')},
 out:(r,v)=>{const n=(Math.ceil(v[0]/v[2])+1)*(Math.ceil(v[1]/v[2])+1);cards([[n,'footings'],[vv(r.tot),'concrete in total','var(--cement)'],[fmt(r.tot/(n*st.qty)*1000),'litres per footing','var(--water)'],[fmt(Math.ceil(r.tot/(36.29*.00047))),'80 lb premix bags','var(--sand)']])}});

const EXT={
'for slab':{i:'A slab is the simplest pour, but thickness drives the quantity: every extra inch on a 20 ft × 20 ft slab adds about 1.2 yd³. Use the thickness buttons to compare a 4 in patio slab with a 6 in slab for heavier loads, then add 5–10% for an uneven subgrade. Compact a gravel base before pouring, and reinforce with mesh or rebar where the slab carries loads.',f:[['How much concrete do I need for a 10 × 10 slab?','A 10 ft × 10 ft slab 4 in thick needs 33.3 ft³, about 1.23 yd³. Add 5–10% for waste and order about 1.3 yd³.'],['Do I need rebar or mesh in a slab?','Light-duty slabs often use welded wire mesh or fibres. Driveways and garage floors usually use rebar on a grid, commonly 12–18 in apart. Follow local code for structural slabs.'],['How long before I can walk on a new slab?','Light foot traffic after 24–48 hours, vehicles after about 7 days and full strength after 28 days. Keep the surface damp while it cures.']]},
'cubic yards':{i:'Ready-mix suppliers quote and deliver concrete in cubic yards, and most set a minimum load. Orders are usually rounded up in quarter-yard steps, so the calculator shows both the exact figure and the quantity to order. Small pours under about 1 yd³ are often easier with bagged mix, while larger ones are usually better ordered by the truck.',f:[['How many cubic feet are in a cubic yard?','27 cubic feet (3 ft × 3 ft × 3 ft), which is about 0.765 m³.'],['How do I convert square feet and inches to cubic yards?','Multiply the area in square feet by the thickness in feet (inches ÷ 12), then divide by 27. A 100 ft² patio 4 in thick is 33.3 ft³, or 1.23 yd³.'],['How many yards does a truck carry?','A standard mixer truck carries up to about 10 yd³. Many suppliers add a short-load fee below a minimum quantity, so check yours before ordering.']]},
'bags':{i:'Bag counts depend on the bag size, not just the volume, so the same slab needs far more 40 lb bags than 80 lb ones. Premix bags yield roughly 0.0075 ft³ per pound, which is why an 80 lb bag fills about 0.6 ft³. Bags work well up to about 1 yd³. Beyond 40 or 50 bags, ready-mix saves time and gives a more even mix.',f:[['How many 80 lb bags make a cubic yard?','About 45 bags (27 ft³ ÷ 0.6 ft³). With 60 lb bags it is about 60 bags, and with 40 lb bags about 90.'],['How many bags for a 10 × 10 slab, 4 in thick?','About 56 bags of 80 lb mix (33.3 ft³ ÷ 0.6). Add a few extra, or use the waste field.'],['Can I mix different bag sizes?','Yes. Work out the volume each bag yields and add them up, but use one brand and type so strength and setting time stay consistent.']]},
'volume':{i:'Volume is the base of every concrete estimate, because all other quantities come from it. Rectangular pours multiply three dimensions, round pours use π × radius² × height, and sloped shapes use an average cross-section. The grid on the model marks one unit cube, so you can see how many cubes fill the pour in the unit you choose.',f:[['How do I calculate concrete volume?','Multiply length × width × depth in the same unit, then add 5–10% for waste. Convert at the end: 1 m³ = 1.308 yd³ = 35.3 ft³.'],['Why include waste in the volume?','Spillage, an uneven subgrade and forms that bow slightly all use extra concrete. Running short mid-pour can leave a weak cold joint.'],['Which units should I use?','Use one unit for all three dimensions. Mixing feet and inches is the most common cause of errors, so each field here has its own unit and the calculator converts for you.']]},
'cost':{i:'Total cost is volume times price, plus delivery and any short-load fee. Prices vary by region, mix strength and distance, so enter your own quote. The calculator also converts the total to a price per square foot or square metre, which helps when comparing a contractor quote for a finished slab, where forming, finishing and labour come on top.',f:[['What is included in the price of ready-mix?','Usually the concrete delivered to the curb. Pumping, extra water, colour, fibres and waiting time are often charged on top, so ask your supplier.'],['How much does a concrete slab cost per square foot?','It depends on thickness and local prices. The calculator divides your total by the slab area, so you can compare quotes at the same thickness.'],['Is bagged concrete cheaper than ready-mix?','For very small jobs, often yes, because there is no delivery fee. Over about 1 yd³ the labour and the number of bags usually make ready-mix the better value.']]},
'for footings':{i:'A footing spreads the load of a wall or post over the soil, so its size follows the load and the soil bearing capacity. A common rule is a width of twice the wall thickness and a depth equal to the wall thickness, set below the frost line. Footings are usually poured straight into a trench, so allow extra for uneven trench walls.',f:[['How do I calculate concrete for footers?','Footers use the same formula as footings: length × width × depth. For a ring of footers, add the lengths of all sides and use the total as the length.'],['How deep should a footing be?','Below the local frost line, which ranges from a few inches in warm climates to 4 ft or more in cold ones. Your building department can give the figure.'],['Do footings need rebar?','Most footings that carry structural loads use continuous horizontal bars, sized by code or an engineer. The dots on the model show typical positions.']]},
'driveway':{i:'Driveways carry cars and sometimes trucks, so thickness matters more than on a patio. Most residential driveways are 4 in thick. 5–6 in handles heavier vehicles, and 4 in of compacted gravel base helps prevent cracking. Plan control joints every 8–12 ft for a 4 in slab and slope the surface about 1/8–1/4 in per foot so water runs off.',f:[['How much concrete for a 20 × 12 ft driveway?','At 4 in thick, 20 ft × 12 ft needs 80 ft³, about 2.96 yd³. At 6 in it is 120 ft³, about 4.44 yd³.'],['Should a driveway be 4 or 6 inches thick?','Four inches suits cars on stable soil. Choose 5–6 in for trucks, RVs or poor soil, which adds roughly 25–50% more concrete for extra strength.'],['How long until I can drive on it?','Usually about 7 days for cars and 28 days for full strength. Keep heavy vehicles off until then.']]},
'sonotube':{i:'Sonotube is a brand of cardboard form tube used for round columns, deck piers and footings. Sizes run from 8 in up to 48 in in diameter, with 8–12 in tubes common for deck and fence work and larger ones for building columns. Set the tube on a firm base, brace it plumb and fill it in one continuous pour, rodding the concrete to remove air pockets.',f:[['How much concrete is in a 12 inch sonotube?','About 0.785 ft³ per foot of height, so a 4 ft tube takes about 3.1 ft³, or roughly 5–6 bags of 80 lb mix.'],['How much concrete is in an 18 inch sonotube?','About 1.77 ft³ per foot of height, so a 4 ft tube takes about 7.1 ft³, roughly 12 bags of 80 lb mix.'],['What size sonotube do I need for a deck footing?','Deck footings commonly use 12 in tubes. Larger decks or weaker soil call for 16–18 in. Check your local code and the post load.']]},
'for post holes':{i:'Fence, mailbox and sign posts are set in a hole wider than the post and filled with concrete. A common rule is a hole three times the post width and a depth of at least one third of the post length, plus a few inches of gravel at the base for drainage. This calculator subtracts the post itself, so you order only the concrete that fills the gap.',f:[['How many bags of concrete per fence post?','A 10 in hole 30 in deep around a 4×4 post takes about 3 bags of 50 lb mix. Use the quantity field for the number of posts.'],['Do I need gravel at the bottom of a post hole?','Four to six inches of gravel lets water drain from the post base and helps prevent rot. Pour the concrete on top and slope it away from the post at the surface.'],['Should I use quick-setting concrete for posts?','Fast-setting mixes suit single posts because you pour them dry and add water in the hole. Use a standard mix for corner and gate posts if you want the full cure time.']]},
'weight':{i:'Weight matters for transport, crane lifts, floor loading and temporary supports. Normal concrete weighs about 2,400 kg/m³ (150 lb/ft³), lightweight mixes about 1,800 kg/m³, and heavy mixes with barite or steel aggregate up to 3,500 kg/m³ or more. The gauge scales to the load, so you can compare it with a truck or lift capacity.',f:[['How much does a cubic yard of concrete weigh?','About 4,000 lb (roughly 2 US tons, or 1.8 tonnes) for normal-weight concrete.'],['How much does a 10 × 10 × 4 in slab weigh?','33.3 ft³ × 150 lb/ft³ is about 5,000 lb, or 2.5 US tons.'],['Does wet concrete weigh more than cured concrete?','A little. Fresh concrete holds extra mixing water that evaporates as it cures, so it is slightly heavier at placing.']]},
'for walls':{i:'Walls are tall and thin, so formwork pressure and pour height matter as much as volume. Subtract door and window openings, but remember the extra concrete used in lintels and corners. Pour in lifts of about 2–4 ft and vibrate each lift so the concrete fills the forms without voids.',f:[['How much concrete for an 8 ft × 10 ft wall, 8 in thick?','8 × 10 × 0.667 = 53.3 ft³, about 1.98 yd³, before deducting openings and adding waste.'],['How thick should a concrete wall be?','Residential foundation and basement walls are commonly 8 in. 6 in suits short or non-load-bearing walls. A structural engineer should size taller walls.'],['Do I deduct windows and doors?','Yes, when the opening is large. Enter the opening width and height, and the calculator removes that area times the thickness.']]},
'block fill':{i:'Concrete masonry units are hollow, so the fill only goes into the cores. How much you need depends on the block width, the share of cores you grout and the wall area. Grout every core in retaining walls and where bars run. Filling every second or third core, where the rebar sits, is typical for ordinary walls. Use grout or a fine pea-gravel mix that flows into the cells.',f:[['How much grout fills a concrete block wall?','A fully grouted 8 in wall takes roughly 0.5 ft³ per square foot of wall, about 1 yd³ per 54 ft². This is an estimate, so check with your block supplier.'],['How many blocks are in a wall?','A standard 8 × 8 × 16 in block covers about 0.89 ft² of wall. Divide the wall area by 0.89 and round up. The calculator shows the count.'],['Should I fill block cores with concrete or grout?','Grout is a fluid mix with fine aggregate that flows into narrow cells. Standard concrete with larger stone can bridge and leave voids in small cores.']]},
'stairs':{i:'Concrete stairs are built as a solid mass, so the volume grows quickly with each added step. Codes generally allow a rise up to 7¾ in and a run of at least 10 in, and every riser in a flight should be within 3/8 in of the others. The platform at the top adds a flat block that is calculated separately from the steps.',f:[['How much concrete for four steps?','With a 7 in rise, 11 in run, 36 in width and a 36 in landing, four risers take about 30.6 ft³ of solid concrete, roughly 1.1 yd³.'],['How do I calculate the number of risers?','Divide the total height by the rise you want and round to a whole number. Then divide the total height by that number to get the exact rise.'],['Do concrete stairs need a footing?','Yes. Exterior stairs usually sit on a compacted base or a footing at frost depth so they do not settle or heave. Ask your local building department.']]},
'cylinder':{i:'Cylinders appear as test specimens, columns, tanks and pipes. The volume is the area of the circular base times the height, which is why doubling the radius quadruples the concrete. The unrolled side beside the model is the surface a form or wrap must cover, so you get the formwork area as well as the volume.',f:[['What is the formula for the volume of a cylinder?','π × r² × h. A cylinder 0.3 m in radius and 1 m tall holds about 0.283 m³.'],['How do I convert diameter to radius?','Divide the diameter by 2. This calculator takes the radius, so enter 6 in for a 12 in diameter tube.'],['What are concrete test cylinders?','Standard 6 × 12 in (150 × 300 mm) cylinders cast from a batch and crushed at 7 and 28 days to check strength. One holds about 0.2 ft³ (5.6 litres).']]},
'mix':{i:'A concrete mix is a recipe of cement, sand and stone by volume, with water set by the water-cement ratio. Lean mixes such as 1:2:4 suit paths and blinding, while richer mixes such as 1:1:2 suit beams and columns. Lower water-cement ratios give stronger, more durable concrete but need more help with workability, such as plasticizers, to place properly.',f:[['What mix ratio is best for a slab?','1:2:4 (C15) suits paths and non-structural work. 1:1.5:3 (C20) is a good general mix for slabs and footings, and 1:1:2 (C25) suits reinforced beams and columns.'],['How much water do I add?','About 0.5 kg of water per kg of cement is a typical starting point (0.45–0.55). Use less if the sand is damp. Too much water weakens the concrete.'],['Why is dry volume 1.54 times wet volume?','Dry cement, sand and stone contain air voids that disappear when mixed and compacted, so you need about 54% more dry material than the final wet volume.']]},
'aggregate':{i:'Aggregate is the sand and stone that make up about three-quarters of concrete by volume. Ordering by weight avoids mistakes, because piles are priced per tonne. Damp sand weighs more than dry sand, so enter its moisture to order enough. Match the stone size to the job: 10 mm for thin slabs, 20 mm for general work and 40 mm for mass concrete.',f:[['How much sand and gravel for 1 m³ of concrete?','In a 1:1.5:3 mix, about 0.42 m³ of sand and 0.84 m³ of stone, which is roughly 0.7 tonnes of sand and 1.3 tonnes of stone.'],['What size aggregate for a slab?','20 mm (3/4 in) is the usual choice. Use 10 mm for thin toppings and 40 mm for thick mass pours, but keep the stone under a third of the slab thickness.'],['How many tipper loads is that?','A small tipper truck carries about 8 tonnes. The calculator rounds up the loads for the stone and sand together.']]},
'patio':{i:'A patio slab is judged on appearance, so joint layout and drainage matter. Cut control joints about 24–36 times the slab thickness apart, keep the panels close to square and slope the surface about 1/8 in per foot away from the house. A compacted gravel base of about 4 in keeps the slab stable and drains water.',f:[['How much concrete for a 12 × 12 ft patio?','At 4 in thick, 144 ft² needs 48 ft³, about 1.78 yd³. Add 5–10% waste.'],['How thick should a patio slab be?','4 in is standard for foot traffic and furniture. Use 5–6 in if the patio will carry a hot tub, a grill island or vehicles.'],['Do I need a gravel base under a patio?','Yes, usually 4–6 in of compacted gravel. It improves drainage and reduces cracking, and the calculator totals it for you.']]},
'retaining wall':{i:'A cantilever retaining wall resists soil pressure with a stem and a wide base, and the soil sitting on the heel helps keep it from tipping. Walls over about 4 ft, walls holding a slope and walls under traffic or buildings need an engineered design, drainage and reinforcement. Use this calculator for the concrete quantity only, since design is a separate step.',f:[['How much concrete for a retaining wall?','Add the stem (length × height × thickness) and the base (length × width × thickness). For 20 ft × 3 ft × 8 in on a 24 in × 12 in base, that is 40 + 40 = 80 ft³, about 3 yd³.'],['How thick should a retaining wall be?','Short garden walls are often 6–8 in thick, while taller or loaded walls need 10–12 in or more. An engineer should size anything over about 4 ft.'],['Does a retaining wall need drainage?','Yes. Gravel backfill and a perforated drain pipe behind the wall relieve water pressure, which is a common cause of failure.']]},
'trench':{i:'Trench footings and utility trenches have sloped sides, so the bottom is narrower than the top. Enter both widths for the exact volume, since the calculator averages them. If you pour a footing into a neat, straight trench, use the same width top and bottom. Pouring against undisturbed earth saves forms, but expect extra for irregular walls.',f:[['How do I calculate concrete for a trench?','Average the top and bottom widths, then multiply by depth and length. A 30 ft trench 12 in wide at the top, 8 in at the bottom and 24 in deep needs about 50 ft³, or 1.85 yd³.'],['Should I fill the whole trench?','Only for trench footings or fill. For pipes, concrete encasement covers just the pipe and bedding, so enter the encasement width and depth instead.'],['Can I pour concrete straight into an earth trench?','Yes for footings, if the sides are stable and clean. Remove loose soil first and allow extra concrete for any over-excavation.']]},
'round column':{i:'Round columns carry load through concrete and vertical steel together. The number and size of the vertical bars set the steel share of the section area, which codes usually limit to roughly 1–8%. Ties or a spiral hold the bars in place and confine the concrete. The plan shows the cage inside the circle and the elevation shows the bars running the full height.',f:[['How much concrete for a 16 in round column, 10 ft tall?','A 16 in circle has an area of 1.40 ft², so a 10 ft column holds 14 ft³, about 0.52 yd³, before deducting the steel.'],['How many vertical bars does a round column need?','Codes typically require at least six bars for spiral columns and four for tied ones, and an engineer sets the exact number from the load.'],['How much does the steel weigh?','A bar weighs its cross-section area × length × 7,850 kg/m³, so a 16 mm bar weighs about 1.58 kg per metre. The calculator adds 0.6 m per bar for laps.']]},
'sidewalk':{i:'Sidewalks are long and narrow, so the joint layout does most of the work in keeping them crack-free. Control joints, cut about a quarter of the slab depth, tell the concrete where to crack, and are spaced about as far apart as the sidewalk is wide. Slope the surface about 1/4 in per foot across its width so rain runs off.',f:[['How much concrete for a 50 ft sidewalk?','At 4 ft wide and 4 in thick, 50 ft needs 66.7 ft³, about 2.47 yd³.'],['How wide should a sidewalk be?','Residential walks are usually 3–4 ft wide. 5 ft lets two people pass, and accessible routes need at least 36 in clear.'],['How thick should a sidewalk be?','4 in is standard. Where a driveway crosses the walk, use 6 in to carry vehicle loads.']]},
'ramp':{i:'Ramp slope decides whether a ramp is usable. Accessibility rules cap slopes at 1:12 (8.3%), with a maximum rise of 30 in between landings, and handrails above a 6 in rise. Vehicle and loading ramps are steeper. The wedge here is solid concrete, so a thin sloped slab on a base would need less.',f:[['How do I calculate concrete for a ramp?','Half of length × rise × width. A 12 ft ramp rising 1 ft and 4 ft wide takes 0.5 × 12 × 1 × 4 = 24 ft³, about 0.89 yd³.'],['What slope is a 1:12 ramp?','One inch of rise for every 12 inches of length, which is about 8.3% or 4.8 degrees.'],['How long must a ramp be for a given rise?','Multiply the rise by 12 for a 1:12 slope. A 20 in rise needs a ramp at least 20 ft long.']]},
'curb and gutter':{i:'Curb and gutter combines a raised curb with a flat gutter pan that carries water to drains. It is poured as one L-shaped section, so the volume is the cross-section area multiplied by the length. Typical curbs are about 6 in high and wide with an 18–24 in gutter. Slip-form machines pour long runs, while hand forms suit short ones.',f:[['How much concrete per foot of curb and gutter?','A 6 in curb on a 24 in gutter with a 6 in flag takes about 1.25 ft³ per foot, so 100 ft needs about 125 ft³, or 4.6 yd³.'],['What is the flag thickness?','The thickness of the gutter slab beside the curb, often about 6 in. Heavier traffic may call for more.'],['How much curb does one cubic yard build?','Divide 27 by the cross-section area in square feet. With 1.25 ft², one yard builds about 21.6 ft of curb.']]},
'for garage':{i:'A garage floor is a slab that carries cars, tool chests and sometimes lifts, so thickness and base preparation matter. 4 in works for cars, but 5–6 in with rebar or mesh suits trucks and heavy storage. Slope the floor about 1/8 in per foot toward the door and add an isolation joint where the slab meets the walls or footings.',f:[['How much concrete for a two-car garage?','A 20 × 20 ft garage at 5 in thick needs 166.7 ft³, about 6.2 yd³.'],['How thick should a garage floor be?','At least 4 in. 5 or 6 in is better for pickups, SUVs and heavy tool storage.'],['Do I need a vapor barrier under the garage floor?','Usually yes, on top of the gravel base, to stop ground moisture rising through the slab. Local code may require it.']]},
'piers':{i:'Pier foundations carry load to deeper, stronger soil. The straight shaft is drilled or dug, and an optional bell at the bottom increases the bearing area so the pier needs less depth. Bearing area is shown in the results because soil capacity, not concrete strength, usually governs the size. Keep the shaft plumb and place the concrete in one pour to avoid cold joints.',f:[['How much concrete for a pier?','A 16 in shaft 6 ft deep with a 32 in bell 12 in high holds about 12.6 ft³, roughly 0.47 yd³.'],['What is a belled pier?','A pier with a flared base that spreads the load over more soil. Bells are usually up to about three times the shaft diameter.'],['How deep should a pier go?','Below the frost line and into soil with enough bearing capacity. A soils report or local code sets the depth.']]},
'deck footings':{i:'Deck footings carry the posts below the frost line so the deck does not heave. The count comes from the post spacing along the beams and between the beam rows, so wider spacing means fewer but larger footings. Typical footings are 12–16 in round and extend below frost depth. Always check joist, beam and post spans against your local deck code.',f:[['How many footings does a deck need?','It depends on beam span and post spacing. A 16 × 12 ft deck with posts every 6 ft needs about 12 footings, 4 along the length and 3 rows.'],['How much concrete for a deck footing?','A 12 in round footing 36 in deep holds 2.36 ft³, which is about 4 bags of 80 lb mix.'],['Do deck footings need to go below the frost line?','Yes, for attached decks and wherever the ground freezes, so it cannot lift them. Your building department can give the local frost depth.']]}
};
const bg=r=>fmt(Math.ceil(r.cem/(st.sys==='ft'?42.64:50)));
const PL=(o)=>({t:'plan',noviz:1,...o});
sub('concrete calculator circle',{t:'none',noviz:1,f:[['Diameter',4,.5,15,'L'],['Thickness',.1,.05,.6,'S']],
 vol:v=>Math.PI*(v[0]/2)**2*v[1],
 d:'Enter the diameter and thickness of a round slab. The plan shows the radius and the area, and the edge view shows how thick the slab is.',
 fm:'volume = π × (diameter ÷ 2)² × thickness',
 q:[['How do I find the area of a circle?','Multiply π by the radius twice. A 4 m circle has a 2 m radius, so its area is about 12.57 m².']],
 scene:(r,v)=>{const R=v[0]/2,[a,k]=A2(),cx=190,cy=165,rr=120,w=170,h=Math.max(8,w*v[1]/v[0]);
  return `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="var(--top)" stroke="var(--edge)" stroke-width="2"/><line x1="${cx}" y1="${cy}" x2="${cx+rr}" y2="${cy}" stroke="var(--accent)" stroke-width="3" stroke-dasharray="7 4"/><circle cx="${cx}" cy="${cy}" r="4" fill="var(--accent)"/>`+txt(cx+rr/2,cy-10,'r = '+lb(R,0))+txt(cx,cy+34,'Area '+fmt(Math.PI*R*R*k,2)+a)+`<rect x="350" y="${200-h}" width="${w}" height="${h}" fill="var(--left)" stroke="var(--edge)" stroke-width="2"/>`+txt(435,222,'Ø '+lab(0)+' × '+lab(1)+' thick')},
 out:(r,v)=>{const[a,k]=A2(),R=v[0]/2;cards([[vv(r.tot),'concrete'],[fmt(Math.PI*R*R*k*st.qty,2)+a,'slab area','var(--accent)'],[lb(Math.PI*v[0],0),'circumference','var(--sand)'],[bg(r),'cement bags']])}});
sub('concrete calculator triangle',PL({f:[['Base',4,.5,20,'L'],['Height',3,.5,20,'L'],['Thickness',.1,.05,.6,'S']],
 vol:v=>.5*v[0]*v[1]*v[2],pl:g=>[[[0,0],[g[0],0],[g[0]/2,g[1]]],g[0],g[1],Math.max(g[2],.04*Math.max(g[0],g[1]))],lb:()=>[lab(0),lab(1),lab(2)],
 d:'Enter the base, the height and the thickness of a triangular slab. The model is a triangle that grows as you type.',
 fm:'volume = ½ × base × height × thickness',
 q:[['What is the formula for a triangular slab?','Half the base times the height times the thickness. A 4 m × 3 m triangle that is 10 cm thick holds 0.6 m³.']],
 out:(r,v)=>{const[a,k]=A2();cards([[vv(r.tot),'concrete'],[fmt(.5*v[0]*v[1]*k*st.qty,2)+a,'slab area','var(--accent)'],[lb(Math.hypot(v[0]/2,v[1]),0),'sloping side','var(--sand)'],[bg(r),'cement bags']])}}));
sub('concrete calculator trapezoid',PL({f:[['Long side',6,1,30,'L'],['Short side',3.5,.5,30,'L'],['Height',4,.5,20,'L'],['Thickness',.1,.05,.6,'S']],
 vol:v=>(v[0]+Math.min(v[1],v[0]))/2*v[2]*v[3],pl:g=>{const A=g[0],B=Math.min(g[1],A),o=(A-B)/2;return[[[0,0],[A,0],[A-o,g[2]],[o,g[2]]],A,g[2],Math.max(g[3],.04*Math.max(A,g[2]))]},lb:()=>[lab(0),lab(2),lab(3)],
 d:'Enter the two parallel sides, the distance between them and the thickness. The model shows the tapered slab and its area.',
 fm:'volume = (long side + short side) ÷ 2 × height × thickness',
 q:[['What is the trapezoid formula?','Add the two parallel sides, divide by 2, then multiply by the height and the thickness. For 6 m and 3.5 m sides, 4 m apart and 10 cm thick, it is 1.9 m³.']],
 out:(r,v)=>{const[a,k]=A2(),ar=(v[0]+Math.min(v[1],v[0]))/2*v[2];cards([[vv(r.tot),'concrete'],[fmt(ar*k*st.qty,2)+a,'slab area','var(--accent)'],[lb((v[0]+Math.min(v[1],v[0]))/2,0),'average width','var(--sand)'],[bg(r),'cement bags']])}}));
sub('concrete calculator octagon',PL({f:[['Side length',1.5,.4,6,'L'],['Thickness',.1,.05,.6,'S']],
 vol:v=>2*(1+Math.SQRT2)*v[0]**2*v[1],pl:g=>{const s=g[0],a=s/Math.SQRT2,W=2*a+s;return[[[a,0],[a+s,0],[W,a],[W,a+s],[a+s,W],[a,W],[0,a+s],[0,a]],W,W,Math.max(g[1],.04*W)]},lb:v=>[lb(v[0]*(1+Math.SQRT2),0),lb(v[0]*(1+Math.SQRT2),0),lab(1)],
 d:'Enter the length of one side and the thickness of an octagonal slab, such as a gazebo or pergola base. The model shows all eight sides.',
 fm:'area = 2 × (1 + √2) × side²; volume = area × thickness',
 q:[['What is the area of a regular octagon?','About 4.83 times the side squared. A side of 1.5 m gives about 10.9 m², so a 10 cm slab needs about 1.09 m³.']],
 out:(r,v)=>{const[a,k]=A2();cards([[vv(r.tot),'concrete'],[fmt(2*(1+Math.SQRT2)*v[0]**2*k*st.qty,2)+a,'slab area','var(--accent)'],[lb(v[0]*(1+Math.SQRT2),0),'width across flats','var(--sand)'],[bg(r),'cement bags']])}}));
sub('l-shape concrete calculator',PL({f:[['Overall length',6,1,30,'L'],['Overall width',5,1,30,'L'],['Leg width',2,.5,10,'L'],['Thickness',.1,.05,.6,'S']],
 vol:v=>{const w=Math.min(v[2],v[0],v[1]);return(v[0]*w+(v[1]-w)*w)*v[3]},pl:g=>{const w=Math.min(g[2],g[0],g[1]);return[[[0,0],[g[0],0],[g[0],w],[w,w],[w,g[1]],[0,g[1]]],g[0],g[1],Math.max(g[3],.04*Math.max(g[0],g[1]))]},lb:()=>[lab(0),lab(1),lab(3)],
 d:'Enter the overall length and width of the L, the width of its legs and the thickness. The model shows the L built from two rectangles.',
 fm:'area = length × leg width + (width − leg width) × leg width; volume = area × thickness',
 q:[['What is the formula for an L-shaped slab?','Length × leg width, plus (width − leg width) × leg width, then times the thickness. For 6 × 5 m with a 2 m leg at 10 cm, that is 1.8 m³.']],
 out:(r,v)=>{const[a,k]=A2(),w=Math.min(v[2],v[0],v[1]);cards([[vv(r.tot),'concrete'],[fmt((v[0]*w+(v[1]-w)*w)*k*st.qty,2)+a,'slab area','var(--accent)'],[fmt(v[0]*w*k,2)+a,'long leg','var(--sand)'],[fmt((v[1]-w)*w*k,2)+a,'short leg','var(--agg)']])}}));
sub('concrete calculator column',{t:'box',map:[0,1,2],deco:'ties',noviz:1,f:[['Width',.4,.2,1.2,'S'],['Depth',.4,.2,1.2,'S'],['Height',3,1,8,'L']],
 vol:v=>v[0]*v[1]*v[2],
 d:'Enter the width, depth and height of a square or rectangular column. The lines on the model show the horizontal ties that surround the bars.',
 fm:'volume = width × depth × height',
 q:[['How much concrete for a column 400 × 400 mm and 3 m high?','0.4 × 0.4 × 3 is 0.48 m³ before waste.']],
 out:(r,v)=>{const[a,k]=A2();cards([[vv(r.tot),'concrete'],[fmt(v[0]*v[1]*k,3)+a,'section area','var(--accent)'],[fmt(r.tot*2.4,2)+' t','weight of concrete','var(--agg)'],[bg(r),'cement bags']])}});
sub('concrete calculator cone',{t:'none',noviz:1,f:[['Base diameter',1.2,.3,4,'L'],['Top diameter',0,0,3,'L'],['Height',1.5,.3,6,'L']],
 vol:v=>{const R=v[0]/2,r=Math.min(v[1],v[0])/2;return Math.PI*v[2]/3*(R*R+R*r+r*r)},
 d:'Enter the base diameter and the height of a cone. Set a top diameter above zero for a cone with a flat top.',
 fm:'volume = π × height ÷ 3 × (R² + R × r + r²), where R and r are the base and top radii',
 q:[['What is the formula for the volume of a cone?','One third of π × radius² × height. A cone 1.2 m across and 1.5 m high holds about 0.57 m³.']],
 scene:(r,v)=>{const R=v[0]/2,rt=Math.min(v[1],v[0])/2,h=v[2],k=Math.min(110/R,190/h),rx=R*k,ry=rx*.42,tx=rt*k,tyy=tx*.42,H=h*k,cx=280,by=292-ry,ty=by-H;
  return `<path d="M${cx-rx} ${by} L${cx-tx} ${ty} L${cx+tx} ${ty} L${cx+rx} ${by} A${rx} ${ry} 0 0 1 ${cx-rx} ${by} Z" fill="var(--left)" stroke="var(--edge)" stroke-width="2"/><path d="M${cx+rx*.25} ${by+ry*.97} L${cx+tx*.25} ${ty+tyy*.97} L${cx+tx} ${ty} L${cx+rx} ${by} A${rx} ${ry} 0 0 1 ${cx+rx*.25} ${by+ry*.97} Z" fill="var(--right)" opacity=".55"/><ellipse cx="${cx}" cy="${ty}" rx="${tx}" ry="${tyy}" fill="var(--top)" stroke="var(--edge)" stroke-width="2"/>`+dim(cx-rx-16,ty,cx-rx-16,by,lab(2),'end',0)+dim(cx-rx,by+ry+14,cx+rx,by+ry+14,'Ø '+lab(0),'middle',20)},
 out:(r,v)=>{const[a,k]=A2(),R=v[0]/2,rt=Math.min(v[1],v[0])/2;cards([[vv(r.tot),'concrete'],[fmt(Math.PI*R*R*k,2)+a,'base area','var(--accent)'],[lb(Math.hypot(v[2],R-rt),2),'slant height','var(--sand)'],[bg(r),'cement bags']])}});
sub('concrete calculator irregular shapes',{t:'none',noviz:1,f:[['Section A length',4,.5,20,'L'],['Section A width',3,.5,20,'L'],['Section B length',2.5,0,20,'L'],['Section B width',2,0,20,'L'],['Section C length',1.5,0,20,'L'],['Section C width',1,0,20,'L'],['Thickness',.1,.05,.6,'S']],
 vol:v=>(v[0]*v[1]+v[2]*v[3]+v[4]*v[5])*v[6],
 d:'Split your odd-shaped pour into up to three rectangles and enter each one. The plan shows the outline you are building and the area of each section.',
 fm:'volume = (area A + area B + area C) × thickness',
 q:[['How do I calculate concrete for an irregular shape?','Split it into rectangles, work out each area, add them, then multiply by the thickness.']],
 scene:(r,v)=>{const[a,kk]=A2(),aA=v[0]*v[1],aB=v[2]*v[3],aC=v[4]*v[5],TW=v[0]+Math.max(v[2],v[4]),TH=Math.max(v[1],v[3]+v[5]),k=Math.min(440/TW,215/TH),x0=280-TW*k/2,y0=20,bx=x0+v[0]*k,box=(x,y,w,h,c,t)=>w*h>0?`<rect x="${x}" y="${y}" width="${w*k}" height="${h*k}" fill="${c}" stroke="var(--edge)" stroke-width="2"/>`+txt(x+w*k/2,y+h*k/2+5,t):'';
  return box(x0,y0,v[0],v[1],'var(--top)','A '+fmt(aA*kk,1)+a)+box(bx,y0,v[2],v[3],'var(--sand)','B '+fmt(aB*kk,1)+a)+box(bx,y0+v[3]*k,v[4],v[5],'var(--sky)','C '+fmt(aC*kk,1)+a)+txt(280,y0+TH*k+34,'Total area '+fmt((aA+aB+aC)*kk,2)+a)},
 out:(r,v)=>{const[a,k]=A2(),ar=v[0]*v[1]+v[2]*v[3]+v[4]*v[5];cards([[vv(r.tot),'concrete'],[fmt(ar*k*st.qty,2)+a,'total area','var(--accent)'],[fmt(v[0]*v[1]*k,2)+a,'section A','var(--cement)'],[bg(r),'cement bags']])}});
Object.assign(EXT,{
'circle':{i:'Round slabs are used for patios, fire pits, tank bases and pads. The area is π × radius², so doubling the diameter quadruples the concrete. This page takes the diameter, shows the radius, and also covers a circular or round slab. For a half circle, halve the answer.',f:[['How much concrete for a 10 ft round patio, 4 in thick?','The area is 78.5 ft², so a 4 in slab holds 26.2 ft³, about 0.97 yd³.'],['How do I work out a half circle?','Calculate the full circle, then divide by 2.'],['What is the difference between radius and diameter?','The diameter is the full width of the circle and the radius is half of it. This calculator takes the diameter and shows the radius.']]},
'triangle':{i:'Triangular slabs fill corners, garden beds and odd lots. The area is half the base times the height, measured at right angles to the base. For a right triangle use the two short sides. For any other triangle, measure straight up from the base to the top point.',f:[['How do I measure the height of a triangle?','Run a line from the top point down to the base at a right angle. Do not use the sloping side.'],['Can I use this for a triangular corner patio?','Yes, if the patio is a triangle. For other shapes, split them into rectangles and triangles and add the results.'],['How much concrete for a 6 ft × 8 ft triangle, 4 in thick?','The area is 24 ft², so the slab holds 8 ft³, about 0.3 yd³.']]},
'trapezoid':{i:'A trapezoid has two parallel sides of different lengths, like a tapered path or a wedge-shaped driveway. Average the two parallel sides, then multiply by the distance between them and the thickness.',f:[['What is the height of a trapezoid?','The shortest distance between the two parallel sides, not the length of a sloping edge.'],['How do I calculate a trapezoidal footing?','A trapezoidal footing has a sloped cross-section, so use the trench calculator, which averages the top and bottom widths.'],['What if both sides are equal?','Then the shape is a rectangle and the answer is the same as the slab calculator.']]},
'cone':{i:'Cones and cone frustums appear in hoppers, tank bottoms, bases and decorative pieces. A full cone holds one third of the cylinder with the same base and height. If the top is cut off, enter its diameter to get the volume of the frustum.',f:[['How do I calculate a cone with a flat top?','Enter the top diameter above zero. The calculator uses π × height ÷ 3 × (R² + R × r + r²).'],['What is the slant height?','The length along the sloping side. It matters for formwork or cladding, so the calculator shows it.'],['How much concrete does a cone hold compared with a cylinder?','Exactly one third of the cylinder with the same base and height.']]},
'octagon':{i:'Octagonal slabs suit gazebos, pergolas and pavilions. A regular octagon has eight equal sides, and its area is 2 × (1 + √2) × side², which is about 4.83 × side². Enter one side and the thickness.',f:[['How wide is an octagon?','Across opposite flat sides it measures about 2.414 times the side length.'],['How much concrete for a gazebo slab?','Multiply the area by the thickness. A 1.5 m side at 10 cm thick needs about 1.09 m³.'],['Can I use this for an irregular eight-sided shape?','Only for regular octagons with equal sides. For other shapes, use the irregular shapes calculator.']]},
'irregular shapes':{i:'Few real pours are perfect rectangles. The simple way to price an odd shape is to split it into rectangles, work out each area and add them up. This page does the adding for three sections and shows the outline you are building, so it also covers shapes that are not square.',f:[['What if my shape has curves?','Cover the curve with the nearest rectangles and triangles, or measure the area from a plan. Then add 5–10% because the fit is not exact.'],['How accurate is this?','As accurate as your measurements. Measure each section twice and add a little extra for waste.'],['What if I only have two sections?','Set the length or width of section C to zero and it drops out of the total.']]},
'l-shape concrete calculator':{i:'L-shaped slabs fit around buildings, patios and corner paths. An L is two rectangles that share a corner, so the area is the sum of the two legs with the shared corner counted once. Enter the overall length and width and the width of the legs.',f:[['Can the two legs have different widths?','This calculator uses one leg width. For different widths, use the irregular shapes calculator and enter each rectangle.'],['How do I avoid double counting the corner?','Count the corner square once. Subtracting the leg width from the second length does exactly that.'],['How much concrete for a 12 × 10 ft L with 4 ft legs, 4 in thick?','The area is 12 × 4 + 6 × 4 = 72 ft², so the slab holds 24 ft³, about 0.89 yd³.']]},
'column':{i:'A rectangular column carries load through its concrete and steel together. The volume is the width times the depth times the height. Ties, the horizontal loops around the vertical bars, show as lines on the model. Match the size to your engineer’s drawings.',f:[['What size should a column be?','It depends on the load and the height, so an engineer sets it. Many small residential columns start at about 9 in × 9 in (230 × 230 mm).'],['Is this the same as the round column calculator?','No. This one is for a square or rectangular section. Use the round column calculator for a circular one.'],['Why add waste to a column?','Forms leak and concrete sticks to pump hoses and tools. Add 5–10% so the column can be filled in one pour.']]}
});
Object.values(MODES).forEach(m=>{if(m.page){const e=EXT[m.kw.replace('concrete calculator ','')];if(e){m.i=e.i;m.q=m.q.concat(e.f)}}});
function worked(k){
  const m=MODES[k],sv={q:st.qty,w:st.waste,g:st.grade,c:st.cust,m:st.mode,v:st.vals[k]};
  Object.assign(st,{qty:1,waste:5,grade:1,cust:null,mode:k});st.vals[k]=m.f.map(f=>f[1]);const r=calc();
  const ps=m.f.map((f,i)=>{const l=(typeof f[0]==='function'?f[0]():f[0]).toLowerCase(),v=f[1],u=st.fu[k][i];return f[4]==='O'?l+' '+f[5].find(o=>+o[1]===v)[0]:u?l+' '+fmt(v/U[u],2)+' '+u:l+' '+v});
  Object.assign(st,{qty:sv.q,waste:sv.w,grade:sv.g,cust:sv.c,mode:sv.m});st.vals[k]=sv.v;
  return `Using the default inputs (${ps.join(', ')}), the ${m.kw} gives ${fmt(r.tot,2)} m³ (${fmt(r.tot*YD3,2)} yd³) of concrete including 5% waste. With a C20 mix (1 : 1.5 : 3) that needs about ${fmt(Math.ceil(r.cem/50))} bags of 50 kg cement, ${fmt(r.sand/1000,1)} tonnes of sand, ${fmt(r.agg/1000,1)} tonnes of stone and ${fmt(r.wat)} litres of water.`}

{const seen=new Set();Object.values(MODES).forEach(m=>m.f.forEach(f=>{if(seen.has(f))return;seen.add(f);const l=typeof f[0]==='function'?f[0]():f[0];if(f[4]==='O'||/%|bars/i.test(l))return;f[3]*=3}))}
resetUnits();

const SLUG={};Object.entries(MODES).forEach(([k,m])=>{if(m.page)SLUG[m.slug]=k});
const links=ex=>Object.values(MODES).filter(x=>x.page&&x!==ex).map(x=>`<a href="#${x.slug}">${cap(x.kw)}</a>`).join('');
const GRP=[['Core calculators',['concrete calculator for slab','concrete calculator cubic yards','concrete calculator bags','concrete calculator volume','concrete calculator cost','concrete calculator for footings','concrete calculator driveway','concrete calculator sonotube','concrete calculator for post holes','concrete calculator weight']],['Application calculators',['concrete calculator for walls','concrete calculator block fill','concrete calculator stairs','concrete calculator patio','concrete calculator retaining wall','concrete calculator trench','concrete calculator sidewalk','concrete calculator ramp','concrete calculator curb and gutter','concrete calculator for garage','concrete calculator piers','concrete calculator deck footings']],['Shape calculators',['concrete calculator circle','concrete calculator triangle','concrete calculator trapezoid','concrete calculator cone','concrete calculator octagon','concrete calculator irregular shapes','l-shape concrete calculator','concrete calculator column','concrete calculator cylinder','concrete calculator round column']],['Material calculators',['concrete calculator mix','concrete calculator aggregate']]];
const FORM_ENDPOINT='https://api.web3forms.com/submit',CONTACT='concretecal123@gmail.com',UPD='November 23, 2026';
const STATIC={
'about':{t:'About us',d:'concrete calculator holds 34 free calculators that turn a few measurements into the concrete, cement, sand, stone and water a job needs.',h:`
<h2>Why this site exists</h2>
<p>A pour has one deadline. The truck arrives, the concrete sets, and nobody can add more later. concrete calculator helps you order the right amount before that day.</p>
<p>The site holds 34 calculators. Each one answers one question about one kind of job, from a 10 cm patio slab to a belled pier.</p>
<h2>A pour, start to finish</h2>
<p>Take a homeowner who wants a 6 m × 4 m patio. Five calculators cover the job:</p>
<ol>
<li>The <a href="#for-slab">slab calculator</a> returns 2.4 m³. With 5% waste, the order becomes 2.52 m³ (3.3 yd³).</li>
<li>The <a href="#cubic-yards">cubic yards calculator</a> rounds the order up to the next quarter yard. The <a href="#bags">bags calculator</a> shows the bag count for the same pour.</li>
<li>The <a href="#cost">cost calculator</a> turns a supplier price and a delivery fee into a total and a price per square metre.</li>
<li>The <a href="#patio">patio calculator</a> places the control joints and totals the gravel base.</li>
<li>The <a href="#weight">weight calculator</a> reports 6.05 tonnes, enough to plan access and ground load.</li>
</ol>
<p>The same homeowner then adds a fence, a deck and a step. The <a href="#for-post-holes">post holes</a>, <a href="#deck-footings">deck footings</a> and <a href="#stairs">stairs</a> calculators take the same kind of inputs and use the same waste and mix logic.</p>
<h2>How different people use it</h2>
<ul>
<li>Homeowners price slabs, driveways, sidewalks, garages and patios before they call a contractor.</li>
<li>Contractors check a quote against their own takeoff with the cost and bags calculators.</li>
<li>Builders size footings, piers, columns, walls and retaining walls, then send the totals to the supplier.</li>
<li>Landscapers pour curbs, ramps, post holes and round pads with the <a href="#curb-and-gutter">curb and gutter</a>, <a href="#ramp">ramp</a> and <a href="#circle">circle</a> calculators.</li>
<li>Students test formulas on the triangle, trapezoid, octagon, L-shape and irregular shapes calculators.</li>
</ul>
<h2>What the 34 calculators cover</h2>
<p>The 10 core calculators handle volume, bags, cost and weight. The 12 application calculators cover walls, block fill, stairs, patios, retaining walls, trenches, sidewalks, ramps, curbs, garages, piers and deck footings. The 10 shape calculators handle circles, triangles, trapezoids, cones, octagons, L-shapes, irregular outlines, columns, cylinders and round columns. The 2 material calculators split a pour into cement, sand and stone, and into tonnes of aggregate.</p>
<h2>How the numbers work</h2>
<p>Each calculator finds the volume with standard geometry, adds your waste allowance (5% by default), and multiplies by 1.54 to get dry material. It splits that volume by the mix ratio you choose. An 80 lb (36.3 kg) bag yields 0.6 ft³ (0.017 m³), and normal concrete weighs 2,400 kg/m³ (150 lb/ft³). Every calculator page lists its formula, its assumptions and a conversion chart.</p>
<h2>What the site does not do</h2>
<p>It does not design structures. Footings, piers, retaining walls, columns and stairs need an engineer’s drawing and your local building code.</p>
<h2>Corrections</h2>
<p>Found a wrong number? Email <a href="mailto:${CONTACT}">${CONTACT}</a>. We check every report and fix confirmed errors.</p>
<h2>Advertising</h2>
<p>The site is free and may show ads to cover running costs. Advertisers have no say over calculator results.</p>`},
'contact':{t:'Contact us',d:'Contact concrete calculator to report a mistake, ask a question or suggest a new calculator.',h:`
<p>We read every message. Use the form below or email us directly at <a href="mailto:${CONTACT}">${CONTACT}</a>. We aim to reply within a few working days.</p>
<h2>You can contact us about</h2><ul><li>A mistake in a calculator or an answer</li><li>A calculator you would like us to add</li><li>Privacy questions or requests</li><li>Advertising or partnership enquiries</li></ul>
<h2>Send a message</h2>
<form id="cf" class="cform" action="${FORM_ENDPOINT}" method="POST" data-endpoint="${FORM_ENDPOINT}"><input type="hidden" name="access_key" value="f486f7a1-3766-4d03-827d-0465e2a2e3bb"><label>Your name<input name="n" required></label><label>Your email<input name="e" type="email" required></label><label>Message<textarea name="m" rows="5" required></textarea></label><button type="submit" class="cbtn">Send message</button></form>
<p id="cfs" class="note" role="status" aria-live="polite"></p>
<p class="note">If sending fails, email <a href="mailto:${CONTACT}">${CONTACT}</a>. Please do not send passwords or payment details.</p>`},
'privacy-policy':{t:'Privacy policy',d:'What concrete calculator collects, what stays on your device, and how cookies and Google advertising work.',h:`
<p><em>Last updated: ${UPD}</em></p>
<p>This policy states what concrete calculator collects and what it does not. Every calculator runs in your browser, so the numbers you enter stay on your device.</p>
<h2>What you type into the calculators</h2>
<p>The site does not receive, store or read it. The numbers live in your browser tab and vanish when you close it. That covers:</p>
<ul>
<li><strong>Core calculators</strong> (slab, cubic yards, bags, volume, cost, footings, driveway, sonotube, post holes, weight): lengths, widths, thicknesses, bag sizes, prices and delivery fees.</li>
<li><strong>Application calculators</strong> (walls, block fill, stairs, patio, retaining wall, trench, sidewalk, ramp, curb and gutter, garage, piers, deck footings): dimensions, opening sizes, risers, joint spacing, and the number of cars or footings.</li>
<li><strong>Shape and material calculators</strong> (circle, triangle, trapezoid, cone, octagon, L-shape, irregular shapes, column, cylinder, round column, mix, aggregate): dimensions, mix ratios, sand moisture and bar sizes.</li>
</ul>
<p>The prices and fees you enter in the <a href="#cost">cost calculator</a> stay private in the same way.</p>
<h2>What we collect</h2>
<ul>
<li><strong>Messages.</strong> The contact form opens your email app. We receive the name, email address and message you send.</li>
<li><strong>Technical data.</strong> Our host and any analytics tool record your IP address, browser, device, pages visited and time spent.</li>
</ul>
<h2>What the site saves on your device</h2>
<p>One setting: your light or dark theme, stored in your browser as <code>cc-theme</code>. It never leaves your device. The site sets no cookies of its own.</p>
<h2>Cookies and advertising</h2>
<p>Third-party vendors, including Google, use cookies to serve ads based on your previous visits to this and other websites. Google’s use of advertising cookies lets it and its partners serve ads to you based on your visit to this site and other sites on the internet. You can opt out of personalised advertising at Google Ads Settings (adssettings.google.com) or at www.aboutads.info. The <a href="#cookie-policy">Cookie policy</a> lists the cookie types.</p>
<h2>Visitors in the EEA, UK and Switzerland</h2>
<p>Where the law requires it, we ask for consent before we use cookies for advertising or analytics. You can change your choice at any time. You can ask to see, correct or delete the personal data we hold about you.</p>
<h2>California and other US states</h2>
<p>You can ask what personal information we hold and ask us to delete it. We do not sell personal information.</p>
<h2>Children</h2>
<p>The site is not for children under 13. We do not knowingly collect their personal information.</p>
<h2>Links to other sites</h2>
<p>We link to other sites rarely and do not control their content or privacy practices.</p>
<h2>Changes and contact</h2>
<p>We change the date above when we update this policy. Questions and requests: <a href="mailto:${CONTACT}">${CONTACT}</a>.</p>`},
'terms-and-conditions':{t:'Terms and conditions',d:'The terms for using the concrete calculator website and its 34 calculators.',h:`
<p><em>Last updated: ${UPD}</em></p>
<p>By using concrete calculator, you agree to these terms. If you disagree, stop using the site.</p>
<h2>What the calculators do</h2>
<p>Each calculator estimates quantities from the numbers you enter. The result is a planning figure. It is not an order, a design or a guarantee.</p>
<h2>Terms by calculator type</h2>
<ul>
<li><strong>Core calculators.</strong> Bag yields vary by brand, so read the label. The <a href="#cost">cost calculator</a> uses prices you enter, since the site holds no price data. Weights assume normal concrete at 2,400 kg/m³ (150 lb/ft³) unless you pick another type.</li>
<li><strong>Application calculators.</strong> Walls, retaining walls, stairs, ramps, piers and footings return concrete volume. They do not return structural design, reinforcement, drainage or code compliance. The 1:12 slope check on the <a href="#ramp">ramp calculator</a> guides planning and does not certify accessibility.</li>
<li><strong>Shape calculators.</strong> Results match the shape you enter. A wrong measurement gives a wrong answer.</li>
<li><strong>Material calculators.</strong> Grade names (C15 to C30) and mix ratios give typical proportions. Confirm strength and mix design with your supplier or engineer.</li>
</ul>
<h2>Your responsibility</h2>
<p>Check your measurements, add a waste allowance and confirm quantities with your supplier before you order. Get an engineer’s design for footings, piers, columns, retaining walls and stairs, and follow your local building code.</p>
<h2>Acceptable use</h2>
<p>Do not disrupt the site, copy it in bulk or use it for anything unlawful.</p>
<h2>Ownership</h2>
<p>We own the text, design, code and drawings on this site. You may use the calculators for personal or business work and link to any page. You may not republish our content without permission.</p>
<h2>No warranty</h2>
<p>We provide the site “as is” and “as available”. We do not promise that results are error-free or fit your project.</p>
<h2>Limit of liability</h2>
<p>To the fullest extent the law allows, we are not liable for any loss, cost or damage from using the site or relying on its results, including ordering too much or too little material.</p>
<h2>Ads and links</h2>
<p>The site may show ads and link to other sites. We do not control or endorse third-party content.</p>
<h2>Changes and governing law</h2>
<p>We may change these terms by posting an update here. The laws of the place where the site operator is established govern them. Contact: <a href="mailto:${CONTACT}">${CONTACT}</a>.</p>`},
'disclaimer':{t:'Disclaimer',d:'Important notes about the accuracy and limits of the concrete calculators.',h:`
<p><em>Last updated: ${UPD}</em></p>
<h2>Estimates only</h2><p>All results are estimates based on standard formulas and typical values, such as a dry-volume factor of 1.54, average bag yields and normal-weight concrete density. Real jobs differ because of ground conditions, formwork, spillage, mix design and supplier practice.</p>
<h2>Not professional advice</h2><p>Nothing on this site is engineering, architectural, legal or construction advice. For structural work such as footings, retaining walls, columns, stairs and foundations, ask a qualified engineer and follow your local building code.</p>
<h2>Check before you order</h2><p>Confirm your quantities and the mix with your concrete supplier, and add a safe allowance for waste.</p>
<h2>External links and advertising</h2><p>We may link to other websites and may show advertising. We do not guarantee the accuracy of third-party content or products. Some links may earn us a commission at no extra cost to you.</p>
<h2>Use at your own risk</h2><p>You use this site and its results at your own risk. See our <a href="#terms-and-conditions">Terms and conditions</a>.</p>`},
'cookie-policy':{t:'Cookie policy',d:'What cookies concrete calculator and its advertising partners use, and how to control them.',h:`
<p><em>Last updated: ${UPD}</em></p>
<h2>What cookies are</h2><p>Cookies are small files that a website stores on your device. They help sites work, remember choices and measure use.</p>
<h2>How we use them</h2><p>The calculators work without cookies. If we add analytics, they help us count visits and see which pages are used. If we show ads, our advertising partners, including Google, may set cookies to show ads based on your earlier visits and to measure how ads perform.</p>
<h2>Types of cookies</h2><ul><li><strong>Essential:</strong> keep the site secure and working.</li><li><strong>Analytics:</strong> count visits and page use.</li><li><strong>Advertising:</strong> show and measure ads, including personalised ads where allowed.</li></ul>
<h2>How to control cookies</h2><p>You can block or delete cookies in your browser settings. To manage personalised ads, visit Google Ads Settings (adssettings.google.com), www.aboutads.info or www.youronlinechoices.eu. Blocking some cookies may change how parts of the web work for you.</p>
<h2>More information</h2><p>See our <a href="#privacy-policy">Privacy policy</a> or email <a href="mailto:${CONTACT}">${CONTACT}</a>.</p>`}
};
document.addEventListener('submit',e=>{if(e.target.id!=='cf')return;e.preventDefault();const f=e.target,s=document.getElementById('cfs'),ep=f.dataset.endpoint,mail=()=>{location.href='mailto:'+CONTACT+'?subject='+encodeURIComponent('Message from '+f.n.value)+'&body='+encodeURIComponent(f.m.value+'\n\n'+f.n.value+' ('+f.e.value+')')};
  if(!ep){s.textContent='Opening your email app…';mail();return}
  s.textContent='Sending…';fetch(ep,{method:'POST',headers:{Accept:'application/json'},body:new FormData(f)}).then(r=>{if(!r.ok)throw new Error('failed');f.reset();s.textContent='Thank you. Your message was sent.'}).catch(()=>{s.textContent='Sending failed. Email us at '+CONTACT+'.'})});
const BAN=[[/\bbecause\b/g,'as'],[/\bBecause\b/g,'As'],[/ also /g,' '],[/\bAlso,? /g,''],[/\balthough\b/g,'though'],[/\bdue to\b/g,'from'],[/\bdespite\b/g,'with'],[/\bspecifically,? /g,''],[/\bAdditionally,? /g,''],[/\bFurthermore,? /g,''],[/\bessentially /g,''],[/\bultimately,? /g,''],[/\bmight\b/g,'can'],[/\b(crucial|essential|vital)\b/g,'key']];
const clean=t=>BAN.reduce((s,[a,b])=>s.replace(a,b),t).replace(/it reads 1 inputs/g,'it reads one input').replace(/1 fields:/g,'1 field:').replace(/Mix ratio /g,'Nominal mix proportion ').replace(/With a C20 mix \(1 : 1\.5 : 3\)/g,'With an illustrative nominal 1 : 1.5 : 3 mix').replace(/1:2:4 \(C15\) suits paths and non-structural work\./g,'1:2:4 is an illustrative nominal proportion for paths and non-structural work, not a guaranteed grade.').replace(/1:1\.5:3 \(C20\) is a good general mix for slabs and footings/g,'1:1.5:3 is an illustrative nominal proportion for general estimation on slabs and footings').replace(/1:1:2 \(C25\) suits reinforced beams and columns/g,'1:1:2 is an illustrative nominal proportion for general estimation on beams and columns').replace(/Lean mixes such as 1:2:4 suit paths and blinding, while richer mixes such as 1:1:2 suit beams and columns\./g,'Nominal proportions such as 1:2:4 and 1:1:2 are illustrative estimates only.').replace(/ The American Concrete Institute \(ACI\).*?behind these assumptions\./g,'').replace(/<th>Volume \([^<]+<\/th><th>m[^<]+<\/th>/,'<th>Input volume</th><th>Concrete volume (m³)</th>').replace(/lists the concrete volume for 6 values of [^,]+, from [^<]+ to [^<]+/,'lists six input volumes; the concrete volume column matches each input and excludes waste');
function withDefaults(k,fn,mod){
  const sv={q:st.qty,w:st.waste,g:st.grade,c:st.cust,m:st.mode,v:st.vals[k]};
  Object.assign(st,{qty:1,waste:5,grade:1,cust:null,mode:k});st.vals[k]=MODES[k].f.map(f=>f[1]);if(mod)mod(st.vals[k]);
  try{return fn()}finally{Object.assign(st,{qty:sv.q,waste:sv.w,grade:sv.g,cust:sv.c,mode:sv.m});st.vals[k]=sv.v}}
function subHtml(k,m){
  const kw=m.kw,H=cap(kw),f=m.f,lbl=x=>typeof x[0]==='function'?x[0]():x[0];
  const D=withDefaults(k,()=>{const r=calc(),v=st.vals[k].slice();CAPT=[];try{if(m.out)m.out(r,v,st.sys==='ft')}catch(e){}const c=CAPT[0];CAPT=null;return{r,v,c}});
  const{r,v,c}=D,g=r.g,S=r.sum;
  const dvv=(x,val)=>{const t=x[4];if(t==='O')return(x[5].find(o=>+o[1]===val)||[''])[0];if(t==='N')return fmt(val);if(t==='P')return fmt(val,3);if(t==='S')return fmt(val*100,1)+' cm ('+fmt(val*39.3701,1)+' in)';return fmt(val,2)+' m ('+fmt(val*3.28084,1)+' ft)'};
  const rg=x=>{const t=x[4];if(t==='O')return x[5].length+' options';if(t==='N'||t==='P')return fmt(x[2])+'–'+fmt(x[3]);if(t==='S')return fmt(x[2]*100,0)+'–'+fmt(x[3]*100,0)+' cm ('+fmt(x[2]*39.3701,1)+'–'+fmt(x[3]*39.3701,1)+' in)';return fmt(x[2],1)+'–'+fmt(x[3],1)+' m ('+fmt(x[2]*3.28084,1)+'–'+fmt(x[3]*3.28084,1)+' ft)'};
  const pos=(x,i)=>x[4]==='O'?0:Math.max(0,Math.min(100,(v[i]-x[2])/(x[3]-x[2])*100));
  const vol=n=>`${fmt(n,3)} m³ (${fmt(n*YD3,3)} yd³, ${fmt(n*35.3147,2)} ft³)`,kgs=n=>`${fmt(n)} kg (${fmt(n*2.20462)} lb)`;
  const res=c||[[0,'cement bags (50 kg)'],[0,'sand'],[0,'stone'],[0,'water']];
  const ex=f.map((x,i)=>lbl(x).toLowerCase()+' '+dvv(x,v[i])).join(', ');
  // How it works
  let o=`<h2>About the ${kw}</h2><p>${m.d}</p><p>${m.i||''}</p>`;
  o+=`<h2>How the ${kw} works</h2><p><b>The ${kw} works in 4 steps: it reads ${f.length} inputs, calculates the net volume, adds a 5% waste allowance and splits the volume into cement, sand, stone and water.</b> The tool recalculates after every change and redraws the preview.</p>`;
  o+=`<ol class="flow"><li><b>1. Read the inputs</b><span>${f.length} fields: ${f.map(x=>lbl(x).toLowerCase()).join(', ')}.</span></li><li><b>2. Calculate the volume</b><span>${m.fm}</span></li><li><b>3. Add waste and dry volume</b><span>Net volume × 1.05 for waste, then × 1.54 for dry materials.</span></li><li><b>4. Split the materials</b><span>Mix ratio ${g.c} : ${g.s} : ${g.a} (cement : sand : stone) with a water-cement ratio (w/c) of ${g.wc}.</span></li></ol>`;
  o+=`<div class="tw"><table><thead><tr><th>Input</th><th>Range</th><th>Default</th><th>Default position</th></tr></thead><tbody>${f.map((x,i)=>`<tr><td>${lbl(x)}</td><td>${rg(x)}</td><td>${dvv(x,v[i])}</td><td><span class="rbar"><i style="left:${pos(x,i)}%"></i></span></td></tr>`).join('')}</tbody></table></div>`;
  o+=`<p><b>The default ${kw} example returns ${res.length} result cards: ${res.map(x=>(x[0]?x[0]+' ':'')+x[1]).join(', ')}.</b> The calculator uses cement at 1,440 kg/m³ (90 lb/ft³), sand at 1,600 kg/m³ (100 lb/ft³) and stone at 1,500 kg/m³ (94 lb/ft³). An 80 lb (36.3 kg) premix bag yields 0.6 ft³ (0.017 m³).</p>`;
  // Formula
  o+=`<h2>${H} formula</h2><p><b>The ${kw} formula is ${m.fm}.</b> The calculator applies the formula in metres (m) and shows the result in cubic metres (m³), cubic yards (yd³), cubic feet (ft³) and litres (L).</p><div class="fcard"><code>${m.fm}</code></div>`;
  o+=`<p>Each input accepts m, cm, mm, ft, in or yd: ${f.filter(x=>x[4]==='L'||x[4]==='S').map(lbl).join(', ')||'the volume field'}.</p>`;
  const net=r.net,tot=r.tot,dry=tot*1.54;
  o+=`<div class="tw"><table><thead><tr><th>Step</th><th>Calculation</th><th>Default result</th></tr></thead><tbody><tr><td>Net volume</td><td>formula above</td><td>${vol(net)}</td></tr><tr><td>Order volume</td><td>net × 1.05</td><td>${vol(tot)}</td></tr><tr><td>Dry volume</td><td>order × 1.54</td><td>${fmt(dry,3)} m³ (${fmt(dry*35.3147,2)} ft³)</td></tr><tr><td>Cement</td><td>dry × ${g.c}/${S} × 1,440</td><td>${kgs(r.cem)}, ${fmt(Math.ceil(r.cem/50))} bags of 50 kg</td></tr><tr><td>Sand</td><td>dry × ${g.s}/${S} × 1,600</td><td>${kgs(r.sand)}</td></tr><tr><td>Stone</td><td>dry × ${g.a}/${S} × 1,500</td><td>${kgs(r.agg)}</td></tr><tr><td>Water</td><td>cement × ${g.wc}</td><td>${fmt(r.wat)} L (${fmt(r.wat*GAL,1)} US gal)</td></tr></tbody></table></div>`;
  const pc=x=>fmt(100*x/S,0)+'%';
  o+=`<div class="mbar" role="img" aria-label="Dry volume split"><span style="width:${100*g.c/S}%;background:var(--cement)"></span><span style="width:${100*g.s/S}%;background:var(--sand)"></span><span style="width:${100*g.a/S}%;background:var(--agg)"></span></div><p>The dry volume splits into cement ${pc(g.c)}, sand ${pc(g.s)} and stone ${pc(g.a)}. The American Concrete Institute (ACI), the Portland Cement Association (PCA) and the National Ready Mixed Concrete Association (NRMCA) publish the mix, curing and ordering guidance behind these assumptions.</p>`;
  // Conversion chart
  const x0=f[0],rows=[.5,1,1.5,2,3,5].map(inputVolume=>{const nv=Math.min(x0[3],inputVolume);return{inputVolume,nv,n:withDefaults(k,()=>calc().net,vs=>{vs[0]=nv;st.waste=0})}}),mx=Math.max(...rows.map(x=>x.n))||1;
  o+=`<h2>${H} conversion chart</h2><p><b>The ${kw} conversion chart lists the concrete volume for 6 values of ${lbl(x0).toLowerCase()}, from ${dvv(x0,rows[0].nv)} to ${dvv(x0,rows[5].nv)}.</b> Every row shows cubic metres (m³), cubic yards (yd³), cubic feet (ft³), 80 lb (36.3 kg) bags and weight at 2,400 kg/m³ (150 lb/ft³). All other inputs keep their default values.</p>`;
  o+=`<div class="tw"><table><thead><tr><th>${lbl(x0)}</th><th>m³</th><th>yd³</th><th>ft³</th><th>80 lb bags</th><th>Weight</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${dvv(x0,x.nv)}</td><td>${fmt(x.n,3)}<span class="dbar" style="width:${100*x.n/mx}%"></span></td><td>${fmt(x.n*YD3,3)}</td><td>${fmt(x.n*35.3147,2)}</td><td>${fmt(Math.ceil(x.n/(36.29*.00047)))}</td><td>${fmt(x.n*2400)} kg<br><small>${fmt(x.n*2400*2.20462)} lb</small></td></tr>`).join('')}</tbody></table></div>`;
  o+=`<p><b>1 cubic yard (yd³) equals 27 cubic feet (ft³), 0.7646 cubic metres (m³) and 764.6 litres (L).</b> 1 m³ equals 1.308 yd³, 35.31 ft³ and 1,000 L. 1 inch (in) equals 25.4 millimetres (mm), 1 foot (ft) equals 0.3048 m, and 1 US ton equals 2,000 lb or 907.2 kg.</p>`;
  // FAQ
  const b80=Math.ceil(tot/(36.29*.00047)),b60=Math.ceil(tot/(27.22*.00047)),kg=tot*2400;
  const gen=[[`How much concrete does the default ${kw} example need?`,`The default ${kw} example (${ex}) needs ${fmt(tot,2)} m³ (${fmt(tot*YD3,2)} yd³, ${fmt(tot*35.3147,1)} ft³, ${fmt(tot*1000)} L) of concrete with a 5% waste allowance.`],
   [`How many bags does the ${kw} example need?`,`The example needs ${fmt(b80)} bags of 80 lb (36.3 kg) premix, or ${fmt(b60)} bags of 60 lb (27.2 kg).`],
   [`How much does the ${kw} example weigh?`,`The example weighs ${fmt(kg)} kg (${fmt(kg*2.20462)} lb, ${fmt(kg*2.20462/2000,1)} US tons) at a density of 2,400 kg/m³ (150 lb/ft³).`],
   [`Does the ${kw} add a waste allowance?`,`Yes, the ${kw} adds a 5% waste allowance by default. The slider accepts 0–15%, and 5% adds ${fmt(net*.05,3)} m³ (${fmt(net*.05*35.3147,2)} ft³) to the example.`],
   [`Can I use feet and inches in the ${kw}?`,`Yes, each length field has its own unit menu (m, cm, mm, ft, in, yd), and the Metric and Imperial switch changes the result units.`]];
  m.qa=m.q.concat(gen);
  o+=`<h2>${H} frequently asked questions</h2>${m.qa.map(x=>`<h3>${x[0]}</h3><p>${x[1]}</p>`).join('')}<h2>More concrete calculators</h2><nav><a href="#">concrete calculator</a>${links(m)}</nav>`;
  return m.kw.endsWith('mix')?clean(o).replace(`<h2>${H} frequently asked questions</h2>`,`<aside class="note mix-warning"><b>Important:</b> Concrete strength cannot be determined from the nominal mix ratio alone. Actual strength depends on material properties, water-cement ratio, mixing, compaction, curing, and testing. For structural applications, use an approved mix design that complies with the applicable project specifications and local standards.</aside><h2>${H} frequently asked questions</h2>`):clean(o)}
function route(){const k=SLUG[document.body.dataset.page||''];st.mode=k||'slab';buildModes();buildFields();curNum=0;update()}
const MX=[['c','Cement parts',.5,2,.25],['s','Sand parts',.5,4,.25],['a','Stone parts',1,8,.25],['wc','Water-cement ratio',.3,.7,.01]];
$('mixctl').innerHTML='<p id="mixratio"></p>'+MX.map(m=>`<label for="mx${m[0]}">${m[1]}<b id="mv${m[0]}"></b></label><input id="mx${m[0]}" type="range" min="${m[2]}" max="${m[3]}" step="${m[4]}">`).join('');
function syncMix(){const g=st.cust||GRADES[st.grade];MX.forEach(m=>{$('mx'+m[0]).value=g[m[0]];$('mv'+m[0]).textContent=m[0]==='wc'?g.wc.toFixed(2):g[m[0]]});$('mixratio').textContent='Ratio '+g.c+' : '+g.s+' : '+g.a}
MX.forEach(m=>$('mx'+m[0]).addEventListener('input',()=>{const g={...(st.cust||GRADES[st.grade])};g[m[0]]=+$('mx'+m[0]).value;st.cust=g;$('grade').value=4;syncMix();update()}));
$('grade').addEventListener('change',e=>{const v=+e.target.value;if(v<4){st.grade=v;st.cust=null}else if(!st.cust)st.cust={...GRADES[st.grade]};syncMix();update()});
syncMix();
if(document.querySelectorAll)document.querySelectorAll('#grade option').forEach((option,index)=>{if(index<4)option.textContent=`Illustrative nominal mix · ${GRADES[index].c} : ${GRADES[index].s} : ${GRADES[index].a}`});
if(document.getElementById('fields'))route();

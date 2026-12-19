// Articulated tailoring in bind space. All dimensions are fractions of the character's height.
// One vertex-coloured surface per rig, independent of the original face morph targets.
const {sin,cos,PI,sqrt}=Math, tau=2*PI;
const add=(a,b)=>a.map((v,i)=>v+b[i]), mul=(a,k)=>a.map(v=>v*k);
const unit=a=>mul(a,1/(Math.hypot(...a)||1));
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const colour=hex=>[0,2,4].map(i=>(parseInt(hex.slice(i,i+2),16)/255)**2.2);
const gold='e6b567', linen='ecdbac', ink='301c19', mint='91ddbb', ruby='a63436';
export function tailor(doc,id,entry){
  const root=doc.getRoot(), skin=root.listSkins()[0],buffer=root.listBuffers()[0];
  const names=skin.listJoints().map(j=>j.getName());
  const h=entry.model_height??({cat:1.75,owl:1.88,nyara:2.17,budho:2.17,old_man:1.52,ghost:2.6}[id]??2.35);
  const pos=[],normal=[],colors=[],joint=[],weights=[],tri=[];
  // The original Blender exports face +Z. Curves have continuous tangents and tapered tips.
  function vertex(p,n,c,bone,light=1){
    const b=names.indexOf(bone);if(b<0)throw Error(id+' missing '+bone);
    pos.push(...mul(p,h));normal.push(...unit(n));colors.push(...mul(colour(c),light).map(v=>Math.min(v,1)));
    joint.push(b,0,0,0);weights.push(1,0,0,0);
  }
  function quad(a,b,c,d){tri.push(a,b,c,a,c,d)}
  function thread(points,r,c,b='head',taper=false,N=6){
    let side;
    points.forEach((p,i)=>{
      const t=unit(add(points[Math.min(i+1,points.length-1)],mul(points[Math.max(0,i-1)],-1)));
      if(!side)side=Math.abs(t[2])<.88?[0,0,1]:[1,0,0];
      const v=unit(cross(t,side));side=unit(cross(v,t));
      const radius=r*(taper?Math.max(.07,Math.sin((i+.55)*PI/(points.length+.1))**.6):1);
      const start=pos.length/3;
      for(let j=0;j<N;j++){
        const a=tau*j/N,n=add(mul(side,cos(a)),mul(v,sin(a)));
        vertex(add(p,mul(n,radius)),n,c,b);
        const k=(j+1)%N;if(i)quad(start+j-N,start+k-N,start+k,start+j);
      }
    });
  }
  const curve=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
  const loop=(x,y,z,a,b,r,c,bone='head')=>thread(curve(22,t=>[x+a*cos(t*tau),y+b*sin(t*tau),z]),r,c,bone);
  const hem=(x,y,z,rx,rz,r,c,bone)=>thread(curve(28,t=>[x+rx*cos(t*tau),y,z+rz*sin(t*tau)]),r,c,bone);
  function bead([x,y,z],[rx,ry,rz],c,b='head',N=9){
    for(let i=0;i<=6;i++){
      const angle=(i/6-.5)*PI,start=pos.length/3;
      for(let j=0;j<N;j++){
        const t=tau*j/N,a=cos(t)*cos(angle),d=sin(angle),e=sin(t)*cos(angle);
        vertex([x+rx*a,y+ry*d,z+rz*e],[a/rx,d/ry,e/rz],c,b,.87+.12*d);
        const k=(j+1)%N;if(i)quad(start+j-N,start+j,start+k,start+k-N);
      }
    }
  }
  function fabric(rows,N,c,bone,flutes=0,centre=0){
    rows.forEach(([y,rx,rz,tone=1],i)=>{
      let start=pos.length/3;
      for(let j=0;j<N;j++){
        const t=tau*j/N,s=flutes*sin(t*10+y*9);
        vertex([centre+(rx+s)*cos(t),y,(rz+s)*sin(t)],[cos(t),.05,sin(t)],c,bone,tone*(.91+.09*cos(t*10+y*9)));
        const k=(j+1)%N;if(i)quad(start+j-N,start+j,start+k,start+k-N);
      }
    });
  }
  function plume(x,y,z,w,l,lean,c,b){
    const start=pos.length/3;
    for(let i=0;i<=7;i++){
      const t=i/7,span=w*(.04+sin(PI*t)**.65),cx=x+lean*t,cz=z+.014*sin(PI*t);
      for(const s of [-1,0,1])vertex([cx+s*span,y-l*t,cz-(s?.008:0)],[s*.45,.18,1],c,b,(s===0?1.23:.75)*(1-.27*t));
      const k=start+i*3;if(i)for(let j=0;j<2;j++)quad(k-3+j,k+j,k+j+1,k-2+j);
    }
    thread([[x,y,z],[x+lean*.48,y-l*.48,z+.016],[x+lean*.87,y-l*.87,z+.006]],.0017,linen,b,true,4);
  }
  const avian=['owl','kakkeshwar'].includes(id),female=['visitor','archive_assistant','charu'].includes(id);
  const spirit=['brahmadaitya','mecho_bhoot','ghost'].includes(id);
  const coat={nyara:'892e32',udo:'234667',hijibijbij:'32604b',budho:'89552c',byakoron:'842d29',nalin:'185460',peon:'345343',clerk:'294863',archivist:'b7a071',tea_seller:'984431',old_man:'c9b887'}[id];
  const trim={nyara:gold,udo:'8abbbb',hijibijbij:'dd8557',budho:'cf9855',peon:'d3ae57',old_man:'557c3c',archivist:'774335',nalin:'ffbf65',tea_seller:'ffcf88'}[id]??linen;
  const big=['nyara','budho','byakoron','old_man','tea_seller'].includes(id);
  const isNew=!!entry.model_height;
  for(const s of [-1,1]){
    const side=s>0?'R':'L',arm='arm.'+side,wrist='forearm.'+side,foot='foot.'+side,thigh='thigh.'+side;
    if(!avian && !spirit && id!=='byakoron' && id!=='cat'){
      const ear=id==='old_man'?.153:.135;
      thread(curve(10,t=>[s*(ear+.011*cos(PI*(t-.5))),.85+.028*sin((t-.5)*PI),.036]),.004,'b36e4a','head',true);
      if(!female){
        // Tailored cuffs and brass studs follow both forearms.
        for(const y of [.418,.435])hem(s*.228,y,.053,.043,.045,.003,trim,wrist);
        bead([s*.23,.427,.098],[.007,.007,.004],gold,wrist);
      }
      if(id!=='old_man' && id!=='archivist'){
        for(let i=0;i<4;i++)thread(curve(8,t=>[s*(.083+.038*sin(t*2.2)+.005*i),.967-.08*t+.004*i,.070-.085*t+.006*i]),.009,i%2?'3e2419':'523326','head',true);
      }
      if(!female && !['clerk','peon'].includes(id)){
        for(let i=0;i<3;i++)thread(curve(10,t=>[s*(.009+.074*t),.813-.012*sin(t*PI)+.008*t+i*.004,.153-.026*t*t]),.004,id==='archivist'?'e0cfaa':id==='old_man'?'77a355':ink,'head',true);
      }
    }
    if(!spirit && !avian && id!=='cat'){
      // Welts, stitched toe caps and pleated muslin.
      hem(s*.09,.025,.04,.053,.093,.004,'87543a',foot);
      thread(curve(9,t=>[s*.09+.04*cos(t*PI),.057+.009*sin(t*PI),.078+.026*sin(t*PI)]),.003,trim,foot);
      if(!female){
        fabric([[.231,.045,.051,.7],[.258,.072,.085],[.305,.082,.098],[.38,.083,.098],[.436,.06,.071,.8]],40,id==='nyara'?'314261':'e4cf9e',thigh,.0022,s*.084);
        hem(s*.084,.254,0,.068,.08,.003,trim,thigh);
      }
    }
    if(avian){
      const owl=id==='owl';
      for(let row=0;row<3;row++)for(let j=0;j<5;j++)plume(s*(.116+.022*j),.745-row*.071,.078+.011*(row+1),.019,.127+(.015*j),s*.028,owl?['987452','72503b','c19860'][(j+row)%3]:['1b3952','286167','3a5269'][(j+row)%3],arm);
      for(let row=0;row<3;row++)for(let j=0;j<3;j++)plume(s*(.014+j*.035),.738-row*.054,.119+.006*(3-row),.024,.088,s*.008,owl?(j%2?'e3c487':'b9935b'):(j%2?'375c6a':'264253'),'chest');
      for(let i=0;i<7;i++)plume(s*(.02+.016*i),.929+.014*sin(i*.5),.125-.002*i,.011,.046,s*.023,owl?linen:'467683','head');
      if(owl)loop(s*.059,.875,.143,.054,.06,.007,'e2b467');
      for(let j=-1;j<=1;j++)thread([[s*.09+j*.022,.047,.09],[s*.09+j*.026,.034,.131],[s*.09+j*.03,.014,.142]],.007,gold,foot,true);
    }
    if(id==='cat'){
      bead([s*.041,.814,.157],[.053,.034,.023],'f1d9ac');
      for(let k=0;k<4;k++){
        const y=.817-k*.008;
        thread(curve(8,t=>[s*(.066+.158*t),y+(1.5-k)*.02*t+.015*sin(t*PI),.172-.022*t]),.0018,linen,'head',true,4);
        bead([s*(.048+.015*(k%2)),y,.181],[.003,.003,.002],ink);
      }
      for(let j=0;j<4;j++)plume(s*(.026+j*.024),.978-j*.005,.074+j*.002,.014,.054,s*.006,'713622','head');
      for(let i=0;i<6;i++)plume(s*(.012+i*.021),.721,.138-.002*i,.023,.18-i*.012,s*.016,i%2?'dfba7c':'fbe2b3','chest');
      for(let y of [.62,.65,.68])hem(.181*s,y,0,.058,.06,.007,'843d21',arm);
    }
    if(id==='byakoron'){
      for(let j=0;j<6;j++)plume(s*(.055+j*.013),.848-.012*j,.137-j*.004,.013,.077,s*.02,j%2?'caaf78':'f6e2b3','head');
      for(let j=0;j<6;j++)thread(curve(8,t=>[s*(.007+j*.008)*(1-.7*t),.768-.153*t+j*.006,.192-.043*t+.005*sin(t*PI*3)]),.0045,j%2?'edd7a4':'b99967','head',true);
      thread(curve(8,t=>[s*(.103+t*.128),.87+.01*sin(t*PI),.05-.007*t]),.008,'ad735b','head',true);
    }
    if(female){
      for(let j=0;j<3;j++)hem(s*.23,.402+j*.011,.057,.038,.036,.004,j%2?ruby:gold,wrist);
      loop(s*.143,.806,.04,.012,.021,.003,gold);
      for(let i=0;i<5;i++)bead([s*(.025+i*.016),.965-.002*i*i,-.088],[.015,.017,.015],i%2?'f1bd61':'fff2c7');
    }
  }
  if(coat){
    const w=big?.194:.157;
    // Curved waistcoat skirt, sprung collar, piped button stand and pocket-watch chain.
    if(!['old_man','tea_seller','peon','clerk'].includes(id)){
      fabric([[.425,w*.83,.114,.7],[.438,w*.86,.12],[.5,w*.88,.125],[.59,w*1.02,.127],[.668,w,.13],[.72,w*1.085,.126],[.743,w*.93,.107]],48,coat,'spine',.0018);
      for(const y of [.433,.446])hem(0,y,0,w*.86,.121,.0025,trim,'spine');
      for(let s of [-1,1]){
        thread([[s*.116,.748,.092],[s*.077,.706,.115],[s*.018,.637,.141],[s*.016,.46,.12]],.004,trim,'spine');
        thread(curve(12,t=>[s*w*(.61+.16*sin(t*PI)),.438+.284*t,-.082-.013*sin(t*PI)]),.003,trim,'spine');
      }
      for(let j=0;j<5;j++)bead([0,.49+.043*j,.136],[.009,.009,.005],gold,'spine');
      thread(curve(15,t=>[.009+.116*t,.593-.044*sin(t*PI),.146-.041*t*t]),.003,gold,'spine');
      loop(.104,.581,.122,.021,.021,.004,gold,'spine');
      bead([.104,.581,.121],[.018,.018,.004],linen,'spine');
      thread([[.104,.593,.127],[.104,.581,.127],[.114,.581,.127]],.002,ink,'spine');
    }
    hem(0,.734,0,.137,.123,.011,trim,'chest');
    if(id==='nyara'||id==='peon'){
      hem(0,.984,-.011,.124,.11,.007,trim,'head');
      bead([0,.987,.104],[.024,.017,.008],gold);
      for(let i=0;i<5;i++)thread(curve(8,t=>[(i-2)*.045*(1-t),.983+.027*sin(t*PI*.5),.097*(1-t)]),.002,trim);
    }
    if(['clerk','peon','tea_seller','archivist','old_man'].includes(id)){
      const x=id==='tea_seller'?-.085:.075;
      thread(curve(14,t=>[x,.458+.266*t,.145-.046*(2*t-1)**2]),.006,trim,'spine');
      for(let j=0;j<6;j++)bead([x,.48+j*.04,.146-.034*((j-3)/3)**2],[.006,.006,.006],gold,'spine');
      if(id==='peon'||id==='old_man'){
        for(let s of [-1,1])thread([[.16+s*.046,.50,-.113],[.16+s*.046,.39,-.113],[.16+s*.046,.362,-.096]],.009,'ad7746','hips');
        loop(.16,.428,-.117,.028,.021,.004,gold,'hips');
      }
    }
    if(id==='old_man')for(let j=-7;j<=7;j++)thread(curve(14,t=>[j*.011*(1-.65*t)+.008*sin(t*11+j),.789-(.62-.01*Math.abs(j))*t,.143+.014*sin(t*PI*2+j*.16)]),.006,j%2?'81ad46':'507e36','chest',true);
  }
  if(id==='cat'){
    bead([0,.834,.18],[.024,.014,.01],'814137');
    loop(0,.694,.163,.025,.023,.005,gold,'chest');
    bead([0,.669,.168],[.024,.026,.018],gold,'chest');
  }
  if(female){
    const border=id==='archive_assistant'?'226357':ruby,cloth=id==='charu'?'da822d':'f2d8a1';
    fabric([[.085,.168,.131],[.117,.165,.13],[.263,.17,.137],[.406,.166,.136],[.49,.157,.133]],50,cloth,'hips',.002);
    for(let y of [.094,.105,.133,.148])hem(0,y,0,.17,.135,.004,y===.105?gold:border,'hips');
    for(let j=0;j<18;j++){
      const an=tau*j/18, x=.17*cos(an),z=.137*sin(an);
      thread([[x,.111,z],[x+.012*sin(an),.12,z-.012*cos(an)],[x,.13,z],[x-.012*sin(an),.12,z+.012*cos(an)],[x,.111,z]],.0022,border,'hips',false,4);
    }
    for(let j=-3;j<=3;j++)thread(curve(10,t=>[-.127+.258*t+.011*j,.747-.285*t,.14+.017*sin(t*PI)]),.008,Math.abs(j)===2?gold:border,'chest');
    thread(curve(20,t=>[(t-.5)*.21,.754-.081*sin(t*PI),.146]),.003,gold,'chest');
    for(let j=0;j<9;j++)bead([.024*(j-4),.742-.07*sin((j+.5)*PI/9),.15],[.006,.009,.005],gold,'chest');
  }
  if(id==='brahmadaitya'){
    for(const z of [.149,.156])thread(curve(20,t=>[-.142+.302*t,.748-.261*t,.097+(.032+z*.56)*sin(t*PI*.86)]),.0036,linen,'chest');
    for(let j=0;j<=18;j++)bead([.013*(j-9),.746-.109*sin(j*PI/18),.152],[.009,.01,.009],j%4? '80402a':gold,'chest');
    for(let j=-1;j<=1;j++)thread([[-.041,.938+j*.009,.108],[0,.936+j*.009,.111],[.041,.938+j*.009,.108]],.003,linen);
    bead([0,.938,.118],[.006,.013,.004],ruby);
    for(let i=0;i<3;i++)hem(0,.995+.009*i,-.063,.049,.051,.004,gold,'head');
    fabric([[.326,.171,.1],[.42,.175,.127],[.47,.174,.143]],48,linen,'hips',.004);
    for(let y of [.338,.354])hem(0,y,0,.174,.114,.005,'b14532','hips');
  }
  if(id==='mecho_bhoot'){
    for(let i=0;i<12;i++)thread(curve(12,t=>[(i-5.5)*.021*(1+.39*t)+.02*sin(t*5+i),.948+.112*t+.016*sin(i),.061-.127*t+.024*cos(i)]),.014,i%2?'214f48':'172f2b','head',true);
    for(let i=0;i<8;i++)thread(curve(14,t=>[.043+.193*t,.409+i*.016+.003*sin(6*tau*t),.184+.005*cos(6*tau*t)]),.005,i%2?gold:'976c35','spine');
    for(let i=0;i<10;i++)plume(-.14+i*.03,.736,.136,.015,.054,-.009,i%2?'327176':mint,'chest');
    for(let i=0;i<3;i++)hem(0,.46+i*.015,0,.163,.126,.006,i%2?gold:'225558','hips');
  }
  if(id==='ghost'){
    for(let j=0;j<3;j++)loop(0,.863,.128+j*.002,.136+j*.011,.145+j*.01,.004,mint);
    for(let j=0;j<16;j++)thread(curve(16,t=>{
      const a=j*tau/16+t*.47,r=.13+t*.16;
      return [r*cos(a),.684-t*(.596+.04*sin(j*2)),.71*r*sin(a)];
    }),.005,j%2?'abefbb':'559e91','spine',true);
    for(let j=0;j<3;j++)hem(0,.177+.014*j,0,.255,.179,.005,mint,'spine');
  }
  if(spirit){
    // Wind-tossed black jata, a gaping lacquer mask and long asymmetrical tusks.
    const river=id==='mecho_bhoot',wraith=id==='ghost',eye=wraith?.864:.871;
    const deep=river?'102133':'210e20',fire=river?'65ffee':'ff430c',face=wraith?.158:.153;
    for(const mat of root.listMaterials()){
      const [r,g,b,a]=mat.getBaseColorFactor();
      if(g>=r*.91 && g>.15)mat.setBaseColorFactor([r*.19,g*.24,b*.33,a]);
    }
    for(const s of [-1,1]){
      for(let j=0;j<(wraith?6:4);j++){
        const sign=j%2?1:-1;
        thread(curve(22,t=>[s*(.09+(.109+j*.016)*t+.021*sin(t*10+j)),.893+j*.018+(.156+j*.01)*t+.041*sin(5*t+j),-.02-.147*t+sign*.028*cos(t*9)]),.023-j*.0019,j%2?deep:'251c30','head',true,8);
        thread(curve(19,t=>[s*(.12+.109*t+.026*sin(t*8+j)),.88+j*.012-(.196+j*.043)*t,.019-.097*t+.026*cos(t*8+j)]),.018,deep,'head',true);
      }
      const horn=curve(22,t=>river
        ? [s*(.096+.106*t),.931+.112*t+.026*sin(t*7),-.015-.11*t]
        : wraith?[s*(.091+.15*t+.026*sin(5*t)),.936+.193*t-.035*sin(7*t),-.06+.037*t]
        : [s*(.081+.117*sin(t*2.34)),.929+.201*t**1.57,-.006-.047*t+.025*sin(t*7)]);
      if(river)for(let j=0;j<5;j++){
        thread(curve(8,t=>[s*(.104+.074*t),.876-j*.012+(.077-.023*j)*t,.092-.091*t]),.007,'77bb9a','head',true);
        thread(curve(18,t=>[s*(.058+.155*t),.793-j*.002-.089*t+.034*sin(t*8+j*.45),.153-.02*t]),.0026,'72d4c4','head',true);
      }
      for(let i=1;i<horn.length;i++)thread([horn[i-1],horn[i]],.041*(1-i/23)**.78,i%4===0?'89513c':deep);
      bead([s*.057,eye,face-.013],[.058,.038,.022],'180e19');
      thread([[s*.009,eye+.007,face+.018],[s*.05,eye+.022,face+.018],[s*.107,eye+.05,face],[s*.151,eye+.057,.093]],.013,deep,'head',true);
      thread([[s*.021,eye-.006,face+.011],[s*.05,eye-.002,face+.016],[s*.091,eye+.014,face+.008]],.009,fire,'head',true);
      bead([s*.054,eye-.002,face+.023],[.005,.011,.004],'fff6a3');
      for(let j=0;j<3;j++)thread(curve(6,t=>[s*(.049+j*.014+.017*t),eye-.025-.033*t+.008*j,face+.002-.026*t]),.004,j===1?fire:deep,'head',true);
      thread(curve(10,t=>[s*(.041+.014*sin(t*PI)-.008*t),.801-.061*t,face+.019+.009*t]),.009,'fbdfaf','head',true,8);
      for(let j=0;j<3;j++)thread([[s*(.007+j*.011),.796,face+.02],[s*(.008+j*.011),.777,face+.022]],.005,linen,'head',true);
      for(let j=0;j<4;j++)thread(curve(10,t=>[s*(.211+.015*j+.008*sin(t*3)),.357-.082*t+j*.003,.074+.01*t+.037*t*t]),.006,linen,'hand.'+(s>0?'R':'L'),true);
    }
    bead([0,.788,face-.003],[.071,.034,.021],'230818');
    if(!river){
      bead([0,.953,.127],[.024,.041,.01],deep);
      bead([0,.953,.138],[.014,.028,.008],fire);
      bead([0,.953,.146],[.004,.02,.004],'fffccd');
    }
  }
  if(!pos.length)throw Error('No tailor pattern for '+id);
  const accessor=(type,a)=>doc.createAccessor().setType(type).setArray(a).setBuffer(buffer);
  const p=doc.createPrimitive().setMaterial(doc.createMaterial('Woven details '+id).setRoughnessFactor(.77).setDoubleSided(true))
    .setIndices(accessor('SCALAR',new Uint16Array(tri)))
    .setAttribute('POSITION',accessor('VEC3',new Float32Array(pos)))
    .setAttribute('NORMAL',accessor('VEC3',new Float32Array(normal)))
    .setAttribute('COLOR_0',accessor('VEC3',new Float32Array(colors)))
    .setAttribute('JOINTS_0',accessor('VEC4',new Uint16Array(joint)))
    .setAttribute('WEIGHTS_0',accessor('VEC4',new Float32Array(weights)));
  if(pos.length/3>65535)throw Error('Detail mesh exceeds index width');
  const node=doc.createNode('Tailoring_'+id).setMesh(doc.createMesh('Embroidery and silhouette').addPrimitive(p)).setSkin(skin);
  root.listScenes()[0].addChild(node);
  console.log(id,tri.length/3,'detail triangles');
}

'use strict';
// A5.148 3D 试玩：县城地图和事务所。走动、点击、对话仍由 PixelWorld 负责，这里只换画面、镜头和点选。
// 默认关闭；three.js 只在开启时下载。打不开或中途失去画面时自动回到 2D。
(() => {
  const LIB_URL=new URL('vendor/three/three.module.min.js?v=r170',document.currentScript.src).href,LIB=window.A5AssetCache?.url(LIB_URL)||LIB_URL,KEY='a5.view3d';
  const LW=640,LH=360,STEP=7/164;
  let T=null,loading=null;
  const px2=x=>(x-320)/32,pz2=y=>(y-176)*STEP;
  const mapX=x=>(x/LW-.5)*24,mapZ=y=>(y/LH-.47)*18;
  const mix=(a,b,t)=>a+(b-a)*t,clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  const rngOf=seed=>()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  const canvasOf=(w,h,paint)=>{const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);return c;};

  // 积木盒：同一种形状合成一次绘制，整张地图只有十几次绘制。
  function kit(){
    const rows={box:[],cyl:[],cone:[],ball:[],roof:[],lamp:[],pane:[]},group=new T.Group(),own=[];
    let ox=0,oz=0,grey=false;
    const col=c=>{const k=new T.Color(c);if(grey){const l=k.r*.3+k.g*.6+k.b*.1;k.lerp(new T.Color(l,l,l),.72).lerp(new T.Color('#8b8d86'),.25);}return k;};
    const put=(kind,x,y,z,w,h,d,c,ry=0,rx=0,rz=0)=>rows[kind].push([x+ox,y,z+oz,w,h,d,col(c),ry,rx,rz]);
    const k={
      at(x,z,g=false){ox=x;oz=z;grey=g;return k;},
      // y 是底面高度，和搭积木一样往上放。
      box:(x,y,z,w,h,d,c,ry,rx,rz)=>put('box',x,y+h/2,z,w,h,d,c,ry,rx,rz),
      cyl:(x,y,z,r,h,c,rx,rz)=>put('cyl',x,y+h/2,z,r*2,h,r*2,c,0,rx,rz),
      cone:(x,y,z,r,h,c,ry)=>put('cone',x,y+h/2,z,r*2,h,r*2,c,ry),
      ball:(x,y,z,r,c,sy=1)=>put('ball',x,y,z,r*2,r*2*sy,r*2,c),
      roof:(x,y,z,w,h,d,c,ry)=>put('roof',x,y,z,w,h,d,c,ry),
      lamp:(x,y,z,r,c='#e23b32')=>{put('lamp',x,y,z,r*2,r*1.8,r*2,c);put('cyl',x,y+r*.95,z,r*.7,.05,r*.7,'#d9a441');put('cyl',x,y-r*.95,z,r*.7,.05,r*.7,'#d9a441');},
      pane:(x,y,z,w,h,c='#cfe6df',ry=0)=>put('pane',x,y+h/2,z,w,h,.04,c,ry),
      sign(x,y,z,w,h,text,{bg='#a4262b',ink='#ffe6a8',glow=false,tilt=text?-.5:0}={}){
        const art=canvasOf(256,Math.max(32,Math.round(256*h/w)),(g,W,H)=>{g.fillStyle=grey?'#6d6a64':bg;g.fillRect(0,0,W,H);g.strokeStyle=ink;g.lineWidth=8;g.strokeRect(8,8,W-16,H-16);g.fillStyle=grey?'#d6d2c8':ink;g.textAlign='center';g.textBaseline='middle';
          g.font='700 '+Math.min(H*.66,W/Math.max(1,[...text].length)*.86)+'px "Noto Sans SC",sans-serif';g.fillText(text,W/2,H/2+4);});
        const m=new T.Mesh(new T.PlaneGeometry(w,h),glow?new T.MeshBasicMaterial({map:tex(art)}):new T.MeshLambertMaterial({map:tex(art)}));m.position.set(x+ox,y,z+oz);m.rotation.x=tilt;group.add(m);own.push(m);return m;
      },
      build(){
        const geo={box:new T.BoxGeometry(1,1,1),cyl:new T.CylinderGeometry(.5,.5,1,14),cone:new T.ConeGeometry(.5,1,4,1),ball:new T.IcosahedronGeometry(.5,2),lamp:new T.SphereGeometry(.5,12,8),pane:new T.BoxGeometry(1,1,1),roof:prism()};
        geo.cone.rotateY(Math.PI/4);
        const mats={lamp:new T.MeshBasicMaterial(),pane:new T.MeshBasicMaterial()},base=new T.MeshLambertMaterial({flatShading:true});
        const M=new T.Matrix4(),Q=new T.Quaternion(),E3=new T.Euler(),P=new T.Vector3(),SC=new T.Vector3();
        for(const [kind,list] of Object.entries(rows)){
          if(!list.length){geo[kind].dispose();continue;}
          const mesh=new T.InstancedMesh(geo[kind],mats[kind]||base,list.length);
          list.forEach(([x,y,z,w,h,d,c,ry,rx,rz],i)=>{mesh.setMatrixAt(i,M.compose(P.set(x,y,z),Q.setFromEuler(E3.set(rx||0,ry||0,rz||0)),SC.set(w,h,d)));mesh.setColorAt(i,c);});
          mesh.castShadow=!mats[kind];mesh.receiveShadow=!mats[kind];mesh.frustumCulled=false;group.add(mesh);own.push(mesh);
        }
        return {group,mats};
      },
      group
    };
    return k;
  }
  // 人字屋顶：底面在 y=0，宽 1、高 1、深 1。
  function prism(){
    const g=new T.BufferGeometry(),a=[-.5,0,.5],b=[.5,0,.5],c=[.5,0,-.5],d=[-.5,0,-.5],e=[-.5,1,0],f=[.5,1,0];
    g.setAttribute('position',new T.BufferAttribute(new Float32Array([a,b,f,a,f,e,c,d,e,c,e,f,d,a,e,b,c,f,a,d,c,a,c,b].flat()),3));g.computeVertexNormals();return g;
  }
  function tex(canvas,pixel=false){
    const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;
    if(pixel){t.magFilter=T.NearestFilter;t.minFilter=T.NearestFilter;t.generateMipmaps=false;}else t.anisotropy=4;
    return t;
  }
  const plane=(w,d,map,x=0,y=0,z=0,flat=true)=>{const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshLambertMaterial({map}));if(flat)m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;return m;};

  /* ---------- 事务所 ---------- */
  function buildShop(){
    const scene=new T.Scene(),k=kit(),WALL=-1.25,TOP=5.1;
    const wood=canvasOf(1024,512,(g,W,H)=>{const r=rngOf(77);for(let y=0;y<16;y++)for(let x=-1;x<9;x++){const w=W/8,ox=(y%2)*w/2;g.fillStyle=`hsl(${25+r()*5},${42+r()*8}%,${41+r()*8}%)`;g.fillRect(x*w+ox,y*H/16,w-2,H/16-2);g.fillStyle='rgba(60,28,10,.13)';for(let i=0;i<3;i++)g.fillRect(x*w+ox+r()*w*.5,y*H/16+r()*26,w*.4,1.5);}});
    scene.add(plane(20,9.7,tex(wood),0,0,3.6));
    const rug=canvasOf(256,512,(g,W,H)=>{g.fillStyle='#a92026';g.fillRect(0,0,W,H);g.strokeStyle='#e2b053';g.lineWidth=9;g.strokeRect(20,20,W-40,H-40);g.lineWidth=3;g.strokeRect(36,36,W-72,H-72);g.fillStyle='#e2b053';g.textAlign='center';g.textBaseline='middle';g.font='700 120px "Noto Sans SC",serif';g.globalAlpha=.55;g.fillText('囍',W/2,H/2);});
    scene.add(plane(3.4,6.6,tex(rug),0,.02,5.1));
    const paper=canvasOf(512,256,(g,W,H)=>{g.fillStyle='#ddcfb4';g.fillRect(0,0,W,H);g.strokeStyle='rgba(150,120,80,.16)';for(let i=0;i<=W;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i,H);g.stroke();}for(let i=0;i<=H;i+=32){g.beginPath();g.moveTo(0,i);g.lineTo(W,i);g.stroke();}}),wall=tex(paper);
    // 墙只朝里可见：镜头转到侧面时，挡在前面的墙会自动让开。
    scene.add(plane(20,TOP,wall,0,TOP/2,WALL,false));
    for(const s of [-1,1]){const m=plane(9.7,TOP,wall,s*10,TOP/2,3.6,false);m.rotation.y=-s*Math.PI/2;scene.add(m);}
    const oak='#6b4128',dark='#4c2c1d',gold='#d9a441',red='#b8282d';
    k.box(0,0,WALL+.05,20,1.5,.1,'#7a4b30');k.box(0,1.5,WALL+.08,20,.12,.16,dark);k.box(0,TOP-.2,WALL+.12,20,.3,.24,dark);
    for(let x=-9.5;x<10;x+=1)k.box(x,0,WALL+.11,.05,1.5,.04,'#613a25');
    for(let x=-9;x<10;x+=3)k.box(x,TOP-.13,WALL+.25,.3,.16,.06,gold);
    // 牵线板
    const board=canvasOf(880,480,(g,W,H)=>{
      g.fillStyle='#c98f4e';g.fillRect(0,0,W,H);const r=rngOf(9);for(let i=0;i<900;i++){g.fillStyle=r()>.5?'rgba(255,220,160,.2)':'rgba(90,50,20,.18)';g.fillRect(r()*W,r()*H,4,4);}
      const at=[[120,130],[300,90],[560,100],[760,140],[220,340],[450,300],[660,350]];
      g.strokeStyle='#d3262c';g.lineWidth=6;for(const [a,b,c] of [[0,1,30],[1,5,50],[2,3,40],[4,5,60],[5,6,50],[2,6,20]]){const [x,y]=at[a],[u,v]=at[b];g.beginPath();g.moveTo(x,y-40);g.quadraticCurveTo((x+u)/2,(y+v)/2+c,u,v-40);g.stroke();}
      at.forEach(([x,y],i)=>{g.save();g.translate(x,y);g.rotate((r()-.5)*.16);g.fillStyle='#fffaf0';g.fillRect(-46,-58,92,116);g.fillStyle=['#cfe0d6','#efd2c4','#d6d6ea','#f0e2b8'][i%4];g.fillRect(-36,-48,72,74);g.fillStyle='#6a4a3c';g.beginPath();g.arc(0,-18,15,0,7);g.fill();g.beginPath();g.ellipse(0,20,26,20,0,Math.PI,0);g.fill();g.fillStyle='#c22b30';g.beginPath();g.arc(0,-56,7,0,7);g.fill();g.restore();});
    });
    k.box(0,2.02,WALL+.09,4.7,2.6,.12,dark);const bd=plane(4.4,2.3,tex(board),0,3.32,WALL+.17,false);scene.add(bd);
    for(const s of [-1,1]){
      k.sign(s*2.75,3.3,WALL+.12,.46,2.2,'');
      for(const [i,ch] of [...(s<0?'天作之合':'百年好合')].entries()){const m=plane(.36,.36,tex(canvasOf(64,64,g=>{g.fillStyle='#a4262b';g.fillRect(0,0,64,64);g.fillStyle='#ffe6a8';g.font='700 54px "Noto Sans SC",serif';g.textAlign='center';g.textBaseline='middle';g.fillText(ch,32,35);})),s*2.75,4.05-i*.5,WALL+.14,false);scene.add(m);}
      // 窗
      k.box(s*4.4,2,WALL+.06,2,2.3,.1,dark);
      for(const [dx,y] of [[-.46,2.12],[.46,2.12],[-.46,3.2],[.46,3.2]])k.pane(s*4.4+dx,y,WALL+.13,.84,.98);
    }
    // 档案柜
    k.box(-7,0,-.72,2.5,3.5,.95,oak);k.box(-7,3.5,-.72,2.7,.12,1.1,dark);
    for(let r=0;r<4;r++)for(let c=0;c<4;c++){const x=-7.9+c*.6,y=.22+r*.8;k.box(x,y,-.22,.52,.7,.06,'#8a5736');k.box(x,y+.36,-.18,.24,.16,.03,'#fff2d2');k.box(x,y+.16,-.16,.12,.05,.05,gold);}
    k.cyl(-7.5,3.62,-.7,.2,.5,'#5f9e8f');for(const [x,y] of [[-.1,.75],[.12,.95],[.02,1.2]]){k.box(-7.5+x,4.05,-.7,.04,y-.35,.04,'#5b3a26');k.ball(-7.5+x,3.7+y,-.7,.11,'#e2565a');}
    k.box(-6.4,3.62,-.7,.55,.35,.4,'#b8894c');
    // 电话与喜账的柜台
    k.box(6.6,0,-.45,3.3,1.35,1.1,oak);k.box(6.6,1.35,-.45,3.6,.13,1.35,'#8a5736');for(const x of [5.6,6.6,7.6])k.box(x,.25,.12,.85,.85,.05,'#7d4d31');
    k.box(5.9,1.48,-.4,.6,.22,.45,red);k.box(5.9,1.7,-.4,.78,.14,.2,'#d2383d');k.cyl(5.9,1.6,-.2,.13,.14,'#fff0d6',Math.PI/2-.5);
    k.box(6.95,1.48,-.35,.85,.09,.6,'#8f1d22');k.box(6.95,1.57,-.35,.78,.03,.54,'#fff7e6');k.cyl(7.9,1.48,-.5,.13,.3,'#f3ead8');k.box(7.9,1.7,-.5,.04,.4,.04,'#333');
    const pennant=plane(1.2,1.5,tex(canvasOf(160,200,(g,W,H)=>{g.fillStyle='#b8282d';g.beginPath();g.moveTo(0,0);g.lineTo(W,0);g.lineTo(W,H-34);g.lineTo(W/2,H);g.lineTo(0,H-34);g.fill();g.strokeStyle='#e8b64c';g.lineWidth=7;g.stroke();g.fillStyle='#ffe6a8';g.font='700 34px "Noto Sans SC",serif';g.textAlign='center';g.fillText('良缘',W/2,76);g.fillText('永结',W/2,122);})),7.3,3.6,WALL+.1,false);pennant.material.transparent=true;scene.add(pennant);
    // 茶桌
    const table=(x,z,seats)=>{k.box(x,.72,z,2,.12,1.15,'#7a4a30');k.box(x,.6,z,1.8,.12,1,dark);for(const a of [-.85,.85])for(const b of [-.42,.42])k.box(x+a,0,z+b,.13,.62,.13,dark);
      k.box(x,.84,z,.95,.05,.55,'#2f6a58');k.ball(x-.05,1.03,z,.17,'#e9f1ec',.85);k.cyl(x+.16,1.0,z,.04,.05,'#e9f1ec',0,1.1);for(const [a,b] of [[-.34,.12],[.32,.14],[.3,-.14]])k.cyl(x+a,.89,z+b,.07,.1,'#fbfbf4');
      for(const [a,b] of seats){k.box(x+a,.38,z+b,.62,.1,.62,'#a3683f');for(const p of [-.23,.23])for(const q of [-.23,.23])k.box(x+a+p,0,z+b+q,.08,.38,.08,dark);}};
    table(-3.4,3.75,[[-1.5,0],[1.5,0]]);table(8,3.3,[[0,-1.05],[0,1.05]]);
    // 猫窝与红豆
    const c=[px2(440),pz2(286)];k.cyl(c[0],0,c[1],.62,.16,'#c59a5f');k.cyl(c[0],.1,c[1],.5,.1,'#f3dfb7');k.ball(c[0],.36,c[1],.4,'#e8923a',.62);k.ball(c[0]-.34,.46,c[1]+.12,.23,'#f0a04a');
    for(const a of [-.45,-.24])k.cone(c[0]+a,.6,c[1]+.12,.08,.16,'#d97c25');k.ball(c[0]-.4,.42,c[1]+.32,.07,'#fff1da');k.cyl(c[0]+.35,.24,c[1]+.22,.07,.42,'#d97c25',0,1.2);k.box(c[0]-.32,.3,c[1]+.18,.3,.05,.2,red);
    // 角落摆设
    const plant=(x,z)=>{k.cyl(x,0,z,.32,.55,'#b0643c');for(const [a,y,b,r] of [[0,1.05,0,.45],[.25,1.4,.1,.34],[-.25,1.35,-.08,.36],[0,1.75,0,.3]])k.ball(x+a,y,z+b,r,y>1.3?'#4f9160':'#3c7a50');};
    plant(-9.2,.1);plant(9.2,.2);plant(-9.2,7);
    k.box(-9.3,0,4,.8,.5,2.6,'#8a5736');k.box(-9.3,.5,4,.75,.16,2.5,'#b8444a');k.box(-9.75,.5,4,.12,.9,2.6,'#7a4a30');
    for(const [x,z] of [[-8.6,-.3],[8.7,-.3],[-3.4,2.6],[4.4,3.2]]){const y=x===-3.4||x===4.4?4.35:4;k.cyl(x,y+.35,z,.015,TOP-y-.35,'#7a2a22');k.lamp(x,y,z,.36);k.box(x,y-.75,z,.05,.38,.05,gold);}
    // 门槛
    k.box(-3,0,8.3,.35,.35,.35,dark);k.box(3,0,8.3,.35,.35,.35,dark);k.box(0,0,8.3,5.7,.12,.3,dark);
    k.box(-6.6,0,8.3,6.8,.24,.18,'#7a4b30');k.box(6.6,0,8.3,6.8,.24,.18,'#7a4b30');
    const {group,mats}=k.build();scene.add(group);
    const hemi=new T.HemisphereLight('#fff3dc','#8a5f45',1.7),sun=new T.DirectionalLight('#fff0d2',1.9);sun.position.set(-5,11,9);sun.target.position.set(0,0,3);scene.add(hemi,sun,sun.target);
    const lamps=[[-3.4,3.9,2.8],[4.4,3.9,3.4]].map(p=>{const l=new T.PointLight('#ffb060',0,13,1.4);l.position.set(...p);scene.add(l);return l;});
    shade(sun,11);
    const B=(x,y,z,w,h,d)=>new T.Box3(new T.Vector3(x-w/2,y,z-d/2),new T.Vector3(x+w/2,y+h,z+d/2));
    const props={prop_board:[B(0,2,WALL+.1,4.7,2.6,.4),[0,4.55,WALL+.2]],prop_cabinet:[B(-7,0,-.7,2.6,3.7,1.1),[-7,3.1,-.1]],prop_ledger:[B(6.6,0,-.45,3.6,2,1.4),[6.6,2.1,0]],prop_cat:[B(c[0],0,c[1],1.3,.9,1.2),[c[0],1,c[1]]],prop_door:[B(0,0,8,5.6,.5,1.2),[0,.6,8]]};
    return {scene,props,feet:(x,y)=>[px2(x),pz2(y)],back:([x,z])=>[x*32+320,z/STEP+176],center:[0,1.35,2.7],dist:19.6,pitch:.5,range:.95,min:.45,
      mood(p){const night=p===2;scene.background=new T.Color(night?'#1b1322':'#2a1c18');hemi.intensity=[1.8,1.75,.95][p];sun.intensity=[1.9,1.6,.35][p];sun.color.set(['#fff0d2','#ffdba6','#9db2ff'][p]);for(const l of lamps)l.intensity=night?34:6;mats.pane.color.set(['#dff5ee','#ffdf9e','#33456f'][p]);mats.lamp.color.set(night?'#ffffff':'#e9d8d2');}};
  }

  /* ---------- 县城地图 ---------- */
  const river=x=>.05+Math.sin(x*.42+.6)*.42;
  function landmark(k,id){
    const win=(w,y,z,n,c)=>{for(let i=0;i<n;i++)k.pane((i-(n-1)/2)*(w/n),y,z,Math.min(.3,w/n*.6),.3,c);};
    const house=(w,h,d,wall,roof,x=0,z=0)=>{k.box(x,0,z,w,h,d,wall);k.roof(x,h,z,w+.36,.62,d+.46,roof);k.box(x,h+.55,z,w+.44,.1,.12,'#3b3a3a');k.box(x,0,z+d/2+.02,.4,.62,.06,'#5a3524');for(const s of [-1,1])k.pane(x+s*w*.32,.38,z+d/2+.02,.32,.34,'#ffe0a0');};
    const awning=(y,z,w,a,b)=>{const n=8;for(let i=0;i<n;i++)k.box((i-(n-1)/2)*w/n,y,z,w/n,.07,.7,i%2?a:b,0,.38);};
    const block=(w,h,d,wall,rows,cols,trim='#f3ead8')=>{k.box(0,0,0,w,h,d,wall);k.box(0,h,0,w+.12,.12,d+.12,trim);for(let r=0;r<rows;r++)win(w,.35+r*((h-.4)/rows),d/2+.02,cols,'#ffe6b0');k.box(0,0,d/2+.03,.42,.34,.06,'#4a3a34');};
    const stall=(x,z,a,b,w=1.1)=>{for(const s of [-1,1])for(const q of [-.3,.3])k.box(x+s*w*.45,0,z+q,.06,.95,.06,'#6b4a34');for(let i=0;i<6;i++)k.box(x+(i-2.5)*w/6,.95,z,w/6,.07,.95,i%2?a:b,0,.22);k.box(x,0,z+.05,w*.9,.42,.5,'#9a6a42');for(let i=0;i<5;i++)k.ball(x+(i-2)*w*.17,.48,z+.12,.09,['#e2553f','#f0a836','#7fb04b','#e8d14a','#c84a6a'][i]);};
    const tree=(x,z,s=1,c='#4d8d4e')=>{k.cyl(x,0,z,.09*s,.5*s,'#6b4a34');k.ball(x,.85*s,z,.45*s,c);k.ball(x+.22*s,.68*s,z+.12*s,.3*s,'#62a35a');};
    const neon=(wall,line,text)=>{k.box(0,0,0,2.3,1.35,1.3,wall);k.box(0,1.35,0,2.4,.1,1.4,'#2b2230');for(const y of [.05,1.28])k.pane(0,y,.68,2.34,.05,line);k.pane(-1.16,.05,.68,.05,1.25,line);k.pane(1.16,.05,.68,.05,1.25,line);k.box(0,0,.67,.5,.6,.04,'#171218');k.sign(0,1.0,.7,1.5,.52,text,{bg:'#1d1523',ink:line,glow:true});};
    switch(id){
      case 'shop':house(2.1,1.25,1.3,'#c4473d','#8e2a26');k.sign(0,2.35,.35,.8,.8,'囍',{glow:true});k.box(0,1.7,.3,.1,.5,.06,'#5a3524');for(const s of [-1,1]){k.lamp(s*.95,1,.85,.17);k.lamp(s*.55,1.05,.9,.13);}break;
      case 'market':stall(-.65,.15,'#2f8f7c','#fff3d8');stall(.65,.15,'#2f8f7c','#fff3d8');k.box(0,0,-.6,2.5,1,.6,'#d9c6a0');k.box(0,1,-.6,2.7,.12,.8,'#7a4a30');break;
      case 'park':k.cyl(0,0,0,.95,.16,'#cfc3ab');for(let i=0;i<6;i++)k.cyl(Math.cos(i*1.047)*.68,.16,Math.sin(i*1.047)*.68,.06,.9,'#b8282d');k.cone(0,1.05,0,1.15,.62,'#c03a34',.4);k.cone(0,1.5,0,.6,.5,'#c03a34',.4);k.ball(0,2.02,0,.1,'#e8b64c');tree(-1.3,.2,1);tree(1.3,-.2,1.15);tree(1.1,.7,.7,'#7aac4c');break;
      case 'milktea':house(1.9,1,1.1,'#f2dfc4','#c9655a',0,-.15);awning(.92,.6,1.9,'#d9484a','#fff3e2');k.cyl(0,1.75,0,.3,.7,'#d8a878');k.cyl(0,2.45,0,.33,.07,'#fff8ee');k.box(.1,2.4,0,.06,.6,.06,'#d9484a',0,0,-.15);for(const [x,z] of [[-.12,.27],[.1,.28],[0,.29]])k.ball(x,1.9+Math.abs(x)*.6,z,.05,'#3a2118');break;
      case 'teachers':block(2.2,1.7,1.1,'#b8584a',3,6);k.box(0,1.8,.1,.62,.6,.62,'#f3ead8');k.cyl(0,1.98,.42,.22,.05,'#fffaf0',Math.PI/2);k.box(0,2.08,.46,.04,.16,.02,'#333');k.cone(0,2.4,.1,.5,.35,'#8e2a26');break;
      case 'industrial':k.box(0,0,0,2.3,.95,1.2,'#8b979c');for(let i=0;i<3;i++)k.roof(-.77+i*.77,.95,0,.77,.4,1.2,'#6e7c84',0);for(const x of [.55,.95]){k.cyl(x,.9,-.35,.13,1.5,'#a9563f');k.cyl(x,2.1,-.35,.14,.14,'#f3ead8');}win(2.2,.4,.62,6,'#ffe0a0');break;
      case 'station':k.box(0,0,-.35,2.3,1.05,.7,'#e4dcc8');k.box(0,1.05,0,2.6,.12,1.6,'#2f7f8a');for(const s of [-1,1])k.cyl(s*1.15,0,.65,.05,1.05,'#7a7a7a');k.box(-.1,.14,.5,1.35,.5,.5,'#e08a3c');k.box(-.1,.4,.5,1.38,.16,.52,'#dff0f2');for(const x of [-.55,.35])k.cyl(x,.02,.76,.13,.08,'#222',Math.PI/2);k.sign(0,1.42,.1,1.3,.36,'客运站',{bg:'#2f7f8a',ink:'#ffffff'});break;
      case 'mahjong':house(2.1,1.05,1.2,'#9c9a86','#4b5a55');k.box(.35,1.45,.35,.7,.95,.3,'#f8f4e6');k.box(.35,1.45,.16,.7,.95,.12,'#3f8f6a');k.sign(.35,1.93,.51,.56,.72,'中',{bg:'#f8f4e6',ink:'#c8322f'});break;
      case 'teahouse':house(2.1,1.15,1.2,'#e6d6b4','#3f7a66');k.sign(-.55,2,.3,.62,.72,'茶',{bg:'#8a5232'});tree(1.25,-.3,1.5,'#3f7f48');k.lamp(.95,.95,.8,.14);k.lamp(-.95,.95,.8,.14);break;
      case 'nightmarket':stall(-.8,.35,'#c4326b','#ffd98a',1);stall(.45,.45,'#e07a2f','#fff0c8',1);stall(-.15,-.65,'#7c4fa3','#ffd9ef',1);for(let i=0;i<7;i++)k.lamp(-1.2+i*.4,1.5+Math.abs(i-3)*.07,.1,.1,i%2?'#ffb13c':'#e23b32');for(const s of [-1,1])k.box(s*1.3,0,.1,.06,1.75,.06,'#5b4a44');break;
      case 'nightclub':neon('#4b356b','#d58bff','★');break;
      case 'ktv':neon('#7c2f55','#ff8fc4','KTV');break;
      case 'morning_alley':stall(0,.25,'#c23b34','#fff3d8',1.9);house(1.5,.95,.7,'#cdbb98','#6b5a4c',0,-.65);for(let i=0;i<3;i++){k.cyl(.35,.46+i*.17,.4,.26,.14,'#d6a85e');k.cyl(.35,.6+i*.17,.4,.28,.03,'#a87a3c');}break;
      case 'creative_park':k.box(0,0,0,2.4,1.1,1.1,'#a84b38');k.box(0,1.1,0,2.5,.1,1.2,'#5b3428');win(2.3,.35,.57,5,'#cfeee6');for(let i=0;i<8;i++)k.cone(-1.1+i*.315,1.22-Math.sin(i/7*3.14)*.12,.66,.12,.2,['#f0b63c','#3f9a8a','#e2624e','#5a78c0'][i%4]);k.cyl(-.9,1.1,-.2,.22,.7,'#e0a23c');break;
      case 'river_jog':k.box(0,.02,.1,2.6,.05,1.3,'#5fa9c4');k.box(0,.42,.1,2.7,.1,.55,'#f3ead8');for(const s of [-1,1]){k.box(s*.7,.0,.1,.12,1.8,.12,'#fffaf0');for(let i=1;i<4;i++){const l=Math.hypot(i*.24,1.3-i*.05);k.box(s*.7+i*.13,.5,.1,.025,l*.92,.025,'#d9c9a5',0,0,Math.atan2(i*.26,1.2));k.box(s*.7-i*.13,.5,.1,.025,l*.92,.025,'#d9c9a5',0,0,-Math.atan2(i*.26,1.2));}}tree(-1.25,-.8,.8);tree(1.3,-.8,.9);break;
      case 'old_town_lane':house(1.05,1.05,1.1,'#d8cfbd','#4a4f52',-.75,-.1);house(1.05,1.25,1.1,'#cbbfa8','#4a4f52',.75,-.1);for(const s of [-1,1])k.box(s*.22,0,.65,.09,1.35,.09,'#7a3a2a');k.roof(0,1.3,.65,.85,.28,.45,'#3f4649');k.lamp(-1.15,.9,.65,.14);k.lamp(1.15,.9,.65,.14);break;
      case 'office_plaza':[[-.75,2,'#5f8fa3'],[0,2.9,'#7fb0c0'],[.75,1.6,'#537c90']].forEach(([x,h,c],n)=>{k.box(x,0,n===1?-.2:.1,.68,h,.75,c);k.box(x,h,n===1?-.2:.1,.74,.08,.8,'#e9f1f0');for(let r=0;r<h/.32-1;r++)for(const s of [-1,1])k.pane(x+s*.16,.2+r*.32,(n===1?-.2:.1)+.385,.22,.18,'#e9f6ff');});break;
      case 'bistro_alley':house(2,1,1.1,'#8a5b40','#5b3428',0,-.2);awning(.9,.55,2,'#7a2a36','#f0d9b0');for(const x of [-.65,.65]){k.cyl(x,0,1,.03,.4,'#444');k.cyl(x,.4,1,.22,.05,'#caa06a');k.cyl(x+.04,.45,1,.04,.14,'#8e1f35');}k.sign(0,1.75,.3,.62,.5,'♪',{bg:'#5b2430'});break;
      case 'police_compound':block(2.3,1.45,1,'#dfe8ee',2,6,'#2d5b9a');k.sign(0,1.82,.4,1.2,.46,'公安',{bg:'#2d5b9a',ink:'#ffffff'});k.ball(-.18,2.15,.4,.1,'#e04848');k.ball(.18,2.15,.4,.1,'#4a7fe0');break;
      case 'dock_billiards':k.box(0,0,0,2.2,1.1,1.2,'#2c6b52');k.box(0,1.1,0,2.35,.12,1.35,'#6b4128');win(2,.35,.62,4,'#ffe0a0');k.ball(0,1.75,.1,.52,'#26262b');k.sign(0,1.76,.62,.34,.34,'8',{bg:'#fffdf6',ink:'#222222'});break;
      case 'intl_district':block(2.2,1.3,1.1,'#c07a55',2,5);k.ball(0,1.95,0,.5,'#4d9ac4');for(const [x,y,z,r] of [[-.2,2.1,.32,.2],[.22,1.85,.36,.18],[.05,2.3,.2,.16]])k.ball(x,y,z,r,'#6fb35e');k.cyl(0,1.4,0,.08,.14,'#d9a441');break;
      case 'film_studio':k.box(0,0,0,2.3,1.35,1.2,'#3b3444');k.sign(0,.78,.62,1.5,.7,'▶',{bg:'#1f1a26',ink:'#ffe6a8',glow:true});for(let i=0;i<7;i++)k.box(-1+i*.333,1.42,.3,.333,.26,.2,i%2?'#222':'#fffaf0',0,0,.07);for(const s of [-1,1])k.cyl(s*1.05,0,.65,.05,.6,'#d9a441');break;
      default:house(2,1.1,1.2,'#d8cfbd','#6b5a4c');
    }
  }
  function buildMap(nodes){
    const scene=new T.Scene(),k=kit(),W=28,D=19;
    k.box(0,-1.1,0,W+.5,.7,D+.5,'#6d4a35');k.box(0,-.45,0,W+.1,.25,D+.1,'#8d6a49');
    const grass=canvasOf(1024,700,(g,w,h)=>{g.fillStyle='#86ab63';g.fillRect(0,0,w,h);const r=rngOf(5);for(let i=0;i<900;i++){g.fillStyle=['#7ca05b','#92b56d','#80a65f','#9bbb74'][i%4];g.beginPath();g.ellipse(r()*w,r()*h,8+r()*26,5+r()*14,r()*3,0,7);g.fill();}
      const X=x=>(x/W+.5)*w,Z=z=>(z/D+.5)*h,band=(off,c)=>{g.fillStyle=c;g.beginPath();for(let x=-14;x<=14;x+=.5)g.lineTo(X(x),Z(river(x)-off));for(let x=14;x>=-14;x-=.5)g.lineTo(X(x),Z(river(x)+off));g.fill();};
      g.fillStyle='#cdbf9f';for(const z of [-4.75,4.55])g.fillRect(0,Z(z-.42),w,Z(.84)-Z(0));for(const x of [-7.2,0,7.2].map(v=>v===0?2.4:v))g.fillRect(X(x-.38),Z(-4.8),X(.76)-X(0),Z(4.8)-Z(-4.8));
      g.strokeStyle='rgba(255,250,235,.75)';g.lineWidth=2;g.setLineDash([14,14]);for(const z of [-4.75,4.55]){g.beginPath();g.moveTo(0,Z(z));g.lineTo(w,Z(z));g.stroke();}
      band(1.02,'#e3d3a2');band(.82,'#4a8fae');band(.6,'#57a0bd');});
    const ground=plane(W,D,tex(grass),0,-.19,0);scene.add(ground);
    // 流动的水面
    const flow=canvasOf(256,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='rgba(235,250,255,.55)';g.lineWidth=2;const r=rngOf(3);for(let i=0;i<9;i++){const x=r()*w,y=6+r()*(h-12);g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+14,y-4,x+30,y);g.stroke();}}),wt=tex(flow);wt.wrapS=T.RepeatWrapping;wt.repeat.set(6,1);
    const pos=[],uv=[],idx=[];for(let i=0;i<=56;i++){const x=-14+i*.5;for(const s of [-1,1]){pos.push(x,-.17,river(x)+s*.78);uv.push(i/56,(s+1)/2);}if(i<56){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}}
    const rg=new T.BufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute(pos,3));rg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));rg.setIndex(idx);const water=new T.Mesh(rg,new T.MeshBasicMaterial({map:wt,transparent:true,depthWrite:false}));scene.add(water);
    for(const x of [-7.2,2.4,7.2]){const z=river(x);k.box(x,-.08,z,1,.16,2.3,'#d8c9a8');for(const s of [-1,1]){k.box(x+s*.48,.08,z,.08,.26,2.3,'#b8a582');for(const q of [-1.05,0,1.05])k.box(x+s*.48,.08,z+q,.14,.4,.14,'#efe3c6');}}
    const boxes=new Map(),base=-.19;
    for(const n of nodes){const x=mapX(n.x),z=mapZ(n.y);k.at(x,z,n.locked);k.box(0,base,.05,2.9,.12,2.1,n.locked?'#a9a797':'#d9cba8');landmark(k,n.id);boxes.set(n.id,new T.Box3(new T.Vector3(x-1.4,-.2,z-1),new T.Vector3(x+1.4,2.3,z+1.1)));}
    k.at(0,0);
    // 民居和树，避开地标、道路和江面
    const r=rngOf(2024),taken=nodes.map(n=>[mapX(n.x),mapZ(n.y),2.15]);let homes=0,trees=0;
    for(let i=0;i<900&&(homes<16||trees<75);i++){
      const x=(r()-.5)*(W-1.4),z=(r()-.5)*(D-1.2),home=homes<16,gap=home?.95:.42;
      if(Math.abs(z-river(x))<1.15+gap||[-4.75,4.55].some(q=>Math.abs(z-q)<.45+gap)||[-7.2,2.4,7.2].some(q=>Math.abs(x-q)<.42+gap&&Math.abs(z)<5)||taken.some(([a,b,d])=>Math.hypot(x-a,(z-b)*1.25)<d*.72+gap))continue;
      // 地标正前方留给名牌
      if(nodes.some(n=>Math.abs(x-mapX(n.x))<1.5&&z>mapZ(n.y)&&z-mapZ(n.y)<2))continue;
      taken.push([x,z,home?.9:.35]);
      if(home){homes++;const c=['#e8dcc0','#dccdb0','#e6d3bd'][homes%3];k.box(x,base,z,1,.62,.75,c);k.roof(x,base+.62,z,1.2,.4,1,['#57605f','#7a4a3c','#5d6b62'][homes%3]);k.pane(x-.25,base+.2,z+.39,.2,.22,'#ffe0a0');k.pane(x+.25,base+.2,z+.39,.2,.22,'#ffe0a0');}
      else{trees++;const s=.7+r()*.6,c=['#4d8d4e','#5c9a52','#3f7f48','#7aa748'][trees%4];k.cyl(x,base,z,.07*s,.45*s,'#6b4a34');k.ball(x,base+.75*s,z,.4*s,c);if(trees%2)k.ball(x+.18*s,base+.55*s,z+.1,.26*s,'#6bab5c');}
    }
    for(let x=-12;x<=12;x+=4)for(const z of [-4.15,5.15]){k.cyl(x,base,z,.035,1,'#4a4a4a');k.pane(x,.8,z,.2,.14,'#fff0c0');}
    const {group,mats}=k.build();scene.add(group);
    // 公交车
    const b=kit();b.box(0,.1,0,1.5,.52,.6,'#2c7a58');b.box(0,.62,0,1.44,.06,.56,'#e9f1ec');b.box(0,.2,0,1.52,.07,.62,'#e8c152');for(const s of [-1,1])for(let i=0;i<4;i++)b.pane(-.5+i*.33,.33,s*.31,.24,.22,'#dff0f2');for(const x of [-.45,.45])for(const z of [-.27,.27])b.cyl(x,0,z,.13,.1,'#222',Math.PI/2);
    const bus=b.build();bus.group.position.set(0,base,4.75);scene.add(bus.group);
    const hemi=new T.HemisphereLight('#f4fbff','#7d9460',1.6),sun=new T.DirectionalLight('#fff',2.2);sun.position.set(-9,14,8);scene.add(hemi,sun);shade(sun,17);
    return {scene,boxes,center:[0,.2,.55],dist:29,pitch:.98,range:Infinity,min:.4,
      spin(t){bus.group.position.x=((t*1.6)%(W+3))-W/2-1.5;bus.group.visible=Math.abs(bus.group.position.x)<W/2-.6;wt.offset.x=-t*.05;},
      mood(p){scene.background=new T.Color(['#cfe6ea','#f3d3a4','#141d3a'][p]);hemi.intensity=[1.7,1.45,.55][p];sun.intensity=[2.1,2,.55][p];sun.color.set(['#fff4dd','#ffc988','#8fa6ff'][p]);
        for(const m of [mats,bus.mats]){m.pane.color.set(['#a9c3c4','#d8c08e','#ffffff'][p]);}mats.lamp.color.set(p===2?'#ffffff':'#d8ccc6');water.material.color.set(p===2?'#6f86c4':'#ffffff');}};
  }
  function shade(sun,r){sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:45});sun.shadow.bias=-.0008;sun.shadow.normalBias=.03;}

  /* ---------- 全街区 3D 广场（覆盖全部 21 个街区） ---------- */
  function buildStreet(sceneId){
    const scene=new T.Scene(),k=kit(),sc=window.GAME_CONFIG?.SCENES?.[sceneId]||{};
    const title=sc.shortName||sc.name||sceneId;
    const isNight=['nightclub','ktv','nightmarket','bistro_alley'].includes(sceneId);
    const isWater=['river_jog','dock_billiards'].includes(sceneId);
    const isGreen=['park','teachers','creative_park'].includes(sceneId);
    const isModern=['office_plaza','intl_district','film_studio','police_compound','station'].includes(sceneId);
    const seed=Array.from(sceneId).reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,17);
    const groundArt=canvasOf(1024,512,(g,W,H)=>{
      const r=rngOf(seed||7);
      const base=isNight?'#312c3c':isWater?'#b59872':isGreen?'#88a96a':isModern?'#c9cfd4':'#d7c8ab';
      g.fillStyle=base;g.fillRect(0,0,W,H);
      if(isGreen){
        g.fillStyle='#d4c5a3';g.fillRect(W*.08,H*.24,W*.84,H*.68);
        g.strokeStyle='#b8a580';g.lineWidth=6;g.strokeRect(W*.08,H*.24,W*.84,H*.68);
      }
      if(isWater){
        g.fillStyle='#4a8fae';g.fillRect(0,0,W,H*.18);
        g.fillStyle='#59a2bf';g.fillRect(0,H*.04,W,H*.09);
        g.fillStyle='#c9ab80';g.fillRect(0,H*.18,W,H*.04);
      }
      // 铺装地砖与纹理
      const stepX=isWater?64:48,stepY=isWater?24:40;
      g.strokeStyle=isNight?'rgba(255,210,245,.08)':isModern?'rgba(60,80,95,.12)':'rgba(90,62,36,.12)';
      g.lineWidth=2;
      for(let y=isWater?H*.22:0;y<H;y+=stepY){
        g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();
        const off=(Math.floor(y/stepY)%2)*stepX/2;
        for(let x=-stepX;x<W+stepX;x+=stepX){
          if(r()>.65){g.fillStyle=isNight?'rgba(255,255,255,.03)':'rgba(255,248,230,.12)';g.fillRect(x+off+2,y+2,stepX-4,stepY-4);}
        }
      }
      if(isNight){
        g.fillStyle='rgba(213,139,255,.16)';g.fillRect(0,H*.22,W,6);
        g.fillStyle='rgba(255,143,196,.12)';g.fillRect(0,H*.86,W,5);
      }
    });
    scene.add(plane(24,14,tex(groundArt),0,0,2.2));
    // 后方地标建筑（复用县城地标模型并放大为主景）
    const hero=kit();hero.at(0,0);landmark(hero,sceneId);
    const heroBuilt=hero.build();
    heroBuilt.group.scale.setScalar(2.25);heroBuilt.group.position.set(0,.02,-3.2);
    scene.add(heroBuilt.group);
    // 街区门头牌匾
    k.sign(0,4.6,-1.1,Math.min(4.6,Math.max(2.6,title.length*.62+1)),.76,title,{
      bg:isNight?'#261838':isModern?'#2b4d66':'#9e252a',
      ink:isNight?'#ffd6f0':'#ffe8ad',
      glow:isNight,tilt:-.12
    });
    // 两侧陪衬建筑、绿植、长椅与路灯
    const tree=(x,z,s=1)=>{k.cyl(x,0,z,.14*s,.9*s,'#6b4a34');k.ball(x,1.45*s,z,.75*s,isNight?'#2e574a':'#4c8e50');k.ball(x+.3*s,1.15*s,z+.18*s,.48*s,isNight?'#3b6b5c':'#63a45b');};
    const bench=(x,z,ry=0)=>{k.box(x,.34,z,1.5,.09,.48,'#8c5834',ry);k.box(x,.66,z-.18,1.5,.38,.08,'#7a4a2b',ry);for(const s of [-.6,.6])k.box(x+s,0,z,.1,.34,.42,'#463024',ry);};
    const post=(x,z)=>{k.cyl(x,0,z,.06,2.8,'#3f3a3a');k.box(x,2.75,z,.32,.08,.32,'#2c2828');k.lamp(x,2.52,z,.22,isNight?'#ff8fc4':'#ffcf7a');};
    for(const s of [-1,1]){
      // 两侧门面/矮墙
      k.box(s*10.2,0,-1.8,2.6,2.6,4.2,isNight?'#3d2e52':isModern?'#7898a8':'#dfd0b4');
      k.roof(s*10.2,2.6,-1.8,2.9,.85,4.5,isNight?'#261c36':isModern?'#4e6878':'#6e4336');
      for(let i=0;i<3;i++)k.pane(s*8.88,.9+i*.55,-1.8+(i-1)*1.1,.7,.42,isNight?'#ff9ee0':'#ffe5a8',s*Math.PI/2);
      tree(s*8.4,1.6,1.15);tree(s*8.8,5.8,.95);
      post(s*7.2,.4);post(s*7.2,5.6);
      bench(s*6.2,-0.6);
    }
    if(isGreen){tree(-4.8,-2.2,1.3);tree(4.8,-2.2,1.25);}
    // 节日/夜市横跨灯笼串
    if(isNight||['market','old_town_lane','teahouse','morning_alley'].includes(sceneId)){
      for(let i=-3;i<=3;i++)k.lamp(i*1.9,3.55+Math.abs(i)*.08,.4,.18,isNight?(i%2?'#d58bff':'#ff8fc4'):'#e23b32');
    }
    // 底部返回街口标识线
    k.box(0,0,8.2,4.4,.08,.26,isNight?'#5c3d7a':'#7a4b30');
    const {group,mats}=k.build();scene.add(group);
    // 临江街区动态水面条带
    let waterTex=null;
    if(isWater){
      const wf=canvasOf(256,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='rgba(240,252,255,.55)';g.lineWidth=2;const r=rngOf(13);for(let i=0;i<10;i++){const x=r()*w,y=8+r()*(h-16);g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+14,y-4,x+28,y);g.stroke();}});
      waterTex=tex(wf);waterTex.wrapS=T.RepeatWrapping;waterTex.repeat.set(5,1);
      const wm=new T.Mesh(new T.PlaneGeometry(24,2.4),new T.MeshBasicMaterial({map:waterTex,transparent:true,depthWrite:false}));
      wm.rotation.x=-Math.PI/2;wm.position.set(0,.02,-3.6);scene.add(wm);
    }
    // 轻量天气/氛围粒子（单次 Points 绘制：雨滴 / 花瓣 / 霓虹光点）
    const NPART=96,pPos=new Float32Array(NPART*3),pSeed=new Float32Array(NPART),pr=rngOf((seed||9)+31);
    for(let i=0;i<NPART;i++){pPos[i*3]=(pr()-.5)*22;pPos[i*3+1]=pr()*7.5;pPos[i*3+2]=(pr()-.5)*14+1.5;pSeed[i]=pr()*6.28;}
    const pGeo=new T.BufferGeometry();pGeo.setAttribute('position',new T.BufferAttribute(pPos,3));
    const pMat=new T.PointsMaterial({size:.16,transparent:true,opacity:.72,depthWrite:false,color:'#cfe8ff'});
    const particles=new T.Points(pGeo,pMat);particles.frustumCulled=false;scene.add(particles);
    const hemi=new T.HemisphereLight('#fff5e4','#706254',1.65),sun=new T.DirectionalLight('#fff2d6',1.95);
    sun.position.set(-7,13,9);sun.target.position.set(0,0,2.5);scene.add(hemi,sun,sun.target);
    const glowLights=[[-6.8,3,1],[6.8,3,1],[0,3.4,-1.2]].map(p=>{const l=new T.PointLight(isNight?'#f096ff':'#ffb866',0,15,1.4);l.position.set(...p);scene.add(l);return l;});
    shade(sun,13);
    const B=(x,y,z,w,h,d)=>new T.Box3(new T.Vector3(x-w/2,y,z-d/2),new T.Vector3(x+w/2,y+h,z+d/2));
    const props={prop_door:[B(0,0,8,5.6,.5,1.2),[0,.6,8]]};
    return {scene,props,feet:(x,y)=>[px2(x),pz2(y)],back:([x,z])=>[x*32+320,z/STEP+176],center:[0,1.25,2.5],dist:20.5,pitch:.48,range:1.05,min:.45,
      spin(t,st,off){
        if(waterTex)waterTex.offset.x=-t*.06;
        const rain=st?.weather==='rainy'||st?.weather==='rain';
        const show=!off&&(rain||isNight||isGreen||st?.period===2);
        particles.visible=show;
        if(!show)return;
        const arr=pGeo.attributes.position.array;
        if(rain){
          pMat.color.set('#b8dcff');pMat.size=.15;pMat.opacity=.72;
          for(let i=0;i<NPART;i++){arr[i*3+1]-=.22;arr[i*3]-=.04;if(arr[i*3+1]<.05){arr[i*3+1]=7.5;arr[i*3]=((i*1.73)%22)-11;}}
        }else if(isNight||st?.period===2){
          pMat.color.set(isNight?'#ff9ee0':'#ffd88a');pMat.size=.18;pMat.opacity=.62;
          for(let i=0;i<NPART;i++){arr[i*3+1]+=.012;arr[i*3]+=Math.sin(t+pSeed[i])*.008;if(arr[i*3+1]>7.2)arr[i*3+1]=.4;}
        }else{
          pMat.color.set('#ffd4dc');pMat.size=.18;pMat.opacity=.68;
          for(let i=0;i<NPART;i++){arr[i*3+1]-=.018;arr[i*3]+=Math.cos(t*.8+pSeed[i])*.014;if(arr[i*3+1]<.05)arr[i*3+1]=7.2;}
        }
        pGeo.attributes.position.needsUpdate=true;
      },
      mood(p){
        const night=p===2;
        scene.background=new T.Color(isNight?['#2a2240','#362448','#120d22'][p]:['#cde5eb','#f2cfa0','#141d38'][p]);
        hemi.intensity=[1.75,1.55,night?.78:1.2][p];
        sun.intensity=[2.0,1.65,.38][p];
        sun.color.set(['#fff3dc','#ffc98c','#8fa8ff'][p]);
        for(const l of glowLights)l.intensity=night?(isNight?38:30):(isNight?14:4);
        for(const m of [mats,heroBuilt.mats]){
          m.pane.color.set(isNight?['#e8b8ff','#ffd2ec','#ffffff'][p]:['#d6eef0','#ffdf9e','#fff2c2'][p]);
          m.lamp.color.set(night||isNight?'#ffffff':'#ebd8cf');
        }
      }};
  }

  /* ---------- 画面、镜头与点选 ---------- */
  class View{
    constructor(world){
      this.w=world;this.stages={};this.people=new Map();this.cam={yaw:0,pitch:.5,zoom:1};this.goal={yaw:0,pitch:.5,zoom:1};this.active=false;this.moved=false;
      const c=this.canvas=document.createElement('canvas');c.id='world3d';c.setAttribute('aria-hidden','true');c.hidden=true;world.canvas.before(c);
      this.r=new T.WebGLRenderer({canvas:c,antialias:true,powerPreference:'low-power'});
      this.r.shadowMap.type=T.PCFSoftShadowMap;this.r.shadowMap.autoUpdate=false;
      this.camera=new T.PerspectiveCamera(34,16/9,.5,130);this.ray=new T.Raycaster();this.v=new T.Vector3();
      c.addEventListener('webglcontextlost',e=>{e.preventDefault();this.dead=true;fallback('3D 画面中断，已切回 2D。');});
      this.input();this.fit=()=>this.size();this.ro=new ResizeObserver(this.fit);this.ro.observe(world.canvas);this.ro.observe(world.canvas.parentElement);
    }
    size(){
      const c=this.w.canvas,W=c.clientWidth,H=c.clientHeight;if(!W||!H)return;
      const eco=window.M3Tools.graphics.mode==='eco',dpr=Math.min(devicePixelRatio||1,eco?1:W<600?2:1.6);
      Object.assign(this.canvas.style,{left:c.offsetLeft+'px',top:c.offsetTop+'px',width:W+'px',height:H+'px'});
      this.r.setPixelRatio(dpr);this.r.setSize(W,H,false);this.camera.aspect=W/H;this.camera.updateProjectionMatrix();this.eco=eco;
    }
    input(){
      const el=this.w.canvas,down=new Map();let last=0,far=0,span=0;
      const on=(t,f,o)=>{el.addEventListener(t,f,o);(this.off||=[]).push(()=>el.removeEventListener(t,f,o));};
      on('pointerdown',e=>{if(!this.active)return;if(!down.size){far=0;this.moved=false;}down.set(e.pointerId,[e.clientX,e.clientY]);span=0;});
      const gap=()=>{const [a,b]=[...down.values()];return Math.hypot(a[0]-b[0],a[1]-b[1]);};
      const move=e=>{
        const p=down.get(e.pointerId);if(!p||!this.active)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];down.set(e.pointerId,[e.clientX,e.clientY]);
        if(down.size===2){const g=gap();if(span)this.zoom(g/span);span=g;this.moved=true;return;}
        far+=Math.hypot(dx,dy);if(far<7)return;this.moved=true;this.turn(-dx*.0065,e.pointerType==='touch'?0:dy*.004);
      };
      const up=e=>{down.delete(e.pointerId);span=0;last=e.timeStamp;};
      window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
      this.off.push(()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);});
      on('wheel',e=>{if(!this.active)return;const was=this.goal.zoom;this.zoom(e.deltaY<0?1.1:1/1.1);if(this.goal.zoom!==was)e.preventDefault();},{passive:false});
      on('dblclick',()=>{if(this.active)this.reset();});
    }
    // 拖动镜头后松手，不当成点击。
    dragged(){const m=this.moved;this.moved=false;return this.active&&m;}
    turn(yaw,pitch=0){const s=this.stage;if(!s)return;this.goal.yaw=clamp(this.goal.yaw+yaw,-s.range,s.range);this.goal.pitch=clamp(this.goal.pitch+pitch,.28,1.35);}
    zoom(f){this.goal.zoom=clamp(this.goal.zoom*f,1,2.6);}
    reset(){const s=this.stage;if(s)Object.assign(this.goal,{yaw:0,pitch:s.pitch,zoom:1});}
    wants(){return !this.dead&&Boolean(this.w.mode==='county_map'||this.w.sceneId);}
    enter(){
      const w=this.w,map=w.mode==='county_map',key=map?'map|'+w.mapNodes.map(n=>n.id+(n.locked?1:0)).join():'scene:'+(w.sceneId||'shop');
      if(this.key===key)return;
      if(!this.stages[key]){
        this.ring?.removeFromParent();this.mine?.removeFromParent();
        for(const k of Object.keys(this.stages)){
          if((map&&k.startsWith('map'))||(!map&&k.startsWith('scene:')&&k!=='scene:shop')){
            free(this.stages[k].scene);delete this.stages[k];
          }
        }
        this.stages[key]=map?buildMap(w.mapNodes):(w.sceneId==='shop'?buildShop():buildStreet(w.sceneId));
      }
      const from=this.key;this.key=key;this.stage=this.stages[key];this.map=map;this.period=-1;
      if(!from||from!==key){this.reset();Object.assign(this.cam,this.goal);}
      for(const p of this.people.values())drop(p);this.people.clear();
      if(!this.ring){const g=new T.RingGeometry(.42,.54,28);g.rotateX(-Math.PI/2);this.ring=new T.Mesh(g,new T.MeshBasicMaterial({color:'#ffd166',transparent:true,opacity:.95,depthWrite:false}));this.mine=new T.Mesh(g,new T.MeshBasicMaterial({color:'#e8494f',transparent:true,opacity:.8,depthWrite:false}));}
      this.stage.scene.add(this.ring,this.mine);this.mine.visible=!map;
    }
    person(id,spec,x,y,walking,frame,mine){
      let p=this.people.get(id);
      if(!p){
        const c=document.createElement('canvas');c.width=40;c.height=58;const g=c.getContext('2d');g.ellipse=()=>{};const map=tex(c,true);
        const mesh=new T.Mesh(PERSON||=new T.PlaneGeometry(40/28,58/28).translate(0,29/28-.1,0),new T.MeshBasicMaterial({map,transparent:true,alphaTest:.4,side:T.DoubleSide}));
        const spot=new T.Mesh(SPOT||=new T.CircleGeometry(.42,20).rotateX(-Math.PI/2).scale(1,1,.6),new T.MeshBasicMaterial({color:'#1a0d08',transparent:true,opacity:.34,depthWrite:false}));
        this.stage.scene.add(mesh,spot);this.people.set(id,p={g,map,mesh,spot});
      }
      const beat=walking?Math.floor(frame*2):Math.floor(this.w.tick*3+x)%7===0?-2:-1;
      if(p.beat!==beat||p.spec!==spec){p.beat=beat;p.spec=spec;p.g.clearRect(0,0,40,58);this.w.drawHD2DHumanSprite.call({bctx:p.g,tick:beat===-2?.9:0,n2ActorSprite:this.w.n2ActorSprite},20,55,spec,walking,beat/2,false,mine);p.map.needsUpdate=true;}
      const [wx,wz]=this.stage.feet(x,y);p.mesh.position.set(wx,0,wz);p.spot.position.set(wx,.035,wz);p.mesh.rotation.y=this.cam.yaw;p.mesh.material.color.set(this.period===2?'#dcc8c4':'#ffffff');p.seen=true;
    }
    draw(state){
      const want=this.wants();
      if(want!==this.active){this.active=want;this.canvas.hidden=!want;this.w.canvas.classList.toggle('is-3d',want);this.moved=false;controls();if(want)this.size();}
      if(!want)return false;
      if(document.hidden)return true;
      this.enter();if(this.eco!==(window.M3Tools.graphics.mode==='eco'))this.size();
      const s=this.stage,w=this.w,c=this.cam,g=this.goal,motion=window.M3Tools.graphics.motion!==false;
      if(this.period!==state.period||this.lit!==this.eco){this.period=state.period;this.lit=this.eco;s.mood(state.period);this.r.shadowMap.enabled=!this.eco;s.scene.traverse(o=>{if(o.material)o.material.needsUpdate=true;});this.r.shadowMap.needsUpdate=true;}
      const ease=motion?.18:1;for(const k of ['yaw','pitch','zoom'])c[k]=Math.abs(g[k]-c[k])<.0004?g[k]:mix(c[k],g[k],ease);
      if(!this.map){
        for(const p of this.people.values())p.seen=false;
        for(const e of w.entities)if(e.sprite)this.person(e.type+e.id,e.sprite,e.liveX??e.x,e.y,Boolean(e.moving),w.tick*3.2+(e.phase||0),false);
        this.person('@me',w.n2ActorSprite||RED,w.player.x,w.player.y,w.player.walking,w.player.walkFrame,true);
        for(const [id,p] of this.people)if(!p.seen){drop(p);this.people.delete(id);}
        const [x,z]=s.feet(w.player.x,w.player.y);this.mine.position.set(x,.05,z);
      }
      s.spin?.(motion?w.tick:4,state,this.eco||!motion);
      // 放大时镜头靠向自己或当前街区。
      const t=clamp((c.zoom-1)/.8,0,1),cur=this.map&&w.mapNodes.find(n=>n.id===state.currentScene),f=this.map?(this.focus||(cur?[mapX(cur.x),mapZ(cur.y)]:[0,0])):s.feet(w.player.x,w.player.y);
      const tx=mix(s.center[0],f[0],t),tz=mix(s.center[2],f[1],t),dist=s.dist*Math.max(1,1.62/this.camera.aspect)/c.zoom,flat=Math.cos(c.pitch)*dist;
      this.look||=[tx,tz];this.look[0]=mix(this.look[0],tx,ease);this.look[1]=mix(this.look[1],tz,ease);
      this.camera.position.set(this.look[0]+Math.sin(c.yaw)*flat,s.center[1]+Math.sin(c.pitch)*dist,this.look[1]+Math.cos(c.yaw)*flat);this.camera.lookAt(this.look[0],s.center[1],this.look[1]);this.camera.updateMatrixWorld();
      const h=w.hoverEntity;this.ring.visible=false;
      if(h){const big=this.map?3.4:h.sprite?1:h.id==='prop_cat'?1.8:0,[x,z]=this.map?[mapX(h.x),mapZ(h.y)]:s.feet(h.liveX??h.x,h.y);if(big){this.ring.visible=true;this.ring.scale.setScalar(big);this.ring.position.set(x,this.map?-.05:.06,z);}}
      this.r.render(s.scene,this.camera);return true;
    }
    screen(x,y,z){const v=this.v.set(x,y,z).project(this.camera);return v.z>1||Math.abs(v.x)>1.05||Math.abs(v.y)>1.12?null:{x:(v.x+1)/2*LW,y:(1-v.y)/2*LH};}
    // 名牌位置，换算回 640×360，交给原来的名牌代码画。
    place(e){
      const s=this.stage;let p;
      if(this.map){p=this.screen(mapX(e.x),-.1,mapZ(e.y)+1.35);return p&&{x:p.x,y:p.y-26};}
      if(e===this.w.player){const [x,z]=s.feet(e.x,e.y);return this.screen(x,0,z);}
      if(e.sprite){const [x,z]=s.feet(e.liveX??e.x,e.y);p=this.screen(x,1.86,z);return p&&{x:p.x,y:p.y+54};}
      const at=s.props[e.id]?.[1];p=at&&this.screen(...at);return p&&{x:p.x,y:p.y+26};
    }
    spot(x,y){if(this.map)return {x,y};const [a,b]=this.stage.feet(x,y+18);return this.screen(a,1.1,b)||{x,y};}
    aim(px,py){this.ray.setFromCamera({x:px/LW*2-1,y:1-py/LH*2},this.camera);return this.ray.ray;}
    pick(px,py){
      const w=this.w,ray=this.aim(px,py),near=(list,box)=>{let hit=null,best=Infinity;for(const e of list){const b=box(e),q=b&&ray.intersectBox(b,this.v),d=q?q.distanceTo(ray.origin):Infinity;if(d<best){best=d;hit=e;}}return hit;};
      if(this.map){
        const label=w.mapNodes.find(n=>{const p=this.place(n);return p&&Math.abs(px-p.x)<=46&&Math.abs(py-p.y-26)<=12;});
        return label||near(w.mapNodes,n=>this.stage.boxes.get(n.id));
      }
      const person=w.entities.filter(e=>e.sprite).map(e=>{const [x,z]=this.stage.feet(e.liveX??e.x,e.y),a=this.screen(x,0,z),b=this.screen(x,1.8,z);return a&&b&&Math.abs(px-a.x)<=Math.max(12,(a.y-b.y)*.3)&&py>=b.y-3&&py<=a.y+6?[e,a.y]:null;}).filter(Boolean).sort((a,b)=>b[1]-a[1])[0];
      return person?.[0]||near(w.entities,e=>this.stage.props[e.id]?.[0]);
    }
    // 点地面走过去
    floor(px,py){if(this.map)return null;const ray=this.aim(px,py),t=-ray.origin.y/ray.direction.y;if(!(t>0))return null;const [x,y]=this.stage.back([ray.origin.x+ray.direction.x*t,ray.origin.z+ray.direction.z*t]);return {x,y};}
    // 方向键跟着镜头走
    steer(x,y){const a=this.cam.yaw,c=Math.cos(a),s=Math.sin(a);return [x*c+y*s,y*c-x*s];}
    dispose(){for(const f of this.off||[])f();this.ro.disconnect();this.ring?.removeFromParent();this.mine?.removeFromParent();this.ring?.geometry?.dispose();this.ring?.material?.dispose();this.mine?.material?.dispose();for(const s of Object.values(this.stages))free(s.scene);for(const p of this.people.values())drop(p);this.r.dispose();this.r.forceContextLoss?.();this.canvas.remove();this.w.canvas.classList.remove('is-3d');this.active=false;}
  }
  let PERSON=null,SPOT=null;
  const RED={isFemale:true,skin:'#fde4d2',hair:'#261a17',bunHair:true,top:'#c82829',inner:'#fff7ee',bottom:'#2b2329'};
  const drop=p=>{p.mesh.removeFromParent();p.spot.removeFromParent();p.map.dispose();p.mesh.material.dispose();p.spot.material.dispose();};
  const free=scene=>scene.traverse(o=>{if(o.geometry!==PERSON&&o.geometry!==SPOT)o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose?.();o.shadow?.dispose?.();});

  /* ---------- 开关 ---------- */
  let bar=null,knob=null,busy=false;
  const saved=()=>{try{return localStorage.getItem(KEY)==='1';}catch{return false;}},keep=on=>{try{localStorage.setItem(KEY,on?'1':'0');}catch{}};
  const world=()=>window.GameUI?.world,view=()=>world()?.view3d||null,say=(t,k='info')=>window.GameUI?.toast?.(t,k);
  function supported(){try{const c=document.createElement('canvas'),g=c.getContext('webgl2');g?.getExtension('WEBGL_lose_context')?.loseContext();return Boolean(g);}catch{return false;}}
  function controls(){
    if(!bar)return;const v=view(),on=Boolean(v),live=Boolean(v?.active);
    const b=knob;b.setAttribute('aria-pressed',on);b.disabled=busy;b.textContent=busy?'打开中…':on?(live?'回到 2D':'3D 待命'):'3D 试玩';b.title=on&&!live?'这个街区暂时只有 2D，切回地图或事务所后自动恢复 3D':'';
    bar.hidden=!live;
  }
  function stop(){const w=world(),v=view();if(v){w.view3d=null;v.dispose();w.hoverEntity=null;}controls();}
  function fallback(msg){keep(false);setTimeout(()=>{stop();say(msg,'warn');});}
  async function start(){
    if(busy||view())return true;
    const w0=world();if(!w0)return false;
    if(!supported()){keep(false);say('这台设备打不开 3D，继续用 2D。','warn');return false;}
    busy=true;controls();
    try{T=await (loading||=import(LIB));const w=world();if(!w)return false;w.view3d=new View(w);keep(true);return true;}
    catch(e){loading=null;console.warn('3D view unavailable',e);keep(false);say('3D 没有加载成功，继续用 2D。','warn');return false;}
    finally{busy=false;controls();}
  }
  function toggle(){if(view()){keep(false);stop();return Promise.resolve(false);}return start();}
  function mount(){
    const stage=document.getElementById('canvasStage');if(!stage||bar)return;
    bar=document.createElement('div');bar.className='a5-3d-bar';bar.hidden=true;bar.setAttribute('role','group');bar.setAttribute('aria-label','镜头');
    bar.innerHTML=[['left','向左转镜头 (Q)','↺'],['right','向右转镜头 (E)','↻'],['in','拉近','＋'],['out','拉远','－'],['reset','镜头复位 (R/双击)','复位']].map(([k,l,t])=>'<button type="button" data-3d-cam="'+k+'" aria-label="'+l+'" title="'+l+'">'+t+'</button>').join('');
    stage.append(bar);
    // 开关放在画面外：2D 地图铺满街区，压在上面会挡住点选。
    knob=document.createElement('button');knob.type='button';knob.className='seg-btn a5-3d-toggle';knob.dataset['3dToggle']='';knob.textContent='3D 试玩';knob.setAttribute('aria-pressed','false');knob.onclick=()=>toggle();
    document.getElementById('viewMapBtn')?.after(knob);
    bar.addEventListener('click',e=>{
      const k=e.target.closest('[data-3d-cam]')?.dataset['3dCam'],v=view();if(!k||!v)return;
      ({left:()=>v.turn(-.35),right:()=>v.turn(.35),in:()=>v.zoom(1.25),out:()=>v.zoom(.8),reset:()=>v.reset()})[k]();
    });
    document.addEventListener('keydown',e=>{
      const v=view();if(!v?.active||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
      if(e.target.closest?.('input,textarea,select,[contenteditable]'))return;
      if(document.querySelector('dialog[open],.modal-overlay:not(.is-hidden),.encounter-drawer:not(.is-hidden)'))return;
      const k=e.key.toLowerCase();
      if(k==='q'){e.preventDefault();v.turn(-.28);}
      else if(k==='e'){e.preventDefault();v.turn(.28);}
      else if(k==='r'){e.preventDefault();v.reset();}
    });
    if(saved()){const wait=()=>window.GameUI?.world?start():setTimeout(wait,120);wait();}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
  window.A5World3D=Object.freeze({start,stop:()=>{keep(false);stop();},toggle,view,supported});
})();

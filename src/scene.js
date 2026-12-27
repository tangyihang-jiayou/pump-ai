// World space is measured in CSS pixels. Ballistic effects use a local stage unit.
(() => {
  'use strict'
  const ink='#150d34', TAU=Math.PI*2, {sin,cos,pow,abs,random,PI}=Math
  const rand=(a,b)=>a+random()*(b-a)
  const clamp=x=>Math.max(0,Math.min(1,x))
  const palette=['#ffdc18','#fc2251','#fe80d4','#48f7e0','#fcfdfa','#5c48fc']
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  let canvas, c, sky, w, h, u, cx, cy, art, last=0, sprites, baseSize
  let now=0, particles=[], recent=null, previous='', lastBeat=-1
  const rays = Array.from({length:64},(_,i)=>[TAU*i/64+rand(-.03,.03),rand(.008,.06),rand(.1,.38),rand(0,10)])
  const pan={x:0,y:0}
  function resize(){
    const r=canvas.getBoundingClientRect()
    w=r.width;h=r.height
    const dpr=Math.min(2.6,devicePixelRatio||1,Math.sqrt(3800000/(w*h)))
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
    c.setTransform(dpr,0,0,dpr,0,0)
    const area=document.querySelector('.playfield').getBoundingClientRect()
    cx=w*.5;cy=area.top+area.height*.5
    u=Math.min(area.height/1000,w/460)
    baseSize=Math.min(area.height*.48,w*.87)
    c.lineJoin='round'
  }
  function cache(fun){
    const cv=document.createElement('canvas');cv.width=cv.height=288
    const old=c;c=cv.getContext('2d');c.translate(144,144);c.scale(2.4,2.4)
    c.lineCap=c.lineJoin='round';fun();c=old
    return cv
  }
  function color(inside,stroke,width=3) {
    c.fillStyle=inside;c.fill()
    if(stroke) {c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function circle(x,y,r,...paints){
    c.beginPath();c.arc(x,y,r,0,TAU);color(...paints)
  }
  function path(d,...paints) {
    const curve=new Path2D(d)
    c.fillStyle=paints[0];c.fill(curve)
    if(paints[1]){c.lineWidth=paints[2];c.strokeStyle=paints[1];c.stroke(curve)}
  }
  function coin(){
    c.scale(.91,1)
    const g=c.createLinearGradient(0,-40,0,40)
    ;['#ffe512','#ff9324','#ffbf0b','#fff055','#ff9c13'].forEach((s,i)=>g.addColorStop(i/4,s))
    circle(3,3,51,g,ink,5)
    for(let i=-.85;i<1.75;i+=.22) {
      c.beginPath();c.moveTo(3+49*cos(i),3+49*sin(i));c.lineTo(-5+45*cos(i),-2+46*sin(i));c.strokeStyle='#c15a00';c.lineWidth=2.2;c.stroke()
    }
    circle(-4,-3,49,'#ffdf25',ink,4)
    circle(-4,-3,44,'#fff68c')
    circle(-4,-3,39,g,'#ec810d',3)
    c.font='900 78px Arial';c.textAlign='center';c.textBaseline='middle'
    c.fillStyle='#b65100';c.fillText('$',-2,1);c.strokeStyle='#aa490b';c.lineWidth=4;c.strokeText('$',-4,-2);c.fillStyle='#ffff82';c.fillText('$',-4,-2)
    path('M-44 -24Q-36 -45 -16 -45Q-33 -37 -44 -24','#fff')
  }
  function banknote(){
    const d='M-54 -30Q-26 -15 0 -25T54 -26L54 31Q28 21 0 29T-54 26Z'
    path(d,'#74e092',ink,4)
    path('M-48 -21Q-23 -9 0 -18T48 -21V22Q26 15 0 23T-48 20Z','#c4fda8','#1d6c60',2.4)
    c.scale(.76,1)
    circle(0,1.5,19,'#44b47e','#1c5e5a',2.4)
    c.font='900 33px Arial';c.fillStyle='#153b47';c.textAlign='center';c.fillText('$',0,13)
    for(let i=-1;i<=1;i+=2){circle(i*46,2-3*i,6,'#46b67b','#187369',2.5)}
  }
  function chip(){
    c.fillStyle='#ffc637';c.strokeStyle=ink;c.lineWidth=2.7
    for(let i=0;i<4;i++){
      for(let j=-32;j<=32;j+=13){c.fillRect(j,32,7,20);c.strokeRect(j,32,7,20)}
      c.rotate(PI/2)
    }
    c.beginPath();c.roundRect(-43,-43,86,86,7);color('#6234fa',ink,4)
    c.beginPath();c.roundRect(-36,-39,74,68,6);color('#ac7cff','#d8caff',2.6)
    c.beginPath();c.roundRect(-27,-30,54,54,5);color('#2a215a',ink,2)
    c.font='900 32px Arial';c.textAlign='center';c.fillStyle='#a4fff2';c.fillText('AI',0,8)
  }
  function glint(x,y,size,rot,tint,outline=false) {
    c.save();c.translate(x,y);c.rotate(rot);c.scale(size,size)
    path('M0 -1 Q.12 -.14 .8 0 Q.14 .12 0 1 Q-.1 .14 -.8 0 Q-.11 -.13 0 -1Z',tint,outline?ink:null,.105)
    c.restore()
  }
  function sticker(kind,x,y,size,rot,squeeze=1){
    c.save();c.translate(x,y);c.rotate(rot);c.scale(squeeze,1)
    c.imageSmoothingQuality='medium'
    c.drawImage(sprites[kind],-size*.5,-size*.5,size,size);c.restore()
  }
  function spawn(kind,x,y,vx,vy,gravity,life,size){
    particles.push({kind,x,y,vx,vy,gravity,life,size,age:0,angle:rand(0,TAU),spin:rand(-8,8),tint:palette[Math.floor(random()*palette.length)]})
  }
  function rain(big) {
    if(reduced.matches)return
    for(let i=0;i<(big?98:48);i++) {
      const dir=rand(0,TAU),v=rand(180,760)
      const kind=i%7===0?'note':i%5===0?'coin':'confetti'
      spawn(kind,0,-35,v*cos(dir),v*sin(dir)-350,rand(580,1100),rand(1.1,2.2),kind==='confetti'?rand(9,22):rand(40,93))
    }
  }
  function release(quality) {
    const pop=quality==='pop'
    recent={time:now,pop,quality}
    if(!pop){rain(quality==='perfect');return}
    if(reduced.matches)return
    for(let i=0;i<70;i++) {
      const dir=rand(0,TAU),v=rand(360,1050)
      spawn(i%12===0?'chip':i%6===0?'smoke':'shard',0,-30,v*cos(dir),v*sin(dir)-155,850,rand(.5,1.3),rand(18,75))
    }
  }
  function drawParticles(dt){
    for(let p of particles) {
      p.age+=dt
      if(p.age>p.life)continue
      p.vy+=p.gravity*dt;p.y+=p.vy*dt;p.x+=p.vx*dt
      if(p.kind==='note'||p.kind==='confetti'){p.vx*=pow(.28,dt);p.x+=sin(6*p.age+p.spin)*dt*62}
      p.angle+=p.spin*dt
      const x=cx+p.x*u,y=cy+p.y*u,s=p.size*u
      if(y>h+2*s||y<-2*s||x<-2*s||x>w+2*s)continue
      c.globalAlpha=clamp((p.life-p.age)*4) * (abs(x-cx)<baseSize*.27 && abs(y-cy)<baseSize*.22 ? .27 : 1)
      if(p.kind==='shard'||p.kind==='confetti'){
        c.save();c.translate(x,y);c.rotate(p.angle);c.scale(s,s)
        if(p.kind==='shard')path('M0 0 Q.34 .14 .67 -.46L.98 .8Q.4 .7 0 1Z',p.spin>0?'#ff5b9b':'#342255',ink,.055)
        else {c.fillStyle=p.tint;c.fillRect(-.5,-.37,.61,cos(p.spin+p.age*4)*1.6)}
        c.restore()
      }else if(p.kind==='smoke')circle(x,y,s*(.2+p.age),'#5f4268b3')
      else if(p.kind==='shine')glint(x,y,s,p.angle,'#fff')
      else sticker(p.kind,x,y,s,p.angle,abs(cos(p.age*6))*.86+.14)
    }
    c.globalAlpha=1
    particles=particles.filter(p=>p.age<p.life)
  }
  function energy(x,y,size,intensity){
    const r=Math.max(w,h)
    c.save();c.translate(x,y)
    c.rotate(reduced.matches?0:now*.022)
    for(let i=0;i<rays.length;i++){
      const [a,width,offset,ph]=rays[i]
      c.save();c.rotate(a)
      const length=size*(offset+.27)
      c.beginPath();c.moveTo(length,0);c.lineTo(r,-r*width);c.lineTo(r,r*width);c.closePath()
      c.fillStyle=i%3?'white':'#02e5ff';c.globalAlpha=(.045+.12*intensity)*(sin(ph+now*.5)*.28+.8);c.fill()
      if(intensity>.12 && !reduced.matches){
        const speed=(now*1.6+ph)%1
        const x=length+r*speed*.6
        c.beginPath();c.moveTo(x,0);c.lineTo(x+r*.25,-2*u);c.lineTo(x+r*.14,3*u);c.closePath()
        c.fillStyle='#fff';c.globalAlpha=intensity*(1-speed)*.69;c.fill()
      }
      c.restore()
    }
    c.restore()
  }
  // Props are placed by distance from the hero so they never collide with its face.
  const props=[
    ['note',-.81,-.24,.25,.47], ['coin',.76,-.36,.204,.35],
    ['coin',-.63,.23,.18,-.44],['note',.72,.28,.215,-.52],
    ['chip',1.09,.03,.145,.42], ['coin',-1.17,-.01,.12,.38],
    ['note',1.41,-.37,.16,-.18],['chip',-1.37,-.53,.125,-.38],
    ['note',-.96,.58,.18,-.28],['coin',.96,.57,.15,.18]
  ]
  const glints=[[-.55,-.26,.047],[.56,.04,.064],[-.45,.36,.05],[.41,.39,.043],[.93,-.52,.04],[-.86,.07,.046],[-.69,-.49,.033],[.91,.16,.039],[-1.05,-.35,.05],[.54,-.36,.035],[.26,.47,.038],[-.6,.44,.019]]
  function orbit(stage,t,portrait) {
    const size=baseSize, m=portrait?Math.min(1,w/(size*2.24)):1
    for(let i=0;i<props.length;i++){
      let [k,x,y,s,a]=props[i]
      if(portrait&&m<.9){
        if(i>=4)continue
        x=(i%2?1:-1)*.46
        y=(i<2?-.398:.405)+(i%2?.025:-.012)
        s*=.65
      }
      const tx=cx+size*(x+(portrait?.012:.029)*cos(t*1.31+i*2.4))+pan.x*13
      const ty=cy+size*(y+.032*sin(t*1.93-i))+pan.y*11
      if(tx<-size*.08||tx>w+size*.08)continue
      if(stage!=='home'&&stage!=='end'&&i<4)continue
      sticker(k,tx,ty,size*s,a+.24*sin(t*1.9+i),k==='coin'?.87+.12*cos(t*1.75+i):1)
      if(k==='coin')glint(tx+size*s*.22,ty-size*s*.29,size*s*(.12+.06*sin(t*4)),0,'white')
    }
    for(let i=0;i<glints.length;i++){
      let [x,y,s]=glints[i]
      const tx=cx+size*x*(portrait&&m<.9?.81:1)
      if(tx<0||tx>w)continue
      glint(tx,cy+size*y,size*s*(.8+.39*sin(t*3+i*2.3)),.1*sin(t*3+i),i%3?'white':'#ffed36',i%3===0)
    }
  }
  function jagged(x,y,radius,n,inner,fill,stroke,offset){
    c.beginPath()
    for(let i=0;i<2*n;i++){
      const a=offset+i*PI/n
      const length=radius*(i%2?inner:1)*(.95+.12*sin(i*153.2))
      c.lineTo(x+length*cos(a),y+length*sin(a))
    }
    c.closePath();color(fill,stroke,u*5)
  }
  function bang(x,y,t,size,pop) {
    if(t>.72 || reduced.matches)return
    const r=size*(.27+.56*(1-pow(1-clamp(t/.51),4)))
    c.save();c.translate(x,y);c.scale(1.1,.82)
    c.globalAlpha=clamp(1.4-t*2)
    jagged(0,0,r,19,.53,pop?'#ff2354':'#ffb911',ink,-.1+t*.055)
    jagged(0,0,r*.84,16,.55,pop?'#ffda0b':'#fff55a',ink,.2)
    jagged(0,0,r*.63,17,.58,'white',null,0)
    c.restore()
    if(t<.14){c.fillStyle='rgba(255,255,255,'+(.73-t*5)+')';c.fillRect(0,0,w,h)}
    if(pop) {
      c.save()
      for(let i=0;i<13;i++){
        let a=i*TAU/13
        c.globalAlpha=clamp(1-t*1.6)
        circle(x+cos(a)*r*.73,y+sin(a)*r*.61,size*(.15-t*.1),'#ffede4',ink,u*3)
      }
      c.restore()
    }
  }
  function render(st,stamp){
    const dt=Math.min(.045,(stamp-last)/1000);last=stamp
    if(!st.frozen)now+=dt
    const phase=st.phase, p=st.p || 0, t=reduced.matches?0:now
    const home=phase==='home', hold=phase==='charging', result=phase==='result', final=phase==='end'||phase==='choice'
    const portrait=w<=h*1.10, over=hold && p>.62
    if(previous!==phase){
      if(final&&st.amount>=100)rain(true)
      if(phase==='home')particles=[]
      previous=phase;lastBeat=-1
    }
    c.clearRect(0,0,w,h)
    if(phase==='loading')return
    const age=result&&recent?Math.max(0,now-recent.time):3
    const bangScale=clamp(1-age*1.6), shudder=reduced.matches?0:hold?clamp((p-.62)/.38)*6:bangScale*16
    const ox=sin(now*115)*shudder*u,oy=sin(now*155)*shudder*u
    const zoom=1+(reduced.matches?0:hold?.095*p:.06*bangScale)
    sky.style.transform=zoom>1?'translate('+ox*.32+'px,'+oy*.32+'px) scale('+zoom+')':'none'
    const f=hold&&p>.67?clamp((p-.67)*3):0
    if(f||st.bet&&!final){
      const g=c.createRadialGradient(cx,cy,h*.2,cx,cy,Math.max(h*.67,w*.56))
      g.addColorStop(0,'transparent')
      g.addColorStop(1,f?'rgba(255,18,62,'+f*.89+')':'rgba(105,0,190,.8)')
      c.fillStyle=g;c.fillRect(0,0,w,h)
    }
    let s=baseSize, x=cx, y=cy-.017*h, type='boss'
    if(home){
      y=cy+.023*h
      s=Math.min(h*(portrait?.465:.483),w*.866)
      x+=pan.x*5
    }else if(hold || phase==='ready'){
      s=Math.min(h*.47,w*.88)*(.53+.54*p)
      y=cy-h*.067
      if(over)type='panic'
      if(hold&&!reduced.matches&&Math.floor(p*30)>lastBeat){
        lastBeat=Math.floor(p*30)
        const a=rand(0,TAU),r=s*.54/u
        spawn('shine',r*cos(a),r*sin(a)-60,cos(a)*102,sin(a)*111-51,0,.37,rand(6,21))
      }
    }else if(result){
      const pop=recent.pop
      type=pop?'burst':recent.quality==='perfect'?'gold':'boss'
      s=Math.min(h*.40,w*.8)
      y=cy-h*.07
      if(!reduced.matches) {
        s*=pop?clamp((age-.07)*5)*(1+.65*pow(Math.E,-4*age)*sin(age*18)):1+sin(age*22)*.23*pow(Math.E,-5*age)
        if(pop)y-=Math.max(0,sin(age*PI/.86))*(age<.86?h*.08:0)
      }
    }else if(final){
      s=Math.min(h*.372,w*.77)
      y=cy-h*.021
      type=st.amount>=100?'gold':st.amount<30?'burst':'boss'
    }
    energy(cx,y,s,hold?p:home?.32:final?.25:bangScale*.74)
    orbit(phase,t,portrait)
    if(result)bang(cx,y,age,baseSize,recent.pop)
    const tilt=home?-.115+.07*sin(t*2):type==='burst'?.14+.09*sin(t*2):.075*sin(t*(over?36:3))
    if(!reduced.matches)y+=sin(t*2.85)*u*(hold?4:10)
    x+=ox;y+=oy
    if(type==='gold') {
      c.save();c.globalAlpha=.46
      for(let i=0;i<9;i++)glint(x+s*.51*cos(i*.7+t*.25),y+s*.47*sin(i*.7+t*.25),(.05+.017*sin(3*t+i))*s,.2,'#ffeb51')
      c.restore()
    }
    c.save();c.translate(x,y);c.rotate(tilt)
    c.drawImage(art[type]||art.boss,-s*.5,-s*.5,s,s)
    if(type==='boss'||type==='gold'){
      glint(s*.118,-s*.477,s*(.034+.022*cos(t*4)),t*.5,'white')
      glint(-s*.277,-s*.194,s*(.029+.021*sin(t*4.24)),.1,'white')
    }
    c.restore()
    drawParticles(st.frozen?0:dt)
  }
  function init(images){
    canvas=document.getElementById('scene');c=canvas.getContext('2d')
    sky=document.getElementById('sky');art=images
    sprites={coin:cache(coin),note:cache(banknote),chip:cache(chip)}
    resize()
    window.addEventListener('resize',resize)
    document.addEventListener('pointermove',e=>{
      if(e.pointerType==='mouse'&&!reduced.matches){
        pan.x=e.clientX/w-.5;pan.y=e.clientY/h-.5
      }
    })
  }
  window.Scene={init,render,release}
})()

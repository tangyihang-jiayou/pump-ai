(() => {
  'use strict'
  const $=id=>document.getElementById(id)
  const root=$('game'), audio=window.SFX, art={}, {offer, multiplier, titleOf}=Deals
  const st={phase:'loading',p:0,amount:0,history:[],bet:false,frozen:false}
  const url='https://tangyihang-jiayou.github.io/pump-ai/'
  const params=new URLSearchParams(location.hash.slice(1))
  const target=Math.min(540,Math.max(0,Number(params.get('beat'))||0))
  const challengeSeed=Number(params.get('seed'))>>>0
  const challenge=challengeSeed!==0 && params.has('beat') && /^\d{1,3}(?:\.\d)?$/.test(params.get('beat'))
  const cents=x=>Math.round(x*10)/10
  const money=x=>String(cents(x))
  function load(k) {try{return localStorage.getItem('pump-ai:'+k)}catch{}}
  function save(k,v) {try{localStorage.setItem('pump-ai:'+k,v)}catch{}}
  let best=Number(load('best'))||0, muted=load('mute')==='1'
  let deck, index, card, startTime, resultAt, stamp, active, seed, report
  let nextPhase, lastStage, lastShown, lastLine, lastAlarm
  const label='最高融资'
  const update=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text}
  function sound(){
    audio.mute(muted)
    $('sound').querySelector('use').setAttribute('href',muted?'#silent':'#speaker')
    $('sound').setAttribute('aria-label',muted?'打开声音':'静音')
    $('sound').setAttribute('aria-pressed',String(!muted))
  }
  function vibrate(ms){if(!muted&&navigator.vibrate)navigator.vibrate(ms)}
  function line(s){
    if(lastLine===s)return
    lastLine=s;update('line',s)
    $('line').classList.remove('popIn')
    void $('line').offsetHeight
    $('line').classList.add('popIn')
  }
  function setOffer(value,mult=''){
    const displayed=typeof value==='number'?money(value):value
    if(displayed!==lastShown){lastShown=displayed;update('price',displayed)}
    update('mult',mult)
  }
  function record(){
    const idle=st.phase==='home'||st.phase==='end'
    update('recordLabel',idle?label:'融资')
    update('recordUnit',idle||st.bet||st.phase==='choice'?'亿':'/ 100 亿')
    update('record',money(idle?best:st.amount))
  }
  function phase(name){
    st.phase=name
    root.dataset.phase=name
    const playing=['ready','charging','result'].includes(name)
    $('action').hidden=!['home','ready','charging'].includes(name)
    $('home').hidden=name!=='home'
    $('loader').hidden=name!=='loading'
    $('hudGame').hidden=!playing
    $('notice').hidden=name!=='result'
    $('decision').hidden=!(name==='choice'||name==='end')
    root.toggleAttribute('data-bet',st.bet&&playing)
    if(name!=='charging')delete root.dataset.rush
    record()
  }
  function home(){
    active=null;st.bet=false;st.p=0
    phase('home')
    update('cta','按住吹牛')
    update('hint',challenge?'好友融了 '+money(target)+' 亿，超过 TA！':'松手拿钱，吹爆归零！')
    $('status').textContent='吹爆 AI。按住屏幕或空格键，松手融资。'
  }
  function newGame(){
    seed=challenge?challengeSeed:Math.floor(Math.random()*4294967294)+1
    deck=Deals.deal(seed)
    st.amount=0;st.history=[];st.wager='none'
    audio.start()
    prepare(0)
  }
  function prepare(i){
    card=deck[i];index=i
    for(const key of ['panic','burst','gold']) if(!art[key])loadArt(key)
    st.p=0;st.bet=card.bet;lastAlarm=0;lastStage=-1
    delete root.dataset.quality
    phase('ready')
    update('round',card.round)
    update('product',!st.bet?'AI '+card.name:card.name)
    line(card.lines[0])
    setOffer(st.bet?st.amount:0)
    $('meter').style.setProperty('--p','0%')
    update('pressure','0%')
    update('cta',st.bet?'按住对赌':'按住吹牛')
    update('hint',st.bet?'只在黄区松手，否则全部归零':'第 '+(i+1)+' / 5 轮　黄区双倍，红区三倍')
    update('status',card.round+'，'+card.name+'。'+$('hint').textContent)
  }
  function begin(control,now){
    if(st.frozen||active!=null||$('guide').open||$('paper').open)return
    if(st.phase==='result'){
      if(now-resultAt<580)return
      nextPhase()
      if(st.phase!=='ready')return
    }
    if(st.phase==='home')newGame()
    if(st.phase!=='ready')return
    audio.unlock()
    active=control;startTime=now
    phase('charging')
    tick(now)
  }
  function tick(t){
    const p=st.p=card.pressure((t-startTime)/1000)
    if(p>=1)return settle(t)
    const stage=p<.32?0:p<.61?1:2
    if(stage!==lastStage){lastStage=stage;line(card.lines[stage])}
    const factor=st.bet?(p>=.84?2:1):multiplier(p)
    if(factor!==lastAlarm){
      lastAlarm=factor
      if(factor>1){
        root.dataset.rush=String(factor)
        vibrate(factor===3?28:14)
      }
      update('cta',factor===3?'立刻松手':factor===2?'快松手！':'继续吹！')
      update('hint',st.bet?(factor>1?'现在松手，全部翻倍！':'只在黄区松手，否则全部归零'):
        (factor===3?'三倍到账！再吹就炸！':factor===2?'双倍到账！敢冲三倍吗？':'黄区双倍，红区三倍，吹满就炸'))
    }
    const v=offer(card,p,st.amount)
    setOffer(st.bet?(factor===2?st.amount*2:st.amount):v,factor===1?'':'×'+factor)
    $('meter').style.setProperty('--p',(p*100).toFixed(3)+'%')
    update('pressure',Math.floor(100*p)+'%')
    audio.charge(p,st.bet)
  }
  function release(control,now,interrupted=false){
    if(control!==active)return
    active=null
    if(st.phase!=='charging')return
    // Let a quick tap act as a start button instead of losing a round.
    if(interrupted||now-startTime<205){
      audio.idle();prepare(index)
      if(!interrupted)update('hint',st.bet?'按住不放，进入黄区再松手':'按住不放，等到黄区再松手')
      return
    }
    st.p=card.pressure((now-startTime)/1000)
    settle(now)
  }
  function settle(t){
    if(st.phase!=='charging')return
    const p=st.p, pct=Math.floor(p*100), wager=st.bet
    const pop=p>=1||wager&&p<.84
    const quality=pop?'pop':wager||p>=.94?'perfect':p>=.8?'good':'low'
    const gain=offer(card,p,st.amount)
    const item={name:card.name,round:card.round,pressure:pct,gain,quality}
    st.history.push(item)
    st.amount=cents(st.amount+gain)
    st.wager=wager?(pop?'lost':'won'):'none'
    resultAt=t
    phase('result')
    root.dataset.quality=quality
    Scene.release(quality)
    if(pop){audio.pop();vibrate([48,40,70])}
    else{audio.hit(quality);vibrate(20)}
    const word=wager?(pop?'一夜归零！':'全款翻倍！'):pop?'吹爆了！':p>=.99?'极限收手！':p>=.94?'三倍到账！':p>=.80?'双倍到账！':p<.36?'就这点？':'见好就收！'
    let reason='压力 '+pct+'%　累计融资 '+money(st.amount)+' 亿'
    if(wager&&pop)reason=(p<.84?'松得太早':'吹过头了')+'，痛失 '+money(-gain)+' 亿'
    else if(pop)reason='本轮归零　已保住 '+money(st.amount)+' 亿'
    else if(!wager&&p<.36)reason='压力 '+pct+'%　按久一点，黄区拿双倍'
    line(pop?card.lines[3]:wager?'地球已归你所有！':p<.36?'这点钱够买显卡吗？':card.lines[4])
    update('judgement',word);update('details',reason)
    update('status',word+reason)
    setOffer(pop?0:wager?money(st.amount):'+'+money(gain))
    nextPhase=()=>index<4?prepare(index+1):index===4&&st.amount>=100?choice():finish()
  }
  function choice(){
    phase('choice');audio.finish(true)
    update('finalTitle','百亿对赌！')
    update('finalAmount',money(st.amount))
    update('finalLine','AI 要拿你的全部身家赌一把')
    update('stat','黄区松手翻倍，早松或吹爆全归零')
    update('primary','赌一把！');update('secondary','落袋为安')
    update('status','百亿达成！可以落袋为安，或者挑战终极对赌。')
  }
  function finish(){
    const amount=st.amount,won=amount>=100
    const [title,caption]=titleOf(amount,st.history,st.wager)
    const recordHit=amount>best
    if(recordHit){best=amount;save('best',String(best))}
    phase('end')
    audio.finish(won)
    const perfect=st.history.filter(item=>item.quality==='perfect').length
    const pops=st.history.filter(item=>item.quality==='pop').length
    let message=recordHit?'刷新纪录！':won?'百亿达成！':'未满百亿'
    if(challenge)message=amount>target?'挑战成功！':amount===target?'打成平手！':'还差 '+money(target-amount)+' 亿'
    update('finalTitle',title)
    update('finalAmount',money(amount))
    update('finalLine',caption)
    update('stat',message+'　完美 '+perfect+' 次　吹爆 '+pops+' 次')
    update('primary','再吹一局');update('secondary','晒战报')
    update('status',title+'，融资 '+money(amount)+' 亿。'+caption)
    report={title,line:caption,amount,history:st.history,wager:st.wager,won,images:art}
  }
  const another=()=>{
    audio.unlock();audio.click()
    if(st.phase==='end')newGame()
    else if(st.phase==='choice'){st.wager='pending';prepare(5)}
  }
  async function paper(){
    if(st.phase==='choice'){st.wager='skip';finish();return}
    if(st.phase!=='end')return
    audio.unlock();audio.click()
    $('preview').removeAttribute('src')
    $('save').hidden=true
    $('feedback').textContent='正在排印战报…';$('paper').showModal()
    try{
      await Promise.all([document.fonts.ready,loadArt('city'),loadArt(st.amount>=100?'gold':'burst')])
      if(!art.city)throw new Error('Backdrop unavailable')
      const sheet=makePoster(report)
      $('preview').src=sheet.toDataURL('image/png')
      $('save').hidden=false
      $('feedback').textContent='也可长按图片保存'
    }catch{
      $('save').hidden=true
      $('feedback').textContent='请在线打开游戏生成图片，或复制挑战'
    }
  }
  function saveReport(){
    const a=document.createElement('a')
    a.href=$('preview').src;a.download='泡沫日报-'+money(st.amount)+'亿.png'
    document.body.appendChild(a);a.click();a.remove()
    update('feedback','如未下载，可长按图片保存')
  }
  async function copy(){
    const link=url+'#seed='+seed+'&beat='+st.amount
    const text='我在《吹爆 AI》融了 '+money(st.amount)+' 亿，拿下「'+report.title+'」。同一套项目，你会在哪轮翻车？ '+link
    try{
      await navigator.clipboard.writeText(text)
      update('feedback','挑战链接已复制！')
    }catch{
      const field=document.createElement('textarea')
      field.value=text;field.style.cssText='position:absolute;left:0;top:0;width:1px;height:1px;font-size:16px'
      $('paper').appendChild(field);field.select()
      const ok=document.execCommand('copy');field.remove()
      update('feedback',ok?'挑战链接已复制！':link)
    }
  }
  function focusChange(){
    const pause=document.hidden||$('guide').open
    if(pause!==st.frozen){
      if(pause&&active!=null)release(active,performance.now(),true)
      st.frozen=pause
      if(pause)stamp=performance.now()
      else if(st.phase==='result')resultAt+=performance.now()-stamp
      audio.pause(pause)
    }
  }
  document.addEventListener('visibilitychange',focusChange)
  window.addEventListener('blur',()=>{if(active!=null)release(active,performance.now(),true)})
  const guideKeys=['guideTitle','rulesLead','rule1','rule1p','rule2','rule2p','rule3','rule3p']
  const normalRules=guideKeys.map(id=>$(id).innerHTML)
  const betRules=['终极对赌','赌上你的<b>全部融资</b>，只有一次机会。','按住屏幕或空格键','进度到达黄区之前，千万别松手。','只在黄区松手','压力达到 84% 且没吹爆，身家翻倍。','早松、吹爆都归零','没把握？接受对赌前可选落袋为安。']
  $('help').onclick=()=>{
    audio.unlock();audio.click()
    const betting=st.phase==='choice'||(st.bet&&st.phase!=='end')
    $('guide').classList.toggle('betting',betting)
    guideKeys.forEach((id,i)=>$(id).innerHTML=(betting?betRules:normalRules)[i])
    $('guide').showModal();focusChange()
  }
  $('guide').onclose=focusChange
  document.querySelectorAll('dialog').forEach(d=>{
    d.querySelectorAll('.close,.read').forEach(b=>b.onclick=()=>d.close())
    d.addEventListener('click',e=>{
      if(e.target!==d)return
      const r=d.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()
    })
  })
  $('sound').onclick=()=>{audio.unlock();muted=!muted;save('mute',muted?'1':'0');sound();audio.click()}
  $('primary').onclick=another
  $('secondary').onclick=paper
  $('save').onclick=saveReport
  $('challenge').onclick=copy
  root.addEventListener('contextmenu',e=>e.preventDefault())
  root.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary||e.target.closest('nav,#decision'))return
    if(!['home','ready','result'].includes(st.phase))return
    if(e.cancelable)e.preventDefault()
    if(e.pointerType==='mouse'&&document.activeElement instanceof HTMLElement)document.activeElement.blur()
    try{root.setPointerCapture(e.pointerId)}catch{}
    begin(e.pointerId,performance.now())
  })
  window.addEventListener('pointerup',e=>release(e.pointerId,performance.now()))
  window.addEventListener('pointercancel',e=>release(e.pointerId,performance.now(),true))
  window.addEventListener('keydown',e=>{
    if($('guide').open||$('paper').open)return
    if(e.code==='Escape'&&!e.repeat&&st.phase==='end')return home()
    if(e.code!=='Space'||e.metaKey||e.altKey||e.ctrlKey)return
    if(e.target.closest?.('nav,#decision')&&e.target.matches(':focus-visible'))return
    e.preventDefault()
    if(e.repeat)return
    if(st.phase==='end')another()
    if(st.phase==='choice')return
    begin('key',performance.now())
  })
  window.addEventListener('keyup',e=>{if(e.code==='Space')release('key',performance.now())})
  $('pump').onclick=e=>{if(!e.detail&&st.phase==='home')newGame()}
  function run(t){
    const time=performance.now()
    if(!st.frozen){
      if(st.phase==='charging')tick(time)
      if(st.phase==='result'&&time-resultAt>(root.dataset.quality==='pop'?2180:1690))nextPhase()
    }
    Scene.render(st,t)
    requestAnimationFrame(run)
  }
  const pending={}
  function loadArt(key,priority='auto'){
    if(art[key])return Promise.resolve(art[key])
    if(pending[key])return pending[key]
    pending[key]=new Promise(resolve=>{
      const im=new Image()
      im.fetchPriority=priority
      im.onload=()=>{art[key]=im;resolve(im)}
      im.onerror=()=>{delete pending[key];resolve(null)}
      im.src='assets/'+key+'.webp'
    })
    return pending[key]
  }
  async function boot(){
    sound()
    const hero=await Promise.all(['boss','logo'].map(k=>loadArt(k,'high')))
    if(hero.includes(null)){
      $('loader').innerHTML='<button class="primary">重新加载</button>'
      $('loader').firstElementChild.onclick=()=>location.reload()
      return
    }
    // Later poses and the poster backdrop should never hold up the first input.
    for(const key of ['panic','burst','gold']) loadArt(key)
    loadArt('city','low')
    Scene.init(art);home();run(performance.now())
  }
  boot()
})()

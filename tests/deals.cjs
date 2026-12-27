const {test}=require('node:test')
const assert=require('node:assert/strict')
global.window={}
require('../src/deals.js')
const {deal,offer,multiplier,titleOf}=window.Deals
test('same challenge, same pitch order and timing',()=>{
  const names=new Set()
  for(let seed=29;seed<100000;seed+=463){
    const a=deal(seed),b=deal(seed)
    assert.equal(a.length,6)
    a.forEach((card,i)=>{
      assert.equal(card.name,b[i].name)
      names.add(card.name)
      if(!card.bet) assert.equal(card.lines.length,5)
      let prev=0
      for(let m=0;m<4000;m+=7){
        const p=card.pressure(m/1000)
        assert.equal(p,b[i].pressure(m/1000))
        assert.ok(p>=prev && p<=1)
        prev=p
      }
      assert.equal(prev,1)
    })
  }
  assert.equal(names.size,21)
})
test('thresholds are inclusive, blowouts lose only the current round',()=>{
  assert.deepEqual([.7999,.8,.93999,.94].map(multiplier),[1,2,2,3])
  const deck=deal(123)
  for(const c of deck.slice(0,5)){
    let prev=0
    for(let n=0;n<1000;n++){
      const amount=offer(c,n/1000,100)
      assert.ok(amount>=prev)
      prev=amount
    }
    assert.equal(offer(c,1,100),0)
  }
  const total=p=>deck.slice(0,5).reduce((sum,c)=>sum+offer(c,p,0),0)
  assert.ok(total(.79)<100 && total(.8)>100)
  const bet=deck[5]
  for(const p of [0,.75,.83999,.84,.99,1]){
    assert.equal(offer(bet,p,132.2)+132.2,p>=.84&&p<1?264.4:0)
  }
})
test('special endings',()=>{
  assert.equal(titleOf(0,[],'lost')[0],'百亿体验官')
  assert.equal(titleOf(0,[],'none')[0],'泡沫粉碎机')
  assert.equal(titleOf(515,Array(6).fill({quality:'perfect'}),'won')[0],'泡沫之神')
})

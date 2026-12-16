'use strict'

// These are visits, not journal entries. Card ids stay stable across releases so
// a collected keepsake can always be reconstructed from a portable backup.
const cards=Object.freeze([
 {id:'pier-ribbon',locationId:'pier',location:'码头',title:'风把丝带系歪了',story:'蓝丝带在栏杆上拍了两下，打成一个松松的结。',gift:'一截蓝丝带',mark:'丝带',giftStory:'挂在栏杆边，等下一阵风。'},
 {id:'orchard-leaf',locationId:'orchard',location:'果园',title:'叶子把光留下了',story:'叶片背面还暖着，像刚从太阳底下搬过来。',gift:'一片金边叶',mark:'叶片',giftStory:'夹在木箱上的果园图里。'},
 {id:'studio-sketch',locationId:'studio',location:'工作室',title:'船画到一半',story:'桌上的草图少一面帆，角落却先画好了一只海鸥。',gift:'一张小船草图',mark:'草图',giftStory:'和别的好点子一起钉在墙上。'},
 {id:'pier-ticket',locationId:'pier',location:'码头',title:'没人剪的船票',story:'售票窗关着，窗沿压着一张蓝白船票，日期那一格空白。',gift:'一张空日期船票',mark:'船票',giftStory:'收进码头的木信箱。'},
 {id:'orchard-tag',locationId:'orchard',location:'果园',title:'苹果悄悄换了名字',story:'树上最小那颗苹果挂了纸签，上面写着「叫我小灯」。',gift:'一枚果树纸签',mark:'纸签',giftStory:'重新系在最低的枝头。'},
 {id:'studio-swatch',locationId:'studio',location:'工作室',title:'调出一片涨潮色',story:'有人在调色纸上留了一笔青绿，比窗外的海浅一点。',gift:'一张涨潮色样',mark:'色样',giftStory:'贴在工作台前，不急着用。'},
 {id:'pier-buckle',locationId:'pier',location:'码头',title:'浪送来一颗扣子',story:'潮水退出石缝，留下一颗磨得发亮的铜扣。',gift:'一颗旧铜扣',mark:'铜扣',giftStory:'放进系船桩旁的小铁盒。'},
 {id:'orchard-wood',locationId:'orchard',location:'果园',title:'箱子少了一角',story:'果箱旁有一小片木头。凑近了闻，是晒过的苹果皮味。',gift:'一片香香的木片',mark:'木片',giftStory:'留在果箱边，压住容易飞走的纸。'},
 {id:'studio-spring',locationId:'studio',location:'工作室',title:'弹簧自己跳了一格',story:'开窗时抽屉轻轻一震，一截小弹簧滚到杯子旁。',gift:'一截银弹簧',mark:'弹簧',giftStory:'它归零件盒里最小的一格。'},
 {id:'pier-glass',locationId:'pier',location:'码头',title:'海磨圆了一点蓝',story:'木板缝里卡着一块海玻璃，对着光看，很像一小口海水。',gift:'一粒蓝海玻璃',mark:'海玻璃',giftStory:'放上齐膝高的窗台。'},
 {id:'orchard-seed',locationId:'orchard',location:'果园',title:'雨后的小纸包',story:'矮栅栏上晾着一包种子，折角上画了一个不太圆的苹果。',gift:'一包圆苹果种子',mark:'种子',giftStory:'干燥后收进果园工具箱。'},
 {id:'studio-stamp',locationId:'studio',location:'工作室',title:'印了一团歪云',story:'废纸背面试了三次章，最歪的那朵倒是最好看。',gift:'一枚歪云印样',mark:'印样',giftStory:'夹上墙，旁边留一个空夹子。'}
].map(Object.freeze))
const byId=Object.freeze(cards.reduce((index,card)=>{index[card.id]=card;return index},{}))
const own=(object,key)=>Object.prototype.hasOwnProperty.call(object,key)
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)

function dayOrdinal(date){
 if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return -1
 const year=Number(date.slice(0,4)),month=Number(date.slice(5,7)),day=Number(date.slice(8))
 if(year<1||month<1||month>12||day<1)return -1
 const feb=(year%4===0&&(year%100!==0||year%400===0))?29:28
 const months=[31,feb,31,30,31,30,31,31,30,31,30,31]
 if(day>months[month-1])return -1
 const y=year-1
 let n=y*365+Math.floor(y/4)-Math.floor(y/100)+Math.floor(y/400)+day-1
 for(let m=0;m<month-1;m++)n+=months[m]
 return n
}

function dailyCard(date){
 const n=dayOrdinal(date)
 if(n<0)return null
 // Deterministic day hash, with disjoint pools on adjacent days. No reroll or
 // streak: an interruption changes nothing about today's result or gifts.
 let h=(n^0x648db43f)>>>0
 h=Math.imul(h^(h>>>16),0x45d9f3b)
 h=Math.imul(h^(h>>>16),0x45d9f3b)
 h=(h^(h>>>16))>>>0
 return cards[(h%(cards.length/2))*2+n%2]
}

function validRow(row){
 return record(row)&&typeof row.card==='string'&&own(byId,row.card)
}

function normalize(raw){
 const dates={}
 if(!record(raw)||!record(raw.dates))return {dates}
 for(const key of Object.keys(raw.dates)){
  const row=raw.dates[key]
  if(dayOrdinal(key)>=0&&validRow(row))dates[key]={card:row.card,claimed:row.claimed===true}
 }
 return {dates}
}

function openDay(state,date){
 const next=normalize(state)
 const card=dailyCard(date)
 if(card&&!own(next.dates,date))next.dates[date]={card:card.id,claimed:false}
 return next
}

function claim(state,date){
 const next=normalize(state)
 if(dayOrdinal(date)>=0&&own(next.dates,date))next.dates[date].claimed=true
 return next
}

function seen(state,date){
 if(dayOrdinal(date)<0||!record(state)||!record(state.dates)||!own(state.dates,date))return null
 const row=state.dates[date]
 return validRow(row)?{...byId[row.card],date,claimed:row.claimed===true}:null
}

module.exports={cards,normalize,openDay,claim,seen}

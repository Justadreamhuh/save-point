'use strict'

// These are visits, not journal entries. Card ids stay stable across releases so
// a collected keepsake can always be reconstructed from a portable backup.
const cards=Object.freeze([
 {id:'pier-ribbon',locationId:'pier',location:'码头',title:'风把丝带系歪了',story:'蓝丝带在栏杆上拍了两下，打成一个松松的结。',gift:'一截蓝丝带',mark:'丝带',giftStory:'挂在栏杆边，等下一阵风。',effect:'paper'},
 {id:'orchard-leaf',locationId:'orchard',location:'果园',title:'叶子把光留下了',story:'叶片背面还暖着，像刚从太阳底下搬过来。',gift:'一片金边叶',mark:'叶片',giftStory:'夹在木箱上的果园图里。',effect:'sunlight'},
 {id:'studio-sketch',locationId:'studio',location:'工作室',title:'船画到一半',story:'桌上的草图少一面帆，角落却先画好了一只海鸥。',gift:'一张小船草图',mark:'草图',giftStory:'和别的好点子一起钉在墙上。',effect:'bird'},
 {id:'pier-ticket',locationId:'pier',location:'码头',title:'没人剪的船票',story:'售票窗关着，窗沿压着一张蓝白船票，日期那一格空白。',gift:'一张空日期船票',mark:'船票',giftStory:'收进码头的木信箱。',effect:'paper'},
 {id:'orchard-tag',locationId:'orchard',location:'果园',title:'苹果悄悄换了名字',story:'树上最小那颗苹果挂了纸签，上面写着「叫我小灯」。',gift:'一枚果树纸签',mark:'纸签',giftStory:'重新系在最低的枝头。',effect:'apple'},
 {id:'studio-swatch',locationId:'studio',location:'工作室',title:'调出一片涨潮色',story:'有人在调色纸上留了一笔青绿，比窗外的海浅一点。',gift:'一张涨潮色样',mark:'色样',giftStory:'贴在工作台前，不急着用。',effect:'sunlight'},
 {id:'pier-buckle',locationId:'pier',location:'码头',title:'浪送来一颗扣子',story:'潮水退出石缝，留下一颗磨得发亮的铜扣。',gift:'一颗旧铜扣',mark:'铜扣',giftStory:'放进系船桩旁的小铁盒。',effect:'tide'},
 {id:'orchard-wood',locationId:'orchard',location:'果园',title:'箱子少了一角',story:'果箱旁有一小片木头。凑近了闻，是晒过的苹果皮味。',gift:'一片香香的木片',mark:'木片',giftStory:'留在果箱边，压住容易飞走的纸。',effect:'pollen'},
 {id:'studio-spring',locationId:'studio',location:'工作室',title:'弹簧自己跳了一格',story:'开窗时抽屉轻轻一震，一截小弹簧滚到杯子旁。',gift:'一截银弹簧',mark:'弹簧',giftStory:'它归零件盒里最小的一格。',effect:'sunlight'},
 {id:'pier-glass',locationId:'pier',location:'码头',title:'海磨圆了一点蓝',story:'木板缝里卡着一块海玻璃，对着光看，很像一小口海水。',gift:'一粒蓝海玻璃',mark:'海玻璃',giftStory:'放上齐膝高的窗台。',effect:'tide'},
 {id:'orchard-seed',locationId:'orchard',location:'果园',title:'雨后的小纸包',story:'矮栅栏上晾着一包种子，折角上画了一个不太圆的苹果。',gift:'一包圆苹果种子',mark:'种子',giftStory:'干燥后收进果园工具箱。',effect:'pollen'},
 {id:'studio-stamp',locationId:'studio',location:'工作室',title:'印了一团歪云',story:'废纸背面试了三次章，最歪的那朵倒是最好看。',gift:'一枚歪云印样',mark:'印样',giftStory:'夹上墙，旁边留一个空夹子。',effect:'paper'},
 // Daily map moments. The original twelve keep their exact ids and positions.
 {id:"pier-wagtail",locationId:"pier",location:"码头",title:"今天的临时船长",story:"小白鸟落在系船桩上，站了一会儿才想起来抖翅膀。",gift:"一张白鸟邮票",mark:"鸟邮票",giftStory:"贴在木信箱内侧。",effect:"bird"},
 {id:"orchard-fall-apple",locationId:"orchard",location:"果园",title:"咚，草里有颗苹果",story:"苹果离开树枝，碰了一下草坡，滚到木箱边停住。",gift:"一枚落果木牌",mark:"落果牌",giftStory:"挂在刚才落果的那枝下面。",effect:"apple"},
 {id:"studio-moving-sun",locationId:"studio",location:"工作室",title:"桌上的太阳在挪窝",story:"窗格的亮斑越过刻刀，悄悄移到了椅面。",gift:"一片日斑色样",mark:"日斑样",giftStory:"贴在能照到太阳的位置。",effect:"sunlight"},
 {id:"pier-evening-wave",locationId:"pier",location:"码头",title:"海换了一级台阶",story:"潮水漫过第一层石阶，推着细木棍转了个身。",gift:"一把潮高纸尺",mark:"潮高尺",giftStory:"插在栈桥靠岸的木缝。",effect:"tide"},
 {id:"orchard-crate-apple",locationId:"orchard",location:"果园",title:"木箱接住了",story:"一颗小苹果落进半空的木箱，敲出了很结实的一声。",gift:"一枚木箱号码牌",mark:"木箱牌",giftStory:"钉到箱角，不挡果子。",effect:"apple"},
 {id:"studio-moon-grid",locationId:"studio",location:"工作室",title:"月亮裁了四个方格",story:"月色穿过玻璃，地上铺出四块淡蓝方格。",gift:"一张方月纸样",mark:"方月样",giftStory:"收在窗边的图纸夹里。",effect:"moonlight"},
 {id:"pier-moon-rope",locationId:"pier",location:"码头",title:"船缆有一截发白",story:"月光沿湿船缆游了一小段，停在一个死结边。",gift:"一小圈旧麻绳",mark:"麻绳圈",giftStory:"搁在系船钩旁。",effect:"moonlight"},
 {id:"orchard-bloom-dust",locationId:"orchard",location:"果园",title:"枝头扬了点白粉",story:"果花被风碰了一下，细细的粉从阳光里飘过去。",gift:"一张果花拓印",mark:"果花印",giftStory:"夹进树下的小册子。",effect:"pollen"},
 {id:"studio-sun-key",locationId:"studio",location:"工作室",title:"钥匙先晒到了太阳",story:"一束午光照到铜钥匙上，天花板也亮了一小点。",gift:"一枚铜色试样",mark:"铜色样",giftStory:"放进窗边的空盒。",effect:"sunlight"},
 {id:"pier-sun-buoy",locationId:"pier",location:"码头",title:"浮标亮了一面",story:"日光扫过水面，浮标转身，只亮那块掉漆的橘红。",gift:"一片橘红色卡",mark:"浮标色",giftStory:"夹进码头的检修簿。",effect:"sunlight"},
 {id:"orchard-half-sun",locationId:"orchard",location:"果园",title:"只晒得到半边",story:"叶缝漏下一束光，一只青苹果只有右边变成了黄。",gift:"一张半黄果贴",mark:"半黄贴",giftStory:"贴在采果篮的提手上。",effect:"sunlight"},
 {id:"studio-blue-hour",locationId:"studio",location:"工作室",title:"杯底留着一点月光",story:"屋里没开灯，白瓷杯最先盛住窗外的蓝。",gift:"一枚夜蓝杯垫",mark:"夜蓝垫",giftStory:"推到杯子底下，刚刚好。",effect:"moonlight"},
 {id:"pier-kite-tail",locationId:"pier",location:"码头",title:"风把纸条往海里拽",story:"长纸条没飞起来，一头还被长凳压得牢牢的。",gift:"一段纸风筝尾巴",mark:"纸尾巴",giftStory:"卷好，放回长凳下。",effect:"paper"},
 {id:"orchard-night-grass",locationId:"orchard",location:"果园",title:"草尖亮了两回",story:"两点萤光沿树根错开走，一点高，一点低。",gift:"一幅萤光刺绣",mark:"萤草绣",giftStory:"缝在采果布袋上。",effect:"fireflies"},
 {id:"studio-paper-airplane",locationId:"studio",location:"工作室",title:"纸飞机没飞多远",story:"纸飞机滑过桌沿，轻轻撞在半开的一格抽屉上。",gift:"一架矮飞纸飞机",mark:"纸飞机",giftStory:"停在抽屉把手旁。",effect:"paper"},
 {id:"pier-reed-fireflies",locationId:"pier",location:"码头",title:"芦苇旁有人点小灯",story:"潮水还没到，靠岸的芦苇先闪起两粒绿光。",gift:"一张芦苇剪影",mark:"芦苇影",giftStory:"用木夹挂到候船凳背后。",effect:"fireflies"},
 {id:"orchard-moon-pear",locationId:"orchard",location:"果园",title:"夜里才看到白梨",story:"白梨在叶子后露出半边，月亮轻轻描了个边。",gift:"一张夜梨轮廓",mark:"夜梨卡",giftStory:"靠在果筐一侧。",effect:"moonlight"},
 {id:"studio-window-bird",locationId:"studio",location:"工作室",title:"窗台的短访客",story:"灰鸟停在打开的窗扇上，朝画框里偏了偏头。",gift:"一幅窗鸟铅笔画",mark:"窗鸟画",giftStory:"靠窗夹在铁丝上。",effect:"bird"},
 {id:"pier-pile-sparrow",locationId:"pier",location:"码头",title:"鸟来蹭了会儿风",story:"圆肚子小鸟站在桩顶，风把它头上的毛吹成三角。",gift:"一枚歪帽鸟贴纸",mark:"歪帽鸟",giftStory:"贴在桩顶下面，不占它的位置。",effect:"bird"},
 {id:"orchard-pollen-trail",locationId:"orchard",location:"果园",title:"什么在阳光里打转",story:"花粉绕过梯子的横杆，过了会儿才落进草里。",gift:"一片金粉纸样",mark:"金粉样",giftStory:"夹进果园图的角落。",effect:"pollen"},
 {id:"studio-fold-card",locationId:"studio",location:"工作室",title:"纸还记得折过哪里",story:"纸条被风反翻，旧折痕让它又站了起来。",gift:"一枚立起来的折页",mark:"小折页",giftStory:"立在桌角当小屏风。",effect:"paper"},
 {id:"pier-shallow-shell",locationId:"pier",location:"码头",title:"水线刚退了半寸",story:"一枚白壳翻过身，壳里剩下一口晃动的水。",gift:"一幅白壳水彩",mark:"白壳画",giftStory:"放进码头图册，壳还在原地。",effect:"tide"},
 {id:"orchard-bent-branch",locationId:"orchard",location:"果园",title:"枝头一下轻了",story:"红苹果落进草地，空出来的细枝往上弹了一下。",gift:"一张红果手绘签",mark:"红果签",giftStory:"挂在那截重新翘起来的枝上。",effect:"apple"},
 {id:"studio-lamp-fireflies",locationId:"studio",location:"工作室",title:"玻璃外亮了一下",story:"工作台上那盏灯熄了，窗外的萤光还是没熄。",gift:"一片萤窗剪纸",mark:"萤窗纸",giftStory:"贴到窗口，不盖住玻璃。",effect:"fireflies"},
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

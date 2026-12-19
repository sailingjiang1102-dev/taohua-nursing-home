export const styles=['中式','日式','英式','美式','北欧','现代','法式','地中海']
export const categories=['房屋','庭院','室内']
export const decor=[
 ['江南白墙','京都町屋','红砖乡邸','南方廊屋','森林木屋','光影平层','香颂庄园','蓝顶白屋'],
 ['桃溪小筑','枫下石庭','玫瑰茶园','午后草坪','松林围炉','碧水泳池','花泉庭园','柠檬小径'],
 ['水墨书斋','榻榻米','壁炉书房','乡村客厅','暖木棉麻','极简客厅','奶油雕花','蓝白拱窗']
]
export const kinds=['房屋外观','庭院景观','室内装修']
export const prices=[
 [210,230,275,250,165,290,320,265],
 [55,65,70,45,35,100,90,60],
 [60,55,85,70,40,95,120,75]
]
export const palette=['#cb8071','#b68a59','#a65c52','#609093','#ac7047','#688aa7','#bd8c93','#478ca6']
export const districts=['桃花里','兰花巷','荷花湾']
export const modules={map:'桃花园区',home:'蔷薇小院',neighbors:'丁香邻里',staff:'百合服务',market:'海棠集市',commons:'山茶广场'}
export const land=Array.from({length:30},(_,i)=>{
 const n=i+1, area=105+10*i, cost=100+6*i
 return {id:n,area,cost,name:districts[Math.floor(i/10)]+' '+String(n).padStart(2,'0')+' 号'}
})
export const services=['管家','保洁','厨师','园丁','司机']
export const actions=['整理日程','清扫庭院','准备餐点','照料花木','接送出行']
export const serviceNames=['共享机器人','独享机器人','共享真人','独享真人']
export const effects=['已安排下午茶，茶具备好啦。','院落打扫完毕，石阶干干净净。','新做的桃花酥已经端上桌了。','刚浇过水，院子里花香正好。','观光车已到门口，一起去桃花园区逛逛。']
export function serviceCost(i,s){return [5,9,11,15][s]+[4,0,3,1,2][i]}
export const ornaments=[['石灯笼',12],['陶盆绣球',16],['小鸟屋',19],['木长椅',25],['锦鲤缸',32]]
export function quote(home,choice,plot){
 const expense=choice.map((n,k)=>home.owned[k].includes(n)?0:prices[k][n])
 return (home.plot?0:land[plot-1].cost)+expense.reduce((s,v)=>s+v,0)
}
// 搬家只换地皮、风格与摆件原样保留，因此只按地价差额结算：搬贵补、搬便宜退，不收手续费。
// 结果可正可负，调用方按符号决定走 pay() 还是 credit()。
export function moveQuote(from,to){return land[to-1].cost-land[from-1].cost}

// 自留地价格单位为万，结算前统一转整数金币。作物顺序对应存档编号。
export const bedPrices=[0,10,20,40], birdLimit=6, feedPrice=0.5, millYield=12
export const crops=[
 {name:'小白菜',seed:1,days:1,sale:2.5},
 {name:'萝卜',seed:2,days:2,sale:6},
 {name:'玉米',seed:2,days:2,sale:5},
 {name:'西红柿',seed:4,days:3,sale:12},
 {name:'西瓜',seed:8,days:5,sale:25},
 {name:'人参',seed:30,days:10,sale:70}
]
export const corn=2
export const poultry=[
 {name:'鸡',shed:15,cost:5,days:3,ration:1,sale:1,names:['毛球','桂花','小满','金宝','豆豆','米粒']},
 {name:'鸭',shed:20,cost:8,days:5,ration:2,sale:2,names:['扁扁','小溪','阿福','白露','荷包','水花']}
]
export const goods=[...crops,...poultry.map(p=>({name:p.name+'蛋',sale:p.sale}))]


// 食堂轮换菜单。按作物、鸡蛋、鸭蛋在 goods 里的编号取货，限量是全园每日总量及单户上限。
export const foodLimits=[[15,3],[12,3],[12,3],[10,2],[8,2],[5,1],[30,6],[20,4]]
export const menus=[
 {title:'番茄炒蛋 · 白菜豆腐汤',items:[6,3,0,7]},
 {title:'玉米蒸蛋 · 萝卜煲',items:[6,2,1,7]},
 {title:'咸鸭蛋粥 · 清甜西瓜',items:[7,0,4,6]},
 {title:'参汤 · 番茄蛋花面',items:[5,3,6,7]},
 {title:'玉米饼 · 翡翠白玉汤',items:[2,0,6,7]},
 {title:'萝卜丝饼 · 西瓜盅',items:[1,4,7,6]},
 {title:'番茄玉米羹 · 双蛋拼盘',items:[3,2,6,7]}
]
// 茶位按整桌标价，费用单位为金币。对局不涉及金币输赢。
export const boardSize=13,waitMs=600000,turnMs=180000
export const teaRooms=[
 {name:'路边小板凳',snack:'粗茶一壶',fee:10000},
 {name:'梅花雅座',snack:'龙井与瓜子',fee:30000},
 {name:'桃花包间',snack:'茶点与时果',fee:60000},
 {name:'院长专属厅',snack:'双人下午茶',fee:100000}
]


// 三餐和茶点。金额全部为整数金币，份数指一桌的总份数。
export const mealPeriods=[
 {name:'夜间',hours:'00:00—04:59',basic:'热水',items:[]},
 {name:'早餐',hours:'05:00—10:59',basic:'白粥',items:[
  ['茶叶蛋',2000],['油条',3000],['现磨豆浆',3000],['小笼包',8000],
  ['皮蛋瘦肉粥',10000],['虾仁馄饨',12000],['广式早茶套餐',38000]]},
 {name:'午餐',hours:'11:00—16:59',basic:'蛋炒饭',items:[
  ['清炒小白菜',6000],['西红柿炒鸡蛋',10000],['酸辣土豆丝',8000],['红烧肉',25000],
  ['糖醋排骨',30000],['清蒸鲈鱼',35000],['北京烤鸭',50000],['佛跳墙',120000]]},
 {name:'晚餐',hours:'17:00—23:59',basic:'阳春面',items:[
  ['葱油拌面',5000],['兰州牛肉面',15000],['扬州狮子头',20000],['菌菇鸡汤',25000],
  ['羊肉泡馍',30000],['潮汕牛肉火锅',60000],['海鲜大排档套餐',88000],['满汉全席',380000]]}
]
export const teaSnacks=[['豆花',3000],['双皮奶',6000],['桂花糕',5000],['绿豆汤',4000],
 ['冰镇西瓜',8000],['手冲咖啡',12000],['明前龙井',18000]]
// need 的每一项是 [goods 编号, 每锅用量]。配方次序对应该日售出量。
export const localDishes=[
 {name:'桃园番茄宴',price:60000,yield:4,need:[[3,1],[6,1]]},
 {name:'咸蛋黄焗南瓜',price:25000,yield:3,need:[[7,2]]},
 {name:'奶香玉米烙',price:25000,yield:4,need:[[2,1]]},
 {name:'冰镇西瓜拼盘',price:50000,yield:8,need:[[4,1]]},
 {name:'长白山参鸡汤',price:200000,yield:6,need:[[5,1]]}
]

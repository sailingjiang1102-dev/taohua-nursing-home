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

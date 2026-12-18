// Coordinates refer to the landscape artwork. Plot IDs and visit stamps never depend on screen position.
export const width=1680, height=1280
export const districtsX=[270,807,1364]
export const spots=[
 [144,308],[374,301],[159,442],[165,582],[145,721],[382,716],[161,1003],[390,995],[147,1140],[377,1135],
 [692,303],[918,309],[675,443],[906,444],[687,723],[916,715],[703,858],[924,860],[681,1137],[915,1141],
 [1244,306],[1473,312],[1258,585],[1484,578],[1479,720],[1244,860],[1468,858],[1240,997],[1260,1134],[1484,1140]
].map(([x,y],i)=>({region:Math.floor(i/10),x,y}))
// The first eight facilities are in the streets. The ninth is the original reception hall.
export const venues=[
 [379,443,0],[380,582,0],[192,860,0],[730,582,1],[1285,443,2],
 [1476,999,2],[890,999,1],[1253,721,2],[830,110,1]
].map(([x,y,region],i)=>({i,x,y,region}))
export function closest(spot){
 const dist=v=>Math.hypot(v.x-spot.x,v.y-spot.y)
 return [...venues].sort((a,b)=>dist(a)-dist(b)).slice(0,2)
}
export const marks=[
 ['樱花路',535,307,'vertical main'],['紫藤河',1074,607,'water vertical main'],
 ['睡莲湖',561,1254,'water main'],['海棠桥',1080,732,'site main'],
 ['桃花亭',529,524,'site main'],['荷花亭',1607,451,'site main'],
 ['玉兰桥',1076,313,'site'],['芙蓉桥',1092,1149,'site'],['鸢尾溪',1650,899,'water vertical'],
 ['月季路',641,228],['杏花径',267,580,'vertical'],['丁香径',792,454,'vertical'],['桂花巷',1377,852,'vertical'],
 ['木槿路',43,446,'vertical'],['茑萝径',1144,857,'vertical'],['栀子径',1587,721,'vertical'],
 ['迎春路',802,373],['梨花路',1442,515],['紫荆路',261,656],['蔷薇路',811,796],
 ['金桂路',322,933],['百合路',1356,1067],['水仙路',814,1204]
]
export const gardens=[
 ['萱草花园',366,860,2],['山茶广场',925,582],['茉莉花廊',1468,443,4],['木棉球场',706,999,6]
]

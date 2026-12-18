const symbols={
 home:'M3 11 12 3l9 8 M5 10v11h5v-7h4v7h5V10',
 map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3z M9 2v17 M15 5v17',
 people:'M15 21v-2a6 6 0 0 0-12 0v2 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M17 4a4 4 0 0 1 0 7 M18 14q4 1 4 7',
 store:'M4 10v11h16V10 M2 8l3-5h14l3 5q0 6-5 2-3 3-5 0-3 3-5 0-5 3-5-2z M9 21v-6h6v6',
 bell:'M2 17h20 M4 17v-2a8 8 0 0 1 16 0v2 M12 7V4 M10 4h4 M4 20h16',
 profile:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21a8 8 0 1 1 16 0',
 edit:'M4 15 16 3q1-1 2 0l3 3q1 1 0 2L9 20l-6 1z M14 5l5 5',
 tree:'M12 22v-8 M12 4C4-3 0 13 5 16c4 2 7-1 7-1s5 4 8 0c4-6-1-14-8-11z M12 14l4-4 M12 16l-4-5',
 robot:'M4 7h16v13H4z M12 7V3 M11 3h2 M1 11v5 M23 11v5 M9 12v1 M15 12v1 M10 16h4',
 key:'M8 14a5.5 5.5 0 1 1 4 3L7 22H2v-5z M17 8h.01',
 chat:'M3 4h18v13H9l-6 4z M8 9h8 M8 13h4',
 back:'M20 12H4 M10 6l-6 6 6 6',
 box:'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10'
}
export const icon=k=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${symbols[k]}"/></svg>`
const coords=[[273,493],[354,435],[398,535],[604,441],[682,518]]
export function piece(sku){
 return `<ellipse cy="-1" rx="41" ry="10" fill="#425730" opacity=".25"/>`+[
 '<path fill="#7f837a" d="M-25 0h50l-5-9H-20ZM-8-9H8l-3-39H-5Z"/><path fill="#b6bbb1" d="M-17-34h34v-32h-34z"/><rect x="-10" y="-58" width="20" height="17" fill="#ffda76"/><path fill="#696e66" d="M-33-62Q-10-69 0-85 10-69 33-62L27-58H-27Z"/><circle cy="-83" r="6" fill="#888f82"/>',
 '<path d="M-20-3l-7-38h54l-7 38q-20 8-40 0" fill="#b56448"/><rect x="-30" y="-40" width="60" height="10" rx="3" fill="#e39a73"/><ellipse cy="-46" rx="39" ry="15" fill="#497b55"/>'+['#aaa2dc','#f7bec5','#e2dcff','#9d93ca','#edb0c7'].map((c,i)=>`<circle cx="${(i-2)*13}" cy="${-60+i%2*12}" r="14" fill="${c}"/>`).join(''),
 '<rect x="-5" y="-80" width="10" height="80" fill="#905738"/><rect x="-23" y="-100" width="46" height="48" rx="4" fill="#efc37f"/><circle cy="-77" r="10" fill="#573422"/><path d="M-35-93L0-123 35-93Z" fill="#b75749"/><rect x="-24" y="-59" width="48" height="6" rx="2" fill="#bc7245"/>',
 '<path d="M-39 0v-50M39 0v-50" stroke="#564337" stroke-width="7"/><path d="M-48-23h96l10 9H-58Z" fill="#d89a61"/><path d="M-48-44H48M-48-32H48M-58-12H58" stroke="#9e5b38" stroke-width="8"/>',
 '<path d="M-38-36Q-38 5 0 2Q38 5 38-36Z" fill="#496580"/><ellipse cy="-36" rx="40" ry="17" fill="#e2d7b9"/><ellipse cy="-36" rx="33" ry="13" fill="#84c7c5"/><path fill="#ef865e" d="M-20-37q12-11 20 1l9-4v8l-9-4q-6 9-20-1"/><circle cx="19" cy="-41" r="6" fill="#579d66"/>'
 ][sku]
}
export const token=s=>`<svg class="token" viewBox="-63 -127 126 142">${piece(s)}</svg>`
export function scene(choice,inside=false,display=[],cover=false){
 let body
 if(inside)body=window.peachRoom(choice[2])
 else{
  const [back,front]=window.peachGarden(choice[1])
  body=back+window.peachHouse(choice[0])+front+display.filter(it=>it.slot>=0).map(it=>`<g transform="translate(${coords[it.slot].join(' ')}) scale(.83)">${piece(it.sku)}</g>`).join('')
 }
 return `<svg viewBox="0 0 960 600" role="img" aria-label="${inside?'客厅装修':'我的院落'}" preserveAspectRatio="${cover?'xMidYMid slice':'xMidYMid meet'}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`
}

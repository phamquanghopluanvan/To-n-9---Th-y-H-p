import React from 'react';
export type Slip747={room:string;title:string;time:number;rev:number;points:number[];cap:number;base:number;max:number;feedback:string;stamp:string};
const num747=(x:number)=>x.toLocaleString('vi-VN',{maximumFractionDigits:2});
function lines747(s:Slip747){
 const sum=s.points.reduce((x,y)=>x+y,0);
 return [s.title,s.room+' · '+new Date(s.time).toLocaleString('vi-VN'),
  'Tổng điểm  '+num747(s.base+sum)+' / '+num747(s.max),
  'Khách quan  '+num747(s.base),'Tự luận  '+num747(sum),
  ...s.points.map((x,i)=>'Câu tự luận '+(i+1)+'    '+num747(x)+' / '+num747(s.cap)),
  s.feedback||'Chưa có nhận xét.'];
}
export function SlipView747({value:s}:{value:Slip747}){
 const l=lines747(s);
 return <article className="rounded-2xl bg-white border border-teal-200 overflow-hidden text-sm text-slate-800">
 <div className="bg-teal-800 text-white p-4"><div className="text-xs">{l[1]}</div><b>{s.title}</b><div className="text-2xl font-bold mt-2">{l[2]}</div></div>
 <div className="p-4 space-y-2"><div className="flex flex-wrap gap-4 font-bold text-teal-800"><span>{l[3]}</span><span>{l[4]}</span></div>
 {l.slice(5,-1).map(x=><div key={x} className="border-b pb-2 whitespace-pre-wrap">{x}</div>)}
 <b className="block">Nhận xét của giáo viên</b><p className="whitespace-pre-wrap break-words">{s.feedback||'Chưa có nhận xét.'}</p></div></article>
}
export function download747(s:Slip747,name:string){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFFPHIẾU TRẢ BÀI • TOÁN 9\n'+name+'\n'+lines747(s).join('\n')],{type:'text/plain;charset=utf-8'}));a.download='Phieu_'+s.room+'_'+s.time+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
export function Inbox747({cards}:{cards:Slip747[]}){
 return <div className="space-y-3">{cards.length?cards.map(s=><SlipView747 key={s.stamp} value={s}/>):<p>Chưa có phiếu được công bố cho tài khoản này.</p>}</div>
}

import React,{useState} from 'react';
export type Q749={prompt:string;options:string[];level:string;answer:number;why:string};
export type Task749={chapter:string;items:Q749[];stamp:string};
export function Stem749({q}:{q:Q749}){
 return <div className="overflow-x-auto"><Prompt746 text={q.prompt}/></div>
}
export function Answer749({q}:{q:Q749}){
 return <div className="bg-teal-50 p-3 rounded-xl overflow-auto"><b>Đáp án {('ABCD')[q.answer]}</b><Prompt746 text={q.why}/></div>
}
export function Work749({task}:{task:Task749}){
 const [choices,set]=useState<Record<number,number>>({}),[done,finish]=useState(false);
 const n=task.items.length,correct=task.items.filter((q,i)=>q.answer===choices[i]).length;
 return <section className="bg-slate-50 rounded-2xl p-3 space-y-3 text-slate-800 text-sm">
 <h3 className="font-bold text-lg">Tự luyện · {task.chapter}</h3>
 <p>{done?'Đúng '+correct+'/'+n:'Đã chọn '+Object.keys(choices).length+'/'+n} · Không ghi vào sổ điểm. Rời trang sẽ mất lượt làm.</p>
 {task.items.map((q,i)=><article key={i} className="bg-white rounded-xl p-3 space-y-2">
 <b>Câu {i+1} · {q.level} {done?(choices[i]===q.answer?' · Đúng':' · Cần xem lại'):''}</b>
 <Stem749 q={q}/>
 {q.options.map((opt,j)=><button type="button" key={j} disabled={done} aria-pressed={choices[i]===j} onClick={()=>set({...choices,[i]:j})} className={'block text-left w-full overflow-x-auto rounded-lg p-2 border '+(choices[i]===j?'bg-blue-100 border-blue-600':'border-slate-200')}><Prompt746 text={'ABCD'[j]+'. '+opt}/></button>)}
 {done&&<Answer749 q={q}/>}</article>)}
 <button type="button" className="bg-teal-800 text-white p-3 rounded-xl font-bold disabled:opacity-50" disabled={Object.keys(choices).length!==n} onClick={()=>{if(done)set({});finish(!done)}}>{done?'Làm lại':'Kiểm tra kết quả'}</button>
 {done&&<b className="block">Đúng {correct}/{n} · Xem giải thích dưới từng câu.</b>}</section>
}
import katex746 from 'katex';
export function Prompt746({text}:{text:string}){
 return <div className="whitespace-pre-wrap break-words">{text.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+\$|\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\])/g).map((s,i)=>{
 if(i%2===0||s.length>2500)return s;
 const k=s.startsWith('$')&&!s.startsWith('$$')?1:2;
 try{return <span key={i} dangerouslySetInnerHTML={{__html:katex746.renderToString(s.slice(k,-k),{trust:false,throwOnError:true,maxExpand:500,maxSize:8})}}/>}catch{return s}
 })}</div>
}


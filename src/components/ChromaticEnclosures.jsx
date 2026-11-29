import React, { useState } from "react";

const names = ["C","C♯","D","E♭","E","F","G♭","G","A♭","A","B♭","B"];
const tuning = [64,59,55,50,45,40];
const mod = n => ((n % 12) + 12) % 12;
const standard = [-1,2,1,-1,0];
const major = [0,2,4,5,7,9,11];
const thirds = [4,3,3,4,4,3,3];
const pent = [0,3,5,7,10];
export default function ChromaticEnclosures() {
  const [family,setFamily] = useState("pent");
  const [tonic,setTonic] = useState(2);
  const [degree,setDegree] = useState(1);
  const [anchor,setAnchor] = useState("");
  const scale = family === "pent" ? pent : major;
  const target = mod(tonic + scale[degree]);
  const offsets = family === "pent" ? standard : degree === 6 ? [-2,1,-2,-1,0,3] : [...standard,thirds[degree]];
  const anchors = tuning.flatMap((o,s) => Array.from({length:23},(_,f) => ({s,f,m:o+f})).filter(a=>mod(a.m)===target));
  const selected = anchors.find(a=>anchor===a.s+":"+a.f) || anchors.find(a=>a.f>=5&&a.f<=12) || anchors[0];
  const candidates = offsets.map((d,i)=>i===4?[selected]:tuning.flatMap((o,s)=>{const f=selected.m+d-o;return f>=0&&f<=22?[{s,f,m:o+f}]:[];}));
  let states=[{cost:0,path:[]}];
  for(const choices of candidates){
    states=choices.map(q=>states.map(p=>{const last=p.path.at(-1);return {cost:p.cost+Math.abs(q.f-selected.f)*1.2+(last?Math.abs(q.f-last.f)+1.8*Math.abs(q.s-last.s):0),path:[...p.path,q]};}).sort((a,b)=>a.cost-b.cost)[0]).filter(Boolean);
  }
  const path=states.sort((a,b)=>a.cost-b.cost)[0]?.path || [];
  return <section className="rounded-xl border p-3 space-y-3" aria-label="Encierres cromáticos">
    <h3 className="font-semibold">Encierres cromáticos</h3>
    <div className="flex flex-wrap gap-2">
      <label>Ejercicio <select className="border rounded" value={family} onChange={e=>{const v=e.target.value;setFamily(v);setTonic(v==="pent"?2:0);setDegree(v==="pent"?1:0);setAnchor("");}}><option value="pent">Pentatónica menor</option><option value="major">Mayor por terceras</option></select></label>
      <label>Tónica <select className="border rounded" value={tonic} onChange={e=>{setTonic(Number(e.target.value));setAnchor("");}}>{names.map((n,i)=><option key={i} value={i}>{n}</option>)}</select></label>
      <label>Objetivo <select className="border rounded" value={degree} onChange={e=>{setDegree(Number(e.target.value));setAnchor("");}}>{scale.map((d,i)=><option key={i} value={i}>{names[mod(tonic+d)]}</option>)}</select></label>
      <label>Posición <select className="border rounded" value={selected.s+":"+selected.f} onChange={e=>setAnchor(e.target.value)}>{anchors.map(a=><option key={a.s+":"+a.f} value={a.s+":"+a.f}>Cuerda {a.s+1}, traste {a.f}</option>)}</select></label>
    </div>
    <p className="text-sm">{offsets.map((d,i)=><span key={i} className={i===4?"font-bold text-emerald-600":""}>{i? " → ":""}{names[mod(target+d)]}</span>)}</p>
    <div className="overflow-x-auto"><table className="text-xs text-center border-collapse w-full" style={{minWidth:690}}><thead><tr><th>Cuerda</th>{Array.from({length:23},(_,f)=><th key={f}>{f}</th>)}</tr></thead><tbody>{tuning.map((o,s)=><tr key={s}><th>{s+1}</th>{Array.from({length:23},(_,f)=>{const d=mod(o+f-target),steps=path.flatMap((p,i)=>p.s===s&&p.f===f?[i+1]:[]);const cls=d===0?"bg-emerald-700 text-white":offsets.slice(0,4).some(v=>mod(v)===d)?"bg-amber-700 text-white":scale.some(v=>mod(tonic+v)===mod(o+f))?"bg-slate-200 text-slate-800":"";return <td key={f} className={"border h-8 "+cls}>{cls?<button type="button" className="w-full" disabled={d!==0} onClick={()=>setAnchor(s+":"+f)}>{names[mod(o+f)]}{steps.length?" ("+steps.join(",")+")":""}</button>:null}</td>;})}</tr>)}</tbody></table></div>
    <p className="text-xs">Verde: objetivo. Ocre: aproximaciones. Gris: escala. Los números indican el orden de ejecución.</p>
    <p className="text-xs">{path.length ? path.map((p,i)=> (i+1)+": "+(p.s+1)+"/"+p.f).join(" · ") : "No hay recorrido completo en esta posición."}</p>
    <p className="text-xs">Digitación sugerida; las partituras no indican cuerda ni traste.</p>
  </section>;
}

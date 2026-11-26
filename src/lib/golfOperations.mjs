// Pure course operations helpers. No registration or payment writes.
export function buildSlots(holes, count) {
  if (!Number.isInteger(count) || count < 0) throw new Error('Invalid team count');
  const ids = new Set();
  for (const h of holes) {
    if (!Number.isInteger(h.number) || h.number < 1 || h.number > 18 || ids.has(h.number) || ![3,4,5].includes(h.par)) throw new Error('Invalid or duplicate course hole');
    ids.add(h.number);
  }
  const available = holes.filter(h => h.enabled !== false);
  const singles = [...available].sort((a,b)=>(a.singlePriority ?? a.number)-(b.singlePriority ?? b.number));
  const doubles = available.filter(h=>h.allowDouble !== false).sort((a,b)=>[4,5,3].indexOf(a.par)-[4,5,3].indexOf(b.par)||(a.doublePriority ?? a.number)-(b.doublePriority ?? b.number));
  if (count > singles.length + doubles.length) throw new Error('Field exceeds available starting positions');
  return [...singles.slice(0,count).map(h=>({hole:h.number,position:0})), ...doubles.slice(0,Math.max(0,count-singles.length)).map(h=>({hole:h.number,position:1}))];
}
export function assignTeams(teams, holes, random) {
  const ids=teams.map(t=>String(t));
  if(ids.some(id=>!id.trim())||new Set(ids).size!==ids.length) throw new Error('Team identifiers must be unique');
  const slots=buildSlots(holes,ids.length);
  if(random) for(let i=ids.length-1;i>0;i--){const n=random();if(!(n>=0&&n<1))throw new Error('Invalid random value');const j=Math.floor(n*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}
  return ids.map((teamId,i)=>({teamId,...slots[i]}));
}
export function assignmentLabels(assignments) {
  const groups=new Map(), seen=new Set();
  for(const a of assignments){
    if(!a.teamId||seen.has(a.teamId)||!Number.isInteger(a.hole)||a.hole<1||a.hole>18||![0,1].includes(a.position))throw new Error('Invalid team assignment');
    seen.add(a.teamId);const g=groups.get(a.hole)||[];
    if(g.some(x=>x.position===a.position)||g.length>=2)throw new Error('Duplicate starting position');
    g.push(a);groups.set(a.hole,g);
  }
  return Object.fromEntries(assignments.map(a=>[a.teamId,String(a.hole)+(groups.get(a.hole).length===2?(a.position===0?'A':'B'):'')]));
}
export function ageOnDate(dob,date){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(dob||'')||!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return null;
  for(const s of [dob,date]){const d=new Date(s+'T00:00:00Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==s)return null;}
  const age=Number(date.slice(0,4))-Number(dob.slice(0,4))-(date.slice(5)<dob.slice(5)?1:0);
  return age>=0&&age<=120?age:null;
}
export function resolveTee(player,rules,eventDate,override){
  if(override)return override;
  const gender=String(player.gender||'').trim().toLowerCase();
  const age=ageOnDate(player.date_of_birth,eventDate);
  if(['female','f','woman'].includes(gender))return rules.women||null;
  if(['male','m','man'].includes(gender)){
    if(rules.seniorEnabled && age===null)return null;
    if(rules.seniorEnabled && age>=rules.seniorAge)return rules.senior||null;
    return rules.men||null;
  }
  return null;
}
export function teamTees(players, rules, date, overrides={}){
  return [...new Set(players.map(p=>resolveTee(p,rules,date,overrides[p.id])).filter(Boolean))];
}

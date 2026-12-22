import { useEffect, useMemo, useState } from 'react'
import { Axe, Pickaxe, Sprout, Rabbit, Hammer, House, Package, UserRound, TreePine, Mountain, Utensils, ChevronRight, Crown, Clock3, Plus, Check, Lock } from 'lucide-react'

type Resource = 'logs' | 'stone' | 'food'
type Activity = 'woodcutting' | 'mining' | 'foraging' | 'hunting'
type Save = {
  resources: Record<Resource, number>
  skills: Record<Activity, { level: number; xp: number }>
  activity: Activity
  lastTick: number
  built: string[]
  name: string
}
const rates: Record<Activity, { resource: Resource; amount: number; xp: number; label: string; detail: string }> = {
  woodcutting: { resource: 'logs', amount: 0.5, xp: 0.5, label: 'Woodcutting', detail: 'Chop trees and gather timber.' },
  mining: { resource: 'stone', amount: 0.25, xp: 0.35, label: 'Mining', detail: 'Break stone from the nearby hillside.' },
  foraging: { resource: 'food', amount: 0.2, xp: 0.25, label: 'Foraging', detail: 'Search the forest floor for edible plants.' },
  hunting: { resource: 'food', amount: 0.1, xp: 0.4, label: 'Hunting', detail: 'Track small game through the woods.' }
}
const projects = [
  { id: 'shelter', name: 'Basic Shelter', desc: 'A dry place to sleep and protect your supplies.', cost: { logs: 100, stone: 25 }, unlock: 'Your first home' },
  { id: 'storage', name: 'Storage Shed', desc: 'A secure place to keep gathered materials.', cost: { logs: 75, stone: 15 }, unlock: 'Organized storage' },
  { id: 'hearth', name: 'Cooking Hearth', desc: 'A reliable fire for preparing food.', cost: { logs: 30, stone: 40 }, unlock: 'Improved food preparation' },
  { id: 'workbench', name: 'Workbench', desc: 'A sturdy surface for making basic tools.', cost: { logs: 60, stone: 20 }, unlock: 'Crafting foundations' }
]
const initial: Save = { resources: { logs: 0, stone: 0, food: 0 }, skills: {
  woodcutting: { level: 1, xp: 0 }, mining: { level: 1, xp: 0 }, foraging: { level: 1, xp: 0 }, hunting: { level: 1, xp: 0 }
}, activity: 'woodcutting', lastTick: Date.now(), built: [], name: 'The Founder' }
const xpNeeded = (level: number) => Math.floor(50 * Math.pow(level, 1.35))
const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 1 })
function load(): Save {
  try { const raw = localStorage.getItem('medieval-dynasty-save'); if (raw) return { ...initial, ...JSON.parse(raw) } } catch {}
  return initial
}
function applyElapsed(save: Save, now: number): Save {
  const seconds = Math.max(0, Math.min((now - save.lastTick) / 1000, 60 * 60 * 24 * 30))
  const next = structuredClone(save)
  const activity = next.activity
  const data = rates[activity]
  const skill = next.skills[activity]
  const multiplier = 1 + (skill.level - 1) * 0.04
  next.resources[data.resource] += seconds * data.amount * multiplier
  let gained = seconds * data.xp
  skill.xp += gained
  while (skill.xp >= xpNeeded(skill.level) && skill.level < 99) {
    skill.xp -= xpNeeded(skill.level)
    skill.level++
  }
  next.lastTick = now
  return next
}
export default function App() {
  const [save, setSave] = useState<Save>(() => applyElapsed(load(), Date.now()))
  const [tab, setTab] = useState<'activities' | 'projects' | 'inventory' | 'character'>('activities')
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const id = window.setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id) }, [])
  useEffect(() => { const next = applyElapsed(save, now); if (now - save.lastTick >= 950) setSave(next) }, [now]) // eslint-disable-line
  useEffect(() => { localStorage.setItem('medieval-dynasty-save', JSON.stringify(save)) }, [save])
  const active = rates[save.activity]
  const activeSkill = save.skills[save.activity]
  const progress = Math.min(100, activeSkill.xp / xpNeeded(activeSkill.level) * 100)
  const setActivity = (activity: Activity) => setSave(s => ({ ...s, activity, lastTick: Date.now() }))
  const build = (id: string) => {
    const p = projects.find(x => x.id === id)
    if (!p || save.built.includes(id) || save.resources.logs < p.cost.logs || save.resources.stone < p.cost.stone) return
    setSave(s => ({ ...s, resources: { ...s.resources, logs: s.resources.logs - p.cost.logs, stone: s.resources.stone - p.cost.stone }, built: [...s.built, id] }))
  }
  const totalLevels = useMemo(() => Object.values(save.skills).reduce((n, s) => n + s.level, 0), [save.skills])
  return <div className="app-shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><Crown size={19}/></div><div><div className="brand-title">MEDIEVAL DYNASTY</div><div className="brand-sub">A life begins in the wilderness</div></div></div>
      <div className="era">FRONTIER <span>·</span> DAY 1</div>
    </header>
    <main>
      <section className="intro">
        <div className="eyebrow">YOUR STORY STARTS HERE</div>
        <h1>A land of your own.</h1>
        <p>No kingdom. No village. Just you, the wilderness, and what you make of it.</p>
        <div className="founder-line"><span className="avatar"><UserRound size={20}/></span><div><b>{save.name}</b><small>First of the dynasty · Generation 1</small></div><span className="alone">ALONE</span></div>
      </section>
      <section className="resource-strip">
        <ResourceTile icon={<TreePine/>} label="Logs" value={save.resources.logs} />
        <ResourceTile icon={<Mountain/>} label="Stone" value={save.resources.stone} />
        <ResourceTile icon={<Utensils/>} label="Food" value={save.resources.food} />
      </section>
      <nav className="tabs">
        <Tab active={tab==='activities'} onClick={()=>setTab('activities')} icon={<Axe size={16}/>} label="Activities"/>
        <Tab active={tab==='projects'} onClick={()=>setTab('projects')} icon={<Hammer size={16}/>} label="Build"/>
        <Tab active={tab==='inventory'} onClick={()=>setTab('inventory')} icon={<Package size={16}/>} label="Inventory"/>
        <Tab active={tab==='character'} onClick={()=>setTab('character')} icon={<UserRound size={16}/>} label="Character"/>
      </nav>
      {tab==='activities' && <section className="panel">
        <div className="section-heading"><div><div className="eyebrow">PERSONAL WORK</div><h2>Choose an activity</h2></div><span className="live"><i/> WORKING</span></div>
        <div className="active-card">
          <div className="active-icon">{activityIcon(save.activity, 25)}</div>
          <div className="active-copy"><small>CURRENTLY WORKING</small><h3>{active.label}</h3><p>+{active.amount.toFixed(2)} {active.resource} / sec · {activeSkill.level} skill</p></div>
          <div className="working-pulse"><span/><span/><span/></div>
        </div>
        <div className="activity-list">
          {(Object.keys(rates) as Activity[]).map(key => <button className={`activity-row ${save.activity===key?'selected':''}`} key={key} onClick={()=>setActivity(key)}>
            <div className="activity-icon">{activityIcon(key,20)}</div><div className="activity-text"><b>{rates[key].label}</b><small>{rates[key].detail}</small></div><div className="activity-rate"><b>+{rates[key].amount.toFixed(2)}</b><small>{rates[key].resource}/s</small></div><ChevronRight size={17}/>
          </button>)}
        </div>
        <div className="offline-note"><Clock3 size={16}/><span>Your work continues while you're away. Production is calculated when you return.</span></div>
      </section>}
      {tab==='projects' && <section className="panel">
        <div className="section-heading"><div><div className="eyebrow">MAKE THIS PLACE HOME</div><h2>Construction</h2></div><span className="count">{save.built.length}/{projects.length} BUILT</span></div>
        <p className="panel-lead">Projects are separate from your work. Gather whatever you choose, then return here when you have the materials.</p>
        <div className="project-list">{projects.map(p => {
          const done=save.built.includes(p.id), can=save.resources.logs>=p.cost.logs && save.resources.stone>=p.cost.stone
          return <article className={`project ${done?'complete':''}`} key={p.id}><div className="project-top"><div className="project-icon">{done?<Check/>:<House/>}</div><div className="project-title"><h3>{p.name}</h3><p>{done?'Completed':p.desc}</p></div><span className="project-status">{done?'BUILT':'PROJECT'}</span></div>
            <div className="costs"><Cost name="Logs" have={save.resources.logs} need={p.cost.logs}/><Cost name="Stone" have={save.resources.stone} need={p.cost.stone}/></div>
            <button className="build-button" disabled={!can||done} onClick={()=>build(p.id)}>{done?<><Check size={16}/> Completed</>:can?<>Build project <ChevronRight size={16}/></>:<><Lock size={14}/> Gather materials first</>}</button>
          </article>
        })}</div>
      </section>}
      {tab==='inventory' && <section className="panel"><div className="eyebrow">WHAT YOU HAVE GATHERED</div><h2>Inventory</h2><p className="panel-lead">Your supplies are kept close at hand. A proper storage building will come later.</p><div className="inventory-grid"><InventoryItem icon={<TreePine/>} name="Logs" amount={save.resources.logs} desc="Timber for shelter and tools"/><InventoryItem icon={<Mountain/>} name="Stone" amount={save.resources.stone} desc="Building material"/><InventoryItem icon={<Utensils/>} name="Food" amount={save.resources.food} desc="Foraged and hunted provisions"/></div></section>}
      {tab==='character' && <section className="panel"><div className="eyebrow">THE FIRST GENERATION</div><h2>Your character</h2><div className="character-card"><div className="portrait"><UserRound size={38}/></div><div><h3>{save.name}</h3><p>Founder · Generation 1</p><span className="tag">WILDERNESS PIONEER</span></div></div><div className="stat-line"><span>Combined skill levels</span><b>{totalLevels}</b></div><div className="skill-list">{(Object.keys(rates) as Activity[]).map(k=><SkillRow key={k} name={rates[k].label} level={save.skills[k].level} xp={save.skills[k].xp} />)}</div><div className="legacy-note"><Crown size={18}/><div><b>A dynasty begins with one person.</b><p>Your personal skills grow through your actions. In time, your descendants will inherit the knowledge and legacy your family builds.</p></div></div></section>}
    </main>
    <footer><span>MEDIEVAL DYNASTY</span><span>Every great realm begins somewhere.</span></footer>
  </div>
}
function ResourceTile({icon,label,value}:{icon:React.ReactNode;label:string;value:number}) { return <div className="resource"><div className="resource-icon">{icon}</div><div><small>{label}</small><b>{fmt(value)}</b></div></div> }
function Tab({active,onClick,icon,label}:{active:boolean;onClick:()=>void;icon:React.ReactNode;label:string}) { return <button onClick={onClick} className={`tab ${active?'active':''}`}>{icon}<span>{label}</span></button> }
function Cost({name,have,need}:{name:string;have:number;need:number}) { return <div className={`cost ${have>=need?'enough':''}`}><span>{name}</span><b>{fmt(Math.min(have,need))} / {need}</b></div> }
function InventoryItem({icon,name,amount,desc}:{icon:React.ReactNode;name:string;amount:number;desc:string}) { return <div className="inventory-item"><div className="inventory-icon">{icon}</div><div><small>{name}</small><b>{fmt(amount)}</b><p>{desc}</p></div></div> }
function SkillRow({name,level,xp}:{name:string;level:number;xp:number}) { const pct=Math.min(100,xp/xpNeeded(level)*100); return <div className="skill-row"><div className="skill-head"><b>{name}</b><span>Level {level}</span></div><div className="xp-track"><i style={{width:`${pct}%`}}/></div><small>{fmt(xp)} / {fmt(xpNeeded(level))} XP</small></div> }
function activityIcon(key:Activity,size:number) { const props={size,strokeWidth:1.8}; if(key==='woodcutting')return <Axe {...props}/>; if(key==='mining')return <Pickaxe {...props}/>; if(key==='foraging')return <Sprout {...props}/>; return <Rabbit {...props}/> }

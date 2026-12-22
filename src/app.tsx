import { useEffect, useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Axe, Pickaxe, Sprout, Rabbit, Hammer, House, Package, UserRound, TreePine, Mountain, Utensils, ChevronRight, Crown, Clock3, Lock, Flame, Users, Heart, BedDouble, Backpack, Sparkles } from 'lucide-react'

type Resource = 'logs' | 'stone' | 'food' | 'meals'
type Activity = 'woodcutting' | 'mining' | 'foraging' | 'hunting' | 'cooking'
type Skill = { level: number; xp: number }
type ToolLevels = Record<'axe' | 'pickaxe' | 'basket' | 'bow', number>
type GameEvent = { id: number; title: string; description: string; choices: { label: string; detail: string; effect: 'welcome' | 'trade' | 'feast' | 'store' }[] }
type Save = {
  resources: Record<Resource, number>
  skills: Record<Activity, Skill>
  activity: Activity
  lastTick: number
  built: string[]
  firstName: string
  lastName: string
  named: boolean
  homes: number
  population: number
  happinessBonus: number
  tools: ToolLevels
  gameSeconds: number
  nextEventAt: number
  pendingEvent: GameEvent | null
  eventId: number
  lastEventChoice: string
}

const STORAGE_KEY = 'medieval-dynasty-save'
const YEAR_SECONDS = 1800 // One game year is thirty real-time minutes.
const EVENT_INTERVAL = YEAR_SECONDS / 2
const rates: Record<Activity, { resource: Resource; amount: number; xp: number; label: string; detail: string }> = {
  woodcutting: { resource: 'logs', amount: 0.5, xp: 0.5, label: 'Woodcutting', detail: 'Chop trees and gather timber.' },
  mining: { resource: 'stone', amount: 0.25, xp: 0.35, label: 'Mining', detail: 'Break stone from the nearby hillside.' },
  foraging: { resource: 'food', amount: 0.2, xp: 0.25, label: 'Foraging', detail: 'Search the forest floor for edible plants.' },
  hunting: { resource: 'food', amount: 0.1, xp: 0.4, label: 'Hunting', detail: 'Track small game through the woods.' },
  cooking: { resource: 'meals', amount: 0.12, xp: 0.3, label: 'Cooking', detail: 'Turn gathered food into hearty prepared meals.' }
}
const initial: Save = {
  resources: { logs: 0, stone: 0, food: 0, meals: 0 },
  skills: { woodcutting: { level: 1, xp: 0 }, mining: { level: 1, xp: 0 }, foraging: { level: 1, xp: 0 }, hunting: { level: 1, xp: 0 }, cooking: { level: 1, xp: 0 } },
  activity: 'woodcutting', lastTick: Date.now(), built: [], firstName: '', lastName: '', named: false,
  homes: 0, population: 1, happinessBonus: 0,
  tools: { axe: 0, pickaxe: 0, basket: 0, bow: 0 },
  gameSeconds: 0, nextEventAt: EVENT_INTERVAL, pendingEvent: null, eventId: 0, lastEventChoice: ''
}
const xpNeeded = (level: number) => Math.floor(50 * Math.pow(level, 1.35))
const fmt = (n: number) => Math.floor(n).toLocaleString()
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
const projectInfo = [
  { id: 'shelter', name: 'Basic Shelter', desc: 'Your first roof and a place to keep dry.', logs: 100, stone: 25, note: 'Establishes your homestead.' },
  { id: 'home', name: 'Small Home', desc: 'A modest dwelling that can house two more people.', logs: 90, stone: 20, note: 'Adds two beds. Can be built more than once.' },
  { id: 'storage', name: 'Storage Shed', desc: 'A secure place to keep gathered materials.', logs: 75, stone: 15, note: 'Organizes the settlement stores.' },
  { id: 'hearth', name: 'Cooking Hearth', desc: 'A reliable fire for preparing food.', logs: 30, stone: 40, note: 'Unlocks the Cooking activity.' },
  { id: 'workbench', name: 'Workbench', desc: 'A sturdy surface for improving your tools.', logs: 60, stone: 20, note: 'Unlocks the Crafting menu.' }
]
const toolInfo = [
  { id: 'axe' as const, name: 'Axe', skill: 'woodcutting' as Activity, cost: { logs: 35, stone: 8 }, desc: 'Improves woodcutting output by 10% per upgrade.' },
  { id: 'pickaxe' as const, name: 'Pickaxe', skill: 'mining' as Activity, cost: { logs: 25, stone: 20 }, desc: 'Improves mining output by 10% per upgrade.' },
  { id: 'basket' as const, name: 'Gathering Basket', skill: 'foraging' as Activity, cost: { logs: 20, stone: 5 }, desc: 'Improves foraging output by 10% per upgrade.' },
  { id: 'bow' as const, name: 'Hunting Bow', skill: 'hunting' as Activity, cost: { logs: 30, stone: 10 }, desc: 'Improves hunting output by 10% per upgrade.' }
]

function normalize(raw: unknown): Save {
  const data = (raw && typeof raw === 'object' ? raw : {}) as Partial<Save>
  const r = data.resources as Partial<Record<Resource, number>> | undefined
  const sk = data.skills as Partial<Record<Activity, Skill>> | undefined
  const legacyName = (data as Partial<Save> & { name?: string }).name
  const oldName = typeof legacyName === 'string' ? legacyName : ''
  return {
    ...initial,
    ...data,
    resources: { ...initial.resources, ...r },
    skills: { ...initial.skills, ...sk },
    tools: { ...initial.tools, ...(data.tools || {}) },
    firstName: data.firstName || '', lastName: data.lastName || '',
    named: Boolean(data.named),
    homes: Math.max(0, Number(data.homes || 0)),
    population: Math.max(1, Number(data.population || 1)),
    gameSeconds: Math.max(0, Number(data.gameSeconds || 0)),
    nextEventAt: Number(data.nextEventAt || EVENT_INTERVAL),
    pendingEvent: data.pendingEvent || null,
    eventId: Number(data.eventId || 0),
    lastEventChoice: data.lastEventChoice || '',
    // Older saves used a generic placeholder; never guess the player's name.
    ...(oldName && oldName !== 'The Founder' && !data.firstName ? { firstName: oldName, lastName: '', named: false } : {})
  }
}
function load(): Save {
  try { const raw = localStorage.getItem(STORAGE_KEY); return raw ? normalize(JSON.parse(raw)) : initial } catch { return initial }
}
function happiness(save: Save) {
  if (!save.built.includes('shelter')) return 50
  const capacity = 1 + save.homes * 2
  const housing = save.population <= capacity ? 20 : -25
  const foodPerPerson = save.resources.food + save.resources.meals * 2
  const food = foodPerPerson >= save.population * 8 ? 20 : foodPerPerson >= save.population * 3 ? 8 : foodPerPerson > 0 ? -8 : -25
  const community = save.population > 1 ? 5 : 0
  return clamp(50 + housing + food + community + save.happinessBonus, 0, 100)
}
function makeEvent(id: number, save: Save): GameEvent {
  if (save.homes > 0 && save.population < 1 + save.homes * 2 && happiness(save) >= 45) return {
    id, title: 'Travelers at the Edge of the Clearing',
    description: happiness(save) >= 70 ? 'Word has spread that your homestead is thriving. A small family has arrived and asks to settle here.' : 'A small family has reached your homestead. They are interested, but want to know whether the settlement can support them.',
    choices: [
      { label: 'Welcome them', detail: happiness(save) >= 70 ? 'Gain two settlers. Your strong reputation is attracting people.' : 'Gain one settler. They will need food and a roof.', effect: 'welcome' },
      { label: 'Ask them to move on', detail: 'Keep your stores untouched, but turn away potential neighbors.', effect: 'store' }
    ]
  }
  if (save.resources.food + save.resources.meals * 2 < save.population * 5) return {
    id, title: 'A Difficult Season', description: 'The stores are running low. You must decide how to protect the settlement until the next harvest.',
    choices: [
      { label: 'Ration the remaining food', detail: 'Preserve supplies, but morale will suffer.', effect: 'store' },
      { label: 'Hold a communal hunt', detail: 'Spend time and supplies to lift spirits.', effect: 'feast' }
    ]
  }
  return {
    id, title: 'A Passing Merchant', description: 'A traveling merchant has stopped near your homestead. There is an opportunity to trade supplies and strengthen the settlement.',
    choices: [
      { label: 'Trade timber for provisions', detail: 'Spend 20 logs to gain 30 food.', effect: 'trade' },
      { label: 'Host a shared meal', detail: 'Spend 15 food to improve community happiness.', effect: 'feast' }
    ]
  }
}
function applyElapsed(source: Save, now: number): Save {
  const seconds = Math.max(0, Math.min((now - source.lastTick) / 1000, 60 * 60 * 24 * 30))
  if (seconds <= 0) return { ...source, lastTick: now }
  const next = structuredClone(source)
  const key = next.activity
  const data = rates[key]
  const skill = next.skills[key]
  const toolKey = ({ woodcutting: 'axe', mining: 'pickaxe', foraging: 'basket', hunting: 'bow' } as const)[key as 'woodcutting' | 'mining' | 'foraging' | 'hunting']
  const toolBonus = toolKey ? 1 + next.tools[toolKey] * 0.1 : 1
  const multiplier = (1 + (skill.level - 1) * 0.04) * toolBonus
  if (key === 'cooking') {
    const possibleMeals = seconds * data.amount * multiplier
    const mealsMade = Math.min(possibleMeals, next.resources.food / 2)
    next.resources.food -= mealsMade * 2
    next.resources.meals += mealsMade
    skill.xp += mealsMade * 2.5
  } else {
    next.resources[data.resource] += seconds * data.amount * multiplier
    skill.xp += seconds * data.xp
  }
  while (skill.xp >= xpNeeded(skill.level) && skill.level < 99) { skill.xp -= xpNeeded(skill.level); skill.level++ }
  if (skill.level >= 99) skill.xp = Math.min(skill.xp, xpNeeded(99) - 1)
  next.gameSeconds += seconds
  // Settlers consume modest provisions over time. Meals count as two food.
  const consumed = Math.min(next.resources.food + next.resources.meals * 2, seconds * next.population * 0.0015)
  let remaining = consumed
  const fromMeals = Math.min(next.resources.meals, remaining / 2)
  next.resources.meals -= fromMeals
  remaining -= fromMeals * 2
  next.resources.food = Math.max(0, next.resources.food - remaining)
  if (next.gameSeconds >= next.nextEventAt && !next.pendingEvent) {
    next.eventId += 1
    next.pendingEvent = makeEvent(next.eventId, next)
    next.nextEventAt = next.gameSeconds + EVENT_INTERVAL
  }
  next.lastTick = now
  return next
}

export default function App() {
  const [save, setSave] = useState<Save>(() => applyElapsed(load(), Date.now()))
  const [tab, setTab] = useState<'activities' | 'projects' | 'inventory' | 'character' | 'settlement' | 'crafting'>('activities')
  const [now, setNow] = useState(Date.now())
  const [firstName, setFirstName] = useState(save.firstName)
  const [lastName, setLastName] = useState(save.lastName)
  useEffect(() => { const id = window.setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id) }, [])
  useEffect(() => { setSave(s => applyElapsed(s, now)) }, [now])
  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(save)) }, [save])
  const active = rates[save.activity]
  const activeSkill = save.skills[save.activity]
  const capacity = 1 + save.homes * 2
  const happy = happiness(save)
  const hasShelter = save.built.includes('shelter')
  const hasHearth = save.built.includes('hearth')
  const hasWorkbench = save.built.includes('workbench')
  const displayName = [save.firstName, save.lastName].filter(Boolean).join(' ') || 'Your Founder'
  const totalLevels = useMemo(() => Object.values(save.skills).reduce((n, s) => n + s.level, 0), [save.skills])
  const setActivity = (activity: Activity) => setSave(s => { const progressed = applyElapsed(s, Date.now()); return { ...progressed, activity, lastTick: Date.now() } })
  const build = (id: string) => {
    const p = projectInfo.find(x => x.id === id)
    if (!p || (id !== 'home' && save.built.includes(id)) || (id === 'home' && !hasShelter) || save.resources.logs < p.logs || save.resources.stone < p.stone) return
    setSave(s => ({ ...s, resources: { ...s.resources, logs: s.resources.logs - p.logs, stone: s.resources.stone - p.stone }, built: id === 'home' ? s.built : [...s.built, id], homes: id === 'home' ? s.homes + 1 : s.homes }))
  }
  const upgradeTool = (id: keyof ToolLevels) => {
    const item = toolInfo.find(x => x.id === id)
    if (!item || save.tools[id] >= 5 || save.skills[item.skill].level < (save.tools[id] + 1) * 3 || save.resources.logs < item.cost.logs || save.resources.stone < item.cost.stone) return
    setSave(s => ({ ...s, resources: { ...s.resources, logs: s.resources.logs - item.cost.logs, stone: s.resources.stone - item.cost.stone }, tools: { ...s.tools, [id]: s.tools[id] + 1 } }))
  }
  const chooseEvent = (effect: GameEvent['choices'][number]['effect'], label: string) => setSave(s => {
    const next = { ...s, pendingEvent: null, lastEventChoice: label }
    if (effect === 'welcome') next.population = Math.min(1 + next.homes * 2, next.population + (happiness(s) >= 70 ? 2 : 1))
    if (effect === 'trade' && next.resources.logs >= 20) { next.resources.logs -= 20; next.resources.food += 30 }
    if (effect === 'feast' && next.resources.food >= 15) { next.resources.food -= 15; next.happinessBonus = clamp(next.happinessBonus + 8, -30, 30) }
    if (effect === 'store') next.happinessBonus = clamp(next.happinessBonus - 5, -30, 30)
    return next
  })
  const submitName = (e: FormEvent) => { e.preventDefault(); if (!firstName.trim() || !lastName.trim()) return; setSave(s => ({ ...s, firstName: firstName.trim(), lastName: lastName.trim(), named: true })) }
  if (!save.named) return <div className="app-shell setup-shell"><div className="setup-card"><div className="brand-mark"><Crown size={22}/></div><div className="eyebrow">A DYNASTY BEGINS</div><h1>Name your founder.</h1><p>Your family name will pass from one generation to the next. You can begin with nothing, but your name will carry forward.</p><form onSubmit={submitName}><label>First name<input value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="First name" maxLength={24} required /></label><label>Family name<input value={lastName} onChange={e => setLastName(e.target.value)} placeholder="Family name" maxLength={24} required /></label><button className="build-button" type="submit">Begin your story <ChevronRight size={16}/></button></form></div></div>
  return <div className="app-shell">
    <header className="topbar"><div className="brand"><div className="brand-mark"><Crown size={19}/></div><div><div className="brand-title">MEDIEVAL DYNASTY</div><div className="brand-sub">A life begins in the wilderness</div></div></div><div className="era">FRONTIER <span>·</span> YEAR {Math.floor(save.gameSeconds / YEAR_SECONDS) + 1}</div></header>
    <main>
      <section className="intro"><div className="eyebrow">YOUR STORY STARTS HERE</div><h1>A land of your own.</h1><p>No kingdom. No village. Just you, the wilderness, and what you make of it.</p><div className="founder-line"><span className="avatar"><UserRound size={20}/></span><div><b>{displayName}</b><small>First of the dynasty · Generation 1</small></div><span className="alone">{save.population === 1 ? 'ALONE' : `${save.population} SETTLERS`}</span></div></section>
      <section className="resource-strip"><ResourceTile icon={<TreePine/>} label="Logs" value={save.resources.logs}/><ResourceTile icon={<Mountain/>} label="Stone" value={save.resources.stone}/><ResourceTile icon={<Utensils/>} label="Food" value={save.resources.food}/><ResourceTile icon={<Flame/>} label="Meals" value={save.resources.meals}/></section>
      <nav className="tabs"> <Tab active={tab==='activities'} onClick={()=>setTab('activities')} icon={<Axe size={16}/>} label="Work"/><Tab active={tab==='projects'} onClick={()=>setTab('projects')} icon={<Hammer size={16}/>} label="Build"/><Tab active={tab==='inventory'} onClick={()=>setTab('inventory')} icon={<Package size={16}/>} label="Stores"/><Tab active={tab==='character'} onClick={()=>setTab('character')} icon={<UserRound size={16}/>} label="Founder"/>{hasShelter && <Tab active={tab==='settlement'} onClick={()=>setTab('settlement')} icon={<Users size={16}/>} label="Village"/>}{hasWorkbench && <Tab active={tab==='crafting'} onClick={()=>setTab('crafting')} icon={<Backpack size={16}/>} label="Craft"/>}</nav>
      {tab==='activities' && <section className="panel"><div className="section-heading"><div><div className="eyebrow">PERSONAL WORK</div><h2>Choose an activity</h2></div><span className="live"><i/> WORKING</span></div><div className="active-card"><div className="active-icon">{activityIcon(save.activity,25)}</div><div className="active-copy"><small>CURRENTLY WORKING</small><h3>{active.label}</h3><p>{save.activity === 'cooking' ? `Uses 2 food per meal · ${activeSkill.level} skill` : `+${active.amount.toFixed(2)} ${active.resource} / sec · ${activeSkill.level} skill`}</p></div><div className="working-ring"><i/></div></div><div className="activity-list">{(Object.keys(rates) as Activity[]).filter(k => k !== 'cooking' || hasHearth).map(key=><button className={`activity-row ${save.activity===key?'selected':''}`} key={key} onClick={()=>setActivity(key)}><div className="activity-icon">{activityIcon(key,20)}</div><div className="activity-text"><b>{rates[key].label}</b><small>{rates[key].detail}</small></div><div className="activity-rate"><b>{key==='cooking'?'2 food':'+'+rates[key].amount.toFixed(2)}</b><small>{key==='cooking'?'per meal':rates[key].resource+'/s'}</small></div><ChevronRight size={17}/></button>)}</div><div className="offline-note"><Clock3 size={16}/><span>Your work continues while you're away. Production and settlement needs are calculated when you return.</span></div></section>}
      {tab==='projects' && <section className="panel"><div className="section-heading"><div><div className="eyebrow">MAKE THIS PLACE HOME</div><h2>Construction</h2></div><span className="count">{save.built.filter(x=>x!=='home').length + save.homes}/{projectInfo.length - 1 + save.homes} BUILT</span></div><p className="panel-lead">Build the essentials first. New projects become available as your homestead develops.</p><div className="project-list">{projectInfo.filter(p => p.id==='shelter' ? !hasShelter : p.id==='home' ? hasShelter : hasShelter && !save.built.includes(p.id)).map(p=>{const can=save.resources.logs>=p.logs&&save.resources.stone>=p.stone;return <article className="project" key={p.id}><div className="project-top"><div className="project-icon"><House/></div><div className="project-title"><h3>{p.name}</h3><p>{p.desc}</p></div><span className="project-status">{p.id==='home'?'HOUSING':'PROJECT'}</span></div><p className="project-note">{p.note}</p><div className="costs"><Cost name="Logs" have={save.resources.logs} need={p.logs}/><Cost name="Stone" have={save.resources.stone} need={p.stone}/></div><button className="build-button" disabled={!can} onClick={()=>build(p.id)}>{can?<>Build project <ChevronRight size={16}/></>:<><Lock size={14}/> Gather materials first</>}</button></article>})}{!hasShelter && <p className="locked-note"><Lock size={15}/> Complete your Basic Shelter to unlock the next construction options.</p>}</div></section>}
      {tab==='inventory' && <section className="panel"><div className="eyebrow">WHAT YOUR HOMESTEAD HOLDS</div><h2>Stores</h2><p className="panel-lead">Raw food keeps the settlement fed. Prepared meals provide twice the food value.</p><div className="inventory-grid"><InventoryItem icon={<TreePine/>} name="Logs" amount={save.resources.logs} desc="Timber for homes and tools"/><InventoryItem icon={<Mountain/>} name="Stone" amount={save.resources.stone} desc="Building material"/><InventoryItem icon={<Sprout/>} name="Food" amount={save.resources.food} desc="Raw provisions"/><InventoryItem icon={<Utensils/>} name="Meals" amount={save.resources.meals} desc="Prepared food; worth two provisions"/></div></section>}
      {tab==='character' && <section className="panel"><div className="eyebrow">THE FIRST GENERATION</div><h2>Your founder</h2><div className="character-card"><div className="portrait"><UserRound size={38}/></div><div><h3>{displayName}</h3><p>Founder · Generation 1</p><span className="tag">WILDERNESS PIONEER</span></div></div><div className="stat-line"><span>Combined skill levels</span><b>{totalLevels}</b></div><div className="skill-list">{(Object.keys(rates) as Activity[]).map(k=><SkillRow key={k} name={rates[k].label} level={save.skills[k].level} xp={save.skills[k].xp}/>)}</div><div className="legacy-note"><Crown size={18}/><div><b>Your family name carries forward.</b><p>Your descendants will inherit the knowledge and legacy your family builds. Future generations will develop their own skills and continue the dynasty.</p></div></div></section>}
      {tab==='settlement' && <section className="panel"><div className="eyebrow">YOUR GROWING HOMESTEAD</div><h2>Settlement</h2><div className="settlement-stats"><Stat icon={<Users/>} label="Population" value={String(save.population)}/><Stat icon={<BedDouble/>} label="Housing" value={`${save.population} / ${capacity}`}/><Stat icon={<Heart/>} label="Happiness" value={`${happy}%`}/></div><div className="happiness-track"><i style={{width:`${happy}%`}}/></div><p className="panel-lead">Food, available beds, and a sense of community shape happiness. Happy settlements are more likely to attract newcomers when housing is available.</p><div className="settlement-detail"><b>Housing</b><p>Basic Shelter is your founder's home. Each Small Home adds two beds. Build more homes before inviting a larger community.</p><b>Food supply</b><p>Settlers gradually consume provisions. Cooking turns two raw food into one meal, which is worth twice as much when feeding the community.</p><b>Seasonal decisions</b><p>Twice each in-game year, events bring choices that can affect your stores, morale, and population.</p></div></section>}
      {tab==='crafting' && <section className="panel"><div className="eyebrow">WORKBENCH</div><h2>Tool crafting</h2><p className="panel-lead">Improve your tools to gather resources more efficiently. Each upgrade adds 10% output and requires a higher skill level.</p><div className="project-list">{toolInfo.map(t=>{const level=save.tools[t.id],required=(level+1)*3,can=level<5&&save.skills[t.skill].level>=required&&save.resources.logs>=t.cost.logs&&save.resources.stone>=t.cost.stone;return <article className="project" key={t.id}><div className="project-top"><div className="project-icon"><Hammer/></div><div className="project-title"><h3>{t.name} · Level {level}/5</h3><p>{t.desc}</p></div><span className="project-status">{level*10}% BONUS</span></div><div className="costs"><Cost name="Logs" have={save.resources.logs} need={t.cost.logs}/><Cost name="Stone" have={save.resources.stone} need={t.cost.stone}/></div><p className="project-note">Requires {rates[t.skill].label} level {required}.</p><button className="build-button" disabled={!can} onClick={()=>upgradeTool(t.id)}>{level>=5?'Maximum level reached':can?'Craft upgrade':'Meet skill and material requirements'}</button></article>})}</div></section>}
      {save.pendingEvent && <div className="event-overlay"><div className="event-card"><div className="event-icon"><Sparkles size={22}/></div><div className="eyebrow">A SEASONAL DECISION</div><h2>{save.pendingEvent.title}</h2><p>{save.pendingEvent.description}</p><div className="event-choices">{save.pendingEvent.choices.map(c=><button key={c.label} onClick={()=>chooseEvent(c.effect,c.label)}><b>{c.label}</b><small>{c.detail}</small></button>)}</div></div></div>}
    </main><footer><span>MEDIEVAL DYNASTY</span><span>Every great realm begins somewhere.</span></footer>
  </div>
}
function ResourceTile({icon,label,value}:{icon:ReactNode;label:string;value:number}) { return <div className="resource"><div className="resource-icon">{icon}</div><div><small>{label}</small><b>{fmt(value)}</b></div></div> }
function Tab({active,onClick,icon,label}:{active:boolean;onClick:()=>void;icon:ReactNode;label:string}) { return <button onClick={onClick} className={`tab ${active?'active':''}`}>{icon}<span>{label}</span></button> }
function Cost({name,have,need}:{name:string;have:number;need:number}) { return <div className={`cost ${have>=need?'enough':''}`}><span>{name}</span><b>{fmt(Math.min(have,need))} / {need}</b></div> }
function InventoryItem({icon,name,amount,desc}:{icon:ReactNode;name:string;amount:number;desc:string}) { return <div className="inventory-item"><div className="inventory-icon">{icon}</div><div><small>{name}</small><b>{fmt(amount)}</b><p>{desc}</p></div></div> }
function SkillRow({name,level,xp}:{name:string;level:number;xp:number}) { const pct=Math.min(100,xp/xpNeeded(level)*100); return <div className="skill-row"><div className="skill-head"><b>{name}</b><span>Level {level}</span></div><div className="xp-track"><i style={{width:`${pct}%`}}/></div><small>{fmt(xp)} / {fmt(xpNeeded(level))} XP</small></div> }
function Stat({icon,label,value}:{icon:ReactNode;label:string;value:string}) { return <div className="settlement-stat"><div>{icon}</div><small>{label}</small><b>{value}</b></div> }
function activityIcon(key:Activity,size:number) { const props={size,strokeWidth:1.8}; if(key==='woodcutting')return <Axe {...props}/>; if(key==='mining')return <Pickaxe {...props}/>; if(key==='foraging')return <Sprout {...props}/>; if(key==='cooking')return <Utensils {...props}/>; return <Rabbit {...props}/> }

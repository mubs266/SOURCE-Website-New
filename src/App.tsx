import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  ArrowUpRight, Menu, X, ShieldCheck, ChevronLeft, ChevronRight,
  BookOpen, FlaskConical, Leaf, GraduationCap, Users, Award, Mail, MapPin,
  Facebook, Instagram, CalendarDays, Image as ImageIcon, Plus, Pencil, Trash2,
  LogOut, Upload, ExternalLink, CheckCircle2, Clock3, Sparkles
} from 'lucide-react'
import { supabase, configured } from './supabase'
import * as XLSX from 'xlsx'

type Row = {
  id: string; title?: string; title_bn?: string; description?: string; description_bn?: string
  category?: string; date?: string; image_url?: string; url?: string; author?: string
  published?: boolean; created_at?: string; academic_session?: string; designation?: string
  profile_type?: string; research_interests?: string; sort_order?: number; name?: string
  email?: string; full_name?: string; interests?: string; message?: string; status?: string; location?: string; event_id?: string; registration_url?: string; meeting_url?: string; website_url?: string; batch?: string; season?: string; phone?: string; facebook_url?: string; linkedin_url?: string; user_id?: string; profile_picture?: string; slug?: string; body?: string; updated_at?: string; number?: string; label?: string; symbol?: string; vision?: string; mission?: string; objectives?: string; contact_email?: string; location_text?: string; footer_text?: string; privacy_text?: string; instagram_url?: string
}
type TableName = 'research'|'publications'|'events'|'team'|'gallery'|'eccentric'|'pillars'|'membership_applications'|'member_approvals'|'page_content'
const managed: TableName[] = ['research','publications','events','team','gallery','eccentric','pillars','membership_applications','member_approvals','page_content']
const demo: Record<string, Row[]> = {
  research: [
    {id:'r1',title:'Green Concrete & Recycled Aggregates',description:'Low-carbon cementitious systems, recycled materials and circular construction approaches.',category:'Sustainable materials',published:true},
    {id:'r2',title:'Smart Infrastructure',description:'Engineering resilient and healthy infrastructure using data-driven methods and emerging technologies.',category:'Digital engineering',published:true},
    {id:'r3',title:'Water & Environmental Research',description:'Sustainable urban drainage, flood mitigation, wastewater treatment and environmental monitoring.',category:'Environment',published:true},
    {id:'r4',title:'Geotechnical Innovation',description:'Soil-improved stabilization, foundation innovation, systems and ground improvement for civil works.',category:'Geotechnical',published:true}
  ],
  events: [
    {id:'e1',title:'Green Concrete & Low-Carbon Materials',description:'Explore sustainable construction materials and emerging low-carbon concrete solutions.',category:'Seminar',date:'2026-12-30',published:true},
    {id:'e2',title:'AutoCAD, ETABS & BIM Bootcamp',description:'Hands-on workshop covering practical drafting, structural analysis and BIM workflows.',category:'Workshop',date:'2027-01-10',published:true},
    {id:'e3',title:'Sustainable Structural Design Contest',description:'A student challenge focused on resilient, efficient and sustainable structural concepts.',category:'Competition',date:'2027-01-20',published:true}
  ],
  publications: [], team: [], gallery: [], eccentric: [], pillars: [], membership_applications: []
}
const text = {
 en: {
  home:'Home',about:'About',research:'Research',pillars:'Pillars',events:'Events',committee:'Committee',gallery:'Gallery',join:'Join Us',admin:'Admin',
  tag:'SUSTAINABLE OUTCOMES IN RESEARCH OF CIVIL ENGINEERING',hero:'Research today. Build a sustainable tomorrow.',
  intro:'A student-led research community at Mymensingh Engineering College, bringing ideas, people and practical solutions together.',
  explore:'Explore our work',joinNow:'Become a member',impact:'IMPACT',edge:'EDGE',inside:'IN SIDE',field:'FIELD',
  highlight:'Recent highlights',highlightSub:'A glimpse into the ideas, people and activities shaping our community.',
  innovation:'Innovation Highlights',innovationSub:'Key domains where SOURCE members actively explore, experiment and publish sustainable civil engineering solutions.',
  core:'Our Four Core Pillars',coreSub:'A foundation for the SOURCE mission—driving student growth, research excellence and meaningful impact.',
  eventsTitle:'Seminars, Workshops & Contests',all:'All',seminar:'Seminars',workshop:'Workshops',competition:'Competitions',
  request:'Join SOURCE or Request a Seminar',requestSub:'Become part of a research-focused community or suggest a session to engage with our student researchers.',
  name:'Your name',email:'Email address',session:'Academic session',purpose:'Purpose',message:'Message / topic suggestion',submit:'Submit request',
  aboutTitle:'About SOURCE',aboutText:'SOURCE — Sustainable Outcomes in Research of Civil Engineering — is a student-led research community of the Department of Civil Engineering, Mymensingh Engineering College, Bangladesh.',
  researchTitle:'Research Areas',publications:'Publications',committeeTitle:'Our People',executive:'Executive Committee',advisors:'Faculty Advisors',members:'General Members',
  galleryTitle:'Gallery',contact:'Contact & Location',nothing:'Content will appear here when published by the SOURCE team.',
  login:'Member / Admin Login',emailLabel:'Email',password:'Password',signIn:'Sign in',dashboard:'Admin Dashboard',logout:'Sign out',add:'Add new item',save:'Save changes',cancel:'Cancel',
  title:'Title',desc:'Description',category:'Category / Type',date:'Date',image:'Image URL (or upload below)',link:'External link / DOI',published:'Published on website',
  applications:'Membership requests',pending:'Pending',reviewing:'Reviewing',accepted:'Accepted',rejected:'Rejected',noItems:'No items yet.',upload:'Upload image',
  config:'Connect Supabase to enable live content, admin access and form submissions. Preview content is shown meanwhile.',
  loginHint:'SOURCE members can create an account and manage their own profile. Admin access remains restricted to authorized accounts.',
  footer:'Sustainable Outcomes in Research of Civil Engineering',privacy:'Student-led. Research-driven. Future-focused.'
 },
}
const pillars = [
 ['01','RESEARCH','Research excellence','Developing research and analytical skills through real-world questions, literature and experimentation.','⌕'],
 ['02','GOVT. JOB PREPARATION','Career readiness','Supporting technical and competitive exam preparation with structured peer learning.','▤'],
 ['03','SKILLS & DEVELOPMENT','Personal growth','Building communication, leadership, software and professional skills for future engineers.','✳'],
 ['04','STEWARDship','Community impact','Promoting ethical practice, environmental awareness and service to society.','◎']
]
const focus = [
 ['♧','GREEN CONCRETE & RECYCLED AGGREGATES','Low-carbon cementitious systems, recycled materials and circular construction.'],
 ['⌘','SMART INFRASTRUCTURE','Engineering resilient and healthy infrastructure using data-driven methods.'],
 ['◉','WATER & ENVIRONMENTAL RESEARCH','Sustainable urban drainage, flood mitigation, wastewater treatment and monitoring.'],
 ['⌬','GEOTECHNICAL INNOVATION','Soil improvement, foundation systems and ground engineering innovation.']
]
const titleOf = (r:Row) => r.title || ''
const descOf = (r:Row) => r.description || ''

export default function App() {
 const [page,setPage] = useState('home')
 const [mobile,setMobile] = useState(false)
 const [rows,setRows] = useState<Record<string,Row[]>>(demo)
 const [slide,setSlide] = useState(0)
 const [eventFilter,setEventFilter] = useState('All')
 const [session,setSession] = useState<any>(null)
 const [authValidated,setAuthValidated] = useState(false)
 const [role,setRole] = useState('')
 const [tab,setTab] = useState<TableName>('research')
 const [editing,setEditing] = useState<Row|null>(null)
 const [form,setForm] = useState<Partial<Row>>({})
 const [notice,setNotice] = useState('')
 const [busy,setBusy] = useState(false)
 const [uploaded,setUploaded] = useState<File|null>(null)
 const [eventImages,setEventImages] = useState<File[]>([])
 const [memberProfile,setMemberProfile] = useState<Row>({id:''})
 const [memberReady,setMemberReady] = useState(false)
 const [memberPhoto,setMemberPhoto] = useState<File|null>(null)
 const [pageSlug,setPageSlug] = useState('home')
 const [pageEditor,setPageEditor] = useState({title:'',description:'',body:'',vision:'',mission:'',objectives:'',contact_email:'',facebook_url:'',location_text:'',footer_text:'',privacy_text:'',instagram_url:''})
 const [memberStatus,setMemberStatus] = useState('pending')
 const t = text.en
 const nav = [['home',t.home],['about',t.about],['research',t.research],['pillars',t.pillars],['events',t.events],['eccentric','Eccentric'],['publications',t.publications],['committee',t.committee],['gallery',t.gallery],['join',t.join]] as const
 const gallery = rows.gallery || []
 const slides = gallery.slice(0,4)
 const currentSlides = slides.length ? slides : [
  {id:'g1',title:'Research & Innovation',description:'Ideas into impact',image_url:'https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=1500&q=85'},
  {id:'g2',title:'Learning Together',description:'Skills and collaboration',image_url:'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1500&q=85'},
  {id:'g3',title:'Civil Engineering in Action',description:'Building sustainable futures',image_url:'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1500&q=85'},
  {id:'g4',title:'Community & Events',description:'Connecting people and ideas',image_url:'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1500&q=85'}
 ]
 const applications = rows.membership_applications || []
 const memberApprovals = rows.member_approvals || []
 const pageRows = rows.page_content || []
 const pillarItems = (rows.pillars?.length ? rows.pillars.map(r=>[r.number||r.id,r.label||'PILLAR',r.title||'',r.description||'',r.symbol||'◎']) : pillars)
 const pageCopy = (slug:string, field:'title'|'description'|'body'|'vision'|'mission'|'objectives'|'contact_email'|'facebook_url'|'location_text'|'footer_text'|'privacy_text'|'instagram_url', fallback:string) => (pageRows.find(r=>r.slug===slug)?.[field] as string) || fallback
 const isAdmin = ['super_admin','president','general_secretary','editor'].includes(role)
 const filteredEvents = useMemo(()=> (rows.events||[]).filter(e=>eventFilter==='All'||e.category?.toLowerCase()===eventFilter.toLowerCase()),[rows.events,eventFilter])

 function go(p:string) { setPage(p); setMobile(false); setNotice(''); window.scrollTo({top:0,behavior:'smooth'}); if(p==='admin' && session) loadAdmin() }
 async function loadPublic() {
  if(!supabase) return
  const keys:TableName[]=['research','publications','events','team','gallery','eccentric','pillars','page_content']
  const results = await Promise.all(keys.map(async k=>{
   const base=supabase!.from(k).select('*').eq('published',true)
   const {data,error}=k==='page_content'?await base.order('updated_at',{ascending:false}):await base.order('sort_order',{ascending:true}).order('created_at',{ascending:false})
   return [k,error?[]:(data||[])] as const
  }))
  setRows(old=>({...old,...Object.fromEntries(results)}))
 }
 async function loadAdmin() {
  if(!supabase) return
  const results=await Promise.all(managed.map(async k=>{
   const query = k==='member_approvals' ? supabase!.from('profiles').select('id,email,full_name,role,status,created_at').eq('status','pending').order('created_at',{ascending:false}) : k==='page_content' ? supabase!.from(k).select('*').order('updated_at',{ascending:false}) : supabase!.from(k).select('*').order('created_at',{ascending:false})
   const {data,error}=await query
   return [k,data||[],error] as const
  }))
  setRows(old=>({...old,...Object.fromEntries(results.map(([key,data])=>[key,data]))}))
  const failed=results.filter(([, ,error])=>error)
  if(failed.length)setNotice(`Admin data could not be loaded: ${failed.map(([key,,error])=>`${key}: ${error?.message}`).join(' | ')}`)
  const pages=(results.find(([key])=>key==='page_content')?.[1]||[]) as Row[]
  const selected=pages.find(r=>r.slug===pageSlug)
  if(selected)setPageEditor({title:selected.title||'',description:selected.description||'',body:selected.body||'',vision:selected.vision||'',mission:selected.mission||'',objectives:selected.objectives||'',contact_email:selected.contact_email||'',facebook_url:selected.facebook_url||'',location_text:selected.location_text||'',footer_text:selected.footer_text||'',privacy_text:selected.privacy_text||'',instagram_url:selected.instagram_url||''})
 }
 useEffect(()=>{
  if(!supabase){setAuthValidated(true);return}
  let alive=true
  supabase.auth.getSession().then(({data})=>{if(alive){setSession(data.session);if(!data.session)setAuthValidated(true)}})
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>{
   setSession(s);setAuthValidated(!s)
   if(!s){setRole('');setMemberReady(false)}
  })
  loadPublic()
  return ()=>{alive=false;subscription.unsubscribe()}
 },[])
 useEffect(()=>{
  if(!supabase||!session?.user){setRole('');setMemberReady(false);setAuthValidated(true);return}
  let alive=true
  setAuthValidated(false);setMemberReady(false)
  ;(async()=>{
   const {data:profile,error}=await supabase.from('profiles').select('role,status').eq('id',session.user.id).maybeSingle()
   if(!alive)return
   const nextRole=profile?.role||'member'
   const admin=['super_admin','president','general_secretary','editor'].includes(nextRole)
   if(error||!profile||(!admin&&profile.status!=='approved')){
    setRole('');setMemberStatus(profile?.status||'pending');setMemberReady(false);setAuthValidated(true)
    setNotice(error?'Could not verify account approval. Please sign in again.':'Your account is pending Admin approval. You can sign in after it is approved.')
    await supabase.auth.signOut()
    return
   }
   setRole(nextRole);setMemberStatus(profile.status||'approved')
   const {data:member}=await supabase.from('member_profiles').select('*').eq('user_id',session.user.id).maybeSingle()
   if(!alive)return
   if(member)setMemberProfile(member);else setMemberProfile({id:'',user_id:session.user.id,email:session.user.email||''})
   setMemberReady(true);setAuthValidated(true)
  })().catch(async()=>{if(alive){setAuthValidated(true);setNotice('Unable to verify your account. Please sign in again.');await supabase.auth.signOut()}})
  return ()=>{alive=false}
 },[session?.user?.id])
 useEffect(()=>{const id=window.setInterval(()=>setSlide(s=>(s+1)%currentSlides.length),5000);return ()=>window.clearInterval(id)},[currentSlides.length])
 useEffect(()=>{if(page==='admin'&&session&&isAdmin)loadAdmin()},[page,session,role])
 function changeSlide(n:number){setSlide((slide+n+currentSlides.length)%currentSlides.length)}
 async function login(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  if(!supabase){setNotice(t.config);return}
  const fd=new FormData(e.currentTarget)
  setBusy(true);setNotice('')
  try {
   const {data,error}=await supabase.auth.signInWithPassword({email:String(fd.get('email')).trim(),password:String(fd.get('password'))})
   if(error){setNotice(error.message);return}
   if(data.session){const {data:profile}=await supabase.from('profiles').select('role,status').eq('id',data.session.user.id).single();const nextRole=profile?.role||'member';if(profile?.status!=='approved'&&!['super_admin','president','general_secretary','editor'].includes(nextRole)){await supabase.auth.signOut();setNotice('Your account is pending Admin approval. You can sign in after it is approved.');return}setRole(nextRole);setMemberStatus(profile?.status||'approved');setSession(data.session);setAuthValidated(true);go(['super_admin','president','general_secretary','editor'].includes(nextRole)?'admin':'member')}
   else setNotice('Sign-in did not return an active session. Please try again.')
  } catch(err) {
   setNotice(err instanceof Error?err.message:'Unable to connect to the authentication service. Please try again.')
  } finally {setBusy(false)}
 }

 async function signup(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!supabase){setNotice(t.config);return}
  const fd=new FormData(e.currentTarget);setBusy(true);setNotice('')
  const email=String(fd.get('email')||'').trim();const password=String(fd.get('password')||'')
  try {
   const {data,error}=await supabase.auth.signUp({email,password,options:{data:{full_name:String(fd.get('name')||'').trim()}}})
   if(error){setNotice(error.message);return}
   if(data.session){await supabase.auth.signOut();setNotice('Registration received. Your account is Pending and will be available after Admin approval. No approval email will be sent.')}
   else setNotice('Registration received. Your account will remain Pending until Admin approval. For a no-email workflow, Confirm email must be OFF in Supabase Auth settings.')
  } catch(err) { setNotice(err instanceof Error?err.message:'Registration failed. Please check your connection and try again.') }
  finally { setBusy(false) }
 }
 async function saveMember(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!supabase||!session?.user)return
  if(memberStatus!=='approved'&&!isAdmin){setNotice('Your account is awaiting Admin approval.');return}
  if(memberPhoto && (!memberPhoto.type.startsWith('image/') || memberPhoto.size>5*1024*1024)){setNotice('Choose an image under 5 MB.');return}
  setBusy(true);let picture=memberProfile.profile_picture||'';if(memberPhoto){const ext=memberPhoto.name.split('.').pop()||'jpg';const path=`member-profiles/${session.user.id}/${Date.now()}.${ext}`;const {error:photoError}=await supabase.storage.from('source-images').upload(path,memberPhoto,{upsert:true});if(photoError){setBusy(false);setNotice(photoError.message);return}picture=supabase.storage.from('source-images').getPublicUrl(path).data.publicUrl}
  const payload={user_id:session.user.id,full_name:memberProfile.full_name||'',batch:memberProfile.batch||'',season:memberProfile.season||'',email:session.user.email||memberProfile.email||'',phone:memberProfile.phone||'',facebook_url:memberProfile.facebook_url||'',linkedin_url:memberProfile.linkedin_url||'',profile_picture:picture}
  const {error}=await supabase.from('member_profiles').upsert(payload,{onConflict:'user_id'});setBusy(false);setMemberPhoto(null);setMemberProfile({...memberProfile,profile_picture:picture});setNotice(error?.message||'Your member profile has been saved.')
 }
 async function approveMember(id:string,status:'approved'|'rejected'){
  if(!supabase||!isAdmin)return
  setBusy(true);const {error}=await supabase.rpc('approve_source_member',{p_user_id:id,p_status:status});setBusy(false)
  if(error){setNotice(error.message);return}setNotice(status==='approved'?'Member approved.':'Member rejected.');loadAdmin()
 }
 function openPageEditor(slug:string){
  setPageSlug(slug);const row=pageRows.find(r=>r.slug===slug);setPageEditor({title:row?.title||'',description:row?.description||'',body:row?.body||'',vision:row?.vision||'',mission:row?.mission||'',objectives:row?.objectives||'',contact_email:row?.contact_email||'',facebook_url:row?.facebook_url||'',location_text:row?.location_text||'',footer_text:row?.footer_text||'',privacy_text:row?.privacy_text||'',instagram_url:row?.instagram_url||''})
 }
 async function savePageContent(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!supabase||!isAdmin)return;setBusy(true)
  const payload={slug:pageSlug,...pageEditor,published:true,updated_at:new Date().toISOString()}
  const {error}=await supabase.from('page_content').upsert(payload,{onConflict:'slug'});setBusy(false)
  if(error){setNotice(error.message);return}setNotice('Page content saved.');loadAdmin();loadPublic()
 }
 async function exportMembers(){
  if(!supabase||!isAdmin)return
  const {data,error}=await supabase.from('member_profiles').select('full_name,batch,season,email,phone,facebook_url,linkedin_url,profile_picture,created_at').order('full_name')
  if(error){setNotice(error.message);return}
  const sheet=XLSX.utils.json_to_sheet((data||[]).map(m=>({'Name':m.full_name,'Batch':m.batch,'Season':m.season,'Email':m.email,'Phone':m.phone,'Facebook':m.facebook_url,'LinkedIn':m.linkedin_url,'Profile Picture URL':m.profile_picture,'Registered':m.created_at})))
  const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,sheet,'SOURCE Members');XLSX.writeFile(book,`SOURCE-Members-${new Date().toISOString().slice(0,10)}.xlsx`)
 }
 async function submitJoin(e:FormEvent<HTMLFormElement>){
  e.preventDefault(); if(!supabase){setNotice(t.config);return}
  const fd=new FormData(e.currentTarget);setBusy(true)
  const {error}=await supabase.from('membership_applications').insert({name:fd.get('name'),email:fd.get('email'),academic_session:fd.get('session'),interests:fd.get('interest'),message:fd.get('message'),status:'pending'})
  setBusy(false);setNotice(error?.message||'Your request has been submitted.');if(!error)e.currentTarget.reset()
 }
 async function saveItem(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!supabase||!isAdmin)return
  setBusy(true);setNotice('')
  try {
   if(eventImages.some(file=>!file.type.startsWith('image/')||file.size>5*1024*1024))throw new Error('Each event image must be a valid image under 5 MB.')
   let imageUrl=form.image_url||''
   if(uploaded){
    if(!uploaded.type.startsWith('image/')||uploaded.size>5*1024*1024)throw new Error('Choose an image under 5 MB.')
    const ext=uploaded.name.split('.').pop()||'jpg'
    const path=`${tab}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
    const {error:upErr}=await supabase.storage.from('source-images').upload(path,uploaded,{upsert:false})
    if(upErr)throw upErr
    imageUrl=supabase.storage.from('source-images').getPublicUrl(path).data.publicUrl
   }
   const payload:any={...form,image_url:imageUrl,published:Boolean(form.published)}
   if(tab==='pillars'){payload.sort_order=Number(form.number)||0;payload.number=form.number||'';payload.label=form.label||'';payload.symbol=form.symbol||'◎'}
   if(tab==='events'){payload.registration_url=form.registration_url||null;payload.meeting_url=form.meeting_url||null;payload.website_url=form.website_url||null}
   delete payload.id;delete payload.created_at
   const {data:saved,error}=editing
    ?await supabase.from(tab).update(payload).eq('id',editing.id).select('id').single()
    :await supabase.from(tab).insert(payload).select('id').single()
   if(error)throw error
   if(tab==='events'&&eventImages.length){
    const eventId=editing?.id||saved?.id
    if(!eventId)throw new Error('The event was saved, but its ID could not be confirmed for photo uploads.')
    for(const file of eventImages){
     const ext=file.name.split('.').pop()||'jpg'
     const path=`events/${eventId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
     const {error:upErr}=await supabase.storage.from('source-images').upload(path,file)
     if(upErr)throw new Error(`The event was saved, but an event photo could not be uploaded: ${upErr.message}`)
     const url=supabase.storage.from('source-images').getPublicUrl(path).data.publicUrl
     const {error:galleryErr}=await supabase.from('gallery').insert({title:form.title,description:form.description||'',category:form.category||'Event',event_id:eventId,image_url:url,published:Boolean(form.published)})
     if(galleryErr)throw new Error(`The event was saved, but its gallery record could not be created: ${galleryErr.message}`)
    }
   }
   setNotice('Saved successfully.')
   setEditing(null);setForm({});setUploaded(null);setEventImages([])
   await loadAdmin();await loadPublic()
  } catch(err) {
   setNotice(err instanceof Error?err.message:(typeof err==='object'&&err!==null&&'message' in err?String((err as any).message):'Unable to save this item. Please try again.'))
  } finally {setBusy(false)}
 }
 async function deleteItem(id:string){
  if(!supabase||!isAdmin||!window.confirm('Permanently delete this item?'))return
  const {error}=await supabase.from(tab).delete().eq('id',id);setNotice(error?.message||'Deleted.');await loadAdmin();await loadPublic()
 }
 async function updateStatus(id:string,status:string){
  if(!supabase||!isAdmin)return
  const {error}=await supabase.from('membership_applications').update({status}).eq('id',id)
  setNotice(error?.message||'Application updated.');await loadAdmin()
 }
 const PageHead=({eyebrow,heading,copy}:{eyebrow:string;heading:string;copy?:string})=><div className="page-head"><span className="eyebrow">{eyebrow}</span><h1>{heading}</h1>{copy&&<p>{copy}</p>}</div>
 const Cards=({items}:{items:Row[]})=><div className="content-grid">{items.map(r=><article className="content-card" key={r.id}>{r.image_url&&<img src={r.image_url} alt={titleOf(r)}/>}{r.category&&['seminar','workshop','competition'].includes(r.category.toLowerCase())&&<div className="event-photo-strip">{(rows.gallery||[]).filter(g=>g.event_id===r.id).map(g=><img key={g.id} src={g.image_url} alt={titleOf(g)}/>)}</div>}<div className="card-body"><span className="mini-tag">{r.category||'SOURCE'}</span><h3>{titleOf(r)}</h3><p>{descOf(r)}</p>{r.date&&<small><CalendarDays size={14}/>{r.date}</small>}{r.url&&<a href={r.url} target="_blank" rel="noreferrer">Read more <ExternalLink size={14}/></a>}{r.registration_url&&<a href={r.registration_url} target="_blank" rel="noreferrer">Register <ExternalLink size={14}/></a>}{r.meeting_url&&<a href={r.meeting_url} target="_blank" rel="noreferrer">Join online <ExternalLink size={14}/></a>}{r.website_url&&<a href={r.website_url} target="_blank" rel="noreferrer">Event website <ExternalLink size={14}/></a>}</div></article>)}</div>
 return <div className="app-shell">
  <header className="site-header">
   <button className="brand" onClick={()=>go('home')} aria-label="SOURCE home"><img className="brand-logo" src="/source-logo.webp" alt="SOURCE logo" /></button>
   <nav className="desktop-nav">{nav.map(([id,label])=><button key={id} className={page===id?'active':''} onClick={()=>go(id)}>{label}</button>)}</nav>
   <div className="header-actions">{session?.user?<button className="admin-btn" onClick={()=>go('member')}><Users size={14}/>My Profile</button>:<button className="admin-btn" onClick={()=>go('signup')}><Users size={14}/>Member Sign Up</button>}<button className="admin-btn" onClick={()=>go('login')}><ShieldCheck size={14}/>{t.admin}</button><button className="menu-btn" onClick={()=>setMobile(!mobile)} aria-label="Toggle menu">{mobile?<X/>:<Menu/>}</button></div>
  </header>
  {mobile&&<div className="mobile-menu">{nav.map(([id,label])=><button key={id} onClick={()=>go(id)}>{label}</button>)}<button onClick={()=>go('login')}>{t.login}</button>{session?.user?<button onClick={()=>go('member')}>My Profile</button>:<button onClick={()=>go('signup')}>Member Sign Up</button>}</div>}
  {page==='home'&&<>
   <section className="hero">
    <div className="molecule molecule-left"/><div className="molecule molecule-right"/>
    <div className="hero-center">
     <div className="identity"><img className="identity-logo" src="/source-logo.webp" alt="SOURCE — Compete. Learn. Innovate. Implement." /></div>
     <div className="hero-tag">{pageCopy('home','title',t.tag)}</div><h2>{pageCopy('home','description',t.hero)}</h2><p className="hero-intro">{pageCopy('home','body',t.intro)}</p>
     <div className="hero-buttons"><button className="btn btn-primary" onClick={()=>go('research')}>{t.explore}<ArrowUpRight size={16}/></button><button className="btn btn-light" onClick={()=>go('join')}><Users size={15}/>{t.joinNow}</button></div>
    </div>
   </section>
   <div className="ribbon"><span>{t.impact}</span><span>{t.edge}</span><span>{t.inside}</span><span>{t.field}</span></div>
   <section className="highlight-section section-wrap">
    <div className="section-title"><span className="eyebrow">SOURCE / GALLERY</span><h2>{pageCopy('gallery','title',t.highlight)}</h2><p>{pageCopy('gallery','description',t.highlightSub)}</p></div>
    <div className="slider">
     <div className="slide-image" style={{backgroundImage:`linear-gradient(90deg,rgba(4,24,72,.72),rgba(4,24,72,.05)),url("${currentSlides[slide]?.image_url}")`}}/>
     <div className="slide-caption"><span>0{slide+1} / 0{currentSlides.length}</span><h3>{titleOf(currentSlides[slide]||{id:'empty'})}</h3><p>{descOf(currentSlides[slide]||{id:'empty'})}</p><button onClick={()=>go('gallery')}>Explore gallery <ArrowUpRight size={15}/></button></div>
     <div className="slide-controls"><button onClick={()=>changeSlide(-1)} aria-label="Previous"><ChevronLeft/></button><button onClick={()=>changeSlide(1)} aria-label="Next"><ChevronRight/></button></div>
     <div className="slide-dots">{currentSlides.map((s,i)=><button key={s.id} className={i===slide?'chosen':''} onClick={()=>setSlide(i)} aria-label={`Slide ${i+1}`}/>)}</div>
    </div>
   </section>
   <section className="section-wrap focus-section"><div className="section-title left"><span className="eyebrow">RESEARCH FOCUS AREAS</span><h2>{pageCopy('research','title',t.innovation)}</h2><p>{pageCopy('research','description',t.innovationSub)}</p></div><div className="focus-grid">{(rows.research?.length?rows.research.slice(0,4).map((r,i)=>[focus[i]?.[0]||'◉',r.title||focus[i]?.[1]||'RESEARCH',r.description||'']):focus).map((f,i)=><article className="focus-card" key={String(f[1])}><span className="focus-no">0{i+1}</span><div className="focus-icon">{f[0]}</div><h3>{f[1]}</h3><p>{f[2]}</p></article>)}</div></section>
   <section className="pillars-band"><div className="section-wrap"><div className="section-title"><span className="eyebrow">MISSION FRAMEWORK</span><h2>{pageCopy('pillars','title',t.core)}</h2><p>{pageCopy('pillars','description',t.coreSub)}</p></div><div className="pillar-grid">{pillarItems.map((p,i)=><article className="pillar-card" key={p[0]}><span className="pillar-number">{p[0]}</span><span className="pillar-symbol">{p[4]}</span><small>{p[1]}</small><h3>{p[2]}</h3><p>{p[3]}</p></article>)}</div>
    <div className="events-heading"><div><span className="eyebrow">EVENTS & PROGRAMMES</span><h2>{pageCopy('events','title',t.eventsTitle)}</h2></div><button className="text-link" onClick={()=>go('events')}>View all events <ArrowUpRight size={16}/></button></div>
    <div className="filter-row">{['All','Seminar','Workshop','Competition'].map(v=><button key={v} className={eventFilter===v?'selected':''} onClick={()=>setEventFilter(v)}>{v==='All'?t.all:v==='Seminar'?t.seminar:v==='Workshop'?t.workshop:t.competition}</button>)}</div>
    <div className="event-grid">{filteredEvents.slice(0,3).map(e=><article className="event-card" key={e.id}><div className="event-top"><span>{e.category}</span><small>{e.date||'Date to be announced'}</small></div><h3>{titleOf(e)}</h3><p>{descOf(e)}</p><button onClick={()=>go('events')}>EVENT DETAILS <ArrowUpRight size={14}/></button></article>)}</div>
   </div></section>
   <section className="request-section section-wrap"><div className="request-copy"><span className="eyebrow">GET INVOLVED</span><h2>{pageCopy('join','title',t.request)}</h2><p>{pageCopy('join','description',t.requestSub)}</p><div className="contact-mini"><span><Mail/> source.ce.mec@gmail.com</span><span><MapPin/> Mymensingh Engineering College, Bangladesh</span></div></div><form className="request-form" onSubmit={submitJoin}><div className="form-grid"><label>{t.name}<input name="name" required placeholder={t.name}/></label><label>{t.email}<input name="email" type="email" required placeholder={t.email}/></label><label>{t.session}<input name="session" placeholder="e.g. 2022–23"/></label><label>{t.purpose}<select name="interest"><option>Membership</option><option>Seminar request</option><option>Workshop request</option><option>Collaboration</option></select></label></div><label>{t.message}<textarea name="message" rows={3} placeholder={t.message}/></label><button className="btn btn-primary" disabled={busy}>{busy?'Submitting…':t.submit}<ArrowUpRight size={16}/></button>{notice&&<p className="notice">{notice}</p>}</form></section>
  </>}
  {page==='about'&&<main className="page-main"><PageHead eyebrow="WHO WE ARE" heading={pageCopy('about','title',t.aboutTitle)} copy={pageCopy('about','description',t.aboutText)}/>{pageCopy('about','body','')&&<p className="page-custom-body">{pageCopy('about','body','')}</p>}<div className="about-columns"><article><h2>Our Vision</h2><p>{pageCopy('about','vision','To nurture a collaborative culture where civil engineering students turn research questions into practical, sustainable outcomes.')}</p></article><article><h2>Our Mission</h2><p>{pageCopy('about','mission','To empower students through research, skills development, project implementation, collaboration and participation in national and international forums.')}</p></article><article><h2>Our Objectives</h2><p>{pageCopy('about','objectives','Build research skills, encourage student-led projects, share knowledge through seminars and publications, and connect students with academic mentors.')}</p></article><article><h2>Contact</h2><p><a href={`mailto:${pageCopy('footer','contact_email','source.ce.mec@gmail.com')}`}>{pageCopy('footer','contact_email','source.ce.mec@gmail.com')}</a><br/><a href={pageCopy('footer','facebook_url','https://www.facebook.com/source.mec')} target="_blank" rel="noreferrer">SOURCE on Facebook</a></p></article><article><h2>Location</h2><p>{pageCopy('footer','location_text','Department of Civil Engineering\nMymensingh Engineering College\nMymensingh-2208, Bangladesh')}</p><a href="https://maps.google.com/?q=Mymensingh+Engineering+College" target="_blank" rel="noreferrer">View map <ExternalLink size={13}/></a></article></div></main>}
  {page==='research'&&<main className="page-main"><PageHead eyebrow="EXPLORE / RESEARCH" heading={pageCopy('research','title',t.researchTitle)} copy={pageCopy('research','description',t.innovationSub)}/>{pageCopy('research','body','')&&<p className="page-custom-body">{pageCopy('research','body','')}</p>}<Cards items={rows.research||[]}/>{!rows.research?.length&&<p className="empty">{t.nothing}</p>}</main>}
  {page==='pillars'&&<main className="page-main"><PageHead eyebrow="OUR FRAMEWORK" heading={pageCopy('pillars','title',t.core)} copy={pageCopy('pillars','description',t.coreSub)}/>{pageCopy('pillars','body','')&&<p className="page-custom-body">{pageCopy('pillars','body','')}</p>}<div className="pillar-grid page-pillars">{pillarItems.map(p=><article className="pillar-card" key={p[0]}><span className="pillar-number">{p[0]}</span><span className="pillar-symbol">{p[4]}</span><small>{p[1]}</small><h3>{p[2]}</h3><p>{p[3]}</p></article>)}</div></main>}
  {page==='events'&&<main className="page-main"><PageHead eyebrow="PROGRAMMES / CALENDAR" heading={pageCopy('events','title',t.eventsTitle)} copy={pageCopy('events','description','Seminars, workshops, contests and SOURCE activities.')}/>{pageCopy('events','body','')&&<p className="page-custom-body">{pageCopy('events','body','')}</p>}<div className="filter-row page-filters">{['All','Seminar','Workshop','Competition'].map(v=><button key={v} className={eventFilter===v?'selected':''} onClick={()=>setEventFilter(v)}>{v}</button>)}</div><Cards items={filteredEvents}/>{!filteredEvents.length&&<p className="empty">{t.nothing}</p>}</main>}
  {page==='committee'&&<main className="page-main"><PageHead eyebrow="PEOPLE / COMMUNITY" heading={pageCopy('committee','title',t.committeeTitle)} copy={pageCopy('committee','description','Meet the people who guide, lead and contribute to SOURCE.')}/>{pageCopy('committee','body','')&&<p className="page-custom-body">{pageCopy('committee','body','')}</p>}{(['Executive Committee','Faculty Advisor','General Member'] as const).map((kind,i)=>{const list=(rows.team||[]).filter(r=>r.profile_type===kind);return <section className="team-group" key={kind}><div className="team-heading"><h2>{i===0?t.executive:i===1?t.advisors:t.members}</h2><span>{String(list.length).padStart(2,'0')} PROFILES</span></div>{list.length?<div className="team-grid">{list.map(m=><article className="person-card" key={m.id}>{m.image_url?<img src={m.image_url} alt={m.title}/>:<div className="avatar-placeholder"><Users/></div>}<h3>{titleOf(m)}</h3><b>{m.designation}</b><small>{m.academic_session}</small><p>{m.research_interests||descOf(m)}</p></article>)}</div>:<p className="empty">{t.nothing}</p>}</section>})}</main>}
  {page==='gallery'&&<main className="page-main"><PageHead eyebrow="MOMENTS / ARCHIVE" heading={pageCopy('gallery','title',t.galleryTitle)} copy={pageCopy('gallery','description',t.highlightSub)}/>{pageCopy('gallery','body','')&&<p className="page-custom-body">{pageCopy('gallery','body','')}</p>}<div className="gallery-grid">{gallery.map(g=><figure key={g.id}><img src={g.image_url} alt={titleOf(g)}/><figcaption><b>{titleOf(g)}</b><span>{descOf(g)}</span></figcaption></figure>)}</div>{!gallery.length&&<p className="empty">{t.nothing}</p>}</main>}
  {page==='publications'&&<main className="page-main"><PageHead eyebrow="KNOWLEDGE / OUTPUT" heading={pageCopy('publications','title',t.publications)} copy={pageCopy('publications','description','Research outputs, papers and publications from SOURCE members.')}/>{pageCopy('publications','body','')&&<p className="page-custom-body">{pageCopy('publications','body','')}</p>}<Cards items={rows.publications||[]}/>{!rows.publications?.length&&<p className="empty">{t.nothing}</p>}</main>}
  {page==='eccentric'&&<main className="page-main"><PageHead eyebrow="CREATIVITY / COMMUNITY" heading={pageCopy('eccentric','title','Eccentric')} copy={pageCopy('eccentric','description','A space for the distinctive ideas, creative work, experiments and stories of SOURCE members.')}/>{pageCopy('eccentric','body','')&&<p className="page-custom-body">{pageCopy('eccentric','body','')}</p>}<div className="gallery-grid">{(rows.eccentric||[]).map(g=><figure key={g.id}><img src={g.image_url} alt={titleOf(g)}/><figcaption><b>{titleOf(g)}</b><span>{descOf(g)}</span></figcaption></figure>)}</div>{!(rows.eccentric||[]).length&&<p className="empty">Member creativity and featured stories will appear here.</p>}</main>}
  {page==='join'&&<main className="page-main"><PageHead eyebrow="BECOME A PART" heading={pageCopy('join','title',t.joinNow)} copy={pageCopy('join','description',t.requestSub)}/>{pageCopy('join','body','')&&<p className="page-custom-body">{pageCopy('join','body','')}</p>}<form className="join-form" onSubmit={submitJoin}><label>{t.name}<input name="name" required/></label><label>{t.email}<input name="email" type="email" required/></label><label>{t.session}<input name="session"/></label><label>Research interests<input name="interest"/></label><label className="full-field">{t.message}<textarea name="message" rows={5}/></label><button className="btn btn-primary" disabled={busy}>{t.submit}<ArrowUpRight size={16}/></button>{notice&&<p className="notice">{notice}</p>}</form></main>}
  {page==='signup'&&<main className="page-main login-main"><div className="login-card"><span className="login-icon"><Users/></span><PageHead eyebrow="SOURCE MEMBERS" heading="Create member account"/><form onSubmit={signup}><label>Full name<input name="name" required/></label><label>Email<input name="email" type="email" required/></label><label>Password<input name="password" type="password" minLength={8} required/></label><button className="btn btn-primary" disabled={busy}>{busy?'Creating…':'Sign up'}</button></form><p className="muted">Already registered? <button type="button" onClick={()=>go('login')}>Sign in</button></p>{notice&&<p className="notice">{notice}</p>}</div></main>}
  {page==='member'&&!authValidated&&<main className="page-main"><p className="notice">Verifying your account approval…</p></main>}
  {page==='admin'&&!authValidated&&<main className="page-main"><p className="notice">Verifying your admin access…</p></main>}
  {page==='member'&&authValidated&&<main className="page-main login-main"><div className="login-card member-card"><PageHead eyebrow="MEMBER AREA" heading="My SOURCE Profile" copy="Update the information shown in the member directory."/>{!session?<><p>Please sign in to manage your profile.</p><button className="btn btn-primary" onClick={()=>go('login')}>Sign in</button><button className="btn btn-outline" onClick={()=>go('signup')}>Create account</button></>:memberStatus!=='approved'&&!isAdmin?<div className="notice">Your account is Pending Admin approval. Profile editing will unlock after approval.</div>:<form onSubmit={saveMember}><label>Profile picture<input type="file" accept="image/*" onChange={e=>setMemberPhoto(e.target.files?.[0]||null)}/></label>{memberProfile.profile_picture&&<img className="member-photo-preview" src={memberProfile.profile_picture} alt="Profile"/>}<label>Full name<input required value={memberProfile.full_name||session.user.user_metadata?.full_name||''} onChange={e=>setMemberProfile({...memberProfile,full_name:e.target.value})}/></label><label>Batch<input value={memberProfile.batch||''} onChange={e=>setMemberProfile({...memberProfile,batch:e.target.value})}/></label><label>Season<input value={memberProfile.season||''} onChange={e=>setMemberProfile({...memberProfile,season:e.target.value})}/></label><label>Email<input value={session.user.email||''} disabled/></label><label>Phone number<input value={memberProfile.phone||''} onChange={e=>setMemberProfile({...memberProfile,phone:e.target.value})}/></label><label>Facebook profile URL<input value={memberProfile.facebook_url||''} onChange={e=>setMemberProfile({...memberProfile,facebook_url:e.target.value})}/></label><label>LinkedIn profile URL<input value={memberProfile.linkedin_url||''} onChange={e=>setMemberProfile({...memberProfile,linkedin_url:e.target.value})}/></label><button className="btn btn-primary" disabled={busy}>{busy?'Saving…':'Save profile'}</button><button type="button" className="btn btn-outline" onClick={async()=>{await supabase?.auth.signOut();setSession(null);go('home')}}>Sign out</button></form>}{notice&&<p className="notice">{notice}</p>}</div></main>}
  {page==='login'&&<main className="page-main login-main"><div className="login-card"><span className="login-icon"><ShieldCheck/></span><PageHead eyebrow="MEMBER / ADMIN ACCESS" heading={t.login}/><form onSubmit={login}><label>{t.emailLabel}<input name="email" type="email" required/></label><label>{t.password}<input name="password" type="password" required/></label><button className="btn btn-primary" disabled={busy}>{busy?'Signing in…':t.signIn}</button></form><p className="muted">{t.loginHint}</p><p className="muted">SOURCE member? <button type="button" onClick={()=>go('signup')}>Create an account</button></p>{notice&&<p className="notice">{notice}</p>}</div></main>}
  {page==='admin'&&authValidated&&<main className="page-main admin-main"><div className="admin-heading"><PageHead eyebrow="SOURCE / CONTROL ROOM" heading={t.dashboard}/>{session&&isAdmin&&<button className="btn btn-outline" onClick={async()=>{await supabase?.auth.signOut();setSession(null);setRole('');go('home')}}><LogOut size={15}/>{t.logout}</button>}</div>{!configured?<p className="notice">{t.config}</p>:!session?<div className="login-card"><p>Please sign in with an authorized SOURCE admin account.</p><button className="btn btn-primary" onClick={()=>go('login')}>{t.login}</button></div>:!isAdmin?<p className="notice">Your account has no admin role. Contact the Super Admin.</p>:<>
   <div className="admin-export"><button className="btn btn-outline" onClick={exportMembers}>Export member data to Excel (.xlsx)</button></div><div className="stats-row"><div><Users/><b>{applications.length}</b><span>Applications</span></div><div><BookOpen/><b>{(rows.research||[]).length}</b><span>Research entries</span></div><div><CalendarDays/><b>{(rows.events||[]).length}</b><span>Events</span></div><div><ImageIcon/><b>{gallery.length}</b><span>Gallery images</span></div></div>
   <div className="admin-tabs">{managed.map(k=><button key={k} className={tab===k?'active':''} onClick={()=>{setTab(k);setEditing(null);setForm({});if(k==='page_content')openPageEditor(pageSlug)}}>{k==='membership_applications'?t.applications:k==='member_approvals'?'Member approvals':k==='page_content'?'Page content':k.replace('_',' ')}</button>)}</div>
   {tab==='member_approvals'?<div className="application-list">{memberApprovals.map(m=><article className="application-card" key={m.id}><div><h3>{m.full_name||'New SOURCE member'}</h3><p>{m.email} · Submitted {m.created_at?new Date(m.created_at).toLocaleDateString():''}</p></div><div className="row-actions"><button className="btn btn-primary" disabled={busy} onClick={()=>approveMember(m.id,'approved')}>Approve</button><button className="btn btn-outline" disabled={busy} onClick={()=>approveMember(m.id,'rejected')}>Reject</button></div></article>)}{!memberApprovals.length&&<p className="empty">No pending member accounts.</p>}</div>:tab==='page_content'?<form className="editor-form page-content-editor" onSubmit={savePageContent}><label>Website page<select value={pageSlug} onChange={e=>openPageEditor(e.target.value)}>{['home','about','research','pillars','events','eccentric','publications','committee','gallery','join','footer'].map(v=><option key={v} value={v}>{v[0].toUpperCase()+v.slice(1)}</option>)}</select></label><label>Page heading / Hero tagline<input value={pageEditor.title} onChange={e=>setPageEditor({...pageEditor,title:e.target.value})}/></label><label>Page subtitle / Main heading<input value={pageEditor.description} onChange={e=>setPageEditor({...pageEditor,description:e.target.value})}/></label><label className="wide-field">Intro / Main description<textarea rows={5} value={pageEditor.body} onChange={e=>setPageEditor({...pageEditor,body:e.target.value})}/></label>{pageSlug==='about'&&<><label>Vision<textarea value={pageEditor.vision} onChange={e=>setPageEditor({...pageEditor,vision:e.target.value})}/></label><label>Mission<textarea value={pageEditor.mission} onChange={e=>setPageEditor({...pageEditor,mission:e.target.value})}/></label><label>Objectives<textarea value={pageEditor.objectives} onChange={e=>setPageEditor({...pageEditor,objectives:e.target.value})}/></label></>}{pageSlug==='footer'&&<><label>Contact email<input value={pageEditor.contact_email} onChange={e=>setPageEditor({...pageEditor,contact_email:e.target.value})}/></label><label>Facebook URL<input value={pageEditor.facebook_url} onChange={e=>setPageEditor({...pageEditor,facebook_url:e.target.value})}/></label><label>Instagram URL<input value={pageEditor.instagram_url} onChange={e=>setPageEditor({...pageEditor,instagram_url:e.target.value})}/></label><label>Location<textarea value={pageEditor.location_text} onChange={e=>setPageEditor({...pageEditor,location_text:e.target.value})}/></label><label>Footer description<textarea value={pageEditor.footer_text} onChange={e=>setPageEditor({...pageEditor,footer_text:e.target.value})}/></label><label>Footer tagline<textarea value={pageEditor.privacy_text} onChange={e=>setPageEditor({...pageEditor,privacy_text:e.target.value})}/></label></>}<div className="editor-actions"><button className="btn btn-primary" disabled={busy}>{busy?'Saving…':'Publish page content'}</button></div><p className="muted">Manage each page's main heading and introduction here. Research, event, committee and gallery entries are managed in their respective tabs.</p></form>:tab==='membership_applications'?<div className="application-list">{applications.map(a=><article className="application-card" key={a.id}><div><h3>{a.name}</h3><p>{a.email} · {a.academic_session||'Session not supplied'}</p><p>{a.interests} {a.message}</p></div><select value={a.status||'pending'} onChange={e=>updateStatus(a.id,e.target.value)}><option value="pending">{t.pending}</option><option value="reviewing">{t.reviewing}</option><option value="accepted">{t.accepted}</option><option value="rejected">{t.rejected}</option></select></article>)}{!applications.length&&<p className="empty">{t.noItems}</p>}</div>:<>
    <button className="btn btn-primary add-button" onClick={()=>{setEditing(null);setForm({published:false,category:tab==='team'?'Executive Committee':tab==='events'?'Seminar':tab==='pillars'?'PILLAR':''});setUploaded(null);setEventImages([])}}><Plus size={16}/>{t.add}</button>
    <div className="admin-list">{(rows[tab]||[]).map(r=><article className="admin-row" key={r.id}><div className="admin-row-info">{r.image_url&&<img src={r.image_url} alt=""/>}<div><b>{r.title||r.name}</b><small>{r.category||r.profile_type||r.academic_session||''} · {r.published?'Published':'Draft'}</small></div></div><div className="row-actions"><button onClick={()=>{setEditing(r);setForm(r);setUploaded(null);setEventImages([])}} aria-label="Edit"><Pencil size={16}/></button><button onClick={()=>deleteItem(r.id)} aria-label="Delete"><Trash2 size={16}/></button></div></article>)}{!(rows[tab]||[]).length&&<p className="empty">{t.noItems}</p>}</div>
    {(editing||Object.keys(form).length>0)&&<form className="editor-form" onSubmit={saveItem}><div className="editor-title"><h3>{editing?'Edit':'Create'} {tab.replace('_',' ')}</h3><button type="button" onClick={()=>{setEditing(null);setForm({});setUploaded(null);setEventImages([])}}><X/></button></div>
     {tab==='pillars'?<><label>Number<input value={form.number||''} onChange={e=>setForm({...form,number:e.target.value})}/></label><label>Label<input value={form.label||''} onChange={e=>setForm({...form,label:e.target.value})}/></label><label>Title<input required value={form.title||''} onChange={e=>setForm({...form,title:e.target.value})}/></label><label>Description<textarea value={form.description||''} onChange={e=>setForm({...form,description:e.target.value})}/></label><label>Symbol<input value={form.symbol||'◎'} onChange={e=>setForm({...form,symbol:e.target.value})}/></label></>:tab==='team'?<><label>Name / Full name<input required value={form.title||''} onChange={e=>setForm({...form,title:e.target.value})}/></label><label>Profile type<select value={form.profile_type||'Executive Committee'} onChange={e=>setForm({...form,profile_type:e.target.value})}><option>Executive Committee</option><option>Faculty Advisor</option><option>General Member</option></select></label><label>Designation<input value={form.designation||''} onChange={e=>setForm({...form,designation:e.target.value})}/></label><label>Academic session<input value={form.academic_session||''} onChange={e=>setForm({...form,academic_session:e.target.value})}/></label><label>Research interests<textarea value={form.research_interests||''} onChange={e=>setForm({...form,research_interests:e.target.value})}/></label></>:<><label>{t.title}<input required value={form.title||''} onChange={e=>setForm({...form,title:e.target.value})}/></label><label>{t.desc}<textarea value={form.description||''} onChange={e=>setForm({...form,description:e.target.value})}/></label></>}
     {tab!=='team'&&tab!=='pillars'&&<label>{t.category}<input value={form.category||''} onChange={e=>setForm({...form,category:e.target.value})} placeholder={tab==='events'?'Seminar / Workshop / Competition':''}/></label>}
     {(tab==='events'||tab==='publications')&&<label>{t.date}<input type="date" value={form.date||''} onChange={e=>setForm({...form,date:e.target.value})}/></label>}
     {tab==='events'&&<><label>Registration link<input type="url" value={form.registration_url||''} onChange={e=>setForm({...form,registration_url:e.target.value})} placeholder="https://..."/></label><label>Online meeting link<input type="url" value={form.meeting_url||''} onChange={e=>setForm({...form,meeting_url:e.target.value})} placeholder="Zoom / Google Meet link"/></label><label>Event website / details link<input type="url" value={form.website_url||''} onChange={e=>setForm({...form,website_url:e.target.value})}/></label><label className="upload-label"><Upload size={16}/>Upload multiple event photos<input type="file" accept="image/*" multiple onChange={e=>setEventImages(Array.from(e.target.files||[]))}/></label>{eventImages.length>0&&<small>{eventImages.length} image(s) selected</small>}</>}{tab==='publications'&&<label>Author / DOI<input value={form.author||''} onChange={e=>setForm({...form,author:e.target.value})}/></label>}
     {tab!=='team'&&tab!=='pillars'&&<label>{t.link}<input value={form.url||''} onChange={e=>setForm({...form,url:e.target.value})}/></label>}
     {tab!=='pillars'&&<><label>{t.image}<input value={form.image_url||''} onChange={e=>setForm({...form,image_url:e.target.value})}/></label><label className="upload-label"><Upload size={16}/>{t.upload}<input type="file" accept="image/*" onChange={e=>setUploaded(e.target.files?.[0]||null)}/></label>{uploaded&&<small>{uploaded.name}</small>}</>}
     <label className="check-label"><input type="checkbox" checked={Boolean(form.published)} onChange={e=>setForm({...form,published:e.target.checked})}/>{t.published}</label>
     <div className="editor-actions"><button className="btn btn-primary" disabled={busy}>{busy?'Saving…':t.save}</button><button type="button" className="btn btn-outline" onClick={()=>{setEditing(null);setForm({});setUploaded(null);setEventImages([])}}>{t.cancel}</button></div>
    </form>}
   </>}
  </>}</main>}
  <footer className="site-footer"><div className="footer-main"><div className="footer-brand"><div className="footer-logo"><span className="brand-mark"><span/></span><b>SOURCE</b></div><p>{pageCopy('footer','footer_text',t.footer)}</p><small>{pageCopy('footer','privacy_text',t.privacy)}</small></div><div><h4>{t.contact}</h4><p>{pageCopy('footer','location_text','Department of Civil Engineering\nMymensingh Engineering College\nMymensingh-2208, Bangladesh')}</p><a href={`mailto:${pageCopy('footer','contact_email','source.ce.mec@gmail.com')}`}>{pageCopy('footer','contact_email','source.ce.mec@gmail.com')}</a></div><div><h4>CONNECT</h4><div className="socials"><a href={pageCopy('footer','facebook_url','https://www.facebook.com/source.mec')} target="_blank" rel="noreferrer"><Facebook/></a>{pageCopy('footer','instagram_url','')&&<a href={pageCopy('footer','instagram_url','')} target="_blank" rel="noreferrer"><Instagram/></a>}<a href={`mailto:${pageCopy('footer','contact_email','source.ce.mec@gmail.com')}`}><Mail/></a></div><button className="footer-admin" onClick={()=>go('login')}><ShieldCheck size={14}/>{t.login}</button></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} SOURCE · Mymensingh Engineering College</span><span>Built for research. Designed for impact.</span></div></footer>
 </div>
}

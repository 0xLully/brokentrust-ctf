// الكود الكامل لـ frontend/src/App.jsx
import React, { useState } from "react";

export default function App(){
  // The single-file UI from the canvas — slightly adapted to be the root component
  const [username, setUsername] = useState("");
  const [token, setToken] = useState("");
  const [logs, setLogs] = useState([]);
  const [userIdQuery, setUserIdQuery] = useState("1");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const apiBase = window.__BROKENTRUST_API_BASE__ || "http://localhost:5000";

  function pushLog(entry){ setLogs(s => [entry, ...s].slice(0,50)); }

  async function handleRegister(){
    if(!username) return setMessage("إدخل اسم مستخدم أولاً");
    setLoading(true); setMessage("");
    try{
      const res = await fetch(`${apiBase}/register`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username})});
      const j = await res.json(); pushLog({type:'success',title:'register',body:j,time:new Date()}); setMessage('تم التسجيل — جرّب تسجيل الدخول الآن');
    }catch(e){ pushLog({type:'error',title:'register',body:String(e),time:new Date()}); setMessage('خطأ في الاتصال بالـ API'); }
    finally{ setLoading(false); }
  }

  async function handleLogin(){
    if(!username) return setMessage("إدخل اسم مستخدم أولاً");
    setLoading(true); setMessage("");
    try{
      const res = await fetch(`${apiBase}/login`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username})});
      const j = await res.json();
      if(res.ok && j.token){ setToken(j.token); pushLog({type:'success',title:'login',body:{username,token:'(hidden)'},time:new Date()}); setMessage('نجح الدخول — التوكن محفوظ في الواجهة'); }
      else{ pushLog({type:'warning',title:'login',body:j,time:new Date()}); setMessage(j.error||'فشل تسجيل الدخول'); }
    }catch(e){ pushLog({type:'error',title:'login',body:String(e),time:new Date()}); setMessage('خطأ في الاتصال بالـ API'); }
    finally{ setLoading(false); }
  }

  async function queryUser(){
    if(!token) return setMessage('لازم توكن — سجّل الدخول أولاً');
    setLoading(true); setMessage('');
    try{
      const res = await fetch(`${apiBase}/api/user/${encodeURIComponent(userIdQuery)}`,{method:'GET',headers:{ Authorization: `Bearer ${token}` }});
      const j = await res.json(); pushLog({type: res.ok? 'success':'warning', title:`GET /api/user/${userIdQuery}`, body:j, time:new Date()});
      if(j.flag) setMessage(`Response contains flag: ${String(j.flag).slice(0,200)}`); else setMessage('No flag in response — check logs below');
    }catch(e){ pushLog({type:'error',title:`GET /api/user/${userIdQuery}`,body:String(e),time:new Date()}); setMessage('خطأ في الاتصال بالـ API'); }
    finally{ setLoading(false); }
  }

  function showPrettyJSON(o){ try{return JSON.stringify(o,null,2);}catch(e){return String(o);} }

  return (
    <div style={{fontFamily:'Inter, ui-sans-serif',background:'#0f172a',minHeight:'100vh',color:'#e6eef8',padding:20}}>
      <div style={{maxWidth:1000,margin:'0 auto'}}>
        <header style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:20}}>
          <div>
            <h1 style={{fontSize:28,margin:0}}>BrokenTrust — CTF Playground</h1>
            <p style={{color:'#9aa4b2',marginTop:6}}>واجهة تفاعلية لاختبار JWT / IDOR lab</p>
          </div>
          <div style={{textAlign:'right'}}>
            <div style={{fontSize:12,color:'#9aa4b2'}}>API:</div>
            <div style={{fontFamily:'monospace',background:'#0b1220',padding:'6px 10px',borderRadius:8,marginTop:6}}>{apiBase}</div>
          </div>
        </header>

        <main style={{display:'grid',gridTemplateColumns:'1fr 2fr',gap:20}}>
          <section style={{background:'#0b1320',padding:16,borderRadius:12}}>
            <h2 style={{marginTop:0}}>Auth</h2>
            <label style={{fontSize:13,color:'#9aa4b2'}}>Username</label>
            <input value={username} onChange={e=>setUsername(e.target.value)} placeholder="e.g. alice" style={{width:'100%',padding:8,marginTop:8,background:'#071021',border:'1px solid #0f172a',borderRadius:8}} />
            <div style={{display:'flex',gap:8,marginTop:12}}>
              <button onClick={handleRegister} style={{flex:1,padding:10,borderRadius:8,background:'#10b981',color:'#041014'}}>Register</button>
              <button onClick={handleLogin} style={{flex:1,padding:10,borderRadius:8,background:'#3b82f6',color:'#041014'}}>Login</button>
            </div>

            <div style={{marginTop:14}}>
              <div style={{fontSize:13,color:'#9aa4b2'}}>Token</div>
              <div style={{marginTop:8,padding:10,background:'#041124',borderRadius:8,fontFamily:'monospace',fontSize:12}}>{token?`...${token.slice(-24)}`:'(no token)'}</div>
              <div style={{display:'flex',gap:8,marginTop:10}}>
                <button onClick={()=>{navigator.clipboard.writeText(token||'').then(()=>setMessage('Token copied ✅'))}} style={{padding:8,borderRadius:8,background:'#0b1220'}}>Copy</button>
                <button onClick={()=>{ setToken(''); setMessage('Token cleared'); }} style={{padding:8,borderRadius:8,background:'#ef4444'}}>Clear</button>
              </div>
            </div>

            <div style={{marginTop:14,fontSize:13,color:'#9aa4b2'}}>
              <strong>Tips:</strong>
              <ul style={{color:'#94a3b8'}}>
                <li>سجّل ثم سجّل دخول، تفحص الـ JWT.</li>
                <li>جرّب تعديل payload أو طلب /api/user/1</li>
              </ul>
            </div>
          </section>

          <section style={{background:'#0b1320',padding:16,borderRadius:12}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10}}>
              <h2 style={{margin:0}}>API Runner</h2>
              <div style={{fontSize:12,color:'#9aa4b2'}}>Status: {loading? 'Loading…':'Idle'}</div>
            </div>

            <div style={{display:'flex',gap:8}}>
              <input value={userIdQuery} onChange={e=>setUserIdQuery(e.target.value)} style={{flex:1,padding:8,borderRadius:8,background:'#041124'}} />
              <button onClick={queryUser} style={{padding:'8px 12px',borderRadius:8,background:'#6366f1'}}>GET</button>
            </div>

            <div style={{marginTop:12}}>
              <div style={{fontSize:13,color:'#9aa4b2'}}>Latest message</div>
              <div style={{marginTop:8,padding:10,background:'#041124',borderRadius:8,minHeight:56}}>{message||'(no messages yet)'}</div>
            </div>

            <div style={{marginTop:14}}>
              <h3 style={{margin:'8px 0'}}>Activity log</h3>
              <div style={{maxHeight:260,overflow:'auto',display:'grid',gap:10}}>
                {logs.length===0 && <div style={{color:'#94a3b8'}}>No activity yet — actions and responses will appear here.</div>}
                {logs.map((l,idx)=> (
                  <div key={idx} style={{background:'#041124',padding:10,borderRadius:8}}>
                    <div style={{display:'flex',justifyContent:'space-between'}}>
                      <div>
                        <div style={{fontWeight:700}}>{l.title}</div>
                        <div style={{fontSize:11,color:'#94a3b8'}}>{new Date(l.time).toLocaleString()}</div>
                      </div>
                      <div style={{fontFamily:'monospace',fontSize:12,padding:'4px 8px',borderRadius:6,background: l.type==='error'? '#b91c1c': l.type==='warning'? '#f59e0b':'#10b981', color:'#041014'}}>{l.type}</div>
                    </div>
                    <pre style={{marginTop:8,fontSize:12,whiteSpace:'pre-wrap',background:'#071021',padding:8,borderRadius:6}}>{showPrettyJSON(l.body)}</pre>
                  </div>
                ))}
              </div>
            </div>

            <div style={{marginTop:12,display:'flex',gap:8}}>
              <button onClick={()=>{ setLogs([]); setMessage('Logs cleared');}} style={{padding:8,borderRadius:8,background:'#0b1220'}}>Clear Logs</button>
              <button onClick={()=>window.location.reload()} style={{padding:8,borderRadius:8,background:'#0b1220'}}>Reload</button>
            </div>
          </section>
        </main>

        <footer style={{textAlign:'center',color:'#94a3b8',marginTop:22}}>Built for CTFs • Keep it isolated • Modify server texts to customize taunts/flags</footer>
      </div>
    </div>
  )
}

function showPrettyJSON(o){ try{return JSON.stringify(o,null,2);}catch(e){return String(o);} }
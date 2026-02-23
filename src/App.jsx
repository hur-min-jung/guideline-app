import { useState, useRef, useCallback, useEffect } from "react";
import mammoth from "mammoth";

const COLORS = {
  bg: "#F7F5F0", surface: "#FFFFFF", surfaceAlt: "#EDE9E0",
  primary: "#1B4332", primaryLight: "#2D6A4F", primaryFaded: "#D8F3DC",
  accent: "#D4A373", accentLight: "#FAEDCD",
  text: "#1A1A1A", textSecondary: "#5C5C5C", textMuted: "#8A8A8A",
  border: "#E0DBD1", danger: "#C1121F", dangerBg: "#FFF0F0",
};

const WORKSPACE_COLORS = ["#1B4332","#1A3A5C","#5C2D1A","#4A1942","#1A4A4A","#5C4A1A","#2D1A5C","#5C1A2D"];
const WORKSPACE_ICONS = ["📋","📐","🔬","💼","📊","🏫","⚖️","🔧","📚","🏥","🛡️","📝"];

/* ── localStorage helpers ── */
function saveData(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch(e) { console.error(e); }
}
function loadData(key) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : null; } catch(e) { return null; }
}
function deleteData(key) {
  try { localStorage.removeItem(key); } catch(e) {}
}

/* ── File extractors ── */
function extractTextFromPDF(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const pdfjsLib = window.pdfjsLib;
        if (!pdfjsLib) { reject(new Error("PDF.js not loaded")); return; }
        pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
        const pdf = await pdfjsLib.getDocument(new Uint8Array(e.target.result)).promise;
        let t = "";
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const c = await page.getTextContent();
          t += "\n[" + i + "페이지]\n" + c.items.map(x => x.str).join(" ") + "\n";
        }
        resolve(t);
      } catch(err) { reject(err); }
    };
    reader.onerror = reject; reader.readAsArrayBuffer(file);
  });
}
function extractTextFromDocx(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try { resolve((await mammoth.extractRawText({ arrayBuffer: e.target.result })).value); }
      catch(err) { reject(err); }
    };
    reader.onerror = reject; reader.readAsArrayBuffer(file);
  });
}
function extractTextFromTxt(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = reject; reader.readAsText(file);
  });
}

/* ── Icons ── */
const FileIcon = () => (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>);
const SendIcon = () => (<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>);
const TrashIcon = () => (<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>);
const PlusIcon = () => (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>);
const EditIcon = () => (<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>);
const LoadingDots = () => (<div style={{display:"flex",gap:6,padding:"8px 0"}}>{[0,1,2].map(i=>(<div key={i} style={{width:8,height:8,borderRadius:"50%",background:COLORS.primary,opacity:0.4,animation:"ldBounce 1.4s ease-in-out "+i*0.16+"s infinite both"}}/>))}<style>{"@keyframes ldBounce{0%,80%,100%{transform:scale(0);opacity:.4}40%{transform:scale(1);opacity:1}}"}</style></div>);

/* ══════════ MAIN APP ══════════ */
export default function App() {
  const [workspaces, setWorkspaces] = useState([]);
  const [activeWsId, setActiveWsId] = useState(null);
  const [guidelines, setGuidelines] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [pdfLoaded, setPdfLoaded] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [mobileView, setMobileView] = useState("chat");

  const [showNewWs, setShowNewWs] = useState(false);
  const [newWsIcon, setNewWsIcon] = useState("📋");
  const [newWsColor, setNewWsColor] = useState(COLORS.primary);
  const [editWs, setEditWs] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);

  const fileInputRef = useRef(null);
  const chatEndRef = useRef(null);
  const textareaRef = useRef(null);
  const nameInputRef = useRef(null);

  const activeWs = workspaces.find(w => w.id === activeWsId);
  const wsColor = activeWs?.color || COLORS.primary;

  // Load PDF.js
  useEffect(() => {
    if (!window.pdfjsLib) {
      const s = document.createElement("script");
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
      s.onload = () => setPdfLoaded(true);
      document.head.appendChild(s);
    } else setPdfLoaded(true);
  }, []);

  // Load workspaces on mount
  useEffect(() => {
    const saved = loadData("ws-list");
    if (saved && saved.length > 0) {
      setWorkspaces(saved);
      const lastActive = loadData("ws-active");
      const targetId = lastActive && saved.find(w => w.id === lastActive) ? lastActive : saved[0].id;
      setActiveWsId(targetId);
    }
    setDataLoaded(true);
  }, []);

  // Load workspace data when active changes
  useEffect(() => {
    if (!activeWsId || !dataLoaded) return;
    const g = loadData("ws-g-" + activeWsId);
    const m = loadData("ws-m-" + activeWsId);
    setGuidelines(g || []);
    setMessages(m || []);
    saveData("ws-active", activeWsId);
  }, [activeWsId, dataLoaded]);

  // Auto-save
  useEffect(() => { if (dataLoaded && activeWsId) saveData("ws-g-" + activeWsId, guidelines); }, [guidelines]);
  useEffect(() => { if (dataLoaded && activeWsId) saveData("ws-m-" + activeWsId, messages); }, [messages]);
  useEffect(() => { if (dataLoaded) saveData("ws-list", workspaces); }, [workspaces]);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  /* ── Workspace CRUD ── */
  const createWorkspace = () => {
    const name = nameInputRef.current?.value?.trim();
    if (!name) return;
    const ws = { id: "ws_" + Date.now(), name, icon: newWsIcon, color: newWsColor, createdAt: new Date().toLocaleDateString("ko-KR") };
    setWorkspaces(prev => [...prev, ws]);
    setActiveWsId(ws.id);
    setGuidelines([]); setMessages([]);
    setNewWsIcon("📋"); setNewWsColor(COLORS.primary);
    setShowNewWs(false);
    setMobileView("sidebar");
  };

  const updateWorkspace = () => {
    const name = nameInputRef.current?.value?.trim();
    if (!editWs || !name) return;
    setWorkspaces(prev => prev.map(w => w.id === editWs.id ? { ...w, name, icon: newWsIcon, color: newWsColor } : w));
    setEditWs(null); setNewWsIcon("📋"); setNewWsColor(COLORS.primary);
  };

  const deleteWorkspace = (id) => {
    deleteData("ws-g-" + id);
    deleteData("ws-m-" + id);
    const updated = workspaces.filter(w => w.id !== id);
    setWorkspaces(updated);
    if (activeWsId === id) {
      if (updated.length > 0) { setActiveWsId(updated[0].id); }
      else { setActiveWsId(null); setGuidelines([]); setMessages([]); }
    }
    setShowDeleteConfirm(null);
  };

  const switchWorkspace = (id) => {
    if (id === activeWsId) return;
    setActiveWsId(id);
    setMobileView("chat");
  };

  /* ── File handling ── */
  const handleFiles = useCallback(async (files) => {
    setUploading(true);
    const ng = [];
    for (const file of files) {
      try {
        let text = "";
        const ext = file.name.split(".").pop().toLowerCase();
        if (ext === "pdf") {
          if (!pdfLoaded) { alert("PDF 라이브러리 로딩 중"); continue; }
          text = await extractTextFromPDF(file);
        } else if (ext === "docx") { text = await extractTextFromDocx(file); }
        else if (ext === "txt" || ext === "md") { text = await extractTextFromTxt(file); }
        else if (ext === "hwp" || ext === "hwpx") { alert(file.name + ": HWP는 변환 후 업로드"); continue; }
        else { alert(file.name + ": 미지원 형식"); continue; }
        if (text.trim()) ng.push({ id: Date.now()+Math.random(), name: file.name, text: text.trim(), charCount: text.trim().length, uploadedAt: new Date().toLocaleString("ko-KR") });
      } catch(err) { alert(file.name + " 오류: " + err.message); }
    }
    if (ng.length > 0) setGuidelines(prev => [...prev, ...ng]);
    setUploading(false);
  }, [pdfLoaded]);

  const handleDrop = useCallback((e) => { e.preventDefault(); setDragOver(false); handleFiles(Array.from(e.dataTransfer.files)); }, [handleFiles]);

  /* ── Chat ── */
  const askQuestion = async () => {
    if (!input.trim() || loading) return;
    if (guidelines.length === 0) {
      setMessages(prev => [...prev, {role:"user",content:input.trim()}, {role:"assistant",content:"⚠️ 아직 업로드된 지침이 없습니다. 지침 패널에서 문서를 업로드해주세요."}]);
      setInput(""); return;
    }
    const q = input.trim(); setInput("");
    setMessages(prev => [...prev, {role:"user",content:q}]);
    setLoading(true);
    try {
      const gt = guidelines.map((g,i) => "\n===== 지침 "+(i+1)+": "+g.name+" =====\n"+g.text).join("\n\n");
      const tr = gt.length > 80000 ? gt.slice(0,80000)+"\n\n[...일부 생략]" : gt;
      const wsName = activeWs?.name || "업무";

      // ★ 서버 API 프록시를 통해 호출 (API 키가 서버에 안전하게 보관됨)
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system: "당신은 '" + wsName + "' 업무 영역의 지침·규정·매뉴얼을 기반으로 사례 질문에 답변하는 전문 업무처리 안내 시스템입니다.\n\n역할:\n- 사용자가 특정 사례나 상황에 대해 질문하면, 업로드된 지침 문서에서 관련 조항과 근거를 찾아 정확하게 안내합니다.\n- 답변은 반드시 업로드된 지침의 내용을 근거로 합니다.\n\n답변 형식:\n1. 📋 **관련 지침 및 근거**: 해당 사례에 적용되는 지침명, 조항, 조문을 인용\n2. 📌 **처리 절차**: 단계별로 구체적인 처리 방법 안내\n3. ⚠️ **유의사항**: 주의할 점, 예외 상황, 기한 등\n4. 💡 **추가 안내**: 참고할 만한 관련 지침이나 부서 연락처 등\n\n규칙:\n- 지침에 없는 내용은 \"해당 지침에서 관련 내용을 찾을 수 없습니다\"라고 명확히 안내\n- 여러 지침이 관련될 경우 모두 언급\n- 지침 간 충돌이 있으면 이를 알려주고 상위 지침 우선 원칙 안내\n- 한국어로 답변",
          messages: [{ role: "user", content: "다음은 업로드된 지침 문서들입니다:\n" + tr + "\n\n---\n\n사례 질문: " + q }],
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "서버 오류 (" + res.status + ")");
      }

      const data = await res.json();
      const answer = data.content?.map(x => x.type === "text" ? x.text : "").filter(Boolean).join("\n") || "답변 생성 실패";
      setMessages(prev => [...prev, { role: "assistant", content: answer }]);
    } catch(err) {
      setMessages(prev => [...prev, { role: "assistant", content: "❌ 오류: " + err.message }]);
    }
    setLoading(false);
  };

  const formatMessage = (text) => text.split("\n").map((line,i) => {
    let p = line.replace(/\*\*(.*?)\*\*/g,"<strong>$1</strong>").replace(/`(.*?)`/g,'<code style="background:'+COLORS.surfaceAlt+';padding:2px 5px;border-radius:4px;font-size:0.9em">$1</code>');
    if (line.match(/^#{1,3}\s/)) { const lv=line.match(/^(#{1,3})/)[1].length; return <div key={i} style={{fontSize:{1:"1.15em",2:"1.05em",3:"1em"}[lv],fontWeight:700,marginTop:14,marginBottom:6,color:wsColor}} dangerouslySetInnerHTML={{__html:p.replace(/^#{1,3}\s/,"")}}/>; }
    if (line.match(/^[-•]\s/)||line.match(/^\d+\.\s/)) return <div key={i} style={{paddingLeft:16,marginBottom:3,position:"relative"}}><span style={{position:"absolute",left:0,color:COLORS.accent}}>•</span><span dangerouslySetInnerHTML={{__html:p.replace(/^[-•]\s/,"").replace(/^\d+\.\s/,"")}}/></div>;
    if (!line.trim()) return <div key={i} style={{height:6}}/>;
    return <div key={i} style={{marginBottom:3}} dangerouslySetInnerHTML={{__html:p}}/>;
  });

  const Modal = ({title, onClose, children}) => (
    <div style={{position:"fixed",inset:0,zIndex:1000,background:"rgba(0,0,0,0.4)",display:"flex",alignItems:"center",justifyContent:"center",padding:16}} onClick={onClose}>
      <div style={{background:COLORS.surface,borderRadius:16,padding:24,maxWidth:420,width:"100%",boxShadow:"0 8px 32px rgba(0,0,0,0.15)"}} onClick={e=>e.stopPropagation()}>
        <h3 style={{margin:"0 0 16px",fontSize:"1.05em",fontWeight:700,color:COLORS.text}}>{title}</h3>
        {children}
      </div>
    </div>
  );

  if (!dataLoaded) return (
    <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100vh",background:COLORS.bg,fontFamily:"'Noto Sans KR',sans-serif"}}>
      <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;600;700&display=swap" rel="stylesheet"/>
      <div style={{textAlign:"center"}}><div style={{fontSize:"2.5em",marginBottom:16}}>📋</div><p style={{color:COLORS.textSecondary}}>불러오는 중...</p><LoadingDots/></div>
    </div>
  );

  const isMobile = window.innerWidth < 768;

  return (
    <div style={{display:"flex",height:"100vh",fontFamily:"'Noto Sans KR','Pretendard',sans-serif",background:COLORS.bg,color:COLORS.text}}>
      <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;600;700&display=swap" rel="stylesheet"/>

      {(showNewWs || editWs) && (
        <Modal title={editWs ? "워크스페이스 수정" : "새 워크스페이스"} onClose={() => { setShowNewWs(false); setEditWs(null); }}>
          <div style={{marginBottom:14}}>
            <label style={{fontSize:"0.8em",fontWeight:600,color:COLORS.textSecondary,display:"block",marginBottom:6}}>업무 영역 이름</label>
            <input ref={nameInputRef} defaultValue={editWs?.name||""} placeholder="예: 학생안전, 복무관리, 교육과정..."
              style={{width:"100%",padding:"10px 14px",border:"1.5px solid "+COLORS.border,borderRadius:10,fontSize:"0.9em",outline:"none",boxSizing:"border-box",fontFamily:"inherit"}}
              onFocus={e=>e.target.style.borderColor=COLORS.primary} onBlur={e=>e.target.style.borderColor=COLORS.border}
              onKeyDown={e=>{ if(e.key==="Enter"&&!e.nativeEvent.isComposing) editWs?updateWorkspace():createWorkspace(); }}
              autoFocus
            />
          </div>
          <div style={{marginBottom:14}}>
            <label style={{fontSize:"0.8em",fontWeight:600,color:COLORS.textSecondary,display:"block",marginBottom:6}}>아이콘</label>
            <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
              {WORKSPACE_ICONS.map(ic => (<button key={ic} onClick={()=>setNewWsIcon(ic)} style={{width:36,height:36,borderRadius:8,border:newWsIcon===ic?"2px solid "+COLORS.primary:"2px solid "+COLORS.border,background:newWsIcon===ic?COLORS.primaryFaded:COLORS.surface,fontSize:"1.1em",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>{ic}</button>))}
            </div>
          </div>
          <div style={{marginBottom:20}}>
            <label style={{fontSize:"0.8em",fontWeight:600,color:COLORS.textSecondary,display:"block",marginBottom:6}}>색상</label>
            <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
              {WORKSPACE_COLORS.map(c => (<button key={c} onClick={()=>setNewWsColor(c)} style={{width:30,height:30,borderRadius:"50%",border:newWsColor===c?"3px solid "+c:"3px solid transparent",background:c,cursor:"pointer",opacity:newWsColor===c?1:0.5,transition:"all 0.15s"}}/>))}
            </div>
          </div>
          <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
            <button onClick={()=>{setShowNewWs(false);setEditWs(null)}} style={{padding:"8px 18px",borderRadius:8,border:"1px solid "+COLORS.border,background:COLORS.surface,cursor:"pointer",fontSize:"0.85em",fontFamily:"inherit"}}>취소</button>
            <button onClick={editWs?updateWorkspace:createWorkspace} style={{padding:"8px 18px",borderRadius:8,border:"none",background:COLORS.primary,color:"#fff",cursor:"pointer",fontSize:"0.85em",fontWeight:600,fontFamily:"inherit"}}>{editWs?"수정":"만들기"}</button>
          </div>
        </Modal>
      )}

      {showDeleteConfirm && (
        <Modal title="⚠️ 워크스페이스 삭제" onClose={()=>setShowDeleteConfirm(null)}>
          <p style={{fontSize:"0.85em",color:COLORS.textSecondary,lineHeight:1.7,margin:"0 0 20px"}}><strong>"{showDeleteConfirm.name}"</strong>의 모든 지침과 대화 기록이 영구 삭제됩니다.</p>
          <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
            <button onClick={()=>setShowDeleteConfirm(null)} style={{padding:"8px 18px",borderRadius:8,border:"1px solid "+COLORS.border,background:COLORS.surface,cursor:"pointer",fontSize:"0.85em",fontFamily:"inherit"}}>취소</button>
            <button onClick={()=>deleteWorkspace(showDeleteConfirm.id)} style={{padding:"8px 18px",borderRadius:8,border:"none",background:COLORS.danger,color:"#fff",cursor:"pointer",fontSize:"0.85em",fontWeight:600,fontFamily:"inherit"}}>삭제</button>
          </div>
        </Modal>
      )}

      {/* LEFT NAV */}
      <div style={{width:72,minWidth:72,background:"#1A1A1A",display:"flex",flexDirection:"column",alignItems:"center",paddingTop:12,gap:4,...(isMobile&&mobileView!=="nav"?{display:"none"}:{})}}>
        <div style={{fontSize:"0.55em",color:"#888",fontWeight:600,marginBottom:4,letterSpacing:1}}>업무</div>
        {workspaces.map(ws => (
          <div key={ws.id} style={{position:"relative",width:52}}>
            <button onClick={()=>switchWorkspace(ws.id)} style={{width:52,height:52,borderRadius:activeWsId===ws.id?14:26,border:"none",background:activeWsId===ws.id?ws.color:"#2A2A2A",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",transition:"all 0.2s",opacity:activeWsId===ws.id?1:0.6}} onMouseEnter={e=>{e.currentTarget.style.opacity="1";e.currentTarget.style.borderRadius="14px"}} onMouseLeave={e=>{if(activeWsId!==ws.id){e.currentTarget.style.opacity="0.6";e.currentTarget.style.borderRadius="26px"}}} title={ws.name}>
              <span style={{fontSize:"1.3em"}}>{ws.icon}</span>
            </button>
            {activeWsId===ws.id && <div style={{position:"absolute",left:-6,top:"50%",transform:"translateY(-50%)",width:4,height:28,borderRadius:2,background:"#fff"}}/>}
            <div style={{position:"absolute",top:-2,right:-2,display:"flex",gap:1}}>
              <button onClick={(e)=>{e.stopPropagation();setEditWs(ws);setNewWsIcon(ws.icon);setNewWsColor(ws.color)}} style={{width:16,height:16,borderRadius:4,border:"none",background:"rgba(255,255,255,0.15)",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",color:"#aaa",fontSize:"0.5em",opacity:0}} onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity="0"}><EditIcon/></button>
            </div>
          </div>
        ))}
        <button onClick={()=>setShowNewWs(true)} style={{width:52,height:52,borderRadius:26,border:"2px dashed #444",background:"transparent",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",color:"#666",transition:"all 0.2s",marginTop:4}} onMouseEnter={e=>{e.currentTarget.style.borderColor="#888";e.currentTarget.style.color="#aaa"}} onMouseLeave={e=>{e.currentTarget.style.borderColor="#444";e.currentTarget.style.color="#666"}} title="새 워크스페이스"><PlusIcon/></button>
        {isMobile && (<button onClick={()=>setMobileView("chat")} style={{marginTop:"auto",marginBottom:12,padding:"6px",background:"rgba(255,255,255,0.1)",border:"none",borderRadius:8,color:"#aaa",cursor:"pointer",fontSize:"0.7em"}}>💬</button>)}
      </div>

      {/* No workspace */}
      {!activeWsId ? (
        <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:16,...(isMobile&&mobileView==="nav"?{display:"none"}:{})}}>
          <div style={{fontSize:"3em"}}>🗂️</div>
          <h2 style={{color:COLORS.primary,fontWeight:700,margin:0}}>업무 영역을 만들어보세요</h2>
          <p style={{color:COLORS.textSecondary,fontSize:"0.9em",textAlign:"center",lineHeight:1.7}}>왼쪽 <strong>+</strong> 버튼을 눌러<br/>업무별 워크스페이스를 추가하세요</p>
          <button onClick={()=>setShowNewWs(true)} style={{padding:"12px 28px",background:COLORS.primary,color:"#fff",border:"none",borderRadius:12,fontSize:"0.95em",fontWeight:600,cursor:"pointer",fontFamily:"inherit",display:"flex",alignItems:"center",gap:8}}><PlusIcon/> 첫 번째 워크스페이스 만들기</button>
        </div>
      ) : (
        <>
          {/* SIDEBAR */}
          <div style={{width:isMobile?(mobileView==="sidebar"?"100%":0):300,minWidth:isMobile?(mobileView==="sidebar"?"100%":0):300,background:COLORS.surface,borderRight:"1px solid "+COLORS.border,display:"flex",flexDirection:"column",overflow:"hidden",transition:"all 0.2s",...(isMobile&&mobileView!=="sidebar"?{display:"none"}:{})}}>
            <div style={{padding:"16px 20px",borderBottom:"1px solid "+COLORS.border,background:wsColor,color:"#fff"}}>
              <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:2}}>
                <span style={{fontSize:"1.2em"}}>{activeWs?.icon}</span>
                <h2 style={{fontSize:"1em",fontWeight:700,margin:0,flex:1}}>{activeWs?.name}</h2>
                <button onClick={()=>setShowDeleteConfirm(activeWs)} style={{background:"rgba(255,255,255,0.15)",border:"none",borderRadius:6,padding:"3px 8px",cursor:"pointer",color:"#fff",fontSize:"0.65em",opacity:0.7}} onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity="0.7"}>삭제</button>
              </div>
              <p style={{fontSize:"0.75em",opacity:0.8,margin:0}}>지침 문서를 업로드하세요 · 💾 자동 저장</p>
            </div>
            <div style={{margin:12,padding:20,border:"2px dashed "+(dragOver?wsColor:COLORS.border),borderRadius:10,textAlign:"center",cursor:"pointer",background:dragOver?COLORS.primaryFaded:COLORS.surfaceAlt,transition:"all 0.2s"}} onDragOver={e=>{e.preventDefault();setDragOver(true)}} onDragLeave={()=>setDragOver(false)} onDrop={handleDrop} onClick={()=>fileInputRef.current?.click()}>
              <input ref={fileInputRef} type="file" accept=".pdf,.docx,.txt,.md" multiple style={{display:"none"}} onChange={e=>handleFiles(Array.from(e.target.files))}/>
              {uploading?(<div><div style={{width:20,height:20,border:"3px solid "+COLORS.border,borderTopColor:wsColor,borderRadius:"50%",animation:"ldSpin 0.8s linear infinite",margin:"0 auto 6px"}}/><style>{"@keyframes ldSpin{to{transform:rotate(360deg)}}"}</style><p style={{fontSize:"0.8em",color:COLORS.textSecondary,margin:0}}>처리 중...</p></div>):(<><div style={{fontSize:"1.5em",marginBottom:6}}>📄</div><p style={{fontSize:"0.8em",fontWeight:600,color:wsColor,margin:"0 0 2px"}}>클릭 또는 드래그</p><p style={{fontSize:"0.7em",color:COLORS.textMuted,margin:0}}>PDF, DOCX, TXT</p></>)}
            </div>
            <div style={{flex:1,overflowY:"auto",padding:"0 12px 12px"}}>
              {guidelines.length===0?(<div style={{textAlign:"center",padding:"24px 12px",color:COLORS.textMuted}}><p style={{fontSize:"0.8em"}}>업로드된 지침이 없습니다</p></div>):(<>
                <div style={{fontSize:"0.7em",color:COLORS.textMuted,padding:"6px 4px",fontWeight:600}}>지침 {guidelines.length}건</div>
                {guidelines.map(g=>(
                  <div key={g.id} style={{padding:"10px 12px",background:COLORS.surfaceAlt,borderRadius:8,marginBottom:6,display:"flex",alignItems:"flex-start",gap:8}}>
                    <div style={{color:wsColor,marginTop:2,flexShrink:0}}><FileIcon/></div>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontSize:"0.8em",fontWeight:600,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{g.name}</div>
                      <div style={{fontSize:"0.65em",color:COLORS.textMuted,marginTop:1}}>{(g.charCount/1000).toFixed(1)}K자 · {g.uploadedAt}</div>
                    </div>
                    <button onClick={()=>setGuidelines(prev=>prev.filter(x=>x.id!==g.id))} style={{background:"none",border:"none",cursor:"pointer",color:COLORS.textMuted,padding:3,borderRadius:4,display:"flex",alignItems:"center"}} onMouseEnter={e=>e.currentTarget.style.color=COLORS.danger} onMouseLeave={e=>e.currentTarget.style.color=COLORS.textMuted}><TrashIcon/></button>
                  </div>
                ))}
              </>)}
            </div>
            {isMobile&&(<button onClick={()=>setMobileView("chat")} style={{margin:12,padding:10,background:wsColor,color:"#fff",border:"none",borderRadius:8,fontWeight:600,cursor:"pointer",fontSize:"0.85em",fontFamily:"inherit"}}>💬 질문하기</button>)}
          </div>

          {/* CHAT */}
          <div style={{flex:1,display:"flex",flexDirection:"column",...(isMobile&&mobileView!=="chat"?{display:"none"}:{})}}>
            <div style={{padding:"12px 20px",borderBottom:"1px solid "+COLORS.border,background:COLORS.surface,display:"flex",alignItems:"center",gap:10}}>
              {isMobile&&(<><button onClick={()=>setMobileView("nav")} style={{background:COLORS.surfaceAlt,border:"none",padding:"5px 8px",borderRadius:6,cursor:"pointer",fontSize:"0.8em"}}>🗂️</button><button onClick={()=>setMobileView("sidebar")} style={{background:COLORS.surfaceAlt,border:"none",padding:"5px 8px",borderRadius:6,cursor:"pointer",fontSize:"0.8em"}}>📄</button></>)}
              <div style={{flex:1}}>
                <h2 style={{margin:0,fontSize:"1em",fontWeight:700,color:wsColor,display:"flex",alignItems:"center",gap:6}}><span>{activeWs?.icon}</span> {activeWs?.name}</h2>
                <p style={{margin:0,fontSize:"0.7em",color:COLORS.textMuted}}>사례를 설명하면 지침 기반으로 안내합니다</p>
              </div>
              <div style={{display:"flex",gap:6,alignItems:"center"}}>
                {messages.length>0&&(<button onClick={()=>{setMessages([]);deleteData("ws-m-"+activeWsId)}} style={{background:"none",border:"1px solid "+COLORS.border,borderRadius:6,padding:"3px 8px",cursor:"pointer",fontSize:"0.65em",color:COLORS.textMuted,fontFamily:"inherit"}} onMouseEnter={e=>{e.currentTarget.style.borderColor=COLORS.danger;e.currentTarget.style.color=COLORS.danger}} onMouseLeave={e=>{e.currentTarget.style.borderColor=COLORS.border;e.currentTarget.style.color=COLORS.textMuted}}>대화 지우기</button>)}
                <div style={{fontSize:"0.65em",padding:"3px 8px",borderRadius:16,background:guidelines.length>0?COLORS.primaryFaded:COLORS.dangerBg,color:guidelines.length>0?wsColor:COLORS.danger,fontWeight:600}}>지침 {guidelines.length}</div>
              </div>
            </div>
            <div style={{flex:1,overflowY:"auto",padding:"20px"}}>
              {messages.length===0&&(
                <div style={{textAlign:"center",padding:"48px 20px",maxWidth:480,margin:"0 auto"}}>
                  <div style={{width:56,height:56,borderRadius:"50%",background:COLORS.primaryFaded,display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 16px",fontSize:"1.6em"}}>{activeWs?.icon}</div>
                  <h3 style={{color:wsColor,fontWeight:700,marginBottom:6,fontSize:"1.05em"}}>{activeWs?.name} 사례 질문</h3>
                  <p style={{fontSize:"0.82em",color:COLORS.textSecondary,lineHeight:1.7}}>업로드된 지침을 기반으로<br/>처리 절차와 근거를 안내합니다</p>
                  {guidelines.length>0&&(<div style={{marginTop:10,padding:"6px 12px",borderRadius:8,background:COLORS.primaryFaded,fontSize:"0.75em",color:wsColor,display:"inline-block"}}>✅ 지침 {guidelines.length}건 등록됨</div>)}
                </div>
              )}
              {messages.map((msg,i)=>(
                <div key={i} style={{marginBottom:14,display:"flex",justifyContent:msg.role==="user"?"flex-end":"flex-start"}}>
                  <div style={{maxWidth:msg.role==="user"?"70%":"85%",padding:msg.role==="user"?"9px 14px":"14px 18px",borderRadius:msg.role==="user"?"14px 14px 4px 14px":"14px 14px 14px 4px",background:msg.role==="user"?wsColor:COLORS.surface,color:msg.role==="user"?"#fff":COLORS.text,fontSize:"0.85em",lineHeight:1.7,boxShadow:msg.role==="assistant"?"0 1px 3px rgba(0,0,0,0.05)":"none",border:msg.role==="assistant"?"1px solid "+COLORS.border:"none"}}>
                    {msg.role==="assistant"?formatMessage(msg.content):msg.content}
                  </div>
                </div>
              ))}
              {loading&&(<div style={{display:"flex",justifyContent:"flex-start",marginBottom:14}}><div style={{padding:"10px 18px",borderRadius:"14px 14px 14px 4px",background:COLORS.surface,border:"1px solid "+COLORS.border}}><div style={{fontSize:"0.75em",color:COLORS.textMuted,marginBottom:3}}>분석 중...</div><LoadingDots/></div></div>)}
              <div ref={chatEndRef}/>
            </div>
            <div style={{padding:"12px 20px",borderTop:"1px solid "+COLORS.border,background:COLORS.surface}}>
              <div style={{display:"flex",gap:8,alignItems:"flex-end",maxWidth:760,margin:"0 auto"}}>
                <textarea ref={textareaRef} value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();askQuestion()}}}
                  placeholder="사례 상황을 설명하세요..." rows={1}
                  style={{flex:1,padding:"10px 14px",border:"1.5px solid "+COLORS.border,borderRadius:10,fontSize:"0.88em",fontFamily:"inherit",resize:"none",outline:"none",minHeight:42,maxHeight:110,lineHeight:1.5,transition:"border-color 0.2s"}}
                  onFocus={e=>e.target.style.borderColor=wsColor} onBlur={e=>e.target.style.borderColor=COLORS.border}
                  onInput={e=>{e.target.style.height="auto";e.target.style.height=Math.min(e.target.scrollHeight,110)+"px"}}
                />
                <button onClick={askQuestion} disabled={loading||!input.trim()} style={{width:42,height:42,borderRadius:10,border:"none",background:loading||!input.trim()?COLORS.surfaceAlt:wsColor,color:loading||!input.trim()?COLORS.textMuted:"#fff",cursor:loading||!input.trim()?"not-allowed":"pointer",display:"flex",alignItems:"center",justifyContent:"center",transition:"all 0.2s",flexShrink:0}}><SendIcon/></button>
              </div>
              <p style={{textAlign:"center",fontSize:"0.63em",color:COLORS.textMuted,margin:"6px 0 0"}}>💾 자동 저장 · Enter 전송 · Shift+Enter 줄바꿈</p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

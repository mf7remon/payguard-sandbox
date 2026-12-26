// The UI is mounted by the Next.js client page. No credentials or real money are used.
const ICONS = {
  shield:'<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  send:'<path d="m22 2-7 20-4-9-9-4 20-7Z"/><path d="M22 2 11 13"/>',
  arrows:'<path d="M4 7h16m-4-4 4 4-4 4M20 17H4m4-4-4 4 4 4"/>',
  alert:'<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="M12 8v4m0 4h.01"/>',
  wallet:'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="m3 8 12-5m6 9h-6a2 2 0 0 0 0 4h6M16 14h.01"/>',
  chevron:'<path d="m9 18 6-6-6-6"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  refresh:'<path d="M20 7a9 9 0 0 0-15-2L3 8m0-6v6h6M4 17a9 9 0 0 0 15 2l2-3m0 6v-6h-6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  trend:'<path d="m3 17 6-6 4 4 8-8m-6 0h6v6"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m16 16 4 4"/>',
  external:'<path d="M7 17 17 7M7 7h10v10"/>',
  x:'<path d="m6 6 12 12M6 18 18 6"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v3h16v-3"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  filter:'<path d="M4 7h16M7 12h10m-7 5h4"/>',
  activity:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
  eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  book:'<path d="M4 19V5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1-2-2Zm0 0a2 2 0 0 1 2-2h13M8 7h7m-7 4h7"/>',
  device:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
  users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  logout:'<path d="M10 17l5-5-5-5m5 5H3m12-9h5a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-5"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18Z"/>',
};
const ic=(name, size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]||''}</svg>`;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cash=(n,dec=2)=>'৳'+Number(n||0).toLocaleString('en-US',{minimumFractionDigits:dec,maximumFractionDigits:dec});
const date=v=>v?new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Dhaka',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:true}).format(new Date(v)):'—';
const short=v=>String(v||'').slice(0,8).toUpperCase();
const initials=v=>String(v||'?').split(' ').filter(Boolean).map(x=>x[0]).slice(0,2).join('').toUpperCase();
const statusMap={COMPLETED:['Completed','green'],FLAGGED:['Flagged','red'],OTP_REQUIRED:['Pending OTP','amber'],FAILED:['Failed','gray'],PENDING:['Pending','amber'],SAFE:['Safe','green'],FRAUD:['Fraud','red'],REVIEW_PENDING:['Awaiting review','amber'],REVIEW_RELEASED:['Approved & released','green'],REVIEW_REJECTED:['Rejected · fraud','red'],SAFE_NOT_RELEASED:['Safe · not released','gray']};
const status=v=>`<span class="pill ${statusMap[v]?.[1]||'gray'}"><i></i>${esc(statusMap[v]?.[0]||v)}</span>`;
const reviewOutcome=t=>!t.riskFlag?null:t.riskFlag.status==='FRAUD'?'REVIEW_REJECTED':t.riskFlag.status==='SAFE'?(t.status==='COMPLETED'?'REVIEW_RELEASED':'SAFE_NOT_RELEASED'):'REVIEW_PENDING';
const paymentStatus=t=>reviewOutcome(t)||t.status;
const reviewMessage=t=>paymentStatus(t)==='REVIEW_RELEASED'?'Operator approved and released this payment.':paymentStatus(t)==='REVIEW_REJECTED'?'Fraud confirmed. Transfer rejected; no funds moved.':paymentStatus(t)==='SAFE_NOT_RELEASED'?'Previously marked safe; no funds were released.':'Transfer blocked pending operator review. No funds have moved.';
const riskLevel=v=>Number(v)>=70?'HIGH':Number(v)>=30?'MEDIUM':'LOW';
const riskColor=v=>Number(v)>=70?'red':Number(v)>=30?'amber':'green';
const rscore=v=>`<span class="risk-mini ${riskColor(v)}"><i></i>${esc(v??0)}<span>/100</span></span>`;
const nav=[['overview','grid','Overview'],['transfer','send','Send money'],['transactions','arrows','Transactions'],['risk','alert','Risk review'],['wallets','wallet','Wallets'],['accounts','users','Accounts']];
const titleMap=Object.fromEntries(nav.map(([id,,title])=>[id,title]));
const asPage=()=>{let p=location.hash.slice(1);return nav.some(([id])=>id===p)?p:'overview'};

export function mountPayGuard(root){
  const listKinds=['wallets','accounts','transactions','risk'];
  const state={
    page:asPage(), data:null, loading:true, error:'', updated:0, mobile:false,
    actor:null, authLoading:true, authMode:'login', authError:'', authEmail:'', authName:'', authBusy:false, accounts:[], accountsLoading:false, accountsError:'', accountDraft:{name:'',email:'',error:''},
    views:freshLists(),lookup:freshLookup(),selected:{sender:null,receiver:null},query:'', filter:'ALL', reviewFilter:'PENDING', dialog:null, notice:null, busy:false,
    form:{senderId:'wallet-001',receiverId:'wallet-002',amount:'100',deviceId:'demo-device-01',ipAddress:'192.0.2.10',simulatedTime:'',scenario:'normal'},
    result:null, lastRequest:null, otp:'', otpError:'', otpDeadline:0, replay:null, uncertain:false
  };
  let destroyed=false, refreshId=0, timer, syncTimer, syncController=null;
  const AUTO_SYNC_MS=5000;
  const snap=()=>state.data||{wallets:[],recipients:[],transactions:[],chartData:[],metrics:{}};
  const operator=()=>state.actor?.role==='OPERATOR';
  const directory=()=>snap().recipients||snap().wallets;
  const wallet=id=>snap().wallets.find(w=>w.id===id)||state.views.wallets.items.find(w=>w.id===id)||state.lookup.sender.items.find(w=>w.id===id)||Object.values(state.selected).find(w=>w?.id===id)||directory().find(w=>w.id===id)||state.lookup.receiver.items.find(w=>w.id===id);
  const editable=()=>!state.busy&&!state.uncertain&&state.result?.status!=='OTP_REQUIRED';
  const visibleNav=()=>operator()?nav:nav.filter(([id])=>!['risk','accounts'].includes(id)).map(([id,icon,label])=>[id,icon,id==='wallets'?'My wallet':label]);
  const allowedPage=p=>visibleNav().some(([id])=>id===p)?p:'overview';
  const pendingFlags=()=>snap().pendingReviews||snap().transactions.filter(t=>t.riskFlag?.status==='PENDING');
  const pendingCount=()=>snap().reviewCounts?.PENDING??pendingFlags().length;
  const findTx=id=>[...(snap().extraTransactions||[]),...state.views.risk.items,...state.views.transactions.items,...pendingFlags(),...snap().transactions].find(t=>t.id===id);
  const request=async(path,method='GET',body,key,signal)=>{
    const requestActor=state.actor;
    const headers={};
    if(body!==undefined)headers['Content-Type']='application/json';
    if(key)headers['Idempotency-Key']=key;
    const res=await fetch('/api/'+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',credentials:'same-origin',...(signal?{signal}:{})});
    let data;try{data=await res.json()}catch{throw Error('The server returned an unreadable response. Try refreshing.')}
    if(res.status===401&&state.actor&&state.actor===requestActor&&!signal?.aborted&&!path.startsWith('auth/')){
      clearSession('Your session has expired. Please sign in again.');
    }
    return {code:res.status,data};
  };
  function canAutoSync(){
    if(destroyed||!state.actor||state.authLoading||state.authBusy||state.loading||state.busy||document.hidden)return false;
    if(state.dialog&&state.dialog.type!=='detail')return false;
    // Full-render UI: don't replace active inputs, selections or partially edited forms.
    const active=document.activeElement;
    return !(active&&root.contains(active)&&active.matches?.('input, select, textarea, [contenteditable="true"]'));
  }
  function announceReview(previous,current){
    if(operator()||!previous)return false;
    const old=new Map(previous.transactions.map(t=>[t.id,t]));
    const changed=current.transactions.filter(t=>{
      const earlier=old.get(t.id);
      return earlier?.riskFlag?.status==='PENDING'&&['SAFE','FRAUD'].includes(t.riskFlag?.status);
    });
    if(!changed.length)return false;
    if(changed.length>1)toast(changed.length+' payment reviews updated. Check Transactions.');
    else {
      const t=changed[0];
      if(t.status==='COMPLETED'&&t.riskFlag.status==='SAFE')toast('Payment '+short(t.id)+' approved & released. Wallet balance updated.');
      else if(t.riskFlag.status==='FRAUD')toast('Payment '+short(t.id)+' rejected by risk review. No funds moved.','error');
      else toast('Payment '+short(t.id)+' review updated. Check Transactions.');
    }
    return true;
  }
  async function load({background=false}={}){
    if(!state.actor||destroyed)return;
    if(background&&(!canAutoSync()||syncController))return;
    const actor=state.actor,id=++refreshId;
    // Foreground actions win over an in-flight background fetch.
    if(!background&&syncController)syncController.abort();
    let controller=null,timeout;
    if(background){
      controller=new AbortController();
      syncController=controller;
      timeout=setTimeout(()=>controller.abort(),12000);
    }else{
      state.loading=true;state.error='';render();
    }
    let shouldRender=!background;
    try{
      const params=new URLSearchParams({sender:state.form.senderId||'',receiver:state.form.receiverId||'',tracked:state.result?.transactionId||'',detail:state.dialog?.id||''});
      const r=await request('transactions?'+params.toString(),'GET',undefined,undefined,controller?.signal);
      if(destroyed||id!==refreshId||state.actor!==actor||controller?.signal.aborted)return;
      if(background&&!canAutoSync())return;
      if(r.code!==200||!r.data.success)throw Error(r.data.message||'Could not load the payment network.');
      // Auth cookies are shared across tabs of one browser profile. Never render a
      // different account's response into this account's existing workspace.
      if(r.data.account?.id&&r.data.account.id!==actor.id){
        clearSession('Your sign-in changed in another tab. Please sign in again.');
        return;
      }
      const previous=state.data;
      const changed=!previous||JSON.stringify(previous)!==JSON.stringify(r.data);
      const hadError=!!state.error;
      state.data=r.data;state.updated=Date.now();state.error='';
      if(state.result?.status==='FLAGGED'&&state.result.transactionId){
        const reviewed=[...(r.data.extraTransactions||[]),...r.data.transactions].find(t=>t.id===state.result.transactionId);
        if(reviewed?.riskFlag)state.result={...state.result,status:reviewed.status,success:reviewed.status==='COMPLETED',reviewStatus:reviewed.riskFlag.status,
          message:reviewMessage(reviewed),senderId:reviewed.senderId,receiverId:reviewed.receiverId,amount:reviewed.amount,
          riskScore:reviewed.riskScore,reasons:reviewed.riskReasons,auditHash:reviewed.auditHash,createdAt:reviewed.createdAt};
      }
      if(!wallet(state.form.senderId)||!operator())state.form.senderId=state.actor.walletId||r.data.wallets[0]?.id||'';
      if(!wallet(state.form.receiverId)||state.form.receiverId===state.form.senderId)state.form.receiverId=directory().find(w=>w.id!==state.form.senderId)?.id||'';
      shouldRender=shouldRender||changed||hadError;
      if(background&&changed&&announceReview(previous,r.data))shouldRender=false;
    }catch(e){
      if(!destroyed&&id===refreshId&&state.actor===actor){
        if(!background||canAutoSync()){
          const message=controller?.signal.aborted?'Live sync timed out. Retrying automatically.':e.message||'Connection failed.';
          shouldRender=shouldRender||state.error!==message;
          state.error=message;
        }
      }
    }finally{
      if(controller){
        clearTimeout(timeout);
        if(syncController===controller)syncController=null;
      }
      if(id===refreshId&&!destroyed&&state.actor===actor){
        if(!background)state.loading=false;
        if(shouldRender)render();
      }
    }
  }
  function autoSync(){if(canAutoSync()){void load({background:true});void loadList(currentList(),true)}}
  function resumeSync(){if(!document.hidden)autoSync()}
  function go(page){
    page=allowedPage(page);
    state.page=page;state.mobile=false;state.dialog=null;location.hash=page;render();
    void loadList(currentList());
    autoSync();
    window.scrollTo({top:0,behavior:'instant'});
  }
  function toast(text,type='success'){state.notice={text,type};render();setTimeout(()=>{if(state.notice?.text===text){state.notice=null;root.querySelector('.toast')?.remove()}},5000)}
  function action(label,icon,action,kind='secondary',extra=''){return `<button type="button" class="btn ${kind}" data-action="${action}" ${extra}>${ic(icon,17)}<span>${esc(label)}</span></button>`}
  function avatar(w){return `<span class="avatar a${(String(w?.id||'').charCodeAt(String(w?.id||'').length-1)||0)%5}">${esc(initials(w?.name))}</span>`}
  function person(w){return `<div class="person">${avatar(w)}<div><strong>${esc(w?.name||'Unknown wallet')}</strong><small>${esc(w?.phone||'')}</small></div></div>`}
  function shell(content){
    return `<div class="shell"><aside class="sidebar ${state.mobile?'open':''}">
      <a class="brand" href="#overview" aria-label="PayGuard overview"><span class="brand-mark">${ic('shield',25)}</span><div><b>pay<span>guard</span><sup>.</sup></b><small>SANDBOX</small></div></a>
      <div class="workspace"><div class="workspace-icon">${ic('grid',19)}</div><div><strong>${operator()?'Payment workspace':'Personal workspace'}</strong><small>${operator()?'Operator access':'Customer access'}</small></div></div>
      <div class="nav-caption">WORKSPACE</div><nav>${visibleNav().map(([id,icon,label])=>`<button type="button" data-action="nav" data-page="${id}" class="nav-item ${state.page===id?'active':''}" ${state.page===id?'aria-current="page"':''}>${ic(icon,19)}<span>${label}</span>${id==='risk'&&pendingCount()?`<em>${pendingCount()}</em>`:''}${state.page===id?`<span class="nav-indicator"></span>`:''}</button>`).join('')}</nav>
      <div class="sidebar-bottom"><div class="environment"><span class="env-symbol">${ic('lock',18)}</span><div><strong>Sandbox mode</strong><small>Simulated funds only</small></div></div><button class="nav-item signout-btn" data-action="signout" ${state.busy?'disabled':''}>${ic('logout',19)}<span>Sign out</span></button><div class="side-foot"><span>PAYGUARD v0.5</span><span class="mini-dot"></span></div></div>
    </aside>${state.mobile?'<button class="mobile-backdrop" data-action="menu" aria-label="Close navigation"></button>':''}
    <div class="main-shell"><header class="topbar"><div class="crumb"><button class="iconbtn menu-btn" data-action="menu" aria-label="Open navigation">${ic('menu')}</button><span>Workspace</span>${ic('chevron',14)}<b>${esc(!operator()&&state.page==='wallets'?'My wallet':titleMap[state.page])}</b></div><div class="top-actions">
      <span class="sync ${state.error?'offline':''}" title="Automatic data refresh every five seconds while active"><i></i>${state.loading?'Syncing…':state.error?'Sync retrying':state.updated?'Live sync':'Waiting'}</span>
      <button class="iconbtn refresh-btn" aria-label="Refresh live data" title="Refresh data" data-action="refresh" ${state.loading?'disabled':''}>${ic('refresh',18)}</button><span class="top-divider"></span><div class="profile"><span class="profile-avatar">${esc(initials(state.actor?.name))}</span><div><b>${esc(state.actor?.name)}</b><small>${operator()?'Operator':'Customer'} access</small></div></div>
    </div></header>
    <main class="main-content" id="main-content">${state.error?`<div class="error-banner">${ic('info')}<span>${esc(state.error)}</span>${action('Retry','refresh','refresh')}</div>`:''}${!state.data&&state.loading?'<div class="loading-panel"><span class="loader"></span><h2>Connecting to PayGuard</h2><p>Fetching wallet and transaction data…</p></div>':content}
    <footer><span>PayGuard Sandbox · Simulated payments</span><span>${ic('lock',14)} No real funds are processed</span></footer></main></div>
    ${state.dialog?dialog():''}${state.notice?`<div role="status" class="toast ${state.notice.type}">${ic(state.notice.type==='success'?'check':'info',19)}${esc(state.notice.text)}<button class="iconbtn" aria-label="Dismiss notification" data-action="dismiss">${ic('x',16)}</button></div>`:''}</div>`;
  }
  function clearSession(message=''){
    refreshId++;
    syncController?.abort();
    cancelQueries();state.views=freshLists();state.lookup=freshLookup();state.selected={sender:null,receiver:null};
    state.actor=null;state.data=null;state.accounts=[];state.accountsError='';state.accountsLoading=false;
    state.loading=false;state.updated=0;state.dialog=null;state.notice=null;state.busy=false;
    state.authLoading=false;state.authMode='login';state.authError=message;state.authEmail='';state.authName='';state.page='overview';
    state.query='';state.filter='ALL';state.reviewFilter='PENDING';
    state.form={senderId:'wallet-001',receiverId:'wallet-002',amount:'100',deviceId:'demo-device-01',ipAddress:'192.0.2.10',simulatedTime:'',scenario:'normal'};
    clearPayment();render();
  }
  async function initializeSession(){
    try {
      const result=await request('auth/me');
      if(destroyed)return;
      if(result.code===200&&result.data.account){state.actor=result.data.account;state.page=allowedPage(asPage());state.authLoading=false;await load();await loadList(currentList());}
      else if(result.code!==401){state.authError=result.data.message||'Could not connect to the account service.'}
    }catch(e){state.authError=e.message||'Could not connect to the account service.'}
    finally{state.authLoading=false;render()}
  }
  async function submitAuth(form){
    if(state.authBusy)return;
    const fd=new FormData(form);
    const registration=state.authMode==='register';
    const body={email:String(fd.get('email')||'').trim(),password:String(fd.get('password')||''),...(registration?{name:String(fd.get('name')||'').trim()}:{})};
    state.authEmail=body.email;if(registration)state.authName=body.name;
    state.authBusy=true;state.authError='';render();
    try{
      const result=await request('auth/'+(registration?'register':'login'),'POST',body);
      if(result.code!==200||!result.data.account)throw Error(result.data.message||'Sign-in failed.');
      state.actor=result.data.account;state.authName='';state.authError='';state.data=null;state.loading=true;state.accounts=[];clearPayment();
      state.page='overview';location.hash='overview';await load();
      if(registration)toast('Your account is ready. Demo wallet credited with ৳10,000.');
    }catch(e){state.authError=e.message||'Unable to continue.'}
    finally{state.authBusy=false;render()}
  }
  async function signout(){
    if(state.busy||state.authBusy)return;
    state.authBusy=true;
    try{const result=await request('auth/logout','POST');if(result.code!==200)throw Error(result.data.message||'Could not sign out.');clearSession();location.hash='overview'}
    catch(e){toast(e.message,'error')}
    finally{state.authBusy=false;render()}
  }
  function authPage(){
    const registration=state.authMode==='register';
    return `<main class="auth-shell"><section class="auth-brand-panel"><a class="brand auth-brand" href="#overview"><span class="brand-mark">${ic('shield',29)}</span><div><b>pay<span>guard</span><sup>.</sup></b><small>SANDBOX</small></div></a><div class="auth-brand-content"><span class="auth-chip"><i></i> SIMULATED PAYMENT NETWORK</span><h1>Payments with<br><span>confidence.</span></h1><p>Explore account-based payments, explainable fraud decisions and balanced digital ledgers in one workspace.</p><div class="auth-preview-card"><span class="auth-preview-icon">${ic('shield',26)}</span><div><small>Sandbox account</small><strong>Payment workspace</strong></div><span class="auth-approved">${ic('check',15)} Account-based access</span></div><div class="auth-points"><span>${ic('lock',18)} Account access</span><span>${ic('activity',18)} Risk scoring</span><span>${ic('book',18)} Ledger integrity</span></div></div><div class="auth-panel-footer">Simulated funds · No real payments</div></section><section class="auth-form-panel"><div class="auth-form-wrap">${state.authLoading?`<div class="loading-panel"><span class="loader"></span><h2>Connecting to PayGuard</h2><p>Checking your session…</p></div>`:`<div class="auth-mobile-brand"><span class="brand-mark">${ic('shield',23)}</span><b>payguard.</b></div><div class="eyebrow"><span></span> PAYGUARD WORKSPACE</div><h2>${registration?'Create your account':'Welcome back'}</h2><p class="auth-intro">${registration?'Open a demo wallet and start exploring payments.':'Sign in to your payment workspace.'}</p><div class="auth-tabs"><button type="button" class="${registration?'':'selected'}" data-action="auth-mode" data-id="login" ${state.authBusy?'disabled':''}>Sign in</button><button type="button" class="${registration?'selected':''}" data-action="auth-mode" data-id="register" ${state.authBusy?'disabled':''}>Create account</button></div>${registration?`<div class="auth-credit"><span class="metric-icon green">${ic('wallet',21)}</span><div><b>৳10,000 demo opening balance</b><small>Your wallet address is generated automatically.</small></div></div>`:''}<form id="auth-form" class="auth-form">${registration?`<label for="auth-name">Name</label><input id="auth-name" name="name" maxlength="80" minlength="2" required value="${esc(state.authName)}" placeholder="Demo account name" autocomplete="name">`:''}<label for="auth-email">Email address</label><div class="auth-input">${ic('mail',19)}<input id="auth-email" name="email" type="email" maxlength="254" required value="${esc(state.authEmail)}" placeholder="you@example.test" autocomplete="username"></div><label for="auth-password">Password</label><div class="auth-input">${ic('lock',19)}<input id="auth-password" name="password" type="password" required minlength="${registration?8:1}" maxlength="128" placeholder="${registration?'At least 8 characters':'Enter your password'}" autocomplete="${registration?'new-password':'current-password'}"></div>${state.authError?`<div class="auth-error" role="alert">${ic('info',18)}${esc(state.authError)}</div>`:''}<button class="btn primary full auth-submit" type="submit" ${state.authBusy?'disabled':''}>${state.authBusy?'Please wait…':registration?'Create demo account':'Sign in'} ${ic('arrow',19)}</button></form><div class="auth-footnote">${ic('info',17)} Use fictional details and a password you do not use elsewhere. Email verification and password recovery are outside this sandbox.</div>`}</div></section></main>`;
  }
  function freshList(kind){return {filters:{q:'',from:'',to:'',min:'',max:'',riskMin:'',riskMax:'',sort:'',status:'ALL',role:'ALL',review:kind==='risk'?'PENDING':'ALL'},page:1,items:[],total:0,pages:1,pageSize:20,loading:false,loaded:false,error:'',seq:0,controller:null,timer:null}}
  function freshLists(){return Object.fromEntries(listKinds.map(k=>[k,freshList(k)]))}
  function freshLookup(){return {sender:{q:'',items:[],loading:false,error:'',seq:0,controller:null,timer:null},receiver:{q:'',items:[],loading:false,error:'',seq:0,controller:null,timer:null}}}
  const currentList=()=>listKinds.includes(state.page)&&(operator()||state.page==='transactions')?state.page:null;
  const listFor=k=>state.views[k];
  function cancelQueries(){
    for(const v of [...Object.values(state.views),...Object.values(state.lookup)]){v.controller?.abort();clearTimeout(v.timer)}
  }
  function verifyResponseAccount(r,actor){
    if(state.actor!==actor||destroyed)return false;
    if(r.data.account?.id&&r.data.account.id!==actor.id){clearSession('Your sign-in changed in another tab. Please sign in again.');return false}
    return true;
  }
  async function loadList(kind=currentList(),background=false){
    if(!kind||!state.actor||destroyed||(!operator()&&kind!=='transactions'))return;
    const view=listFor(kind),actor=state.actor;
    if(background&&(view.controller||view.loading||view.timer||!canAutoSync()))return;
    clearTimeout(view.timer);view.timer=null;view.controller?.abort();
    const controller=new AbortController(),seq=++view.seq;view.controller=controller;
    const p=new URLSearchParams({kind,page:String(view.page),size:'20'});
    for(const [k,v] of Object.entries(view.filters))if(v!==''&&v!==undefined)p.set(k,v);
    if(!background){view.loading=true;view.error='';if(state.page===kind)render()}
    const timeout=setTimeout(()=>controller.abort(),15000);
    let redraw=!background;
    try{
      const r=await request('browse?'+p.toString(),'GET',undefined,undefined,controller.signal);
      if(seq!==view.seq||controller.signal.aborted||!verifyResponseAccount(r,actor))return;
      if(r.code!==200||!r.data.success)throw Error(r.data.message||'Could not load records.');
      if(background&&!canAutoSync())return;
      const next={items:r.data.items,page:r.data.page,pages:r.data.pages,total:r.data.total,pageSize:r.data.pageSize};
      const changed=!view.loaded||JSON.stringify([view.items,view.total,view.page,view.pages])!==JSON.stringify([next.items,next.total,next.page,next.pages])||!!view.error;
      Object.assign(view,next);view.loaded=true;view.error='';redraw=redraw||changed;
    }catch(e){if(seq===view.seq&&state.actor===actor&&(!background||canAutoSync())){const msg=controller.signal.aborted?'Records request timed out. Try again.':String(e.message||'Could not load records.');redraw=redraw||view.error!==msg;view.error=msg}}
    finally{
      clearTimeout(timeout);
      if(seq===view.seq&&state.actor===actor){view.controller=null;view.loading=false;if(redraw&&state.page===kind&&!destroyed)render()}
    }
  }
  function setListFilter(name,value,debounce=false){
    const kind=currentList();if(!kind)return;
    const view=listFor(kind);
    if(!(name in view.filters))return;
    view.filters[name]=value;view.page=1;view.loaded=false;view.error='';view.seq++;view.controller?.abort();view.controller=null;clearTimeout(view.timer);
    if(debounce){view.loading=true;view.timer=setTimeout(()=>{view.timer=null;loadList(kind)},300)}
    else loadList(kind);
  }
  function filterPanel(kind){
    const v=listFor(kind).filters;
    const field=(k,label,type='text',extra='')=>`<label class="browse-field"><span>${label}</span><input name="list-${k}" type="${type}" value="${esc(v[k])}" ${extra}></label>`;
    const select=(k,label,opts)=>`<label class="browse-field"><span>${label}</span><select name="list-${k}">${opts.map(([x,l])=>`<option value="${x}" ${v[k]===x?'selected':''}>${l}</option>`).join('')}</select></label>`;
    const placeholder=kind==='wallets'?'Name, wallet ID, reference':kind==='accounts'?'Name, email, wallet reference':'ID, sender, recipient, amount';
    const dateFields=field('from','From date','date')+field('to','To date','date');
    const amountFields=field('min',kind==='wallets'?'Min balance':'Min amount','number','min="0" step="0.01" placeholder="Any"')+field('max',kind==='wallets'?'Max balance':'Max amount','number','min="0" step="0.01" placeholder="Any"');
    const order=kind==='wallets'?[['','Name A–Z'],['name-desc','Name Z–A'],['balance-desc','Highest balance'],['balance-asc','Lowest balance'],['newest','Newest wallets']]:kind==='accounts'?[['','Newest'],['oldest','Oldest'],['name-asc','Name A–Z']]:[['','Newest'],['oldest','Oldest'],['amount-desc','Highest amount'],['amount-asc','Lowest amount'],['risk-desc','Highest risk']];
    return `<div class="browse-controls"><div class="browse-search"><label class="search-input">${ic('search',19)}<input name="list-q" maxlength="100" value="${esc(v.q)}" placeholder="${placeholder}" aria-label="Search ${kind}"></label>${action('Clear','x','clear-filters','secondary')}</div><div class="browse-grid">${select('sort','Sort by',order)}${kind==='accounts'?select('role','Role',[['ALL','All roles'],['CUSTOMER','Customer'],['OPERATOR','Operator']]):''}${kind==='transactions'?select('status','Payment status',[['ALL','All statuses'],['COMPLETED','Completed'],['FLAGGED','Blocked / rejected'],['OTP_REQUIRED','Pending OTP'],['FAILED','Failed']]):''}${kind==='risk'?select('review','Review outcome',[['PENDING','Pending'],['ALL','All reviews'],['SAFE','Safe decisions'],['FRAUD','Rejected fraud']]):''}${dateFields}${kind!=='accounts'?amountFields:''}${kind==='transactions'||kind==='risk'?field('riskMin','Min risk','number','min="0" max="100" step="1" placeholder="Any"')+field('riskMax','Max risk','number','min="0" max="100" step="1" placeholder="Any"'):''}</div></div>`;
  }
  function pageFooter(kind){
    const v=listFor(kind),first=v.total?(v.page-1)*v.pageSize+1:0,last=v.total?Math.min(v.page*v.pageSize,v.total):0;
    return `<div class="pagination"><span>${v.loading?'Loading records…':v.loaded?'Showing '+first+'–'+last+' of '+v.total.toLocaleString()+' records':'Waiting for records'}</span><div><button class="btn secondary" data-action="list-prev" ${v.loading||v.page<=1?'disabled':''}>${ic('chevron',16)} Previous</button><span class="page-number">Page ${v.page} of ${v.pages}</span><button class="btn secondary" data-action="list-next" ${v.loading||v.page>=v.pages?'disabled':''}>Next ${ic('chevron',16)}</button></div></div>`;
  }
  function listContent(kind,content){
    const v=listFor(kind);
    if(v.error)return `<div class="auth-error account-error">${esc(v.error)} ${action('Retry','refresh','refresh-list')}</div>`;
    if(v.loading||!v.loaded)return '<div class="empty-state large"><span class="loader"></span><b>Loading records…</b></div>';
    return content;
  }
  async function lookupWallets(which){
    const picked=state.lookup[which],actor=state.actor;
    if(!actor||!editable()||(which==='sender'&&!operator())){picked.loading=false;picked.timer=null;return;}
    picked.controller?.abort();clearTimeout(picked.timer);picked.timer=null;
    const controller=new AbortController(),seq=++picked.seq;picked.controller=controller;picked.loading=true;picked.error='';render();
    const params=new URLSearchParams({kind:which==='sender'?'wallets':'recipients',q:picked.q,size:'20',...(which==='receiver'?{exclude:state.form.senderId}:{})});
    const timeout=setTimeout(()=>controller.abort(),12000);
    try{const r=await request('browse?'+params.toString(),'GET',undefined,undefined,controller.signal);if(seq!==picked.seq||controller.signal.aborted||!verifyResponseAccount(r,actor))return;if(r.code!==200||!r.data.success)throw Error(r.data.message||'Wallet search failed.');picked.items=r.data.items;picked.total=r.data.total}
    catch(e){if(seq===picked.seq&&state.actor===actor)picked.error=controller.signal.aborted?'Search timed out. Try again.':e.message}
    finally{clearTimeout(timeout);if(seq===picked.seq&&state.actor===actor){picked.loading=false;picked.controller=null;if(state.page==='transfer')render()}}
  }
  function setLookup(which,value){
    const picked=state.lookup[which];if(!picked||!editable()||(which==='sender'&&!operator()))return;
    picked.q=value;picked.seq++;picked.controller?.abort();picked.controller=null;clearTimeout(picked.timer);picked.items=[];picked.error='';
    picked.loading=!!value.trim();
    if(!value.trim()){render();return}
    picked.timer=setTimeout(()=>lookupWallets(which),300);
  }
  function searchPicker(which,selected,exclude=''){
    const picked=state.lookup[which],isSender=which==='sender';
    const selectedWallet=wallet(selected);
    const base=picked.q.trim()?picked.items:isSender?snap().wallets:directory();
    const options=Array.from(new Map([...(selectedWallet?[selectedWallet]:[]),...base].filter(w=>w.id!==exclude).map(w=>[w.id,w])).values());
    return `<label for="${which}Id">${isSender?'From wallet':'To wallet'}</label><label class="search-input wallet-search">${ic('search',17)}<input name="lookup-${which}" maxlength="100" value="${esc(picked.q)}" placeholder="Search name or wallet reference" aria-label="Search ${which} wallet"></label><select id="${which}Id" name="${which}Id">${options.map(w=>`<option value="${esc(w.id)}" ${w.id===selected?'selected':''}>${esc(w.name)} · ${esc(w.phone)}${isSender&&w.balance!=null?' · '+cash(w.balance):''}</option>`).join('')}</select><small class="lookup-note">${picked.loading?'Searching wallets…':picked.error?esc(picked.error):picked.q.trim()?(picked.items.length?picked.items.length+' results'+(picked.total>picked.items.length?' of '+picked.total+' · refine your search':''):'No matching wallets'):'Search to find any wallet.'}</small>`;
  }
  async function loadAccounts(){if(operator()&&state.page==='accounts')await loadList('accounts')}
  function accountsPage(){
    if(!operator())return '';
    const accounts=listFor('accounts').items,counts=snap().accountCounts||{CUSTOMER:0,OPERATOR:0};
    const rows=`<div class="table-scroll"><table><thead><tr><th>Account</th><th>Role</th><th>Wallet address</th><th>Wallet balance</th><th>Created</th></tr></thead><tbody>${accounts.length?accounts.map(a=>`<tr><td>${person({id:a.id,name:a.name,phone:a.email})}</td><td><span class="pill ${a.role==='OPERATOR'?'green':'gray'}">${esc(a.role)}</span></td><td><span class="mono">${esc(a.wallet?.phone||'—')}</span></td><td><b>${a.wallet?cash(a.wallet.balance):'—'}</b></td><td>${esc(date(a.createdAt))}</td></tr>`).join(''):'<tr><td colspan="5"><div class="empty-state">No matching accounts.</div></td></tr>'}</tbody></table></div>`;
    return heading('ACCOUNT MANAGEMENT','Accounts','Search and manage customer login accounts.',action('Add customer','plus','add-account','primary'))+
    `<div class="review-metrics">${metric('Total accounts',counts.CUSTOMER+counts.OPERATOR,'Registered login accounts','users','blue')}${metric('Customers',counts.CUSTOMER,'Customer wallets','wallet','green')}${metric('Operators',counts.OPERATOR,'Administrative access','shield','amber')}</div><section class="card"><div class="card-head"><div><h2>Account directory</h2><p>Filter registered accounts by name, email, role or registration date.</p></div>${action('Refresh','refresh','refresh-list')}</div>${filterPanel('accounts')}${listContent('accounts',rows)}${pageFooter('accounts')}</section>`;
  }
  function accountDialog(){
    return `<div class="modal-backdrop"><section class="modal account-modal" role="dialog" aria-modal="true" aria-label="Create customer"><div class="card-head"><div><h2>Create customer account</h2><p>Open a login and wallet together.</p></div><button class="iconbtn" data-action="close-dialog" aria-label="Close">${ic('x')}</button></div><div class="auth-credit"><span class="metric-icon green">${ic('wallet',21)}</span><div><b>৳10,000 demo opening balance</b><small>A unique wallet address will be assigned automatically.</small></div></div><form id="account-form" class="auth-form"><label for="customer-name">Name</label><input id="customer-name" name="name" minlength="2" maxlength="80" required value="${esc(state.accountDraft.name)}" placeholder="Demo name"><label for="customer-email">Demo email</label><input id="customer-email" name="email" type="email" maxlength="254" required value="${esc(state.accountDraft.email)}" placeholder="customer@example.test"><label for="customer-password">Initial password</label><input id="customer-password" name="password" type="password" minlength="8" maxlength="128" required placeholder="At least 8 characters" autocomplete="new-password">${state.accountDraft.error?`<div class="auth-error" role="alert">${esc(state.accountDraft.error)}</div>`:''}<div class="modal-actions">${action('Cancel','x','close-dialog')}<button type="submit" class="btn primary" ${state.busy?'disabled':''}>${ic('plus',17)}${state.busy?'Creating…':'Create customer'}</button></div></form></section></div>`;
  }
  async function submitNewAccount(form){
    if(!operator()||state.busy)return;
    const data=new FormData(form);const body={name:String(data.get('name')||'').trim(),email:String(data.get('email')||'').trim(),password:String(data.get('password')||'')};
    state.accountDraft={name:body.name,email:body.email,error:''};state.busy=true;render();
    try{const r=await request('accounts','POST',body);if(!operator())return;if(r.code!==201||!r.data.success)throw Error(r.data.message||'Could not create account.');state.dialog=null;await load();await loadList(currentList());toast(r.data.message)}
    catch(e){state.accountDraft.error=e.message}
    finally{state.busy=false;render()}
  }

  function heading(eyebrow,title,desc,buttons=''){
    return `<section class="page-heading"><div><div class="eyebrow"><span></span>${eyebrow}</div><h1>${title}</h1><p>${desc}</p></div><div class="heading-actions">${buttons}</div></section>`;
  }
  function metric(name,value,sub,icon,color){
    return `<article class="metric card"><div class="metric-top"><span>${name}</span><span class="metric-icon ${color}">${ic(icon,18)}</span></div><div class="metric-value">${value}</div><small>${sub}</small></article>`;
  }
  function activity(){
    const tx=snap().transactions;
    const df=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Dhaka',year:'numeric',month:'2-digit',day:'2-digit'});
    const dayKey=d=>df.format(d);
    const lastDay=tx.length>0&&tx.every(t=>Date.now()-new Date(t.createdAt).valueOf()<24*3600000);
    const now=Date.now();
    const end=Math.ceil(now/(4*3600000))*(4*3600000);
    const hourLabel=d=>new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Dhaka',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(d);
    const days=lastDay?Array.from({length:7},(_,i)=>{
      const start=end-(7-i)*4*3600000;
      return {start,end:start+4*3600000,label:hourLabel(new Date(start)),full:hourLabel(new Date(start))+' – '+hourLabel(new Date(start+4*3600000)),completed:0,flagged:0,other:0};
    }):Array.from({length:7},(_,i)=>{const date=new Date(now-(6-i)*86400000);return {key:dayKey(date),label:new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Dhaka',weekday:'short'}).format(date),full:new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Dhaka',month:'short',day:'numeric'}).format(date),completed:0,flagged:0,other:0}});
    tx.forEach(t=>{const ts=new Date(t.createdAt);const d=days.find(d=>lastDay?ts.valueOf()>=d.start&&ts.valueOf()<d.end:d.key===dayKey(ts));if(d)d[t.status==='COMPLETED'?'completed':t.status==='FLAGGED'?'flagged':'other']++});
    const max=Math.max(4,...days.map(d=>d.completed+d.flagged+d.other));
    const ceiling=Math.ceil(max/4)*4;
    return `<section class="card chart-card"><div class="card-head"><div><h2>Transaction activity</h2><p>${lastDay?'4-hour intervals · Dhaka time':'Daily volume · last 7 days'}</p></div><span class="subtle-tag">${ic('clock',14)} ${lastDay?'Recent activity':'7 days'}</span></div>
      <div class="chart-legend"><span><i class="leg green"></i>Completed</span><span><i class="leg red"></i>Flagged</span><span><i class="leg gray"></i>Other</span></div>
      <div class="bar-chart"><div class="axis">${[4,3,2,1,0].map(i=>`<span>${Math.round(ceiling*i/4)}</span>`).join('')}</div><div class="plot"><div class="guide-lines">${[0,1,2,3,4].map(()=>'<i></i>').join('')}</div><div class="bars">${days.map(d=>`<div class="bar-col" title="${esc(d.full)}: ${d.completed} completed, ${d.flagged} flagged, ${d.other} other"><div class="bar-stack" style="height:${(d.completed+d.flagged+d.other)/ceiling*100}%">${['other','flagged','completed'].map(k=>`<div class="bar-${k}" style="flex:${d[k]} 0 0"></div>`).join('')}</div><span class="bar-label">${esc(d.label)}</span></div>`).join('')}</div></div></div>
      <div class="chart-note"><span class="mini-dot"></span>Based on the latest ${Math.min(tx.length,100)} transaction records</div></section>`;
  }
  function breakdown(){
    const m=snap().metrics, values=[Number(m.approved||0),Number(m.blocked||0),Number(m.pending||0),Number(m.failed||0)],total=values.reduce((a,b)=>a+b,0);
    const colors=['#159b79','#ee776f','#e8b45f','#b6c4d4'];let at=0;
    const stops=values.map((v,i)=>{const start=at;at+=total?v/total*100:0;return `${colors[i]} ${start}% ${at}%`});
    const bg=total?'conic-gradient('+stops.join(',')+')':'#e8edf2';
    return `<section class="card breakdown-card"><div class="card-head"><div><h2>Payment outcomes</h2><p>All recorded transactions</p></div>${ic('activity',20)}</div><div class="donut-content"><div class="donut" style="background:${bg}" role="img" aria-label="${total} total transactions"><div><span>Total</span><strong>${total}</strong><small>transactions</small></div></div><div class="donut-legend">${['Completed','Flagged','Pending OTP','Failed'].map((n,i)=>`<div><span><i style="background:${colors[i]}"></i>${n}</span><b>${values[i]}</b></div>`).join('')}</div></div><div class="breakdown-footer"><span>${ic('shield',17)} Completion rate</span><strong>${Number(m.successRate||0).toFixed(1)}%</strong></div></section>`;
  }
  function table(txs,compact=false){
    return `<div class="table-scroll"><table><thead><tr><th>Transaction</th><th>Transfer</th><th>Amount</th><th>Status</th><th>Risk</th><th aria-label="Details"></th></tr></thead><tbody>${txs.length?txs.map(t=>`<tr><td><strong class="mono tx-id">${esc(short(t.id))}</strong><small>${esc(date(t.createdAt))}</small></td><td><div class="route-person">${avatar(t.sender)}<div><b>${esc(t.sender?.name||'Unknown')}</b><small>To ${esc(t.receiver?.name||'Unknown')}</small></div></div></td><td><strong class="amount-cell">${cash(t.amount)}</strong></td><td>${status(paymentStatus(t))}</td><td>${rscore(t.riskScore)}</td><td><button class="iconbtn table-arrow" data-action="detail" data-id="${esc(t.id)}" aria-label="Inspect transaction ${esc(short(t.id))}">${ic('chevron',18)}</button></td></tr>`).join(''):`<tr><td colspan="6"><div class="empty-state">${ic('search',25)}<b>No transactions found</b><p>Try a different filter or send a demo payment.</p></div></td></tr>`}</tbody></table></div>`;
  }
  function overview(){
    const {metrics:m,wallets,transactions}=snap();
    const flags=pendingFlags();const reviewed=transactions.filter(t=>t.riskFlag&&t.riskFlag.status!=='PENDING');
    return heading(operator()?'PAYMENT OPERATIONS':'MY WALLET',operator()?'Payments overview':'Wallet overview',operator()?'Monitor activity, balances and risk across your sandbox.':'Manage your balance, send demo money and inspect your transfers.',action('New transfer','plus','new-transfer','primary'))+
    `<div class="hero-grid"><section class="balance-hero"><div class="hero-top"><span class="hero-icon">${ic('wallet',23)}</span><span class="hero-chip"><i></i> SANDBOX FUNDS</span></div><div class="balance-label">${operator()?'Total wallet balance':'Available wallet balance'}</div><div class="balance-num">${cash(m.totalWalletBalance)}</div><div class="balance-foot"><span>${operator()?(m.walletCount??wallets.length)+' demo wallets':'Personal demo wallet'}</span><button data-action="nav" data-page="wallets">${operator()?'View wallets':'View wallet'} ${ic('external',15)}</button></div></section>
    <div class="metrics-grid">${metric('Total transactions',Number(m.totalTransactions||0).toLocaleString(),`${m.approved||0} completed transfers`,'arrows','blue')}${metric('Completion rate',Number(m.successRate||0).toFixed(1)+'%','Share of all transactions','check','green')}${metric('Flagged volume',cash(m.flaggedVolume,0),`${m.blocked||0} blocked transactions`,'alert','red')}${metric('Average API latency',Number(m.averageApiLatency||0)+' <em>ms</em>','Recorded transaction latency','activity','amber')}</div></div>
    <div class="analysis-grid">${activity()}${breakdown()}</div>
    <div class="bottom-grid ${operator()?'':'single'}"><section class="card transactions-card"><div class="card-head"><div><h2>Recent transactions</h2><p>Most recent activity in your ${operator()?'network':'wallet'}</p></div><button class="text-btn" data-action="nav" data-page="transactions">View all ${ic('arrow',16)}</button></div>${table(transactions.slice(0,5),true)}</section>
    ${operator()?`<section class="card risk-summary"><div class="card-head"><div><h2>Risk review</h2><p>High-risk transfers</p></div><span class="metric-icon red">${ic('alert',20)}</span></div><div class="review-count"><strong>${pendingCount()}</strong><div><b>Awaiting review</b><small>${snap().reviewCounts?Object.values(snap().reviewCounts).reduce((a,b)=>a+b,0)-pendingCount():reviewed.length} reviewed</small></div></div>${flags.length?`<div class="queue-preview">${flags.slice(0,2).map(t=>`<button data-action="detail" data-id="${esc(t.id)}"><span>${esc(t.sender.name)}<small>${cash(t.amount)} · ${esc(short(t.id))}</small></span>${rscore(t.riskScore)}</button>`).join('')}</div>`:`<div class="queue-clear">${ic('check',17)} No pending high-risk reviews</div>`}<button class="btn secondary full" data-action="nav" data-page="risk">Open review queue ${ic('arrow',17)}</button></section>`:''}</div>`;
  }
  function transactions(){
    const tx=listFor('transactions').items;
    return heading('PAYMENT OPERATIONS','Transactions','Search all authorized transfers, not just recent activity.',action('New transfer','plus','new-transfer','primary'))+
    `<section class="card"><div class="card-head"><div><h2>Transaction history</h2><p>Search transfers by identity, date, amount and status.</p></div><button class="btn secondary" data-action="export" ${listFor('transactions').loading||!tx.length?'disabled':''}>${ic('download',16)} Export page CSV</button></div>${filterPanel('transactions')}${listContent('transactions',table(tx))}${pageFooter('transactions')}</section>`;
  }
  function wallets(){
    const {metrics}=snap(),wallets=operator()?listFor('wallets').items:snap().wallets;
    const total=metrics.walletCount??wallets.length;
    const cards=`<div class="wallet-grid">${wallets.map(w=>`<article class="wallet-card card"><div class="wallet-card-top">${person(w)}<span class="subtle-tag">DEMO</span></div><small>Available balance</small><div class="wallet-amount">${cash(w.balance)}</div><div class="wallet-meta"><span>Wallet ID</span><b class="wallet-id">${esc(w.id)}</b></div><div class="wallet-meta"><span>Created</span><b>${esc(date(w.createdAt))}</b></div><div class="wallet-meta"><span>Average transfer</span><b>${cash(w.avgTxAmount)}</b></div><div class="wallet-meta opening"><span>Opening demo credit</span><b>${cash(w.openingBalance)}</b></div><button data-action="pay-from" data-id="${esc(w.id)}" class="btn secondary full">${ic('send',17)} Send from wallet ${ic('arrow',17)}</button></article>`).join('')||'<div class="empty-state large">No matching wallets.</div>'}</div>`;
    return heading(operator()?'PAYMENT OPERATIONS':'MY WALLET',operator()?'Demo wallets':'My wallet',operator()?'Search wallet balances, references and opening dates.':'Your personal wallet balance and account reference.',(operator()?action('Add account','plus','add-account','secondary'):'')+action('New transfer','plus','new-transfer','primary'))+
    `<div class="wallet-page-total card"><span class="metric-icon green">${ic('wallet',24)}</span><div><small>${operator()?'Total network balance':'Available balance'}</small><h2>${cash(metrics.totalWalletBalance)}</h2></div><span class="pill green"><i></i>${total} demo wallet${total===1?'':'s'}</span></div>${operator()?`<section class="card wallet-search-card"><div class="card-head"><div><h2>Wallet directory</h2><p>Search and sort network wallets.</p></div>${action('Refresh','refresh','refresh-list')}</div>${filterPanel('wallets')}${pageFooter('wallets')}</section>${listContent('wallets',cards)}`:cards}`;
  }
  function riskPage(){
    const list=listFor('risk').items,counts=snap().reviewCounts||{PENDING:0,SAFE:0,LEGACY:0,FRAUD:0};
    return heading('RISK OPERATIONS','Risk review','Review high-risk payments. Release legitimate transfers or reject confirmed fraud.',action('Refresh queue','refresh','refresh','secondary'))+
    `<div class="review-metrics">${metric('Awaiting review',counts.PENDING,'Pending analyst decision','clock','amber')}${metric('Approved & released',counts.SAFE,counts.LEGACY?counts.LEGACY+' historical safe reviews, not released':'Funds successfully transferred','shield','green')}${metric('Confirmed fraud',counts.FRAUD,'Reviewed as fraud','alert','red')}</div><section class="card"><div class="card-head"><div><h2>Review queue</h2><p>Search all high-risk payments and review decisions.</p></div></div>
    ${filterPanel('risk')}${listContent('risk',`<div class="review-list">${list.length?list.map(t=>`<article class="review-item"><div class="review-main"><div>${person(t.sender)}<small class="review-recipient">To ${esc(t.receiver.name)} · ${esc(date(t.createdAt))}</small></div><div><strong class="review-amount">${cash(t.amount)}</strong><small class="mono">${esc(short(t.id))}</small></div><div>${status(paymentStatus(t))}${rscore(t.riskScore)}</div></div><div class="reason-list">${t.riskReasons.map(r=>`<div>${ic('alert',16)}${esc(r)}</div>`).join('')}</div><div class="review-actions"><button class="text-btn" data-action="detail" data-id="${esc(t.id)}">${ic('eye',16)} Inspect transaction</button>${t.riskFlag.status==='PENDING'?`<div>${action('Approve & release','check','review','primary',`data-id="${esc(t.id)}" data-decision="SAFE" ${state.busy?'disabled':''}`)}${action('Confirm fraud & reject','alert','review','danger',`data-id="${esc(t.id)}" data-decision="FRAUD" ${state.busy?'disabled':''}`)}</div>`:`<small>Reviewed ${esc(date(t.riskFlag.reviewedAt))}</small>`}</div></article>`).join(''):`<div class="empty-state large">${ic('shield',33)}<b>No ${listFor('risk').filters.review==='PENDING'?'pending ':''}risk flags</b><p>High-risk payments will appear here for review.</p></div>`}</div>`)}${pageFooter('risk')}</section><div class="info-strip">${ic('info',18)} Approval rechecks the sender’s balance and posts the original transfer once. Rejection moves no funds. Historical safe reviews remain unchanged.</div>`;
  }
  const scenarios=[['normal','check','Standard payment','Known device, small amount'],['otp','lock','OTP challenge','Unusually high amount'],['flag','alert','High-risk test','New device, late-night transfer']];
  function preset(id){
    if(!operator())return;
    const f=state.form;f.scenario=id;
    f.deviceId=id==='flag'?'demo-new-'+crypto.randomUUID().slice(0,8):'demo-device-01';
    f.ipAddress=id==='flag'?'203.0.113.99':'192.0.2.10';
    const dhakaDate=new Date(Date.now()+6*3600000).toISOString().slice(0,10);
    f.simulatedTime=id==='flag'?new Date(dhakaDate+'T02:00:00+06:00').toISOString():id==='otp'?new Date(dhakaDate+'T12:00:00+06:00').toISOString():'';
    const viable=snap().wallets.filter(w=>Number(w.balance)>=Math.max(5000,Math.floor(Number(w.avgTxAmount)*3)+1));
    if(operator()&&id!=='normal'&&(!wallet(f.senderId)||Number(wallet(f.senderId).balance)<Math.max(5000,Math.floor(Number(wallet(f.senderId).avgTxAmount)*3)+1))&&viable.length)f.senderId=viable[0].id;
    if(f.receiverId===f.senderId)f.receiverId=directory().find(w=>w.id!==f.senderId)?.id||'';
    f.amount=id==='normal'?'100':String(Math.max(5000,Math.floor(Number(wallet(f.senderId)?.avgTxAmount||0)*3)+1));
    clearPayment();render();
  }
  function walletOptions(exclude,selected,sending=false){return (sending?snap().wallets:directory()).filter(w=>w.id!==exclude).map(w=>`<option value="${esc(w.id)}" ${w.id===selected?'selected':''}>${esc(w.name)} · ${esc(w.phone)}</option>`).join('')}
  function transfer(){
    const f=state.form,s=wallet(f.senderId),r=wallet(f.receiverId),locked=!editable();
    return heading(operator()?'PAYMENT OPERATIONS':'MY WALLET','Send money',operator()?'Simulate secure wallet payments and risk scenarios.':'Send to another wallet. Risk checks run automatically.')+
    `<div class="transfer-grid"><section class="card transfer-form"><div class="card-head"><div><h2>Transfer details</h2><p>${operator()?'Choose the sender, recipient and payment amount.':'Choose a recipient and enter the amount.'}</p></div><span class="metric-icon green">${ic('send',22)}</span></div><form id="transfer-form"><fieldset ${locked?'disabled':''}>
      ${operator()?`<label>Test scenario</label><div class="scenario-grid">${scenarios.map(([id,icon,name,sub])=>`<button type="button" class="scenario ${f.scenario===id?'selected':''}" data-action="scenario" data-id="${id}" ${locked?'disabled':''}>${ic(icon,21)}<b>${name}</b><small>${sub}</small></button>`).join('')}</div>`:''}
      ${operator()?searchPicker('sender',f.senderId):`<label>From your wallet</label><div class="detail-hero">${person(s)}</div>`}<div class="field-note">Available balance <b>${cash(s?.balance)}</b></div>
      <div class="transfer-divider"><span>${ic('arrow',19)}</span></div>
      ${searchPicker('receiver',f.receiverId,f.senderId)}
      <label for="amount">Amount <span class="label-small">BDT</span></label><div class="amount-input"><span>৳</span><input id="amount" name="amount" type="number" min="0.01" max="100000" step="0.01" required value="${esc(f.amount)}" placeholder="0.00"><span>BDT</span></div>
      <div class="quick-amounts">${[100,500,1000,5000].map(n=>`<button type="button" data-action="amount" data-id="${n}" ${locked?'disabled':''}>${cash(n,0)}</button>`).join('')}</div>
      ${operator()?`<details class="advanced"><summary>${ic('device',17)} Simulation settings ${ic('down',16)}</summary><div><label for="deviceId">Device ID</label><input id="deviceId" name="deviceId" maxlength="200" required value="${esc(f.deviceId)}"><label for="ipAddress">IP address</label><input id="ipAddress" name="ipAddress" maxlength="100" required value="${esc(f.ipAddress)}"><label for="simulatedTime">Simulated time (UTC ISO format)</label><input id="simulatedTime" name="simulatedTime" value="${esc(f.simulatedTime)}" placeholder="Leave blank for current time"></div></details>`:''}
      <button class="btn primary full send-btn" type="submit" ${locked||!s||!r?'disabled':''}>${state.busy?'<span class="loader small"></span>':ic('send',19)}${state.busy?'Processing…':state.lastRequest&&editable()?'Send another payment':'Send money'}${ic('arrow',19)}</button></fieldset>
      ${state.lastRequest?`<div class="retry-row">${operator()||state.uncertain?`<button type="button" class="btn secondary" data-action="replay" ${state.busy?'disabled':''}>${ic('refresh',17)} ${operator()?'Repeat same request':'Retry safely'}</button>`:''}<button type="button" class="btn primary" data-action="reset-transfer" ${state.busy||state.uncertain?'disabled':''}>${ic('plus',17)} New transfer</button></div>`:''}</form>
      <div class="info-strip in-card">${ic('lock',17)} ${operator()?'Sandbox funds only. Simulation controls are restricted to operators.':'Your payment is automatically checked for risk. We may request verification or review before sending.'}</div></section>
      <div class="transfer-side"><section class="card transfer-summary"><div class="card-head"><div><h2>Payment summary</h2><p>Review before sending</p></div><span class="metric-icon blue">${ic('arrows',21)}</span></div><div class="summary-people">${person(s)}<div class="summary-line">${ic('down',16)}</div>${person(r)}</div><div class="summary-total"><span>Transfer amount</span><b id="preview-amount">${cash(f.amount)}</b></div><div class="summary-detail"><span>Transfer fee</span><strong>${cash(0)}</strong></div><div class="summary-detail"><span>Transfer type</span><strong>Wallet to wallet</strong></div></section>
      ${resultCard()}<section class="card protection-card"><div class="card-head"><div><h2>Payment safeguards</h2><p>Checks used by the sandbox</p></div>${ic('shield',22)}</div>${[['shield','Idempotency','Repeating a payment reuses the same request key.'],['activity','Explainable risk','The server evaluates amount, activity, sign-in context and time.'],['book','Double-entry ledger','Approved transfers record matching debits and credits.']].map(([i,n,d])=>`<div class="protection-row"><span class="metric-icon green">${ic(i,18)}</span><div><b>${n}</b><small>${d}</small></div></div>`).join('')}</section></div></div>`;
  }
  function resultCard(){
    const r=state.result;if(!r)return '';
    const completed=r.status==='COMPLETED',otp=r.status==='OTP_REQUIRED',flagged=r.status==='FLAGGED';
    const type=completed?'green':otp||(flagged&&(!r.reviewStatus||r.reviewStatus==='PENDING'))?'amber':flagged?'red':'gray';
    const title=completed?(r.reviewStatus==='SAFE'?'Approved & released':'Transfer completed'):otp?'Verification required':flagged?(r.reviewStatus==='FRAUD'?'Transfer rejected · fraud':r.reviewStatus==='SAFE'?'Safe · not released':'Awaiting risk review'):'Transfer unavailable';
    return `<section class="card result-card ${type}"><div class="result-title"><span class="result-icon">${ic(completed?'check':otp?'lock':flagged?'alert':'info',25)}</span><div><h2>${title}</h2><p>${esc(r.message||'')}</p></div></div>
    ${r.transactionId?`<div class="summary-detail"><span>Transaction ID</span><strong class="mono">${esc(short(r.transactionId))}</strong></div>`:''}
    ${r.riskScore!=null?`<div class="scorebox"><div><span>Risk score</span><b class="${riskColor(r.riskScore)}">${r.riskScore}/100 · ${riskLevel(r.riskScore)}</b></div><div class="score-track"><i class="${riskColor(r.riskScore)}" style="width:${Math.min(100,Math.max(0,Number(r.riskScore)))}%"></i></div></div>`:''}
    ${(r.reasons||r.riskReasons||[]).length?`<div class="reason-list">${(r.reasons||r.riskReasons).map(x=>`<div>${ic('info',16)}${esc(x)}</div>`).join('')}</div>`:''}
    ${otp?`<div class="otp-panel"><div class="otp-heading"><b>Demo verification code</b><span id="otp-countdown" class="mono"></span></div>${r.demoOtp?`<div class="demo-code"><strong class="mono">${esc(r.demoOtp)}</strong><button data-action="fill-otp" class="text-btn">Use code</button></div>`:'<p>Enter the code from your original response. A repeated request does not generate a new code.</p>'}<form id="otp-form"><label for="otp">Enter six-digit code</label><input id="otp" name="otp" autocomplete="one-time-code" inputmode="numeric" maxlength="6" pattern="[0-9]{6}" required placeholder="000000" value="${esc(state.otp)}"><p class="otp-error" role="alert">${esc(state.otpError)}</p><button type="submit" class="btn primary full" ${state.busy?'disabled':''}>${ic('lock',17)} Verify &amp; transfer</button></form></div>`:''}
    ${completed?`<div class="receipt-hash"><small>SHA-256 audit hash</small><code>${esc(r.auditHash||'—')}</code></div><div class="receipt-actions">${action('Receipt','download','receipt')}${action('Inspect','eye','detail','secondary',`data-id="${esc(r.transactionId)}"`)}</div>`:''}
    ${flagged?`<button class="btn secondary full" data-action="nav" data-page="${operator()?'risk':'transactions'}">${operator()?'Open review queue':'View transaction history'} ${ic('arrow',17)}</button>`:''}
    ${!otp&&!state.uncertain?`<button class="btn primary full another-payment" data-action="reset-transfer">${ic('plus',17)} Make another transfer</button>`:''}
    ${state.replay?`<div class="replay-result">${ic(state.replay.same?'check':'info',18)}<div><b>${esc(state.replay.title)}</b><small>${esc(state.replay.detail)}</small></div></div>`:''}</section>`;
  }
  function dialog(){
    const d=state.dialog;
    if(d.type==='account')return accountDialog();
    if(d.type==='review'){
      const t=findTx(d.id);
      if(!t)return '';
      const approval=d.decision==='SAFE';
      return `<div class="modal-backdrop" data-action="close-dialog"><section class="modal confirm-modal" role="dialog" aria-modal="true" aria-label="Confirm risk review"><div class="card-head"><div><h2>${approval?'Approve &amp; release payment?':'Confirm fraud &amp; reject?'}</h2><p class="mono">${esc(short(d.id))}</p></div><button class="iconbtn" data-action="close-dialog" aria-label="Close">${ic('x')}</button></div><div class="detail-hero"><div><small>Transfer amount</small><h2>${cash(t.amount)}</h2></div>${rscore(t.riskScore)}</div><div class="detail-people">${person(t.sender)}${ic('arrow',20)}${person(t.receiver)}</div><p>${approval?'The sender’s current balance will be checked again. If sufficient, the original transfer is completed and matching ledger entries are posted once.':'The transfer will remain blocked permanently. No wallet balances will change.'}</p><div class="info-strip">${ic('info',17)} This decision cannot be reversed in the sandbox.</div><div class="modal-actions">${action('Cancel','x','close-dialog','secondary',state.busy?'disabled':'')}${action(approval?'Approve & release':'Confirm rejection',approval?'check':'alert','confirm-review',approval?'primary':'danger',state.busy?'disabled':'')}</div></section></div>`;
    }
    const t=findTx(d.id);
    if(!t)return `<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true"><div class="card-head"><h2>Transaction details</h2><button class="iconbtn" data-action="close-dialog" aria-label="Close">${ic('x')}</button></div><p>The transaction is outside the latest records. Refresh the page and try again.</p></section></div>`;
    return `<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-label="Transaction details"><div class="card-head"><div><h2>Transaction details</h2><p class="mono">${esc(t.id)}</p></div><button class="iconbtn" data-action="close-dialog" aria-label="Close">${ic('x')}</button></div><div class="detail-hero"><div><small>Transfer amount</small><h2>${cash(t.amount)}</h2></div>${status(paymentStatus(t))}</div><div class="detail-people">${person(t.sender)}${ic('arrow',20)}${person(t.receiver)}</div><div class="summary-detail"><span>Created at (Dhaka)</span><b>${esc(date(t.createdAt))}</b></div><div class="summary-detail"><span>Risk assessment</span>${rscore(t.riskScore)}</div><div class="summary-detail"><span>${String(t.deviceId||'').startsWith('session-')?'Sign-in context':'Device / IP'}</span><b>${esc(t.deviceId||'—')}<small> · ${esc(t.ipAddress||'—')}</small></b></div>${t.riskFlag?`<div class="summary-detail"><span>Review outcome</span>${status(paymentStatus(t))}</div><div class="summary-detail"><span>Reviewed at</span><b>${esc(date(t.riskFlag.reviewedAt))}</b></div><div class="info-strip">${ic('info',17)} ${esc(reviewMessage(t))}</div>`:''}
    ${t.riskReasons?.length?`<div class="reason-list">${t.riskReasons.map(r=>`<div>${ic('alert',16)}${esc(r)}</div>`).join('')}</div>`:''}<div class="detail-section"><h3>${ic('book',17)} ${operator()?'Double-entry ledger':'Your wallet ledger entries'}</h3>${t.ledgerEntries?.length?`<div class="ledger-grid">${t.ledgerEntries.map(l=>`<div class="ledger-item"><span class="pill ${l.type==='DEBIT'?'red':'green'}"><i></i>${esc(l.type)}</span><b>${l.type==='DEBIT'?'−':'+'}${cash(l.amount)}</b><small>${esc(wallet(l.walletId)?.name||l.walletId)}</small><div><span>Before</span><strong>${cash(l.balanceBefore)}</strong></div><div><span>After</span><strong>${cash(l.balanceAfter)}</strong></div></div>`).join('')}</div>`:'<p>No ledger entries were posted for this transaction.</p>'}</div><div class="detail-section"><h3>${ic('shield',17)} Audit verification</h3>${t.auditVerified===true?`<span class="pill green"><i></i>Hash matches stored transaction data</span>`:t.auditVerified===false?`<span class="pill red"><i></i>Hash mismatch</span>`:'<span class="pill gray">Not available</span>'}${t.auditHash?`<code class="hash-full">${esc(t.auditHash)}</code><button class="text-btn" data-action="copy-hash" data-id="${esc(t.id)}">${ic('copy',15)} Copy audit hash</button>`:''}</div><div class="modal-actions">${action('Close','x','close-dialog')}</div></section></div>`;
  }
  function render(){
    if(destroyed)return;
    const el=document.activeElement;const key=el&&root.contains(el)?(el.name||el.id):null;let selection;
    if(key&&typeof el.selectionStart==='number')selection=[el.selectionStart,el.selectionEnd];
    const previousModal=root.querySelector('.modal');
    const dialogScroll=previousModal?.scrollTop||0;
    const view={overview,transfer,transactions,risk:riskPage,wallets,accounts:accountsPage}[allowedPage(state.page)]||overview;
    root.innerHTML=state.actor?shell(view()):authPage();
    if(key){const target=Array.from(root.querySelectorAll('input,select,button')).find(e=>(e.name||e.id)===key);if(target){target.focus({preventScroll:true});if(selection&&target.setSelectionRange)try{target.setSelectionRange(...selection)}catch{}}}
    if(dialogScroll&&root.querySelector('.modal'))root.querySelector('.modal').scrollTop=dialogScroll;
    if(state.dialog&&!previousModal)root.querySelector('.modal button')?.focus({preventScroll:true});
    updateTimer();
  }
  function updateTimer(){const el=root.querySelector('#otp-countdown');if(el){const n=Math.max(0,Math.ceil((state.otpDeadline-Date.now())/1000));el.textContent=n?Math.floor(n/60)+':'+String(n%60).padStart(2,'0'):'Expired'}}
  function applyResult(r,initial=false){
    const previous=state.result;const body=r.data||{};
    if(body.status==='OTP_REQUIRED'){
      const code=body.demoOtp||(previous?.transactionId===body.transactionId?previous.demoOtp:undefined);
      state.result={...body,demoOtp:code};
      if(body.expiresIn!=null)state.otpDeadline=Date.now()+Number(body.expiresIn)*1000;
    }else if(body.status)state.result=body;
    else state.result={status:'ERROR',message:body.message||'Payment request failed.'};
    if(initial)state.replay=null;
  }
  async function send(replay=false){
    if(state.busy)return;
    const f=state.form;
    if(!replay){
      if(!editable())return;
      const amount=Number(f.amount);
      if(!Number.isFinite(amount)||amount<.01||amount>100000||Number(amount.toFixed(2))!==amount||f.senderId===f.receiverId||!wallet(f.senderId)||!wallet(f.receiverId)){toast('Enter a valid transfer amount and two different wallets.','error');return}
      let simulatedTime;
      if(operator()&&f.simulatedTime.trim()){const d=new Date(f.simulatedTime);if(Number.isNaN(d.valueOf())){toast('Enter a valid simulation time.','error');return}simulatedTime=d.toISOString()}
      state.lastRequest={key:crypto.randomUUID(),body:{senderId:operator()?f.senderId:state.actor.walletId,receiverId:f.receiverId,amount,...(operator()?{deviceId:f.deviceId.trim(),ipAddress:f.ipAddress.trim(),...(simulatedTime?{simulatedTime}:{})}:{})}};
      state.result=null;state.replay=null;state.otp='';state.otpError='';state.uncertain=false;
    }
    if(!state.lastRequest)return;
    const previousId=state.result?.transactionId;
    state.busy=true;render();
    try{
      const {key,body}=state.lastRequest;
      const result=await request('transfer','POST',body,key);
      if(!state.actor)return;
      state.uncertain=result.code>=500||result.code===409;
      applyResult(result,!replay);
      if(state.uncertain)state.result={...state.result,message:'Request status is uncertain. Repeat the same request before starting a new transfer.'};
      if(replay){const same=!!previousId&&previousId===result.data.transactionId;state.replay={same,title:same?'Same transaction returned':'Request replayed',detail:same?'The original transaction ID is unchanged.':'The same idempotency key was sent. Inspect the returned status.'}}
      await load();
    }catch(e){state.uncertain=true;state.result={status:'ERROR',message:'Connection interrupted. Repeat the same request to retry safely.'};toast(e.message||'Connection interrupted.','error')}
    finally{state.busy=false;render();root.querySelector('.result-card')?.scrollIntoView({block:'nearest',behavior:'smooth'})}
  }
  async function verify(){
    const r=state.result;
    if(state.busy||r?.status!=='OTP_REQUIRED'||typeof r.transactionId!=='string'||!r.transactionId||!/^\d{6}$/.test(state.otp)){state.otpError='Enter a valid six-digit code.';render();return}
    if(Date.now()>=state.otpDeadline){state.otpError='The code has expired. Start a new transfer.';render();return}
    state.busy=true;state.otpError='';render();
    try{
      const response=await request('transfer/verify-otp','POST',{transactionId:r.transactionId,otp:state.otp});
      if(!state.actor)return;
      if(response.code===200&&response.data.status==='COMPLETED'){state.result=response.data;state.otp='';state.replay=null}
      else if(response.data.status==='FAILED'){state.result={...r,...response.data,demoOtp:undefined};state.otp=''}
      else state.otpError=(response.data.message||'Verification failed.')+(typeof response.data.attemptsRemaining==='number'?' Attempts remaining: '+response.data.attemptsRemaining:'');
      await load();
    }catch(e){state.otpError=e.message||'Verification failed. Retry.'}
    finally{state.busy=false;render()}
  }
  function clearPayment(){state.result=null;state.lastRequest=null;state.replay=null;state.otp='';state.otpError='';state.otpDeadline=0;state.uncertain=false}
  function resetTransfer(){
    if(state.busy||state.uncertain)return;
    clearPayment();render();window.scrollTo({top:0,behavior:'smooth'});
  }
  function download(name,text,type){
    const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
  }
  async function confirmReview(){
    if(!operator()||state.busy||state.dialog?.type!=='review')return;
    const {id,decision}=state.dialog;const t=findTx(id);if(t?.riskFlag?.status!=='PENDING')return;
    state.busy=true;render();
    try{const r=await request('risk-flags/'+encodeURIComponent(t.riskFlag.id),'PATCH',{status:decision});if(r.code!==200||!r.data.success)throw Error(r.data.message||'Review failed.');state.dialog=null;await load();await loadList(currentList());toast(r.data.message)}
    catch(e){toast(e.message,'error')}finally{state.busy=false;render()}
  }
  function clicked(event){
    const b=event.target.closest('[data-action]');
    if(!b||!root.contains(b)||b.disabled)return;
    const {action:a,id,page,decision}=b.dataset;
    if(a==='auth-mode'){state.authMode=id;state.authError='';render()}
    else if(a==='signout')signout();
    else if(a==='add-account'&&operator()){state.accountDraft={name:'',email:'',error:''};state.dialog={type:'account'};render()}
    else if(a==='refresh-accounts')loadAccounts();
    else if(a==='nav'){if(state.busy&&state.dialog?.type==='review')return;go(page);}
    else if(a==='menu'){state.mobile=!state.mobile;render()}
    else if(a==='refresh'){load();loadList(currentList())}
    else if(a==='refresh-list')loadList(currentList());
    else if(a==='clear-filters'){const k=currentList();if(k){const v=listFor(k),fresh=freshList(k);v.controller?.abort();clearTimeout(v.timer);Object.assign(v,{filters:fresh.filters,page:1,items:[],loaded:false});loadList(k)}}
    else if(a==='list-prev'||a==='list-next'){const k=currentList();if(k){const v=listFor(k);v.page=Math.max(1,Math.min(v.pages,v.page+(a==='list-next'?1:-1)));loadList(k)}}
    else if(a==='new-transfer'){if(editable())resetTransfer();go('transfer')}
    else if(a==='pay-from'){if(!editable()){go('transfer');return}clearPayment();state.selected.sender=wallet(id);state.form.senderId=id;if(state.form.receiverId===id)state.form.receiverId=directory().find(w=>w.id!==id)?.id||'';if(operator())preset('normal');else state.form.amount='100';go('transfer')}
    else if(a==='detail'){state.dialog={type:'detail',id};render();autoSync()}
    else if(a==='close-dialog'){if(state.busy&&state.dialog?.type==='review')return;if(b.classList.contains('modal-backdrop')&&event.target!==b)return;state.dialog=null;render()}
    else if(a==='scenario'&&operator()&&editable())preset(id);
    else if(a==='amount'&&editable()){clearPayment();state.form.amount=id;render()}
    else if(a==='reset-transfer')resetTransfer();
    else if(a==='replay'&&(operator()||state.uncertain))send(true);
    else if(a==='fill-otp'){state.otp=String(state.result?.demoOtp||'');render();root.querySelector('#otp')?.focus()}
    else if(a==='review'&&operator()&&!state.busy){state.dialog={type:'review',id,decision};render()}
    else if(a==='confirm-review')confirmReview();
    else if(a==='dismiss'){state.notice=null;render()}
    else if(a==='copy-hash'){const h=findTx(id)?.auditHash;if(h)navigator.clipboard.writeText(h).then(()=>toast('Audit hash copied')).catch(()=>toast('Select the hash to copy.','error'))}
    else if(a==='receipt'&&state.result?.status==='COMPLETED'){const r=state.result;download('payguard-'+short(r.transactionId)+'.txt',['PAYGUARD SANDBOX — DEMO RECEIPT','Transaction ID: '+r.transactionId,'Status: '+r.status,'Amount: BDT '+r.amount,'Sender: '+(wallet(r.senderId)?.name||r.senderId),'Recipient: '+(wallet(r.receiverId)?.name||r.receiverId),'Risk score: '+r.riskScore,'Created: '+r.createdAt,'Audit hash: '+r.auditHash,'Simulated funds only.'].join('\n'),'text/plain')}
    else if(a==='export'){const rows=listFor('transactions').items;const quote=v=>{let text=String(v??'');if(/^[\s]*[=+@-]/.test(text)||/^[\t\r]/.test(text))text="'"+text;return '"'+text.replaceAll('"','""')+'"'};download('payguard-transactions.csv',[['ID','Date','Sender','Recipient','Amount BDT','Status','Review outcome','Risk score'],...rows.map(t=>[t.id,t.createdAt,t.sender.name,t.receiver.name,t.amount,t.status,statusMap[paymentStatus(t)]?.[0]||t.status,t.riskScore])].map(row=>row.map(quote).join(',')).join('\n'),'text/csv;charset=utf-8')}
  }
  function input(e){
    const n=e.target.name,v=e.target.value;
    if(n==='list-q'){setListFilter('q',v,true);return}
    if(n.startsWith('lookup-')){setLookup(n.slice(7),v);return}
    if(n==='query'){state.query=v;render()}
    else if(n==='otp')state.otp=v.replace(/\D/g,'');
    else if(n in state.form&&editable()&&!['senderId','receiverId'].includes(n)&&(operator()||n==='amount')){
      const old=!!state.lastRequest;
      if(old)clearPayment();
      state.form[n]=v;
      if(old)render();
      else if(n==='amount'){const preview=root.querySelector('#preview-amount');if(preview)preview.textContent=cash(v)}
    }
  }
  function changed(e){
    const n=e.target.name,v=e.target.value;
    if(n.startsWith('list-')&&n!=='list-q'){setListFilter(n.slice(5),v);return}
    if(n==='filter'||n==='reviewFilter'){state[n]=v;render()}
    if(n==='senderId'&&operator()&&editable()){clearPayment();state.selected.sender=wallet(v);state.form.senderId=v;if(state.form.receiverId===v)state.form.receiverId=directory().find(w=>w.id!==v)?.id||'';render()}
    if(n==='receiverId'&&editable()){clearPayment();state.selected.receiver=wallet(v);state.form.receiverId=v;render()}
  }
  function submitted(e){
    if(e.target.id==='transfer-form'){e.preventDefault();send()}
    else if(e.target.id==='otp-form'){e.preventDefault();verify()}
    else if(e.target.id==='auth-form'){e.preventDefault();submitAuth(e.target)}
    else if(e.target.id==='account-form'){e.preventDefault();submitNewAccount(e.target)}
  }
  function hash(){const p=allowedPage(asPage());if(state.page===p)return;state.page=p;state.mobile=false;state.dialog=null;render();if(state.actor)loadList(currentList());autoSync()}
  function key(e){
    if(e.key==='Escape'&&state.dialog&&!(state.busy&&state.dialog.type==='review')){state.dialog=null;render()}
    if(e.key==='Tab'&&state.dialog){
      const items=Array.from(root.querySelectorAll('.modal button:not(:disabled), .modal input:not(:disabled), .modal select:not(:disabled)'));
      if(!items.length)return;
      const first=items[0],last=items[items.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
    }
  }
  root.addEventListener('click',clicked);root.addEventListener('input',input);root.addEventListener('change',changed);root.addEventListener('submit',submitted);window.addEventListener('hashchange',hash);window.addEventListener('keydown',key);
  timer=setInterval(updateTimer,1000);
  syncTimer=setInterval(autoSync,AUTO_SYNC_MS);
  window.addEventListener('focus',resumeSync);document.addEventListener('visibilitychange',resumeSync);
  render();initializeSession();
  return ()=>{destroyed=true;clearInterval(timer);clearInterval(syncTimer);syncController?.abort();cancelQueries();window.removeEventListener('focus',resumeSync);document.removeEventListener('visibilitychange',resumeSync);root.removeEventListener('click',clicked);root.removeEventListener('input',input);root.removeEventListener('change',changed);root.removeEventListener('submit',submitted);window.removeEventListener('hashchange',hash);window.removeEventListener('keydown',key);root.innerHTML=''};
}

(() => {
  const demo = document.documentElement.hasAttribute('data-preview');
  document.title = 'Living room remote';
  if (!document.querySelector('meta[name=viewport]'))
    document.head.insertAdjacentHTML('beforeend','<meta name="viewport" content="width=device-width, initial-scale=1">');
  const scenes = [
    ['Watch TV','TCL QM7','TV audio (DVR)','DVR','M3 5h18v13H3z M8 21h8 M12 18v3'],
    ['Watch Blu-ray','LG BD370','Blu-ray (BD)','BD','M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M5 11l5-6 M14 19l5-6'],
    ['Watch VHS','Emerson EWV601','VHS (TV-SAT)','TV/SAT','M2 5h20v14H2z M6 19l1-4h10l1 4 M10 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M18 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0'],
    ['Play Wii','Nintendo Wii','Wii (DVD)','DVD','M8 6h8q4 0 5 7l1 5q-1 4-6-2H8q-5 6-6 2l1-5q1-7 5-7z M6 11h4 M8 9v4 M15 12h.3 M18 10h.3'],
    ['Use PC','Computer','PC (HDMI 1)','HDMI 1','M3 3h18v14H3z M12 17v4 M7 21h10 M3 14h18']
  ];
  const main = document.createElement('main');
  document.body.replaceChildren(main);
  const icon = d => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${d}"/></svg>`;
  const key = (label, action, cls='', disabled=false) =>
    `<button class="${cls}" data-key="${action}" ${disabled?'disabled':''}>${label}</button>`;
  const controls = ['Volume Down','Mute','Volume Up','Power'];
  let page='home', busy=false, timer, count=0, last='No commands yet';
  let auto=false;
  try { auto=localStorage.getItem('auto-input')==='yes'; } catch {}
  const digits='1|2|3|4|5|6|7|8|9|− / +|0|Enter';
  const devices={
    pioneer:['Pioneer VSX-51','AV receiver','M2 5h20v14H2z M5 9h7 M5 13h4 M20 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',[
      ['Inputs','sources'],['More sources','Input select|CD|Tuner|iPod / USB|HMG|Adapter|Video|Sirius|HDMI'],
      ['Receiver','pad'],['Setup','Home Menu|Return|Status|Audio Param|Video Param|Signal Sel'],
      ['Sound','Auto / ALC|Standard|Advanced|Stereo|Phase|MCACC|Sound Retriever|Channel Level|Speakers|Dimmer|Sleep|Display'],
      ['Tuner','Band|Tuner Edit|Direct Access|Preset −|Preset +|Class|Tune −|Tune +|MPX'],['Keypad',digits]]],
    tcl:['TCL QM7','Google TV',scenes[0][4],[
      ['TV','Power|Input|Settings|Vol −|Mute|Vol +|CH −|Guide|CH +'],['Navigate','pad'],['Shortcuts','Back|Home|Menu|Apps|Live TV|Info|Captions|Picture|Audio'],
      ['Playback','Rewind|Play / Pause|Forward'],['Channels',digits]]],
    lg:['LG BD370','Blu-ray player',scenes[1][4],[
      ['Disc','Power|Open / Close|Home|Disc Menu|Title / Pop-up|Display'],['Playback','Previous|Play|Next|Scan −|Pause|Scan +|Stop|Repeat|Zoom'],
      ['Navigate','pad'],['Options','Return|Audio|Subtitle|Angle|Marker|Search|Clear|Resolution|PIP|PIP Audio|A-B|Subtitle On'],
      ['Color keys','Red|Green|Yellow|Blue'],['Keypad',digits]]],
    emerson:['Emerson EWV601','VHS recorder',scenes[2][4],[
      ['Tape','Power|Eject|TV / VCR|Rewind|Play|Forward|Record|Stop|Pause / Still|Speed|Slow|Quick Find'],
      ['Tracking & channels','CH −|CH +|Display|Tracking −|Tracking +|Counter Reset'],
      ['Menu','Menu|Exit|Auto Repeat|Time Search|Index Search|Tape Select'],['Navigate','pad'],['Keypad',digits.replace('− / +','+100')]]],
    wii:['Nintendo Wii','Manual · Pioneer DVD',scenes[3][4],3],
    pc:['PC','Manual · Pioneer HDMI 1',scenes[4][4],4]
  };
  // Stable v1 button order. Never reorder these slots when editing layouts.
  const builtin=[...controls,...scenes.map((_,i)=>'input'+i)];
  const slots=[...new Set([...builtin,...Object.values(devices).slice(0,4).flatMap(d=>
    d[3].flatMap(([,k])=>k==='sources'?[]:(k==='pad'?['Up','Left','OK','Right','Down']:k.split('|')).map(v=>d[0]+': '+v)))])];
  const sheet=document.createElement('dialog');
  document.body.append(sheet);
  let assigned=new Set(),session=null,hold,blocked,edit=false;
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  function decorate(){
    for(const b of main.querySelectorAll('button[data-key]')){
      const k=b.dataset.key;
      if(!slots.includes(k))continue;
      b.disabled=false;
      b.classList.toggle('empty',!builtin.includes(k)&&!assigned.has(k));
      b.classList.toggle('learned',assigned.has(k));
    }
  }
  async function command(op,s){
    if(demo)return;
    const val=[op,s.id,s.index].join(':');
    const r=await fetch('/text/IR%20Request/set?value='+encodeURIComponent(val),{method:'POST',signal:AbortSignal.timeout(3500)});
    if(!r.ok)throw Error('IR request failed: '+r.status);
  }
  async function read(){
    const r=await fetch('/text_sensor/IR%20Result',{cache:'no-store',signal:AbortSignal.timeout(3500)});
    if(!r.ok)throw Error('Check learning firmware');
    const data=await r.json();
    const [id,index,phase,mask]=String(data.value||data.state).split(':');
    if(/^[a-f0-9]{64}$/.test(mask)){
      assigned=new Set(slots.filter((_,i)=>parseInt(mask[i>>2],16)&(1<<(i%4))));
      decorate();
    }
    return {id,index,phase,mask};
  }
  async function sync(){
    if(demo)return;
    try{
      await command('L',{id:1,index:0});
      await sleep(300);
      if(!(await read()).mask)throw Error('Refresh to load assignments');
    }catch(e){status(e.message)}
  }
  function options(k){
    stop();
    const s=session={index:slots.indexOf(k),id:Math.floor(Math.random()*2000000000)+1};
    const name=k.startsWith('input')?scenes[+k.slice(5)][2]:k;
    const old=assigned.has(k)||builtin.includes(k);
    sheet.innerHTML=`<h2>${demo?'SIMULATION':'IR COMMAND'} · ${old?'ASSIGNED':'EMPTY'}</h2>
    <strong>${builtin.includes(k)?'Pioneer: ':''}${name}</strong>
    <p aria-live="polite">Point the original remote at the receiver. Press twice, about a second apart.</p>
    <button class="accent" id="arm">${old?'Relearn':'Start learning'}</button>
    <div class="row"><button id="test" disabled>Test</button><button id="save" disabled>Worked · Save</button></div>
    <button id="cancel">Cancel</button>`;
    const [arm,test,save,cancel]=sheet.querySelectorAll('button');
    const msg=t=>sheet.querySelector('p').textContent=t;
    sheet.showModal();
    function close(){
      session=null;sheet.close();if(edit){edit=false;render()}
      if(s.active&&!demo)command('C',s).catch(()=>{});
    }
    sheet.oncancel=e=>{e.preventDefault();close()};
    cancel.onclick=close;
    async function run(op){
      arm.disabled=test.disabled=save.disabled=true;
      s.active=true;
      if(op==='A')s.id=Math.floor(Math.random()*2000000000)+1;
      const end=Date.now()+(op==='A'?15000:4500);
      msg(op==='A'?'Listening · 15 seconds':op==='T'?'Sending test…':'Saving…');
      try{
        await command(op,s);
        for(let n=0;session===s&&Date.now()<end;n++){
          await sleep(demo?650:350);
          if(session!==s)return;
          let phase;
          if(demo)phase=op==='A'?(n?'ready':'again'):op==='T'?'tested':'saved';
          else{
            const data=await read();
            if(session!==s)return;
            if(+data.id!==s.id||+data.index!==s.index)continue;
            phase=data.phase;
          }
          if(phase==='expired'||phase==='full')throw Error(phase==='full'?'Storage failed. Previous code retained.':'Capture expired.');
          if(op==='A'){
            if(phase==='ready'){msg('Two matching captures. Test with the device in view.');test.disabled=false;break;}
            msg(({again:'Got one. Press again.',mismatch:'Different signals. Repeat the last press.'}[phase]||'Listening…')+' '+Math.ceil((end-Date.now())/1000)+'s');
          }
          if(op==='T'&&phase==='tested'){msg('Did the device respond correctly? Save only if it worked.');test.disabled=save.disabled=false;break;}
          if(op==='S'&&phase==='saved'){
            assigned.add(k);s.active=false;close();decorate();status('Saved · '+name);return;
          }
        }
        if(session===s&&test.disabled)msg('Timed out. Check the device and try again.');
      }catch(e){if(session===s)msg(e.message)}
      if(session===s){arm.disabled=false;arm.textContent='Retry'}
    }
    arm.onclick=()=>run('A');test.onclick=()=>run('T');save.onclick=()=>run('S');
  }
  main.addEventListener('pointerdown',e=>{
    blocked=null;
    const b=e.target.closest('button');
    if(!b||!devices[page]||!slots.includes(b.dataset.key)||!e.isPrimary||e.button!==0)return;
    hold=setTimeout(()=>{blocked=b;options(b.dataset.key)},550);
  },true);
  for(const event of ['pointerup','pointercancel','blur','scroll','pagehide'])window.addEventListener(event,()=>clearTimeout(hold),true);
  main.addEventListener('contextmenu',e=>{if(e.target.closest('button'))e.preventDefault()});
  function devicePage([name,kind,,groups]){
    if(typeof groups==='number')return '<section><b>Manual control</b><p>Use the original controller. Set the TCL to HDMI 4.</p>'+key('Select Pioneer '+scenes[groups][3],'input'+groups,'accent')+'</section>';
    let html='<p>'+kind+' · '+(demo?'Simulated controls': 'Tap gray keys to learn. Hold any key for options.')+'</p>';
    if(page==='pioneer') html+='<div class="row">'+key('⏻ Power','Power','power')+key('−','Volume Down','vol')+key('Mute','Mute')+key('+','Volume Up','vol')+'</div>';
    for(const [group,keys] of groups){
      html+='<h2>'+group+'</h2>';
      if(keys==='sources'){
        html+='<p>Test inputs · verify on receiver</p>'+scenes.map(([activity,,,src],i)=>key(activity+'<span>'+src+' ›</span>','input'+i,'source')).join('');
        continue;
      }
      const pad=keys==='pad';
      const labels=pad?['↑','←','OK','→','↓']:keys.split('|');
      html+='<div class="'+(pad?'pad':'gridkeys')+'">'+labels.map((label,i)=>key(label,name+': '+(pad?['Up','Left','OK','Right','Down'][i]:label),'',!demo)).join('')+'</div>';
    }
    return html;
  }
  const storageKey='room.activities.v1';
  const tvChoices=['Google TV Home','HDMI 4','HDMI 1','HDMI 2','HDMI 3','No change'];
  const escapeName=name=>name.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  let activities=scenes.map(([name],i)=>({name,layout:i,input:i,tv:i===0?0:1}));
  try{
    const saved=JSON.parse(localStorage.getItem(storageKey));
    if(Array.isArray(saved)&&saved.length&&saved.every(a=>typeof a.name==='string'&&
      [a.layout,a.input,a.tv].every(Number.isInteger)&&scenes[a.layout]&&(a.input===-1||scenes[a.input])&&tvChoices[a.tv]))activities=saved;
  }catch{}
  const editor=document.createElement('dialog');
  editor.className='editor';document.body.append(editor);
  function manage(){
    editor.innerHTML='<h2>Manage activities</h2><p>Saved in this browser. Editing never sends IR.</p>'+
      activities.map((a,i)=>'<button class="source" value="'+i+'">'+escapeName(a.name)+'<span>Edit ›</span></button>').join('')+
      '<button class="accent" value="new">+ New activity</button><button value="done">Done</button>';
    editor.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.value==='done')editor.close();else changeActivity(b.value==='new'?activities.length:Number(b.value));
    };
    if(!editor.open)editor.showModal();
    editor.scrollTop=0;
  }
  function changeActivity(index){
    const fresh=index===activities.length;
    const a=activities[index]||{name:'',layout:0,input:-1,tv:5};
    const select=(title,id,items,value)=>'<label>'+title+'<select name="'+id+'">'+items.map(([v,label])=>
      '<option value="'+v+'" '+(v===value?'selected':'')+'>'+label+'</option>').join('')+'</select></label>';
    editor.onclick=null;
    editor.innerHTML='<form><h2>'+(fresh?'New':'Edit')+' activity</h2>'+
      '<label>Name<input name="title" required maxlength="32" placeholder="Movie night"></label>'+
      select('Remote layout','layout',scenes.map((s,i)=>[i,s[1]]),a.layout)+
      select('Pioneer input','input',[[-1,'No change'],...scenes.map((s,i)=>[i,s[3]+' · '+s[1]])],a.input)+
      select('TV input · manual reminder','tv',tvChoices.map((v,i)=>[i,v]),a.tv)+
      '<p>Only the Pioneer input can switch automatically, when enabled in Settings.</p><output role="alert"></output>'+
      '<button class="accent">Save activity</button><button type="button">Cancel</button></form>';
    const f=editor.querySelector('form');
    f.elements.title.value=a.name;
    f.querySelector('[type=button]').onclick=e=>{e.stopPropagation();manage()};
    f.onsubmit=e=>{
      e.preventDefault();
      const name=f.elements.title.value.trim();
      const error=f.querySelector('output');
      if(!name||activities.some((x,i)=>i!==index&&x.name.toLowerCase()===name.toLowerCase())){
        error.textContent='Enter a unique activity name.';return;
      }
      const next=activities.slice();
      next[index]={name,layout:+f.elements.layout.value,input:+f.elements.input.value,tv:+f.elements.tv.value};
      try{localStorage.setItem(storageKey,JSON.stringify(next))}
      catch{error.textContent='Storage unavailable. Open in a normal browser tab.';return}
      activities=next;editor.close();render();status('Saved · '+name);
    };
    if(!editor.open)editor.showModal();
    editor.scrollTop=0;
  }
  function render() {
    stop();
    const activity=activities[page], layout=activity?.layout, s=scenes[layout];
    const device=devices[page];
    const library=!!device||page==='devices';
    const title=device?device[0]:s?escapeName(activity.name):page==='home'?'Living room':page==='devices'?'Devices':'Settings';
    let content='';
    if(page==='home') {
      content='<div class="tiles">'+activities.map(({name,layout},i)=>
        key(icon(scenes[layout][4])+escapeName(name)+'<small>'+scenes[layout][1]+'</small>',i,'tile')).join('')+
        key(icon('M12 2v10 M6 5a9 9 0 1 0 12 0')+'All off<small>'+(demo?'Simulation':'Needs off codes')+'</small>','All off','tile off',!demo)+'</div>'+key('Manage activities','manage','source');
    } else if(s) {
      const player=layout<3;
      content=`<section><b>${s[1]}</b><p>TCL: ${tvChoices[activity.tv]} · Pioneer: ${scenes[activity.input]?.[3]||'No change'}</p>
        ${activity.input<0?'':key('Select Pioneer '+scenes[activity.input][3],'input'+activity.input,'accent')}</section>`;
      if(layout<2) content+='<div class="pad">'+['↑','←','OK','→','↓'].map((l,i)=>key(l,['Up','Left','OK','Right','Down'][i],'',!demo)).join('')+'</div>';
      const keys=[['Back','Home','Menu'],['Back','Menu','Eject'],['Rewind','Stop','Forward','Eject' ]][layout]||[];
      if(player) content+='<div class="row">'+keys.map(k=>key(k,k,'',!demo)).join('')+'</div>';
      if(layout===1||layout===2) content+='<div class="row">'+(layout===1?['Previous','Play','Pause','Next']:['Play','Pause']).map(k=>key(k,k,'',!demo)).join('')+'</div>';
      content+='<p>'+(demo?'Preview only. No IR is sent.':'Set the TV manually. '+(player?'Gray controls need device codes.':'Use the original controller for this device.'))+'</p>';
    } else if(device) {
      content=(edit?key('Learning mode · Exit','exit','accent'):'')+devicePage(device);
    } else if(page==='devices') {
      content=`<p>${edit?'Select a remote, then a key to learn.':'Choose a remote. Opening it won’t change inputs.'}</p><div class="directory">`+
        Object.entries(devices).map(([id,[name,kind,path]])=>key(icon(path)+'<span>'+name+'<small>'+kind+'</small></span>›',id,'device')).join('')+'</div>';
    } else {
      content=`<section><b>Activities</b>${key('Manage activities','manage','accent')}</section><section><b>IR learning</b><p>Choose a device, then tap a key to assign it without sending IR.</p>${key('Learn IR command','learn','accent')}</section><section><b>Activity shortcuts</b><label><input type="checkbox" ${auto?'checked':''}> Select Pioneer input on activity tap</label>
      <p>Enable after testing all five inputs in Devices › Pioneer. Never toggles power.</p></section>
      <section><b>Diagnostics</b><p>${demo?'Simulation • no network requests':'ESPHome • '+location.host}</p><p>IR out: GPIO4 · IR in: GPIO5</p><p>Last result: <output></output></p><p>For IR capture, open Logs in ESPHome Device Builder.</p></section>`;
    }
    main.innerHTML=`<header><strong>◉ &nbsp; ROOM REMOTE</strong><small>${demo?'PREVIEW':'ESP32-S3'}</small></header>
      <h1>${device?key('‹','devices','back'):s?key('‹','home','back'):''}${title}</h1>${content}
      <footer>${library?'':`<div class="line"><h2>Pioneer VSX-51</h2>${key('⏻ Power','Power','power')}</div>
      <div class="row">${key('−','Volume Down','vol')}${key('Mute','Mute')}${key('+','Volume Up','vol')}</div>
      `}${page==='devices'?'':'<div role="status"></div>'}<nav>${['home','devices','settings'].map((k,i)=>key(['Activities','Devices','Settings'][i],k,(page===k||library&&i===1||s&&i===0)?'active':'')).join('')}</nav></footer>`;
    main.querySelectorAll('.vol,.pad button,.back').forEach(b=>b.setAttribute('aria-label',b.dataset.key==='home'?'Activities':b.dataset.key==='devices'?'Back to devices':b.dataset.key));
    if(s&&layout<3)for(const b of main.querySelectorAll('button:disabled')){
      const k=b.dataset.key;
      if(slots.includes(s[1]+': '+(layout===1&&k==='Menu'?'Disc Menu':k)))b.disabled=false;
    }
    decorate();status(last);
  }
  function status(msg){
    last=msg;
    const display=main.querySelector('[role=status]'); if(display)display.textContent=msg;
    const out=main.querySelector('output');
    if(out) out.textContent=msg;
  }
  async function send(k){
    if(busy) return;
    const input=k.startsWith('input')?scenes[Number(k.slice(5))]:null;
    const name=input?input[2]:k;
    if(demo){status('Demo '+(++count)+' · '+name);return;}
    if(assigned.has(k)){
      busy=true;
      try{await command('P',{id:1,index:slots.indexOf(k)});status('Requested · '+name)}
      catch(e){stop();status(e.message)}finally{busy=false}
      return;
    }
    if(!input&&!controls.includes(k)) return;
    busy=true;
    const abort=new AbortController();
    const timeout=setTimeout(()=>abort.abort(),2500);
    try {
      const r=await fetch('/button/'+encodeURIComponent('Pioneer '+name)+'/press',{method:'POST',signal:abort.signal,redirect:'error'});
      if(!r.ok) throw Error(r.status===404?'Button missing in YAML':'HTTP '+r.status);
      status('Requested · '+name);
    } catch(e){stop();status('Not confirmed · '+(e.name==='AbortError'?'Timeout':e.message));}
    finally{clearTimeout(timeout);busy=false;}
  }
  function stop(){clearTimeout(timer);timer=null;}
  main.onpointerdown=e=>{
    const b=e.target.closest('.vol');
    if(devices[page]||!b||!e.isPrimary||e.button!==0)return;
    stop();b.setPointerCapture(e.pointerId);
    const k=b.dataset.key;
    send(k);
    let left=11;
    timer=setTimeout(function repeat(){send(k);if(--left)timer=setTimeout(repeat,200);},450);
  };
  for(const event of ['pointerup','pointercancel','lostpointercapture','blur','pagehide'])window.addEventListener(event,stop,true);
  document.addEventListener('visibilitychange',stop);
  main.oncontextmenu=e=>{if(e.target.closest('.vol'))e.preventDefault()};
  main.onchange=e=>{
    auto=e.target.checked;
    try{localStorage.setItem('auto-input',auto?'yes':'no')}catch{}
  };
  main.onclick=e=>{
    const b=e.target.closest('button');
    if(!b||b===blocked||sheet.open||b.disabled||(!devices[page]&&b.matches('.vol')&&e.detail))return;
    let k=b.dataset.key;
    if(k==='manage'){manage();return}
    const layout=activities[page]?.layout;
    if(typeof page==='number'&&layout<3&&!builtin.includes(k)&&!k.startsWith('input')&&!['home','settings','devices'].includes(k)){
      const mapped=scenes[layout][1]+': '+(layout===1&&k==='Menu'?'Disc Menu':k);
      if(slots.includes(mapped))k=mapped;
    }
    if(k==='learn'){edit=true;page='devices';render();return}
    if(k==='exit'){edit=false;render();return}
    if(slots.includes(k)&&(edit||(!assigned.has(k)&&!builtin.includes(k))))return options(k);
    if(['settings','home'].includes(k))edit=false;
    if(Object.hasOwn(devices,k)||['home','devices','settings'].includes(k)||/^\d+$/.test(k)){
      page=/^\d+$/.test(k)?Number(k):k;
      render();window.scrollTo(0,0);
      if(auto&&activities[page]?.input>=0)send('input'+activities[page].input);
    }else send(k);
  };
  render();sync();
  window.addEventListener('focus',()=>{if(!session)sync()});
})();

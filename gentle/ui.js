/* Gentle Strength: a 12 week neck and back program inside Lumen.
   State lives on DATA.gentleStrength and saves through saveData(). */
(function(){
  const GS_IMG = {n1:1,n2:1,n3:1,n4:1,n5:1,n6:1,n7:1,n8:1,n9:1,n10:1,b1:1,b2:1,b3:1,b4:1,b5:1,b6:1,b7:1,b8:1,b9:1,b10:1,b11:1,b12:1,b13:1,b14:1,b15:1,b16:1,b17:1,b18:1,cover:1,walk:1,phase1:1,phase2:1,phase3:1};
  const GS_HOLDS = {n1:3,n2:5,n3:3,n4:1,b1:3,b2:5,b3:3,b4:20,b5:60,b6:2,n5:5,n6:3,n7:30,b8:5,b9:1,b10:20,b11:30,b12:20,b14:2,b16:8,b17:8,b18:10,n10:2};
  const GS_TARGETS = {n1:5,n2:6,n3:8,n4:5,b1:8,b2:8,b3:8,b4:2,b5:1,b6:6,n5:5,n6:6,n7:1,n8:6,b7:5,b8:4,b9:8,b10:2,b11:2,b12:2,b13:8,b14:5,n9:10,b15:10,n10:5};
  const GS_SIDES = {b3:1,b4:1,b7:1,b8:1,b9:1,b10:1,b11:1,b12:1};

  let GENTLE_PROGRAM = null;
  let GENTLE_ERR = false;
  let gsScreen = "home";
  let gsArea = "all";
  let gsPhaseF = "all";
  let gsMoveId = "";
  let gsMode = "standard";
  let gsWatch = false;
  let gsVid = 0;
  let gsSkipOpen = false;
  let gsScore = null;
  let gsSymptoms = false;
  let gsErr = "";
  let gsAdvice = "";
  let gsMonth = "";
  let gsMorningPick = "";
  let gsMorningRed = false;
  let gsTimer = null;
  let gsUntil = 0;
  let gsRemain = 0;
  let gsReps = 0;

  function gs(){ return gentleHeal(); }
  function prog(){ return GENTLE_PROGRAM; }
  function moves(){
    const o = {};
    ((prog() && prog().movements) || []).forEach(m => { o[m.id] = m; });
    return o;
  }
  function short(m){ return String((m && m.name) || "").split(" (")[0]; }
  function phaseDef(){
    const g = gs();
    const list = (prog() && prog().phases) || [];
    return list.find(p => p.phase === g.phase) || list[0] || {phase:1, name:"Calm and connect", daily_routine_min:"10 to 12", goal:""};
  }
  function weekNum(){
    const start = gs().start;
    if(!start) return 1;
    const d = daysBetween(start, todayKey());
    if(d < 0) return 1;
    return Math.max(1, Math.min(12, Math.floor(d / 7) + 1));
  }
  function phaseAge(){
    const start = gs().phaseStart || gs().start;
    if(!start) return 0;
    return Math.max(0, daysBetween(start, todayKey()));
  }
  function sessions(){
    return (gs().sessions || []).filter(s => s && typeof s.date === "string" && typeof s.pain === "number");
  }
  function byDateDesc(list){
    return list.slice().sort((a,b) => (b.date||"").localeCompare(a.date||"") || (b.endedAt||0)-(a.endedAt||0));
  }
  function sessionOn(day){ return byDateDesc(sessions()).find(s => s.date === day); }
  function finalColor(s){
    if(!s) return "pending";
    if(s.color === "red" || (s.morning && s.morning.color === "red")) return "red";
    if(s.color === "yellow" || (s.morning && s.morning.color === "yellow")) return "yellow";
    if(s.color === "green" && s.morning && s.morning.color === "green" && s.done && s.done.length && !(s.skipped && s.skipped.length)) return "green";
    return "pending";
  }
  function pendingMorning(){
    return byDateDesc(sessions()).find(s => !s.morning && s.date < todayKey());
  }
  function eligible(){
    const g = gs();
    if(g.locked || g.maintenance) return false;
    const recent = sessions().filter(s => s.phase === g.phase && s.date >= (g.phaseStart || g.start || "") && s.date < todayKey());
    const greenOn = day => recent.some(s => s.date === day && finalColor(s) === "green");
    const age = phaseAge();
    if(g.phase === 1){
      if(age < 21) return false;
      for(let i = 1; i <= 5; i++){ if(!greenOn(shiftDateKey(todayKey(), -i))) return false; }
      return true;
    }
    if(g.phase === 2){
      if(age < 28) return false;
      const r = recent.filter(s => daysBetween(s.date, todayKey()) <= 7);
      const greens = r.filter(s => finalColor(s) === "green");
      if(greens.length < 5) return false;
      if(r.some(s => finalColor(s) === "red")) return false;
      if(!greens.some(s => (s.tag || "").indexOf("Routine A") === 0)) return false;
      if(!greens.some(s => (s.tag || "").indexOf("Routine B") === 0)) return false;
      return true;
    }
    if(age < 35) return false;
    for(let i = 1; i <= 14; i++){ if(!greenOn(shiftDateKey(todayKey(), -i))) return false; }
    return true;
  }
  function routine(){
    const g = gs();
    const p = phaseDef();
    const M = moves();
    const n = phaseAge();
    const even = n % 2 === 0;
    let ids = [];
    let tag = "";
    if(g.phase === 1){
      ids = (p.routine || []).filter(id => M[id]);
      const opt = ["b4","b5"].find(id => g.enabled.indexOf(id) >= 0);
      if(opt) ids.push(opt);
    } else if(g.phase === 2){
      ids = (even ? (p.routine_A || []) : (p.routine_B || [])).slice();
      tag = even ? "Routine A, control" : "Routine B, mobility";
      if(even){
        const opts = ["b14","n9","b15"].filter(id => g.enabled.indexOf(id) >= 0);
        if(opts.length) ids.push(opts[Math.floor(n / 2) % opts.length]);
      }
    } else {
      const strength = g.maintenance ? (n % 7 === 0 || n % 7 === 2 || n % 7 === 4) : even;
      if(strength){
        ids = (p.routine || []).map(id => id === "n10 or n8" ? (g.enabled.indexOf("n10") >= 0 ? "n10" : "n8") : id);
        tag = g.maintenance ? "Strength day" : "Endurance day";
      } else {
        const p2 = ((prog() && prog().phases) || [])[1] || {};
        ids = (p2.routine_B || []).slice();
        tag = "Mobility day";
      }
    }
    ids = ids.filter(id => M[id] && (!M[id].only_if || g.enabled.indexOf(id) >= 0));
    return {ids, tag};
  }
  function currentMove(){
    const d = gs().draft;
    if(!d || !d.ids) return null;
    return moves()[d.ids[d.index]] || null;
  }
  function art(id, label, tall){
    const name = label || "Gentle Strength";
    const img = GS_IMG[id] ? `<img src="gentle/img/${id}.jpg" alt="${esc(name)}" onerror="this.remove()">` : "";
    return `<div class="gs-art${tall ? " tall" : ""}"><div class="gs-type"><span>${esc(name)}</span></div>${img}</div>`;
  }
  function videoId(url){
    try{
      const u = new URL(url);
      let id = "";
      if(u.hostname === "youtu.be") id = u.pathname.replace(/^\//, "");
      else if(/youtube\.com$/.test(u.hostname)) id = u.searchParams.get("v") || "";
      id = id.slice(0, 11);
      return /^[\w-]{11}$/.test(id) ? id : "";
    }catch(e){ return ""; }
  }
  function videosFor(m){
    return [m].concat(m.alt_videos || []).filter(v => v && v.video_url);
  }
  function holdSecs(m){
    const base = GS_HOLDS[m.id];
    if(!base) return 0;
    let s = base;
    if(gs().reduced) s *= 0.5;
    if(gsMode === "easier") s *= 0.5;
    return Math.max(1, Math.floor(s));
  }
  function clock(sec){
    const s = Math.max(0, sec|0);
    return Math.floor(s/60) + ":" + String(s%60).padStart(2,"0");
  }
  function buzzDone(long){
    try{
      if(!navigator.vibrate) return;
      if(navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
      navigator.vibrate(long ? [80,50,80] : 20);
    }catch(e){}
  }
  function pauseTimer(){
    if(gsTimer){ clearInterval(gsTimer); gsTimer = null; }
    if(gsUntil){
      gsRemain = Math.max(0, Math.ceil((gsUntil - Date.now()) / 1000));
      gsUntil = 0;
    }
  }
  function paintTimer(){
    const num = document.getElementById("gsTime");
    const meta = document.getElementById("gsReps");
    const btn = document.getElementById("gsHold");
    const m = currentMove();
    if(!m || !num) return;
    const hold = !!GS_HOLDS[m.id];
    num.textContent = hold ? clock(gsRemain) : String(gsReps);
    if(meta){
      const n = GS_TARGETS[m.id];
      let target = "";
      if(n){
        let t = n;
        if(gs().reduced) t = Math.max(1, Math.ceil(t * 0.5));
        if(gsMode === "easier") t = Math.max(1, Math.ceil(t * 0.5));
        target = " A gentle start is " + t + (hold ? " holds" : " reps") + (GS_SIDES[m.id] ? " each side" : "") + ".";
      }
      meta.textContent = (hold ? (gsReps + " holds logged.") : (gsReps + " reps logged.")) + target;
    }
    if(btn) btn.textContent = gsTimer ? "Pause" : (gsRemain === 0 ? "New hold" : "Start hold");
  }
  function resetTimer(){
    pauseTimer();
    gsReps = 0;
    const m = currentMove();
    gsRemain = m ? holdSecs(m) : 0;
  }
  function startHold(){
    if(gsTimer){ pauseTimer(); paintTimer(); return; }
    const m = currentMove();
    if(!m || !GS_HOLDS[m.id]) return;
    if(!gsRemain) gsRemain = holdSecs(m);
    gsUntil = Date.now() + gsRemain * 1000;
    gsTimer = setInterval(function(){
      gsRemain = Math.max(0, Math.ceil((gsUntil - Date.now()) / 1000));
      if(gsRemain <= 0){
        pauseTimer();
        gsReps++;
        buzzDone(true);
      }
      paintTimer();
    }, 200);
    paintTimer();
  }
  function saveG(){ saveData(DATA); }
  const GS_SI = {b4:1,b6:1,b7:1,b8:1,b9:1,b10:1,b11:1,b12:1,b15:1,b17:1,b18:1};
  function cautionFor(m){
    if(!m) return "";
    if(m.area === "neck") return "Keep it small and slow. No pushing into pain or tingling down the arm.";
    if(m.area === "hips" || GS_SI[m.id]) return "Keep the pelvis level and the range small. Stop if the SI joint pinches.";
    return "";
  }
  function cautionNote(m){
    const t = cautionFor(m);
    return t ? `<div class="gs-note"><p>${esc(t)}</p></div>` : "";
  }
  function todayPain(){
    const ci = (DATA.checkins && DATA.checkins[todayKey()]) || {};
    if(ci.comfort != null && ci.comfort !== "") return 10 - Number(ci.comfort);
    const s = sessionOn(todayKey());
    if(s && typeof s.pain === "number") return s.pain;
    return null;
  }
  function reliefWindow(){
    const today = todayKey();
    let best = null;
    (gs().treatments || []).forEach(t => {
      if(!t || !t.date) return;
      const span = t.type === "rfa" ? 12 : t.type === "injection" ? 6 : 0;
      if(!span) return;
      const day = daysBetween(t.date, today);
      if(day < 0 || day >= span * 7) return;
      const remain = span * 7 - day;
      if(!best || remain > best.remain) best = { week: Math.floor(day / 7) + 1, span: span, remain: remain, type: t.type };
    });
    return best;
  }
  function reliefCard(){
    const w = reliefWindow();
    if(!w) return "";
    const g = gs();
    const high = todayPain() != null && todayPain() >= 7;
    const blocked = g.locked || pendingMorning() || sessionOn(todayKey()) || (g.start && g.start > todayKey());
    const line = high
      ? "Pain is high today. The shortest routine is enough."
      : "This is the best time to build strength. Keep showing up, even for a short session.";
    return `<div class="card tint" id="gsRelief">
      <div class="eyebrow">Relief window, week ${w.week}</div>
      <p class="sub" style="margin:6px 0 0">${line}</p>
      ${high && !blocked ? `<button type="button" class="btn gs-go" id="gsStartShort" data-gs="start-short">Start a short session</button>` : ""}
    </div>`;
  }
  function nav(){
    if(gsScreen === "session") return "";
    const tabs = [["home","Today"],["library","Library"],["history","History"],["info","Info"],["settings","Settings"]];
    return `<div class="gs-nav" role="tablist">${tabs.map(([id,label]) =>
      `<button type="button" class="${gsScreen===id?"on":""}" data-gs="nav" data-arg="${id}" aria-pressed="${gsScreen===id}">${label}</button>`
    ).join("")}</div>`;
  }
  function colorFor(pain, symptoms){
    if(symptoms || pain >= 6) return "red";
    if(pain >= 4) return "yellow";
    return "green";
  }
  function adviceCopy(kind, canProgress){
    if(kind === "red") return {t:"Red. Step back.", b:"Rest from the program and check with your PT or doctor before you continue. If something feels urgent, use the signs in Info."};
    if(kind === "yellow") return {t:"Yellow. Hold here.", b:"Stay at this level. Next time, use about half the dose and keep only the movements that feel calm."};
    if(canProgress) return {t:"Green. You can move forward if you want.", b:"These days have been kind. The next phase is offered below. You choose when, and only if your PT agrees."};
    return {t:"Green. Keep going gently.", b:"Stay at this level. A run of green days is what opens the next phase, and you will confirm it before anything changes."};
  }

  function viewHome(){
    const g = gs();
    const p = phaseDef();
    const r = routine();
    const M = moves();
    const w = weekNum();
    const future = g.start && g.start > todayKey();
    const morning = pendingMorning();
    const done = sessionOn(todayKey());
    const dots = Array.from({length:12}, (_,i) => `<i class="${i+1===w?"now":i+1<w?"done":""}"></i>`).join("");
    const offer = eligible() && g.declinedOn !== todayKey() && !morning;
    const adv = gsAdvice ? adviceCopy(gsAdvice, offer && gsAdvice==="green") : null;
    let primary = "";
    if(morning){
      primary = morningCard(morning);
    } else if(g.locked){
      primary = `<div class="gs-note r" id="gsLocked"><strong>Paused for now.</strong><p>Wait for your PT or doctor before you practice again. Urgent signs are in Info.</p>
        <button type="button" class="btn gs-go" data-gs="unlock" id="gsUnlock">My PT or doctor says I can continue</button></div>`;
    } else if(done){
      primary = `<div class="card tint" id="gsDoneToday"><h3>You made time for yourself.</h3><p class="sub">Today's practice is saved. Rest is part of the work. Tomorrow we'll ask how the night went.</p></div>`;
    } else if(future){
      primary = `<div class="card tint"><h3>Your start day is ahead.</h3><p class="sub">The program begins ${esc(fmt(g.start))}. You can look through the library until then.</p></div>`;
    } else if(g.draft){
      primary = `<button type="button" class="btn gs-go" id="gsStart" data-gs="start">Resume today's practice</button>`;
    } else {
      primary = `<button type="button" class="btn gs-go" id="gsStart" data-gs="start">Start today's practice</button>`;
    }
    const list = r.ids.map(id => {
      const m = M[id];
      return `<button type="button" class="gs-row" data-gs="open" data-arg="${esc(id)}"><span class="gs-row-art">${art(id, short(m))}</span><span><b>${esc(short(m))}</b><small>${esc(m.area)} · phase ${m.phase}</small></span></button>`;
    }).join("");
    const nextName = g.phase === 3 ? "maintenance" : ("phase " + (g.phase + 1));
    return `${pageHead("Gentle Strength", g.maintenance ? "A lighter rhythm" : p.name, p.goal || "", "leaf", "#4F7D62")}
      ${nav()}
      <div id="gsHome">
        ${adv ? `<div class="gs-note ${gsAdvice==="red"?"r":gsAdvice==="yellow"?"y":""}" id="gsAdvice"><strong>${esc(adv.t)}</strong><p>${esc(adv.b)}</p></div>` : ""}
        ${reliefCard()}
        <button type="button" class="gs-row" data-gs="nav" data-arg="spine" id="gsSpineLink"><span><b>My spine</b><small>Your notes, questions, and treatment log</small></span></button>
        <div class="card tint gs-hero">
          <div>
            <div class="eyebrow">${g.maintenance ? "Maintenance" : ("Phase " + g.phase + " · Week " + w + " of 12")}</div>
            <h3 style="margin:4px 0 6px">${esc(g.maintenance ? "Keep what feels kind" : p.name)}</h3>
            <p class="sub" style="margin:0">${esc(r.tag || "Today's practice")} · about ${esc(p.daily_routine_min || "10 to 15")} minutes</p>
          </div>
          ${art("phase"+g.phase, p.name, true)}
        </div>
        <div class="card tint">
          <div class="gs-spread"><strong>Your 12 weeks</strong><span class="sub" id="gsWeekLabel">Week ${w} of 12</span></div>
          <div class="gs-weeks" aria-label="Week ${w} of 12">${dots}</div>
          <p class="sub">The marks follow the calendar. A quiet day still counts. You move to the next phase only after green weeks, and only when you say yes.</p>
        </div>
        ${offer ? `<div class="card tint" id="gsAdvance"><div class="eyebrow">A next step is ready</div><h3>${g.phase===3 ? "Shift into maintenance?" : ("Ready for phase " + (g.phase+1) + "?")}</h3><p class="sub">${esc(p.progress_when || "")}</p><p class="sub">Only continue if these movements feel easy and your PT agrees. Staying here is a fine choice.</p>
          <button type="button" class="btn gs-go" data-gs="advance-yes" id="gsAdvanceYes">${g.phase===3 ? "Begin maintenance" : ("Yes, start " + nextName)}</button>
          <button type="button" class="btn ghost gs-go" data-gs="advance-no" id="gsAdvanceNo">Stay in this phase</button></div>` : ""}
        ${primary}
        ${(!g.locked && !morning && !done && !future) ? `<div class="card tint" id="gsRoutine"><h3>${esc(r.tag || "Today's movements")}</h3><p class="sub">${r.ids.length} movements. Take breaks whenever you need. Stop if pain climbs above 3 out of 10 or starts to spread.</p>${list}</div>` : (done ? `<div class="card tint"><h3>What you practiced</h3>${list}</div>` : "")}
        ${g.phase===1 ? `<div class="card tint"><h3>A small reset through the day</h3><p class="sub">Seated chin tucks can be a gentle break while you sit. They are not part of the timed practice.</p>
          <button type="button" class="gs-row" data-gs="open" data-arg="n4"><span class="gs-row-art">${art("n4","Seated chin tuck")}</span><span><b>Seated chin tuck</b><small>neck · a few easy reps</small></span></button></div>` : ""}
        <div class="card tint gs-hero">
          ${art("walk","A short walk", true)}
          <div><h3>A little fresh air</h3><p class="sub">A short daily walk belongs with this program. Start with 5 to 10 minutes, and add a minute or two a week only if your body stays calm the next day.</p></div>
        </div>
        ${g.reduced && !g.locked ? `<div class="gs-note y"><strong>Gentler dose today.</strong><p>Use about half the usual holds or reps. Stay with what feels easy.</p></div>` : ""}
      </div>
      ${footer()}`;
  }
  function morningCard(s){
    return `<div class="card tint gs-stack" id="gsMorning">
      <h3>How did the night go?</h3>
      <p class="sub">This is the 24 hour check for ${esc(fmt(s.date))}. It helps decide whether to keep going, hold, or step back.</p>
      <div class="gs-choices" role="group" aria-label="How you feel compared with before that practice">
        <button type="button" class="gs-choice ${gsMorningPick==="better"?"on":""}" data-gs="morning-pick" data-arg="better">Better or the same</button>
        <button type="button" class="gs-choice ${gsMorningPick==="worse"?"on":""}" data-gs="morning-pick" data-arg="worse">More sore or stiff</button>
        <button type="button" class="gs-choice ${gsMorningPick==="unsure"?"on":""}" data-gs="morning-pick" data-arg="unsure">I'm not sure</button>
      </div>
      <label class="gs-check"><input type="checkbox" id="gsMorningRed" ${gsMorningRed?"checked":""}><span>I have numbness, tingling, or pain that is spreading.</span></label>
      <button type="button" class="btn gs-go" id="gsMorningSave" data-gs="morning-save" ${gsMorningPick?"":"disabled"}>Save this check</button>
    </div>`;
  }

  function viewSession(){
    const g = gs();
    const d = g.draft;
    if(!d){ gsScreen = "home"; return viewHome(); }
    const M = moves();
    const m = M[d.ids[d.index]];
    const total = d.ids.length;
    if(!m) return checkin(d, total);
    const hold = !!GS_HOLDS[m.id];
    const mod = gsMode !== "standard" ? `<div class="gs-note ${gsMode==="harder"?"y":""}" id="gsModNote"><strong>${gsMode==="easier" ? "Easier for today." : "Only if your PT has cleared a harder step."}</strong><p>${esc(m[gsMode] || "")}</p></div>` : `<div id="gsModNote" hidden></div>`;
    const vids = videosFor(m);
    const player = gsWatch ? videoBlock(m, vids) : "";
    const skip = gsSkipOpen ? `<div class="gs-note r" id="gsSkipPanel"><strong>Stop this movement.</strong><p id="gsStopIf">${esc(m.stop_if || "")}</p>
      <button type="button" class="btn gs-go gs-stop" data-gs="skip-red">End the practice. This is a red flag.</button>
      <button type="button" class="btn ghost gs-go" data-gs="skip-yes">Skip it and continue, only if things have settled</button>
      <button type="button" class="btn ghost gs-go" data-gs="skip-back">Back to the movement</button></div>` : "";
    return `<div id="gsSession">
      <div class="gs-spread">
        <button type="button" class="btn ghost tiny gs-tap" data-gs="pause">Pause</button>
        <div class="eyebrow">Movement ${d.index+1} of ${total}</div>
        <span></span>
      </div>
      <div class="gs-bar" role="progressbar" aria-valuenow="${d.index}" aria-valuemin="0" aria-valuemax="${total}"><span style="width:${Math.round(d.index/Math.max(1,total)*100)}%"></span></div>
      <div class="eyebrow">${esc(m.area)} · phase ${m.phase}</div>
      <h2 class="gs-title" id="gsMoveName">${esc(short(m))}</h2>
      <p class="sub">${esc(m.purpose || "")}</p>
      ${art(m.id, short(m), true)}
      ${cautionNote(m)}
      ${m.only_if ? `<div class="gs-note y"><strong>Only if your PT agrees.</strong><p>${esc(m.only_if)}</p></div>` : ""}
      <div class="card tint">
        <h3>Get comfortable</h3>
        <p>${esc(m.setup || "")}</p>
        <h3>How to move</h3>
        <ol class="gs-steps">${(m.steps||[]).map(s => `<li>${esc(s)}</li>`).join("")}</ol>
        <p class="sub"><b>What you may feel:</b> ${esc(m.feel || "")}</p>
        <button type="button" class="btn ghost gs-go" id="gsWatch" data-gs="watch">${gsWatch ? "Hide the demo" : "Watch demo"}</button>
        ${player}
      </div>
      <div class="card tint">
        <div class="eyebrow">Your dose</div>
        <p><b>${esc(m.dose || "")}</b></p>
        ${g.reduced ? `<div class="gs-note y">Use about half of this today.</div>` : ""}
        <div class="gs-pair">
          <button type="button" class="btn ${gsMode==="easier"?"":"ghost"} gs-go" id="gsEasier" data-gs="mode" data-arg="easier" aria-pressed="${gsMode==="easier"}">Easier</button>
          <button type="button" class="btn ${gsMode==="harder"?"":"ghost"} gs-go" id="gsHarder" data-gs="mode" data-arg="harder" aria-pressed="${gsMode==="harder"}">Harder</button>
        </div>
        ${mod}
        <div class="gs-timer">
          <div class="eyebrow">${hold ? "Hold timer" : "Rep counter"}</div>
          <div class="gs-num" id="gsTime">${hold ? clock(gsRemain) : String(gsReps)}</div>
          <p class="sub" id="gsReps" aria-live="polite"></p>
          <div class="gs-pair">
            ${hold
              ? `<button type="button" class="btn gs-go" id="gsHold" data-gs="hold">${gsRemain===0?"New hold":"Start hold"}</button><button type="button" class="btn ghost gs-go" data-gs="timer-reset">Reset</button>`
              : `<button type="button" class="btn gs-go" id="gsRep" data-gs="rep">Count a rep</button><button type="button" class="btn ghost gs-go" data-gs="timer-reset">Reset</button>`}
          </div>
          <p class="sub">${hold ? "Breathe while you hold. Rest fully between holds." : "Move at a comfortable pace. Breathe out on the effort."}${GS_SIDES[m.id] ? " Switch sides, and reset the counter between them." : ""}</p>
        </div>
      </div>
      <button type="button" class="btn gs-go" id="gsNext" data-gs="next">Movement complete</button>
      <button type="button" class="btn gs-go gs-stop" id="gsSkip" data-gs="skip">This hurts, skip</button>
      ${skip}
      <p class="sub" style="text-align:center">Stop if pain rises above 3 out of 10, or if it spreads.</p>
    </div>`;
  }
  function videoBlock(m, vids){
    const v = vids[gsVid] || m;
    const id = videoId(v.video_url);
    const start = Math.max(0, Number(v.video_start_seconds) || 0);
    if(!id) return `<p class="sub">This demo is unavailable right now.</p>`;
    const alts = vids.length > 1 ? `<div class="gs-stack">${vids.map((x,i) => i===gsVid ? "" : `<button type="button" class="btn ghost gs-go" data-gs="alt" data-arg="${i}">${esc(x.video_title || "Another demo")}</button>`).join("")}</div>` : "";
    const stamp = start ? ("Starts at " + Math.floor(start/60) + ":" + String(start%60).padStart(2,"0") + ". ") : "";
    return `<div class="gs-video-wrap" id="gsVideo">
      <iframe class="gs-video" title="${esc(v.video_title || short(m))}" src="https://www.youtube-nocookie.com/embed/${id}?start=${start}&rel=0&playsinline=1" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
      <p class="sub">${esc(stamp)}${esc(v.video_channel || "")}. Follow your dose, not the video's, if they differ.</p>
      ${alts}
    </div>`;
  }
  function scoreButtons(){
    let html = "";
    for(let i=0;i<=10;i++){
      const band = i>=6 ? "r" : i>=4 ? "y" : "g";
      html += `<button type="button" class="${band}${gsScore===i?" on":""}" data-gs="score" data-arg="${i}" aria-pressed="${gsScore===i}">${i}</button>`;
    }
    return html;
  }
  function checkin(d, total){
    const symptoms = gsSymptoms || !!d.red;
    const shown = gsScore !== null || symptoms;
    const col = colorFor(gsScore==null?0:gsScore, symptoms);
    const words = col==="red"
      ? "<strong>Red. Stop here.</strong><p>Do not keep exercising. If this is new, spreading, or severe, get medical advice. Urgent signs are in Info.</p>"
      : col==="yellow"
        ? "<strong>Yellow. Ease off.</strong><p>Leave out the sore movement. Next time, use about half the dose and hold at this level.</p>"
        : "<strong>Green. A gentle range.</strong><p>Notice whether you are back to your usual self within an hour, and no worse tomorrow, before you add anything.</p>";
    return `<div id="gsSession">
      <div class="eyebrow">Practice check-in</div>
      <h2 class="gs-title">How did your body feel?</h2>
      <p class="sub">${(d.done||[]).length} movements completed · ${(d.skipped||[]).length} skipped.</p>
      <div class="card tint gs-stack">
        <p>Choose the highest pain you felt, including any movement you skipped.</p>
        <div class="gs-score" id="gsScore" role="group" aria-label="Pain from 0 to 10">${scoreButtons()}</div>
        <div class="gs-spread sub"><span>0, no pain</span><span>10, worst pain</span></div>
        <label class="gs-check"><input type="checkbox" id="gsSymptoms" data-gs="symptoms" ${symptoms?"checked":""}><span>I had numbness, tingling, or pain that spread into an arm or leg.</span></label>
        <div class="gs-note ${col==="green"?"":col==="yellow"?"y":"r"}" id="gsPainNote" ${shown?"":"hidden"}>${words}</div>
        <button type="button" class="btn gs-go" id="gsSavePain" data-gs="save-pain" ${gsScore===null?"disabled":""}>Save my check-in</button>
      </div>
    </div>`;
  }

  function viewLibrary(){
    const M = (prog() && prog().movements) || [];
    const rows = M.filter(m => (gsArea==="all" || m.area===gsArea) && (gsPhaseF==="all" || String(m.phase)===String(gsPhaseF)));
    if(gsScreen==="move" && gsMoveId && moves()[gsMoveId]) return viewMove(moves()[gsMoveId]);
    const areas = [["all","All"],["neck","Neck"],["back","Back"],["hips","Hips"]];
    const phases = [["all","All phases"],["1","Phase 1"],["2","Phase 2"],["3","Phase 3"]];
    return `${pageHead("Movement library", "All 28 movements.", "Look around to understand them. Your daily practice only includes the ones for this phase, plus any your PT has turned on in Settings.", "leaf", "#4F7D62")}
      ${nav()}
      <div id="gsLibrary" class="card tint">
        <div class="gs-choices">${areas.map(([id,label]) => `<button type="button" class="gs-choice ${gsArea===id?"on":""}" data-gs="area" data-arg="${id}">${label}</button>`).join("")}</div>
        <div class="gs-choices">${phases.map(([id,label]) => `<button type="button" class="gs-choice ${String(gsPhaseF)===id?"on":""}" data-gs="phasef" data-arg="${id}">${label}</button>`).join("")}</div>
        <p class="sub">${rows.length} movements</p>
        ${rows.map(m => `<button type="button" class="gs-row" data-gs="open" data-arg="${esc(m.id)}"><span class="gs-row-art">${art(m.id, short(m))}</span><span><b>${esc(short(m))}</b><small>${esc(m.area)} · phase ${m.phase}${m.only_if?" · only if your PT agrees":""}</small></span></button>`).join("")}
      </div>${footer()}`;
  }
  function viewMove(m){
    const vids = videosFor(m);
    return `${nav()}
      <button type="button" class="btn ghost tiny gs-tap" data-gs="nav" data-arg="library">‹ Library</button>
      <div id="gsMove">
        <div class="eyebrow">${esc(m.area)} · phase ${m.phase}</div>
        <h2 class="gs-title">${esc(short(m))}</h2>
        ${art(m.id, short(m), true)}
        ${cautionNote(m)}
        ${m.only_if ? `<div class="gs-note y"><strong>Only if your PT agrees.</strong><p>${esc(m.only_if)}</p></div>` : ""}
        <div class="card tint gs-stack">
          <p>${esc(m.purpose||"")}</p>
          <h3>Set up</h3><p>${esc(m.setup||"")}</p>
          <h3>Move</h3><ol class="gs-steps">${(m.steps||[]).map(s=>`<li>${esc(s)}</li>`).join("")}</ol>
          <h3>Dose</h3><p>${esc(m.dose||"")}</p>
          <p><b>What you may feel:</b> ${esc(m.feel||"")}</p>
          <p><b>Easier:</b> ${esc(m.easier||"")}</p>
          <p><b>Harder, with your PT:</b> ${esc(m.harder||"")}</p>
          <div class="gs-note r"><strong>When to stop</strong><p>${esc(m.stop_if||"")}</p></div>
          <button type="button" class="btn ghost gs-go" data-gs="watch">${gsWatch?"Hide the demo":"Watch demo"}</button>
          ${gsWatch ? videoBlock(m, vids) : ""}
        </div>
      </div>${footer()}`;
  }

  function viewHistory(){
    const list = byDateDesc(sessions());
    const month = gsMonth || todayKey().slice(0,7);
    const parts = month.split("-");
    const y = +parts[0], m = +parts[1];
    const first = new Date(y, m-1, 1);
    const count = new Date(y, m, 0).getDate();
    let cells = "";
    for(let i=0;i<first.getDay();i++) cells += `<span class="gs-day empty"></span>`;
    for(let d=1; d<=count; d++){
      const key = month + "-" + String(d).padStart(2,"0");
      const s = sessionOn(key);
      const col = s ? finalColor(s) : "";
      const tx = (gs().treatments || []).find(t => t && t.date === key);
      const txTitle = tx ? (txLabel(tx.type) + (tx.locations && tx.locations.length ? ", " + tx.locations.map(locLabel).join(", ") : "")) : "";
      cells += `<span class="gs-day ${col}${key===todayKey()?" today":""}" title="${s ? ("Pain "+s.pain) : "No practice"}${txTitle ? ". " + txTitle : ""}">${d}${tx ? `<i class="gs-txdot"></i>` : ""}</span>`;
    }
    const greens = list.filter(s => finalColor(s)==="green").length;
    const avg = list.length ? (list.reduce((a,s)=>a+s.pain,0) / list.length).toFixed(1) : "·";
    return `${pageHead("Your history", "How the weeks have felt.", "Green means you settled. Yellow means hold. Red means stop and get advice. Gray is waiting on the next-day check.", "leaf", "#4F7D62")}
      ${nav()}
      <div id="gsHistory">
        <div class="gs-stats">
          <div><b>${list.length}</b><span>Practices</span></div>
          <div><b>${greens}</b><span>Green days</span></div>
          <div><b>${avg}</b><span>Average pain</span></div>
        </div>
        <div class="card tint">
          <div class="gs-spread">
            <button type="button" class="btn ghost tiny gs-tap" data-gs="month" data-arg="-1" aria-label="Previous month">‹</button>
            <strong>${esc(first.toLocaleDateString(undefined,{month:"long", year:"numeric"}))}</strong>
            <button type="button" class="btn ghost tiny gs-tap" data-gs="month" data-arg="1" aria-label="Next month">›</button>
          </div>
          <div class="gs-cal" id="gsCal">${["S","M","T","W","T","F","S"].map(x=>`<span class="gs-dow">${x}</span>`).join("")}${cells}</div>
        </div>
        <div class="card tint" id="gsTrend">
          <h3>Pain over time</h3>
          <p class="sub">The highest pain you logged at the end of each practice.</p>
          ${chart(list.slice(0, 30).reverse())}
          ${(gs().treatments || []).length ? `<p class="sub">${(gs().treatments || []).slice().sort((a,b)=>(b.date||"").localeCompare(a.date||"")).slice(0,6).map(t => esc(fmt(t.date)) + " · " + esc(txLabel(t.type)) + (t.painBefore!=null ? " · pain before " + t.painBefore : "")).join("<br>")}</p>` : ""}
        </div>
        <div class="card tint">
          <h3>Recent practices</h3>
          ${list.length ? list.slice(0, 20).map(s => `<div class="gs-row static"><span><b>${esc(fmt(s.date))} · phase ${s.phase}</b><small>${(s.done||[]).length} done · ${(s.skipped||[]).length} skipped · ${s.morning?"next day checked":"next day not checked yet"}</small></span><span class="gs-pill ${finalColor(s)}">${s.pain}/10 · ${finalColor(s)}</span></div>`).join("") : `<p class="empty">Your first practice will show up here.</p>`}
        </div>
      </div>${footer()}`;
  }
  function chart(list){
    if(!list.length) return `<p class="empty">Your trend starts after the first check-in.</p>`;
    const x = i => list.length===1 ? 160 : 36 + i/(list.length-1)*250;
    const y = p => 150 - p*12;
    const txDates = {};
    (gs().treatments || []).forEach(t => { if(t && t.date) txDates[t.date] = t; });
    const dots = list.map((s,i) => `<circle cx="${x(i)}" cy="${y(s.pain)}" r="${txDates[s.date]?6:4}" fill="${s.color==="red"?"#A35340":s.color==="yellow"?"#846019":"#4F7D62"}" ${txDates[s.date]?'stroke="#244433" stroke-width="2"':""}><title>${esc(fmt(s.date))}: ${s.pain}/10${txDates[s.date]?" · "+txLabel(txDates[s.date].type):""}</title></circle>`).join("");
    const line = list.map((s,i) => x(i)+","+y(s.pain)).join(" ");
    return `<svg class="gs-chart" viewBox="0 0 320 180" role="img" aria-label="Pain trend">
      <rect x="36" y="${y(3)}" width="250" height="36" fill="#E7F0E4" rx="4"></rect>
      <rect x="36" y="${y(5)}" width="250" height="24" fill="#F8EFCF"></rect>
      <rect x="36" y="${y(10)}" width="250" height="60" fill="#F8E4DC" rx="4"></rect>
      <polyline points="${line}" fill="none" stroke="#4F7D62" stroke-width="2.5" stroke-linejoin="round"></polyline>
      ${dots}
    </svg>`;
  }

  function viewInfo(){
    const P = prog();
    const rules = (P && P.global_rules) || {};
    const flags = (P && P.red_flags) || [];
    const when = (P && P.when_not_to_use) || {};
    const phases = (P && P.phases) || [];
    return `${pageHead("Safety", "Move with care.", "You never have to push through pain to make progress.", "leaf", "#4F7D62")}
      ${nav()}
      <div id="gsInfo">
        <button type="button" class="btn gs-go" data-gs="nav" data-arg="spine" id="gsInfoSpine">My spine</button>
        <div class="gs-note r" id="gsUrgent"><strong>Urgent signs. Get help now.</strong>
          <p>Seek emergency care for new bladder or bowel trouble, trouble starting to urinate with back pain, numbness in the groin or saddle area, numbness or weakness in both legs, or a sudden severe headache with neck pain, vision change, slurred speech, or sudden weakness.</p>
        </div>
        <div class="card tint">
          <h3>Red flags</h3>
          ${flags.map(f => `<p>${esc(f)}</p>`).join("")}
          <p><b>Do not wait for the next practice if one of these is new.</b></p>
        </div>
        <div class="card tint">
          <h3>Your traffic light</h3>
          <div class="gs-note"><strong>Green, 0 to 3.</strong><p>Back to your usual self within an hour, and no worse the next morning.</p></div>
          <div class="gs-note y"><strong>Yellow, 4 to 5, or a lasting ache.</strong><p>Stop that movement. Use about half the dose next time and hold at this level.</p></div>
          <div class="gs-note r"><strong>Red, 6 or more, or numbness, tingling, or spreading pain.</strong><p>Stop. Get advice before you continue, and talk with your PT about stepping back a phase.</p></div>
          <p class="sub">${esc(rules.next_day_check || "")}</p>
          <p class="sub">${esc(rules.breathing || "Breathe out on the effort. Do not hold your breath.")}</p>
        </div>
        <div class="card tint">
          <h3>Flare plan</h3>
          <p>Stop the movement that hurts. If you are in the yellow zone, rest and use about half the previous dose when it feels comfortable to try again. If you are in the red zone, pause the program and talk with your PT or doctor before you exercise again.</p>
          <p>Do not test painful directions during a flare.</p>
          <p class="sub">${esc(rules.daily_vs_less || "")}</p>
          <p class="sub">${esc(rules.walking || "")}</p>
        </div>
        <div class="card tint">
          <h3>When to see a PT</h3>
          <p>${esc(rules.clinician_first || "One visit with a physical therapist is the best way to choose the right direction for you.")}</p>
          <p>Ask for a review if you keep flaring, if symptoms do not settle, or if you are unsure whether to bend forward or arch back.</p>
          ${Object.keys(when).map(k => `<details class="gs-details"><summary>${esc(k.charAt(0).toUpperCase()+k.slice(1))}</summary><p>${esc(when[k])}</p></details>`).join("")}
        </div>
        <div class="card tint">
          <h3>The three phases</h3>
          ${phases.map(p => `<details class="gs-details"><summary>Phase ${p.phase}: ${esc(p.name)} (${esc(p.weeks||"")})</summary><p>${esc(p.goal||"")}</p><p class="sub"><b>Move on when:</b> ${esc(p.progress_when||"")}</p>${p.maintenance?`<p>${esc(p.maintenance)}</p>`:""}</details>`).join("")}
        </div>
      </div>${footer()}`;
  }

  function viewSettings(){
    const g = gs();
    const list = ((prog() && prog().movements) || []).filter(m => m.only_if);
    return `${pageHead("Settings", "Only if your PT agrees.", "These movements stay out of your practice until you turn them on. Flexion and extension are different directions, so choose at most one of knee to chest and lying on your stomach.", "leaf", "#4F7D62")}
      ${nav()}
      <div id="gsSettings" class="card tint gs-stack">
        ${gsErr ? `<p class="gs-err">${esc(gsErr)}</p>` : ""}
        ${list.map(m => `<label class="gs-check"><input type="checkbox" data-only="${esc(m.id)}" ${g.enabled.indexOf(m.id)>=0?"checked":""}><span><b>${esc(short(m))}</b><br><span class="sub">${esc(m.only_if)}</span></span></label>`).join("")}
        <button type="button" class="btn gs-go" data-gs="save-settings" id="gsSaveSettings">Save settings</button>
      </div>${footer()}`;
  }

  function txLabel(type){
    if(type === "rfa") return "RFA";
    if(type === "injection") return "Injection";
    return "Other";
  }
  function locLabel(id){
    if(id === "neck") return "Neck";
    if(id === "back") return "Lower back";
    if(id === "si") return "SI joint";
    return id;
  }
  let gsTxType = "injection";
  let gsTxLocs = [];
  let gsTxEdit = "";
  let gsTxDate = "";
  let gsTxPain = "";
  let gsTxNote = "";
  let spineTimer = null;
  function stashTx(){
    const date = document.querySelector("[data-tx='date']");
    const pain = document.querySelector("[data-tx='pain']");
    const note = document.querySelector("[data-tx='note']");
    if(date) gsTxDate = date.value;
    if(pain) gsTxPain = pain.value;
    if(note) gsTxNote = note.value;
  }
  function viewSpine(){
    const g = gs();
    const s = g.spine;
    const locs = [["neck","Neck"],["back","Lower back"],["si","SI joint"]];
    const types = [["injection","Injection"],["rfa","RFA"],["other","Other"]];
    const questions = (s.questions || []).map(q => `<div class="gs-spread"><label class="gs-check" data-gs="q-toggle" data-arg="${esc(q.id)}"><input type="checkbox" ${q.done?"checked":""}><span>${esc(q.text)}</span></label><button type="button" class="btn ghost tiny gs-tap" data-gs="q-del" data-arg="${esc(q.id)}" aria-label="Remove question">Remove</button></div>`).join("");
    const rows = (g.treatments || []).slice().sort((a,b)=>(b.date||"").localeCompare(a.date||"")).map(t => {
      const follow = t.follow || {};
      const slots = [["w1","About 1 week"],["w2","About 2 weeks"],["w4","About 4 weeks"]].map(([k,label]) => {
        const val = follow[k] && follow[k].pain != null ? follow[k].pain : "";
        return `<label class="sub">${label}<input type="number" min="0" max="10" step="1" data-follow="${esc(t.id)}:${k}" value="${esc(String(val))}" placeholder="Pain 0 to 10"></label>`;
      }).join("");
      return `<div class="card" id="tx-${esc(t.id)}" style="padding:12px">
        <div class="gs-spread"><strong>${esc(fmt(t.date))} · ${esc(txLabel(t.type))}</strong><button type="button" class="btn ghost tiny gs-tap" data-gs="tx-del" data-arg="${esc(t.id)}">Delete</button></div>
        <p class="sub">${(t.locations||[]).map(locLabel).map(esc).join(", ") || "No location"}${t.painBefore!=null ? " · pain before " + t.painBefore : ""}</p>
        ${t.note ? `<p>${esc(t.note)}</p>` : ""}
        <button type="button" class="btn ghost tiny gs-tap" data-gs="tx-edit" data-arg="${esc(t.id)}">Edit</button>
        <div class="gs-stack" style="margin-top:8px">${slots}</div>
      </div>`;
    }).join("");
    const sections = [
      ["conditions","Conditions"],
      ["hard","What makes it hard right now"],
      ["options","Treatment options"],
      ["goal","Long-term goal"]
    ];
    return `${pageHead("My spine", "Care notes", "A place for what your doctor said, and for the questions you want to ask next.", "leaf", "#4F7D62")}
      ${nav()}
      <div id="gsSpine">
        ${sections.map(([key,label]) => `<div class="card tint gs-spine"><h3>${label}</h3><textarea data-spine="${key}">${esc(s[key] || "")}</textarea></div>`).join("")}
        <div class="card tint" id="gsQuestions">
          <h3>Questions for my doctor</h3>
          ${questions || `<p class="sub">Nothing here yet.</p>`}
          <div class="gs-spread" style="margin-top:8px">
            <input type="text" data-spine-q placeholder="Add a question" />
            <button type="button" class="btn tiny gs-tap" data-gs="q-add">Add</button>
          </div>
        </div>
        <div class="card tint" id="gsTxForm">
          <h3>${gsTxEdit ? "Edit treatment" : "Treatment log"}</h3>
          <label class="sub">Date<input type="date" data-tx="date" value="${esc(gsTxDate || todayKey())}"></label>
          <div class="gs-choices" style="margin-top:8px">${types.map(([id,label]) => `<button type="button" class="gs-choice ${gsTxType===id?"on":""}" data-gs="tx-type" data-arg="${id}">${label}</button>`).join("")}</div>
          <div class="gs-choices">${locs.map(([id,label]) => `<button type="button" class="gs-choice ${gsTxLocs.indexOf(id)>=0?"on":""}" data-gs="tx-loc" data-arg="${id}" aria-pressed="${gsTxLocs.indexOf(id)>=0}">${label}</button>`).join("")}</div>
          <label class="sub">Pain before, 0 to 10<input type="number" min="0" max="10" step="1" data-tx="pain" value="${esc(gsTxPain)}"></label>
          <label class="sub">Note, optional<textarea data-tx="note">${esc(gsTxNote)}</textarea></label>
          <button type="button" class="btn gs-go" id="gsTxSave" data-gs="tx-save">${gsTxEdit ? "Save changes" : "Add treatment"}</button>
          ${gsTxEdit ? `<button type="button" class="btn ghost gs-go" data-gs="tx-cancel">Cancel</button>` : ""}
        </div>
        <div id="gsTxList" class="gs-stack">${rows || `<p class="empty">No treatments yet.</p>`}</div>
      </div>${footer()}`;
  }

  function view_gentle(){
    const g = gentleHeal();
    if(!g.start){
      g.start = todayKey();
      if(!g.phaseStart) g.phaseStart = g.start;
      saveG();
    } else if(!g.phaseStart){
      g.phaseStart = g.start;
      saveG();
    }
    if(g.draft && g.draft.date !== todayKey()){
      g.draft = null;
      if(gsScreen === "session") gsScreen = "home";
      saveG();
    }
    if(GENTLE_ERR){
      return `${pageHead("Gentle Strength", "One moment.", "The program could not load. Check your connection and try again.", "leaf", "#4F7D62")}`;
    }
    if(!prog()){
      return `${pageHead("Gentle Strength", "Getting your practice ready.", "This will only take a moment.", "leaf", "#4F7D62")}`;
    }
    if(gsScreen === "session") return viewSession();
    if(gsScreen === "library" || gsScreen === "move") return viewLibrary();
    if(gsScreen === "history") return viewHistory();
    if(gsScreen === "info") return viewInfo();
    if(gsScreen === "settings") return viewSettings();
    if(gsScreen === "spine") return viewSpine();
    return viewHome();
  }

  function startPractice(short){
    const g = gs();
    if(g.locked || pendingMorning() || sessionOn(todayKey()) || (g.start && g.start > todayKey())) return;
    if(g.draft && g.draft.date === todayKey()){
      gsScreen = "session";
      gsScore = null;
      gsSymptoms = !!g.draft.red;
      gsSkipOpen = false;
      gsWatch = false;
      gsMode = "standard";
      resetTimer();
      render();
      return;
    }
    const r = routine();
    const ids = short ? r.ids.slice(0, Math.min(3, r.ids.length)) : r.ids;
    g.draft = {date: todayKey(), phase: g.phase, tag: short ? "Short session" : r.tag, ids: ids, index: 0, done: [], skipped: [], red: false};
    gsScore = null;
    gsSymptoms = false;
    gsSkipOpen = false;
    gsWatch = false;
    gsVid = 0;
    gsMode = "standard";
    gsScreen = "session";
    resetTimer();
    saveG();
    render();
  }
  function goNext(skip, red){
    const g = gs();
    const d = g.draft;
    if(!d) return;
    const id = d.ids[d.index];
    if(id) (skip ? d.skipped : d.done).push(id);
    d.index++;
    if(red){
      d.red = true;
      d.skipped = d.skipped.concat(d.ids.slice(d.index));
      d.index = d.ids.length;
      gsSymptoms = true;
      g.locked = true;
      g.reduced = true;
    }
    gsSkipOpen = false;
    gsWatch = false;
    gsMode = "standard";
    gsVid = 0;
    resetTimer();
    saveG();
    render();
  }
  function savePain(){
    const g = gs();
    const d = g.draft;
    if(!d || gsScore === null) return;
    const symptoms = gsSymptoms || !!d.red;
    const color = colorFor(gsScore, symptoms);
    g.sessions = g.sessions || [];
    g.sessions.push({
      id: uid(),
      date: d.date || todayKey(),
      phase: d.phase || g.phase,
      tag: d.tag || "",
      pain: gsScore,
      symptoms: symptoms,
      color: color,
      done: d.done || [],
      skipped: d.skipped || [],
      endedAt: Date.now(),
      morning: null
    });
    g.draft = null;
    if(color === "red"){ g.locked = true; g.reduced = true; }
    else if(color === "yellow") g.reduced = true;
    gsScreen = "home";
    gsAdvice = color;
    gsScore = null;
    gsSymptoms = false;
    saveG();
    try{ celebrate(color==="green" ? "Saved. We'll check in tomorrow." : "Saved. Be gentle with the rest of today."); }catch(e){}
    render();
  }
  function saveMorning(){
    const s = pendingMorning();
    if(!s || !gsMorningPick) return;
    const g = gs();
    const red = !!gsMorningRed;
    let color = "yellow";
    if(red) color = "red";
    else if(gsMorningPick === "better") color = "green";
    s.morning = {color: color, answer: gsMorningPick, red: red, at: Date.now()};
    if(color === "red"){
      g.phase = Math.max(1, g.phase - 1);
      g.phaseStart = todayKey();
      g.maintenance = false;
      g.locked = true;
      g.reduced = true;
      g.draft = null;
    } else if(color === "yellow"){
      g.reduced = true;
    } else if(!g.locked && finalColor(s) === "green"){
      g.reduced = false;
    }
    gsAdvice = color;
    gsMorningPick = "";
    gsMorningRed = false;
    saveG();
    render();
  }
  function saveSettings(){
    const chosen = Array.from(document.querySelectorAll("[data-only]:checked")).map(el => el.getAttribute("data-only"));
    if(chosen.indexOf("b4") >= 0 && chosen.indexOf("b5") >= 0){
      gsErr = "Choose just one direction: knee to chest, or lying on your stomach.";
      render(); return;
    }
    const g = gs();
    g.enabled = chosen;
    gsErr = "";
    if(g.draft && g.draft.ids){
      const M = moves();
      g.draft.ids = g.draft.ids.filter((id, i) => i < g.draft.index || !M[id] || !M[id].only_if || chosen.indexOf(id) >= 0);
    }
    saveG();
    try{ celebrate("Saved."); }catch(e){}
    gsScreen = "home";
    render();
  }

  function gsClick(e){
    const el = e.target.closest("[data-gs]");
    if(!el || typeof current === "undefined" || current !== "gentle") return;
    if(el.disabled) return;
    const act = el.dataset.gs;
    const arg = el.dataset.arg || "";
    if(act === "nav"){
      pauseTimer();
      gsWatch = false;
      gsSkipOpen = false;
      gsErr = "";
      gsScreen = arg === "move" ? "library" : arg;
      if(arg !== "library") gsMoveId = "";
      render();
      return;
    }
    if(act === "start"){ startPractice(false); return; }
    if(act === "start-short"){ startPractice(true); return; }
    if(act === "pause"){
      pauseTimer();
      gsScreen = "home";
      saveG();
      render();
      return;
    }
    if(act === "next"){ goNext(false, false); return; }
    if(act === "skip"){ gsSkipOpen = !gsSkipOpen; render(); return; }
    if(act === "skip-back"){ gsSkipOpen = false; render(); return; }
    if(act === "skip-yes"){ goNext(true, false); return; }
    if(act === "skip-red"){ goNext(true, true); return; }
    if(act === "mode"){
      gsMode = (gsMode === arg) ? "standard" : arg;
      resetTimer();
      render();
      return;
    }
    if(act === "hold"){ startHold(); return; }
    if(act === "rep"){ gsReps++; buzzDone(false); paintTimer(); return; }
    if(act === "timer-reset"){ resetTimer(); paintTimer(); return; }
    if(act === "watch"){ gsWatch = !gsWatch; if(gsWatch) gsVid = 0; render(); return; }
    if(act === "alt"){ gsVid = Number(arg)||0; gsWatch = true; render(); return; }
    if(act === "score"){ gsScore = Number(arg); render(); return; }
    if(act === "symptoms"){ gsSymptoms = !!el.checked || !!(gs().draft && gs().draft.red); render(); return; }
    if(act === "save-pain"){ savePain(); return; }
    if(act === "open"){ gsMoveId = arg; gsScreen = "move"; gsWatch = false; gsVid = 0; render(); return; }
    if(act === "area"){ gsArea = arg; render(); return; }
    if(act === "phasef"){ gsPhaseF = arg; render(); return; }
    if(act === "month"){
      const base = gsMonth || todayKey().slice(0,7);
      const y = +base.slice(0,4), m = +base.slice(5,7);
      const d = new Date(y, m - 1 + Number(arg), 1);
      gsMonth = d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0");
      render();
      return;
    }
    if(act === "morning-pick"){ gsMorningPick = arg; render(); return; }
    if(act === "morning-save"){ saveMorning(); return; }
    if(act === "advance-yes"){
      if(!eligible() || gs().locked) return;
      const g = gs();
      if(g.phase === 3) g.maintenance = true;
      else { g.phase += 1; g.phaseStart = todayKey(); }
      g.draft = null;
      g.reduced = false;
      gsAdvice = "";
      saveG();
      try{ celebrate("We'll keep the same care in this next step."); }catch(e){}
      render();
      return;
    }
    if(act === "advance-no"){ gs().declinedOn = todayKey(); gsAdvice = ""; saveG(); render(); return; }
    if(act === "unlock"){
      const g = gs();
      g.locked = false;
      g.reduced = true;
      g.draft = null;
      saveG();
      try{ celebrate("Welcome back. We'll keep the dose small."); }catch(e){}
      render();
      return;
    }
    if(act === "save-settings"){ saveSettings(); return; }
    if(act === "q-add"){
      const input = document.querySelector("[data-spine-q]");
      const text = input && input.value.trim();
      if(!text) return;
      gs().spine.questions.push({ id: uid(), text: text, done: false });
      saveG(); render(); return;
    }
    if(act === "q-toggle"){
      const q = (gs().spine.questions || []).find(x => x.id === arg);
      if(q){ q.done = !q.done; saveG(); render(); }
      return;
    }
    if(act === "q-del"){
      gs().spine.questions = (gs().spine.questions || []).filter(x => x.id !== arg);
      saveG(); render(); return;
    }
    if(act === "tx-type"){ stashTx(); gsTxType = arg; render(); return; }
    if(act === "tx-loc"){
      stashTx();
      const i = gsTxLocs.indexOf(arg);
      if(i >= 0) gsTxLocs.splice(i, 1); else gsTxLocs.push(arg);
      render(); return;
    }
    if(act === "tx-edit"){
      const t = (gs().treatments || []).find(x => x.id === arg);
      if(!t) return;
      gsTxEdit = t.id;
      gsTxType = t.type || "other";
      gsTxLocs = (t.locations || []).slice();
      gsTxDate = t.date || todayKey();
      gsTxPain = t.painBefore == null ? "" : String(t.painBefore);
      gsTxNote = t.note || "";
      render(); return;
    }
    if(act === "tx-cancel"){
      gsTxEdit = ""; gsTxType = "injection"; gsTxLocs = []; gsTxDate = ""; gsTxPain = ""; gsTxNote = "";
      render(); return;
    }
    if(act === "tx-del"){
      gs().treatments = (gs().treatments || []).filter(x => x.id !== arg);
      if(gsTxEdit === arg){ gsTxEdit = ""; gsTxNote = ""; gsTxPain = ""; }
      saveG(); render(); return;
    }
    if(act === "tx-save"){
      stashTx();
      if(!/^\d{4}-\d{2}-\d{2}$/.test(gsTxDate || "")) return;
      if(!/^\d+$/.test(String(gsTxPain)) || Number(gsTxPain) > 10) return;
      const pain = Number(gsTxPain);
      const g = gs();
      const row = { date: gsTxDate, type: gsTxType || "other", locations: gsTxLocs.slice(), painBefore: pain, note: gsTxNote || "" };
      if(gsTxEdit){
        const t = (g.treatments || []).find(x => x.id === gsTxEdit);
        if(t){ t.date = row.date; t.type = row.type; t.locations = row.locations; t.painBefore = row.painBefore; t.note = row.note; }
      } else {
        g.treatments = g.treatments || [];
        g.treatments.push(Object.assign({ id: uid(), follow: {} }, row));
      }
      gsTxEdit = ""; gsTxType = "injection"; gsTxLocs = []; gsTxDate = ""; gsTxPain = ""; gsTxNote = "";
      saveG(); render(); return;
    }
  }
  function gsChange(e){
    if(typeof current === "undefined" || current !== "gentle") return;
    if(e.target && e.target.id === "gsMorningRed"){ gsMorningRed = !!e.target.checked; }
    if(e.target && e.target.id === "gsSymptoms"){
      gsSymptoms = !!e.target.checked || !!(gs().draft && gs().draft.red);
      render();
    }
    if(e.target && e.target.dataset && e.target.dataset.follow){
      const bits = e.target.dataset.follow.split(":");
      const t = (gs().treatments || []).find(x => x.id === bits[0]);
      const n = Number(e.target.value);
      if(!t || !(n >= 0 && n <= 10)) return;
      t.follow = t.follow || {};
      t.follow[bits[1]] = { pain: n, at: Date.now() };
      saveG();
    }
    if(e.target && e.target.dataset && e.target.dataset.spine){
      gs().spine[e.target.dataset.spine] = e.target.value;
      saveG();
    }
  }
  function gsSpineInput(e){
    const el = e.target;
    if(!el || !el.dataset || !el.dataset.spine) return;
    if(typeof current === "undefined" || current !== "gentle") return;
    clearTimeout(spineTimer);
    spineTimer = setTimeout(function(){
      gs().spine[el.dataset.spine] = el.value;
      saveG();
    }, 300);
  }

  function wireGentle(){ paintTimer(); }
  function gsBeforeRender(){ pauseTimer(); }

  document.addEventListener("click", gsClick);
  document.addEventListener("change", gsChange);
  document.addEventListener("input", gsSpineInput);
  document.addEventListener("visibilitychange", function(){ if(document.hidden) pauseTimer(); });

  window.view_gentle = view_gentle;
  window.wireGentle = wireGentle;
  window.gsBeforeRender = gsBeforeRender;

  fetch("gentle/program.json", {cache:"force-cache"}).then(function(r){
    if(!r.ok) throw new Error("program "+r.status);
    return r.json();
  }).then(function(d){
    GENTLE_PROGRAM = d;
    if(typeof current !== "undefined" && current === "gentle" && typeof render === "function") render();
  }).catch(function(e){
    GENTLE_ERR = true;
    console.error("[lumen] gentle program failed to load", e);
    if(typeof current !== "undefined" && current === "gentle" && typeof render === "function") render();
  });
})();

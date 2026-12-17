// Localized controls shared by the two interface directions.
globalThis.GhaylStudio = function studio(api) {
  "use strict";
  const { $, core, read, change, sceneEdit, navigate, pick, notify, replaceTemplate, download }=api;
  const input=(id,name,type="number",attrs="")=>'<label>'+name+'<input id="'+id+'" type="'+type+'" '+attrs+'></label>';
  const button=(id,name,cls="")=>'<button class="'+cls+'" id="'+id+'">'+name+'</button>';
  function select(id,name,items) {
    return '<label>'+name+'<select id="'+id+'">'+items.map(([val,label])=>
      '<option value="'+val+'">'+label+'</option>').join("")+'</select></label>';
  }
  const pair=(...items)=>'<div class="pair">'+items.join("")+'</div>';
  const group=(...items)=>'<div class="group">'+items.join("")+'</div>';
  const val=id=>$(id).value;
  const number=id=>$(id).valueAsNumber;
  const put=(id,value)=>{ $(id).value=value; };
  const on=(id,fn,event="click")=>$(id).addEventListener(event,()=>{
    try {fn();} catch(e) {notify(e.message);refresh();}
  });
  const tracks=()=>read().project.tracks||[];
  let chosen=-1, ar, names;
  const tr=(en,arabic)=>ar?arabic:en;
  const display=f=>Number((f/30).toFixed(5));
  const clock=f=>String(Math.floor(f/1800)).padStart(2,"0")+":"+String(Math.floor(f/30)%60).padStart(2,"0")+":"+String(f%30).padStart(2,"0");
  const pos=()=>core.frame(read().cursor);
  const current=()=>tracks()[chosen];
  function commit(list,at) {
    change({tracks:list},at);
  }
  function patch(delta,at) {
    const list=tracks().slice();
    list[chosen]={...current(),...delta};
    commit(list,at);
  }
  function add(v) {
    const list=tracks().slice();
    list.push(v);
    chosen=list.length-1;
    commit(list,v.start/30);
  }
  function typography(prefix) {
    return pair(select(prefix+"font",tr("Typeface","الخط"),[["sans","Sans"],["serif","Serif"],["tahoma","Tahoma"],["mono","Mono"]]),
      input(prefix+"size",tr("Type size","حجم الخط"),"number",'min="10" max="260"'))+
      pair(input(prefix+"color",tr("Colour","اللون"),"color"),
      select(prefix+"motion",tr("Entrance","دخول النص"),[["still",tr("Still","ثابت")],["fade",tr("Fade","ظهور")],
        ["lift",tr("Lift","ارتفاع")],["pop",tr("Pop","تكبير")]]));
  }
  const glyphs=["font","size","color","motion"];
  const xy=prefix=>pair(input(prefix+"x","X %"),input(prefix+"y","Y %"));
  const values=(prefix,keys)=>Object.fromEntries(keys.map(k=>[k,$(prefix+k).type==="number"?number(prefix+k):val(prefix+k)]));
  const populate=(prefix,keys,obj)=>keys.forEach(k=>put(prefix+k,obj[k]));
  const spatial=["x","y","scale","opacity"];
  const defaults={font:"sans",size:76,color:"#ffffff",motion:"still",x:50,y:50};
  function mount() {
    ar=document.documentElement.lang==="ar";
    names={video:tr("Video","فيديو"),music:tr("Music","موسيقى"),sfx:tr("Effects","مؤثرات صوتية"),
      voice:tr("Voice","تعليق"),text:tr("Text","نص")};
    const curve=id=>select(id,tr("Easing","المنحنى"),[["smooth",tr("Smooth","سلس")],["linear",tr("Linear","خطّي")],
      ["in",tr("Ease in","تسارع")],["out",tr("Ease out","تباطؤ")]]);
    const controls=Object.entries(names).map(([key,name])=>button("add"+key,"＋ "+name,key==="video"?"secondary":""));
    const clipTransition=select("clipTransition",tr("Video entrance","دخول الفيديو"),
      [...$("transition").options].map(o=>[o.value,o.textContent]));
    $("layers").innerHTML='<div class="row"><h2>'+tr("Tracks & layers","المسارات والطبقات")+
      '</h2><small dir="ltr">30 fps</small></div><div class="fields">'+group(...controls)+
      '<div id="lanes" dir="ltr"></div><small>'+tr("Start and trim in seconds. Upper lanes appear in front. Select a bar to edit.",
        "اضبط البداية والقص بالثواني. المسار الأعلى يظهر في المقدمة. اختر شريطًا لتعديله.")+'</small>'+
      '<div id="clipEdit" hidden><div id="monitor"><canvas id="mini" width="320" height="180" aria-hidden="true"></canvas>'+
      '<div dir="ltr">'+group(button("miniPlay","▶ / Ⅱ"),'<output id="miniTime"></output>')+
      '<input type="range" id="miniSeek" min="0" step="1" aria-label="'+tr("Frame","الإطار")+'"></div></div><bdi id="clipTitle"></bdi>'+
      group(button("front",tr("Bring forward","للأمام")),button("back",tr("Send back","للخلف")),button("drop",tr("Remove","حذف")))+
      pair(input("clipStart",tr("Start · s","البداية · ث")),input("clipLength",tr("Length · s","الطول · ث")))+
      '<div id="soundControls">'+pair(input("clipOffset",tr("Trim in · s","قص من · ث")),input("clipVolume",tr("Volume %","الصوت ٪")))+
      '<small id="sourceEnd"></small></div>'+
      '<div id="layerText"><label>'+names.text+'<textarea id="overlay" dir="auto" maxlength="380" rows="2"></textarea></label>'+typography("a")+'</div>'+
      '<div id="motionBox">'+select("clipFit",tr("Video fit","ملاءمة الفيديو"),[["cover",tr("Fill","ملء")],["contain",tr("Fit","احتواء")]])+
      '<div id="vEntrance">'+clipTransition+pair(input("clipFade",tr("Frames","الإطارات")),curve("clipCurve"))+'</div>'+
      xy("a")+pair(input("ascale",tr("Scale %","التكبير ٪")),input("aopacity",tr("Opacity %","العتامة ٪")))+
      curve("easing")+'<small>'+tr("Set the base pose, then move the playhead and save poses at different frames. Easing ends at the saved frame.",
      "حدّد الوضع الأساسي ثم حرّك المؤشر واحفظ وضعيات عند إطارات مختلفة. ينتهي المنحنى عند الإطار المحفوظ.")+'</small>'+
      group(button("basePose",tr("Set base","تعيين الأساس")),button("keyPose",tr("◆ Set keyframe","◆ حفظ إطار رئيسي"),"secondary"),
        button("delPose",tr("Remove key","حذف الإطار")))+
      '<div id="keysList" class="group" dir="ltr"></div></div></div></div>';
    $("position").innerHTML=group(button("prevFrame","−1"),'<output id="tc" dir="ltr"></output>',button("nextFrame","+1"),
      input("goFrame",tr("Frame","الإطار"),"number",'min="0" max="36000"'));
    $("prevFrame").title=tr("Previous frame","الإطار السابق");
    $("nextFrame").title=tr("Next frame","الإطار التالي");
    $("typeOptions").innerHTML='<summary>'+tr("Text & transition settings","تنسيق النص وإعدادات الانتقال")+'</summary>'+
      pair(input("fadeFrames",tr("Entrance · frames","مدة الانتقال بالإطارات")),curve("fadeCurve"))+
      '<label class="check"><input id="useType" type="checkbox">'+tr("Custom title and body","تخصيص العنوان والنص")+'</label>'+
      '<div id="customText">'+typography("s")+xy("s")+'</div>';
    $("encode").innerHTML=pair(select("definition",tr("Resolution","دقة التصدير"),[["auto",tr("Original","الأصلية")],["1080","1080p"],["2160","4K UHD"]]),
      select("quality",tr("Quality","الجودة"),[["compact",tr("Compact","صغيرة")],["balanced",tr("Balanced","متوازنة")],["high",tr("High","عالية")]]));
    $("subs").innerHTML='<div class="row"><h2>'+tr("Subtitles","الترجمة")+'</h2></div><div class="fields">'+
      group(button("importSrt",tr("Import SRT","استيراد SRT")),button("fromScenes",tr("From scenes","من المشاهد")))+
      '<label>'+tr("Edit text and timestamps","تعديل النص والتوقيت")+'<textarea id="cues" dir="ltr" rows="6" maxlength="600000" placeholder="1&#10;00:00:00,000 --> 00:00:02,000"></textarea></label>'+
      '<label class="check"><input type="checkbox" id="burn">'+tr("Burn into video","دمج في الفيديو")+'</label>'+
      group(button("applySubs",tr("Apply edits","تطبيق التعديلات"),"secondary"),button("clearSubs",tr("Clear","مسح")))+
      '<small id="cueCount"></small></div>';
    for(const [id,name] of Object.entries(names)) {
      if(id==="text") on("addtext",()=>add({kind:"text",start:Math.min(pos(),35999),length:Math.min(90,Math.max(1,36000-pos())),y:78,text:tr("Your title","عنوانك")}));
      else on("add"+id,()=>{api.pause(); $(id+"File").click();});
    }
    on("importSrt",()=>{api.pause();$("subtitleFile").click();});
    on("fromScenes",()=>{put("cues",core.srt({...read().project,captions:[]}));$("cues").dataset.pending="1";});
    on("cues",()=>{$("cues").dataset.pending="1";},"input");
    on("applySubs",()=>applySubs(val("cues")));
    on("clearSubs",()=>{delete $("cues").dataset.pending;change({captions:[]});});
    on("burn",()=>change({burn:$("burn").checked}),"change");
    on("definition",()=>change({resolution:val("definition")}),"change");
    on("quality",()=>change({quality:val("quality")}),"change");
    on("prevFrame",()=>navigate((pos()-1)/30));
    on("nextFrame",()=>navigate((pos()+1)/30));
    on("goFrame",()=>navigate(Math.round(number("goFrame")||0)/30),"change");
    for(const id of ["fadeFrames","fadeCurve"]) on(id,()=>sceneEdit({fade:number("fadeFrames"),curve:val("fadeCurve")}),"change");
    const styleKeys=[...glyphs,"x","y"];
    for (const id of ["useType",...styleKeys.map(k=>"s"+k)]) on(id,()=>sceneEdit({textStyle:$("useType").checked?values("s",styleKeys):null}),"change");
    on("drop",()=>{const list=tracks().slice();list.splice(chosen,1);chosen=Math.min(list.length-1,chosen);commit(list);});
    for(const [id,delta] of [["front",1],["back",-1]]) on(id,()=>{
      const list=tracks().slice();
      const [item]=list.splice(chosen,1);
      chosen+=delta;
      list.splice(chosen,0,item);commit(list);
    });
    for (const [id,k] of [["clipStart","start"],["clipOffset","offset"],["clipLength","length"],["clipVolume","volume"]])
      on(id,()=>{
        const n=k==="volume"?number(id):core.frame(number(id));
        const delta={[k]:n};
        if(k==="offset") delta.length=Math.min(current().length,current().frames-n);
        patch(delta,k==="start"?n/30:current().start/30);
      },"change");
    on("miniPlay",()=>$("play").click());
    on("miniSeek",()=>navigate(number("miniSeek")/30),"input");
    for(const id of ["clipFade","clipCurve","clipTransition"]) on(id,()=>
      patch({entrance:val("clipTransition"),fade:number("clipFade"),curve:val("clipCurve")}),"change");
    on("clipFit",()=>patch({fit:val("clipFit")}),"change");
    for (const id of ["overlay",...glyphs.map(k=>"a"+k)]) on(id,()=>patch({text:val("overlay"),...values("a",glyphs)}),"change");
    on("basePose",()=>patch(values("a",spatial)));
    for(const id of ["keyPose","delPose"]) on(id,()=>{
      const at=pos()-current().start;
      const keys=current().keys.filter(k=>k.at!==at);
      if(id==="keyPose") keys.push({...values("a",spatial),at,curve:val("easing")});
      patch({keys});
    });
    $("layers").querySelectorAll('input[type="number"]').forEach(n=>n.step="any");
    $("templateTools").innerHTML=group(button("firstVideo",tr("Start with video","البدء بفيديو"),"secondary"),button("saveTemplate",tr("Save as template","حفظ كقالب")),button("loadTemplate",tr("Import template","استيراد قالب")))+
      '<small>'+tr("Reusable JSON keeps scenes, captions and text layers. Add recordings and clips per project.",
      "يحتفظ قالب JSON بالمشاهد والترجمة وطبقات النص. أضف الفيديو والتسجيلات لكل مشروع.")+'</small>';
    on("firstVideo",()=>$("firstVideoFile").click());
    on("saveTemplate",()=>{
      const project=read().project;
      const model={...project,tracks:tracks().filter(t=>t.kind==="text")};
      download(new Blob([JSON.stringify(model)],{type:"application/json"}),"Ghayl-template.json");
    });
    on("loadTemplate",()=>$("templateFile").click());
  }
  function applySubs(s) {
    const captions=core.parseSrt(s);
    delete $("cues").dataset.pending;
    change({captions,burn:$("burn").checked});
    navigate(captions[0].start/1000);
  }
  for(const id of ["video","music","sfx","voice","firstVideo"]) pick("pick"+id,id+"File",async file=>{
    const kind=id==="firstVideo"?"video":id;
    const type=GhaylPortable.mediaType(kind,file.name,file.size);
    const stored=new File([await file.arrayBuffer()],file.name,{type});
    const session=GhaylMedia.create();
    try {
      session.set({tracks:[{kind,file:stored}]});
      await session.loaded();
      const frames=Math.floor(session.get(0).duration*30+1e-4);
      if(id==="firstVideo") {
        const name=file.name.replace(/\.[^.]+$/,"").trim().slice(0,80)||"Ghayl Frames";
        const el=session.get(0);
        const length=Math.min(36000,frames);
        const model=core.validate({version:1,lang:ar?"ar":"en",theme:"lagoon",name,
          format:el.videoHeight>el.videoWidth?"vertical":el.videoWidth===el.videoHeight?"square":"wide",
          scenes:[{seconds:1/30,style:"title",title:name,body:""}],
          tracks:[{kind,file:stored,start:0,frames,length}]});
        await replaceTemplate(model);
        return;
      }
      const start=Math.min(pos(),35999);
      add({kind,file:stored,frames,start,length:Math.min(36000-start,frames),volume:kind==="music"?30:100});
    } finally { session.close(); }
  });
  pick("pickSrt","subtitleFile",async file=>{
    if(file.size>2*1024*1024) throw Error("SRT ≤ 2 MiB");
    applySubs(await file.text());
  });
  pick("pickTemplate","templateFile",async file=>{
    if(file.size>16*1024*1024) throw Error("JSON ≤ 16 MiB");
    const model=core.validate(JSON.parse(await file.text()));
    await replaceTemplate(model);
  });
  function scene() {
    const s=read().scene;
    put("fadeFrames",s.fade??15); put("fadeCurve",s.curve||"smooth");
    $("useType").checked=!!s.textStyle;
    $("customText").hidden=!s.textStyle;
    populate("s",[...glyphs,"x","y"],s.textStyle||defaults);
  }
  let last=-1;
  function tick() {
    const f=pos();
    if(last===f) return;
    last=f;
    $("tc").textContent=$("miniTime").textContent=clock(f);
    put("miniSeek",f);
    if(document.activeElement!==$("goFrame")) put("goFrame",f);
    $("lanes").style.setProperty("--cursor",f/core.frame(core.duration(read().project))*100+"%");
    const v=current();
    if(!v?.keys) return;
    const at=f-v.start;
    const key=v.keys.find(k=>k.at===at);
    populate("a",spatial,core.pose(v,at));
    put("easing",key?.curve||"smooth");
    $("delPose").disabled=!key;
    $("keyPose").disabled=at<0||at>=v.length;
  }
  function refresh() {
    const p=read().project;
    const total=core.frame(core.duration(p));
    $("miniSeek").max=total;
    put("definition",p.resolution||"auto");
    put("quality",p.quality||"balanced");
    $("burn").checked=p.burn!==false;
    if(!$("cues").dataset.pending) put("cues",p.captions?.length?core.srt(p):"");
    $("cueCount").textContent=(p.captions?.length||0)+tr(" cues"," سطر ترجمة");
    const area=$("lanes");
    area.replaceChildren();
    function lane(start,length,label,kind,selected,go) {
      const row=document.createElement("div"),bar=document.createElement("button");
      bar.className=kind;
      bar.textContent=bar.title=label;
      bar.style.left=start/total*100+"%";
      bar.style.width=length/total*100+"%";
      bar.setAttribute("aria-pressed",String(selected));
      bar.onclick=go;
      row.append(bar);area.append(row);
    }
    const list=tracks();
    chosen=Math.min(list.length-1,chosen<0?list.length-1:chosen);
    for(let i=list.length-1;i>=0;i--) {
      const v=list[i];
      lane(v.start,v.length,names[v.kind]+" · "+(v.file?.name||v.text),v.kind,chosen===i,()=>{
        chosen=i; navigate(v.start/30); refresh();
      });
    }
    if(read().sound) lane(0,total,tr("Narration","التعليق")+" · "+read().sound.name,"voice",false,()=>$("audio").focus());
    lane(0,p.scenes.reduce((n,s)=>n+core.frame(s.seconds),0),tr("Scenes","المشاهد")+" · "+p.scenes.length,"scenes",false,()=>navigate(0));
    const v=current();
    $("clipEdit").hidden=!v;
    if(v) {
      $("clipTitle").textContent=names[v.kind]+" · "+(v.file?.name||v.text);
      $("front").disabled=chosen===list.length-1;
      $("back").disabled=chosen===0;
      put("clipStart",display(v.start)); put("clipLength",display(v.length));
      $("soundControls").hidden=!v.file;
      $("layerText").hidden=v.kind!=="text";
      $("motionBox").hidden=!v.keys;
      $("vEntrance").hidden=$("clipFit").parentElement.hidden=v.kind!=="video";
      if(v.file) {
        put("clipOffset",display(v.offset));put("clipVolume",v.volume);
        $("sourceEnd").textContent=tr("Out / source · s","النهاية / المصدر · ث")+" "+display(v.offset+v.length)+" / "+display(v.frames);
      }
      if(v.kind==="video") {
        put("clipFit",v.fit);put("clipTransition",v.entrance);put("clipFade",v.fade);put("clipCurve",v.curve);
      }
      if(v.kind==="text") {put("overlay",v.text);populate("a",glyphs,v);}
      $("keysList").replaceChildren();
      for(const key of v.keys||[]) {
        const b=document.createElement("button");
        b.textContent="◆ "+clock(key.at+v.start);
        b.onclick=()=>navigate((v.start+key.at)/30);
        $("keysList").append(b);
      }
    }
    last=-1;tick();
  }
  return {mount,scene,tick,refresh,reset(){chosen=-1;delete $("cues").dataset.pending;}};
};

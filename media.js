// Decoders belong to a single playback session, not the undo stack.
(() => {
  "use strict";
  function ready(el, event) {
    return new Promise((resolve,reject)=>{
      const fail=()=>end(Error("Unsupported or damaged media · صيغة غير مدعومة أو ملف تالف"));
      const ok=()=>end();
      const timer=setTimeout(fail,18000);
      function end(error) {
        clearTimeout(timer);
        el.removeEventListener("error",fail);
        el.removeEventListener(event,ok);
        if(error) reject(error); else resolve();
      }
      el.addEventListener("error",fail);
      el.addEventListener(event,ok);
    });
  }
  function create(repaint=()=>{},fail=()=>{}) {
    let items=[];
    function dispose(item) {
      item.el.pause();
      item.el.onseeked=item.el.onloadeddata=null;
      if(item.url) URL.revokeObjectURL(item.url);
      item.el.removeAttribute("src");
      item.el.load();
    }
    function set(p) {
      const old=items;
      items=(p.tracks||[]).map((track,i)=>{
        if(track.kind==="text") return null;
        const key=track.file||track.asset;
        const found=old.findIndex(item=>item && item.key===key);
        if(found>=0) {
          const item=old[found]; old[found]=null;
          item.track=track; return item;
        }
        const el=document.createElement(track.kind==="video"?"video":"audio");
        el.playsInline=true;
        el.preload="auto";
        const url=track.file && URL.createObjectURL(track.file);
        const loaded=ready(el,"loadeddata");
        loaded.catch(fail);
        el.onseeked=el.onloadeddata=repaint;
        el.src=url||track.asset;
        el.load();
        return {el,key,url,loaded,track};
      });
      old.filter(Boolean).forEach(dispose);
    }
    function pause() { for(const item of items) item?.el.pause(); }
    function sync(seconds,playing=false) {
      for(const item of items) {
        if(!item) continue;
        const {el,track:v}=item;
        const local=seconds*30-v.start;
        if(local< -1e-6 || local>=v.length-1e-6) { if(!el.paused) el.pause(); continue; }
        if(el.readyState<1) continue;
        const pos=(v.offset+Math.max(0,local))/30;
        el.volume=item.connected ? 1 : v.volume/100;
        el.muted=!v.volume;
        if(!playing) el.pause();
        // Repeated seeks while playing can starve a decoder on slower machines.
        // Let the media clock run. Correct large drift only after a stable interval.
        const drift=Math.abs(el.currentTime-pos);
        const now=performance.now();
        const resync=drift>0.4 && !el.seeking && !item.pending && now-(item.lastSeek||0)>900;
        if(drift>0.001 && (!playing || el.paused || resync)) {
          el.currentTime=pos;
          item.lastSeek=now;
        }
        if(playing&&el.paused&&!item.pending) {
          item.pending=true;
          el.play().catch(e=>{if(e.name!=="AbortError") fail(e);}).finally(()=>{item.pending=false;});
        }
      }
    }
    async function seek(seconds) {
      sync(seconds,false);
      await Promise.all(items.filter(item=>item?.el.seeking).map(item=>ready(item.el,"seeked")));
    }
    async function prime() {
      await Promise.all(items.filter(Boolean).map(async item=>{
        await item.loaded;
        const start=item.track.offset/30;
        if(start) {
          item.el.currentTime=start;
          await ready(item.el,"seeked");
        }
        item.lastSeek=performance.now();
      }));
    }
    function available(seconds) {
      const at=Math.floor(seconds*30+1e-6);
      return items.every(item=>!item || item.track.kind!=="video" ||
        at<item.track.start || at>=item.track.start+item.track.length ||
        (item.el.readyState>=2 && !item.el.seeking));
    }
    function mix(context,dest) {
      for(const item of items) if(item?.track.volume) {
        const gain=context.createGain();
        gain.gain.value=item.track.volume/100;
        context.createMediaElementSource(item.el).connect(gain).connect(dest);
        item.connected=true;
      }
    }
    return {set,sync,pause,mix,seek,prime,available,close:()=>set({}),get:i=>items[i]?.el,
      loaded:()=>Promise.all(items.map(item=>item?.loaded))};
  }
  globalThis.GhaylMedia={create};
})();

// When a public room stops pushing new comments, compare the visible lists on
// successive page loads. A snapshot timestamps first observation, not sending.
const { BrowserWindow } = require('electron');
const { installCollector } = require('./collector');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

class ChatRefresh {
  constructor(url, config, userAgent) {
    this.url = url;
    this.config = config;
    this.userAgent = userAgent;
    this.previous = null;
    this.seen = new Map();
    this.nextRead = Date.now();
    this.liveAt = Date.now();
  }
  noteLive(text, now) {
    this.liveAt = now;
    const alreadySampled = this.seen.get(text)?.source === 'snapshot';
    this.seen.set(text, {at:now, source:'live'});
    return !alreadySampled;
  }
  async poll() {
    const now = Date.now();
    if (this.closed || this.busy || now < this.nextRead ||
       (this.previous && now - this.liveAt < 20000)) return [];
    this.busy = true;
    this.nextRead = now + 25000;
    let win;
    try {
      win = this.window = new BrowserWindow({show:false,paintWhenInitiallyHidden:true,
        webPreferences:{sandbox:true,contextIsolation:true,backgroundThrottling:false}});
      win.webContents.setAudioMuted(true);
      win.webContents.setUserAgent(this.userAgent);
      win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
      win.loadURL(this.url).catch(()=>{});
      let list=[];
      for(let i=0;i<10 && !this.closed;i++) {
        await delay(1000);
        if(this.closed || win.isDestroyed()) return [];
        list = await win.webContents.executeJavaScriptInIsolatedWorld(999,[{
          code:`(()=>{if(!document.body)return [];if(!window.__liveCollector)(${installCollector.toString()})(${JSON.stringify(this.config)});return window.__liveCollector.gate() ? null : window.__liveCollector.visible()})()`
        }]).catch(()=>[]);
        if(list===null){this.closed=true;return [];}
        if(list.length) break;
      }
      if(!list.length || this.closed)return [];
      const captured=Date.now(), baseline=this.previous;
      this.previous=new Set(list);
      for(const [text,entry] of this.seen) if(captured-entry.at>180000)this.seen.delete(text);
      if(!baseline)return [];
      const result=[];
      for(const text of list){
        if(baseline.has(text)||this.seen.has(text))continue;
        this.seen.set(text,{at:captured,source:'snapshot'});
        result.push({text,captured_at:new Date(captured).toISOString(),source:'page_snapshot'});
      }
      return result;
    } finally {
      if(win&&!win.isDestroyed())win.destroy();
      this.window=null;this.busy=false;
    }
  }
  close(){this.closed=true;if(this.window&&!this.window.isDestroyed())this.window.destroy();}
}
module.exports = { ChatRefresh };

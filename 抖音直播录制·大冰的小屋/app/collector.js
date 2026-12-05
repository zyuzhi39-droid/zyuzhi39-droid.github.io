// Executed in an isolated world; no access to the application's Node APIs.
function installCollector(config) {
  if (window.__liveCollector) window.__liveCollector.observer.disconnect();
  const state = { queue: [], seen: new WeakMap(), dropped: 0, selectorError: null };
  const defaults = '[data-e2e="chat-message"], [data-e2e="chat-message-item"], [class*="chat-message"], [class*="chatMessage"], [class*="comment-item"], [class*="commentItem"], [class*="ChatMessage"], [class*="webcast-chatroom___item"], [class*="chatroom-message"], .chat-info, .chat-history .chat-item, .chat-history .comment-cell';
  const selector = config.comments || defaults;
  const chatNodes = () => [...document.querySelectorAll(selector)].filter(el => {
    if (el.querySelector(selector) || el.querySelector('.webcast-chatroom__room-message')) return false;
    const text = el.innerText?.trim();
    if (!text || text.length > 2000) return false;
    if (el.closest('.webcast-chatroom') && (!/[：:]/.test(text) || /为主播点赞了$/.test(text))) return false;
    return true;
  });
  state.visible = () => chatNodes().map(el => el.innerText.trim());
  const scan = (initial = false) => {
    try {
      const nodes = chatNodes();
      for (const el of nodes) {
        if (el.querySelector('.webcast-chatroom__room-message')) continue;
        const text = el.innerText?.trim();
        if (!text || text.length > 2000 || state.seen.get(el) === text) continue;
        state.seen.set(el, text);
        if (!initial) state.queue.push({ captured_at: new Date().toISOString(), text });
      }
      if (state.queue.length > 5000) { state.dropped += state.queue.length - 5000; state.queue = state.queue.slice(-5000); }
    } catch(e) { state.selectorError = e.message; }
  };
  scan(true);
  state.observer = new MutationObserver(() => scan());
  state.observer.observe(document.documentElement, { subtree: true, childList: true, characterData: true });
  state.gate = () => {
    const visible = el => el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}) && el.getBoundingClientRect().width > 100 && el.getBoundingClientRect().height > 60;
    const frames = [...document.querySelectorAll('iframe,[role=dialog],[class*=captcha i],[id*=captcha i]')].filter(visible);
    if(frames.some(el=>/captcha|verifycenter|verifycode|安全验证|请完成验证|拖动滑块/i.test([el.className,el.id,el.title,el.getAttribute('src'),el.innerText].join(' ')))) return '直播窗口出现安全验证，请完成验证后再录制。';
    if(location.hostname.endsWith('.kuaishou.com') && /快手APP登录[\s\S]{0,80}手机号登录/.test(document.body.innerText)) return '快手登录窗口遮挡直播，请在直播窗口处理后再录制。';
    return '';
  };
  state.read = () => {
    scan();
    const body = document.body.innerText.split(/需先登录，才能开始聊天/)[0];
    const video=[...document.querySelectorAll('video')].sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0];
    const playback=video?{paused:video.paused,ended:video.ended,readyState:video.readyState,currentTime:video.currentTime}:null;
    const pick = (key, patterns) => {
      if (config[key]) { try { return document.querySelector(config[key])?.innerText?.trim() || null; } catch(e) { state.selectorError = e.message; return null; } }
      const native = key === 'likes' && location.hostname.endsWith('.kuaishou.com') ? '.like-group' :
        key === 'online' && location.hostname.endsWith('.douyin.com') ? '[data-e2e="live-room-audience"]' : null;
      if (native) {
        const value = document.querySelector(native)?.innerText?.trim();
        if (value && /^[0-9][0-9.,]*[万亿wWkK]?[+]?$/.test(value)) return value;
      }
      for (const re of patterns) { const m = body.match(re); if(m) return m[1].trim(); }
      return null;
    };
    return { gate:state.gate(), playback, comments: state.queue.splice(0), dropped: state.dropped, selectorError: state.selectorError, title: document.title,
      metrics: { online: pick('online', [/([\d.,]+\s*[万亿wWkK]?)\s*人?在线/, /在线(?:人数|观众)[·・：:\s]*([\d.,]+\s*[万亿wWkK]?)/]), likes: pick('likes', [/([\d.,]+\s*[万亿wWkK]?)\s*(?:本场点赞|点赞|获赞)/, /点赞[：:\s]*([\d.,]+\s*[万亿wWkK]?)/]), views: pick('views', [/(?:累计观看|累计观众|观看人次)[：:\s]*([\d.,]+\s*[万亿wWkK]?)/, /([\d.,]+\s*[万亿wWkK]?)\s*(?:人看过|人次观看)/]) } };
  };
  window.__liveCollector = state;
  return true;
}
module.exports = { installCollector };

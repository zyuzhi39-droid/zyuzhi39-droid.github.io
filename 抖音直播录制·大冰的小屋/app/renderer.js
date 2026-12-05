const $=id=>document.getElementById(id);let recorder,stream,started=0,writeQueue=Promise.resolve(),recording=false,stopping=false,writeError=null,ready=false,lastPlaybackTime=null,stalledSince=0;
const call=(n,...args)=>window.studio.call(n,...args);const notice=t=>$('notice').textContent=t;
const selectors=()=>Object.fromEntries(['comments','online','likes','views'].map(k=>[k,$('sel-'+k).value.trim()]));
function locks(active){for(const id of ['open','demo','platform','url','apply'])$(id).disabled=active;$('start').disabled=active||!ready;$('stop').disabled=!active;}
async function openRoom(demo=false){try{locks(true);$('stop').disabled=true;notice('正在打开直播间…');let url=$('url').value.trim();if(!demo){const match=url.match(/https:\/\/[^\s]+/);if(match)url=match[0];}const r=await call('open',demo?'demo':url,$('platform').value,selectors());ready=true;$('room-title').textContent=r.title;notice(demo?'演示直播已连接，可以开始录制测试。':'已连接。请确认直播窗口正在播放、声音正常且弹幕可见。');}catch(e){notice(e.message);}finally{locks(false);}}
$('open').onclick=()=>openRoom();$('demo').onclick=()=>openRoom(true);$('show').onclick=()=>call('show');$('folder').onclick=()=>call('folder');$('apply').onclick=async()=>{try{await call('config',selectors());notice('采集设置已应用。');}catch(e){notice(e.message);}};
window.startRecording=async()=>{
 if(recording||stopping||!ready)return;locks(true);$('stop').disabled=true;writeError=null;writeQueue=Promise.resolve();
 try{
 stream=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:30},audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
 if(!stream.getAudioTracks().length)throw Error('未获得直播音轨，请确认直播窗口有声音后重试。');
 await call('prepare');
 const mime=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
 recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:4000000,audioBitsPerSecond:128000});
 recorder.ondataavailable=e=>{if(!e.data.size)return;writeQueue=writeQueue.then(async()=>{const bytes=await e.data.arrayBuffer();await call('chunk',bytes);}).catch(err=>{writeError=err.message;notice('写入失败：'+err.message);if(recording&&!stopping)window.stopRecording();});};
 recorder.onerror=e=>{writeError=e.error?.message||'录制编码失败';window.stopRecording();};
 started=Date.now();await call('started',started);recorder.start(1000);recording=true;$('stop').disabled=false;document.body.classList.add('recording');$('state').textContent='● 正在录制';$('record-label').textContent='RECORDING / LIVE';notice('正在保存画面、直播声音和可见弹幕。录制中请勿在直播窗口输入隐私信息。');
 stream.getVideoTracks()[0].onended=()=>window.stopRecording();
 }catch(e){stream?.getTracks().forEach(t=>t.stop());await call('finish',e.message);locks(false);notice('无法开始：'+e.message);throw e;}
};
window.stopRecording=async()=>{
 if(!recording||stopping)return;stopping=true;$('stop').disabled=true;notice('正在保存文件，请稍等…');
 try{await new Promise(resolve=>{recorder.onstop=resolve;recorder.stop();});await writeQueue;stream.getTracks().forEach(t=>t.stop());recording=false;$('state').textContent='◌ 正在生成 MP4';const result=await call('finish',writeError);notice(result.interruption&&result.mp4?result.interruption:result.error?'录制中断：'+result.error+'；已保留可恢复文件。':result.mp4?`MP4 已完成，原始录像已保留。弹幕保存 ${result.comments} 条；在线人数、点赞、累计观看分别有 ${result.metricSamples.online}、${result.metricSamples.likes}、${result.metricSamples.views} 次有效采样。`:'原始 WebM 录像已保存；MP4 转换未成功，详见录制目录中的日志。');$('state').textContent=result.error||!result.mp4?'● 请检查保存状态':result.interruption?'● 直播播放中断':'✓ MP4 已完成';}catch(e){notice('保存异常：'+e.message);}finally{recording=false;stopping=false;document.body.classList.remove('recording');$('record-label').textContent='SESSION SAVED';locks(false);}
};
$('start').onclick=()=>window.startRecording().catch(()=>{});$('stop').onclick=()=>window.stopRecording();
setInterval(()=>{if(recording){let s=Math.floor((Date.now()-started)/1000);$('clock').textContent=[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':');}},300);
window.studio.onUpdate(({kind,data})=>{
 if(kind==='notice')notice(data);
 if(kind==='roomClosed'){ready=false,lastPlaybackTime=null,stalledSince=0;locks(false);$('room-title').textContent='直播窗口已关闭';}
 if(kind==='stopRequested'||kind==='sourceEnded')window.stopRecording();
 if(kind==='sample'){
 const warnings=data.gate?[data.gate]:[];
 if(!data.count)warnings.push('尚未采集到弹幕，不能视为弹幕采集成功。');
 if(Object.values(data.metrics).every(v=>v===null))warnings.push('三项数据均未识别，不能视为数据采集成功。');
 if(data.playback){
  const p=data.playback;
  if(p.currentTime!==lastPlaybackTime){lastPlaybackTime=p.currentTime;stalledSince=Date.now();}
  if(p.paused||p.ended||p.readyState<2||Date.now()-stalledSince>8000)warnings.unshift('⚠ 直播视频已暂停或停滞：继续录制可能只有静止画面。请回直播窗口检查播放。');
 }
 $('health').textContent=warnings.join(' ');

 for(const k of ['online','likes','views']){$(k).textContent=data.metrics[k]??'未识别';$(k).style.fontSize=data.metrics[k]?'23px':'15px';}
 $('count').textContent='已保存 '+data.count+' 条';
 if(data.selectorError)notice('选择器错误：'+data.selectorError);
 if(data.dropped)notice('页面采集队列曾溢出，部分弹幕未保存：'+data.dropped+' 条');
 for(const c of data.comments){$('chat').querySelector('.empty')?.remove();const div=document.createElement('div');div.className='message';const t=document.createElement('time');t.textContent=new Date(c.captured_at).toLocaleTimeString('zh-CN',{hour12:false});div.append(t,document.createTextNode(c.text));$('chat').appendChild(div);while($('chat').children.length>100)$('chat').firstChild.remove();$('chat').scrollTop=$('chat').scrollHeight;}
 }
});

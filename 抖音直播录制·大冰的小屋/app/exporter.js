const fs = require('fs');
const path = require('path');
const {spawn} = require('child_process');
const ffmpeg = require('ffmpeg-static');
function conversionArgs(input, output) {
  // Browser WebM often reports a 1000 Hz timebase, not its actual frame rate.
  // Explicit fps prevents FFmpeg from manufacturing 1000 frames per second.
  return ['-hide_banner','-y','-i',input,'-vf','fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v','libx264','-threads','4','-preset','ultrafast','-crf','23','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart','-progress','pipe:1','-nostats',output];
}
async function exportMp4(dir, onProgress=()=>{}) {
  const temporary=path.join(dir,'.录像.转码中.mp4');
  const output=path.join(dir,'录像.mp4');
  const log=fs.openSync(path.join(dir,'转码日志.txt'),'w');
  try {
    await new Promise((resolve,reject)=>{
      const proc=spawn(ffmpeg,conversionArgs(path.join(dir,'录像.webm'),temporary),{stdio:['ignore','pipe',log]});
      let pending='';
      proc.stdout.on('data',chunk=>{pending+=chunk.toString();const lines=pending.split('\n');pending=lines.pop();for(const line of lines){const m=line.match(/^out_time_us=(\d+)/);if(m)onProgress(Number(m[1])/1000000);}});
      proc.once('error',reject);
      proc.once('close',code=>code===0?resolve():reject(Error('MP4 转码失败，退出码 '+code+'；原始 WebM 已保留')));
    });
    if(fs.statSync(temporary).size<1024)throw Error('MP4 输出为空');
    fs.renameSync(temporary,output); // Expose the final filename only after the container is closed.
    return output;
  } finally {fs.closeSync(log);}
}
module.exports={conversionArgs,exportMp4};

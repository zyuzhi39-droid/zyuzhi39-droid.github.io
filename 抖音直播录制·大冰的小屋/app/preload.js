const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('studio',{call:(name,...args)=>{if(!['open','show','folder','prepare','started','chunk','finish','config'].includes(name))throw Error('Invalid action');return ipcRenderer.invoke(name,...args);},onUpdate:fn=>ipcRenderer.on('update',(_e,x)=>fn(x))});

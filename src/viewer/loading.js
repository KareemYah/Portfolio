// One in-flight job. Promote the speculative download if its tile is selected.
export function createDownloads() {
  let job=null,timer;
  function stop() {
    clearTimeout(timer);
    job?.controller.abort();
    job=null;
  }
  async function stream(task,priority) {
    const response=await fetch(import.meta.env.BASE_URL+task.file,{signal:task.controller.signal,priority});
    if(!response.ok)throw Error('HTTP '+response.status);
    const length=Number(response.headers.get('content-length'));
    if(!response.body)return response.arrayBuffer();
    const reader=response.body.getReader(),chunks=[];
    let bytes=0;
    while(true){
      const {value,done}=await reader.read();
      if(done)break;
      bytes+=value.length;
      chunks.push(value);
      task.progress?.(length?Math.min(bytes/length,1):null);
    }
    const joined=new Uint8Array(bytes);
    let offset=0;
    for(const chunk of chunks){joined.set(chunk,offset);offset+=chunk.length;}
    return joined.buffer;
  }
  function select(file,progress){
    clearTimeout(timer);
    if(job?.file===file) {
      job.progress=progress;
      return job.data;
    }
    stop();
    const task={file,controller:new AbortController(),progress};
    job=task;
    task.data=stream(task,progress?'auto':'low').catch(error=>{
      if(job===task)job=null;
      throw error;
    });
    return task.data;
  }
  function next(file) {
    if(navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType))return;
    timer=setTimeout(()=>{
      if(!document.hidden)select(file,null).catch(()=>{});
    },1100);
  }
  return {stop,select,next};
}

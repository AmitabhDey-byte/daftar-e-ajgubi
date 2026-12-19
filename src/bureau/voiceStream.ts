/** One JSON record per complete block of PCM16LE, regardless of HTTP boundaries. */
export type Packet =
  | {type:'audio';rate:number;channels:number;pcm:string}
  | {type:'ready';url:string;cached:boolean;duration:number}
  | {type:'error';message:string};

export async function* readPackets(body:ReadableStream<Uint8Array>):AsyncGenerator<Packet>{
  const reader=body.getReader(),decoder=new TextDecoder();
  let tail='';
  try{
    while(true){
      const {done,value}=await reader.read();
      tail+=decoder.decode(value,{stream:!done});
      const rows=tail.split('\n');
      tail=rows.pop()!;
      for(const row of rows)if(row.trim())yield JSON.parse(row) as Packet;
      if(done){
        if(tail.trim())yield JSON.parse(tail) as Packet;
        break;
      }
    }
  }finally{reader.releaseLock();}
}

export function unpackPcm(ctx:AudioContext,chunk:Extract<Packet,{type:'audio'}>){
  const bytes=atob(chunk.pcm),count=bytes.length/(chunk.channels*2);
  if(!Number.isInteger(count)||count<1||![1,2].includes(chunk.channels))throw Error('Invalid speech packet');
  const buffer=ctx.createBuffer(chunk.channels,count,chunk.rate);
  for(let c=0;c<chunk.channels;c++){
    const out=buffer.getChannelData(c);
    for(let i=0,j=c*2;i<count;i++,j+=2){
      const sample=bytes.charCodeAt(j)|(bytes.charCodeAt(j+1)<<8);
      out[i]=(sample>=32768?sample-65536:sample)/32768;
    }
  }
  return buffer;
}

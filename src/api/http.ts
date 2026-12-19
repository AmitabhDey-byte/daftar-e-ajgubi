/** API failures can be JSON, proxy text, HTML, or empty responses. */
export async function readJsonResponse<T>(response:Response,fallback='The office request could not be completed.'):Promise<T>{
  let data:unknown;
  const body=await response.text();
  try{data=JSON.parse(body);}catch{ /* A proxy or server error may have no JSON body. */ }
  if(!response.ok){
    const detail=data && typeof data==='object' && 'detail' in data ? (data as {detail:unknown}).detail:null;
    if(typeof detail==='string' && detail.trim())throw Error(detail);
    const message=response.status>=500
      ?`The office service is temporarily unavailable (HTTP ${response.status}). Please try again shortly.`
      :`${fallback} (HTTP ${response.status})`;
    throw Error(message);
  }
  if(data===null || typeof data!=='object')throw Error('The office service returned an unreadable response. Please try again.');
  return data as T;
}

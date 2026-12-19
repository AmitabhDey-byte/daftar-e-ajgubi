import test from 'node:test';
import assert from 'node:assert/strict';
import {readJsonResponse} from '../src/api/http';
import {api} from '../src/bureau/types';

test('plain text, HTML and empty server failures keep a useful HTTP error',async()=>{
  for(const body of ['Internal Server Error','<html>Bad gateway</html>','']){
    await assert.rejects(readJsonResponse(new Response(body,{status:500})),error=>error instanceof Error && error.message.includes('HTTP 500') && !error.message.includes('Unexpected token'));
  }
});
test('structured validation errors survive and malformed successes are rejected',async()=>{
  await assert.rejects(readJsonResponse(new Response(JSON.stringify({detail:'Please describe the assignment.'}),{status:422})),/Please describe the assignment/);
  await assert.rejects(readJsonResponse(new Response('Internal Server Error',{status:200})),/unreadable response/);
  assert.deepEqual(await readJsonResponse(new Response('{"id":"saved-letter"}')),{id:'saved-letter'});
});
test('letter requests handle a plain-text 500 and can succeed on retry',async()=>{
  const original=globalThis.fetch;let calls=0;
  try{
    globalThis.fetch=async()=>++calls===1?new Response('Internal Server Error',{status:500}):new Response('{"id":"saved-letter","phase":"letter_ready"}');
    await assert.rejects(api('/letters',{prompt:'An assignment letter'}),/HTTP 500/);
    assert.deepEqual(await api('/letters',{prompt:'An assignment letter'}),{id:'saved-letter',phase:'letter_ready'});
  }finally{globalThis.fetch=original;}
});

import {test,expect} from '@playwright/test';

test('the Bhootnath Lane theme loops and its switch leaves voices available',async({page})=>{
  test.setTimeout(115000);
  await page.addInitScript(()=>{
    const hook=window as Window & {bureauScore?:{source:AudioBufferSourceNode; gain:GainNode}};
    const connect=AudioBufferSourceNode.prototype.connect;
    AudioBufferSourceNode.prototype.connect=function(destination:AudioNode|AudioParam,...args:number[]){
      if(this.loop && (this.buffer?.duration??0)>20 && destination instanceof GainNode){
        hook.bureauScore={source:this,gain:destination};
      }
      return Reflect.apply(connect,this,[destination,...args]);
    } as typeof connect;
  });
  await page.route('**/api/bureau/session/*',route=>route.fulfill({json:{wallet:100,commissions:[],conversations:[]}}));
  await page.route('**/api/bureau/dialogue',route=>route.fulfill({json:{
    id:'music-welcome',scene:'welcome',source:'bank',error:null,lines:[{
      speaker:'old_man',text:'Good day, Nyara!',spoken_text:'নমস্কার, ন্যাড়াবাবু!',emotion:'talking',
    }],
  }}));
  await page.goto('/');
  await page.getByRole('button',{name:'Begin the day',exact:true}).click({timeout:45000});
  const score=()=>page.evaluate(()=>{
    const theme=(window as Window & {bureauScore?:{source:AudioBufferSourceNode; gain:GainNode}}).bureauScore;
    return theme?{loop:theme.source.loop,gain:theme.gain.gain.value,duration:theme.source.buffer!.duration}:null;
  });
  await expect.poll(async()=>((await score())?.gain??0),{timeout:10000}).toBeGreaterThan(.25);
  const info=await score();
  expect(info?.loop).toBe(true);
  expect(info?.duration).toBeGreaterThan(20);
  await page.getByRole('button',{name:'Mute background music',exact:true}).click();
  await expect.poll(async()=>((await score())?.gain??1)).toBeLessThan(.02);
  await expect(page.getByRole('button',{name:'Mute voices'})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Enable background music',exact:true}).click();
  await expect.poll(async()=>((await score())?.gain??0)).toBeGreaterThan(.25);
  await page.getByRole('button',{name:'Walk to the front door',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Your assignment letter'})).toBeVisible({timeout:30000});
  await expect.poll(async()=>((await score())?.gain??1),{intervals:[50,100],timeout:8000}).toBeLessThan(.14);
  await expect.poll(async()=>((await score())?.gain??0),{timeout:12000}).toBeGreaterThan(.24);
});

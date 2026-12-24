import {test,expect} from '@playwright/test';
test.use({viewport:{width:1280,height:800}});

test('two-rupee offer, spectral reckoning, and terrace surprise',async({page},testInfo)=>{
  test.setTimeout(310000);
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(/SCRIPT ERROR|ERROR:|Parse Error/.test(m.text()))errors.push(m.text());});
  await page.addInitScript(()=>{
    const w=window as any;
    w.songs=[];
    w.songStops=0;
    const stop=AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.stop=function(when=0){
      if(!this.loop && this.buffer && this.buffer.duration>25)w.songStops++;
      return stop.call(this,when);
    };
    const original=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(when=0,offset=0,duration?:number){
      if(!this.loop && this.buffer && this.buffer.duration>25)w.songs.push({offset,duration,length:this.buffer.duration});
      return original.call(this,when,offset,duration);
    };
    addEventListener('message',e=>{if(e.data?.source==='office-godot'&&e.data.payload?.event==='snapshot')w.office=e.data.payload.data;});
  });
  const letter={id:'test',phase:'working',task_id:null,fee:5,incident:{state:'offered',bribe_paid:false,balance_after:undefined as number|undefined}};
  await page.route('**/api/bureau/session/*',route=>route.fulfill({json:{wallet:letter.incident.bribe_paid?98:100,commissions:[letter],conversations:[]}}));
  await page.route('**/api/bureau/letters/test/incident',route=>{
    const choice=route.request().postDataJSON().choice;
    letter.incident.state=choice==='pay'?'paid':'reported';
    if(choice==='pay'){letter.incident.bribe_paid=true;letter.incident.balance_after=98;}
    return route.fulfill({json:letter});
  });
  const screenshot=async(name:string)=>page.screenshot({path:testInfo.outputPath(name+'.png')});
  const go=async(name:string,room:string)=>{
    await page.getByRole('button',{name:'Locations M'}).click();
    await page.getByRole('button',{name:'Walk to '+name,exact:true}).click();
    await expect(page.locator('main')).toHaveAttribute('data-room',room,{timeout:39000});
  };
  const scene=async(name:string,timeout=25000)=>expect(page.locator('main')).toHaveAttribute('data-scene',name,{timeout});
  await page.goto('/');
  if(await page.getByRole('button',{name:'Fullscreen',exact:true}).isVisible()){
    await page.getByRole('button',{name:'Fullscreen',exact:true}).click();
    await expect(page.getByRole('button',{name:'Exit fullscreen'})).toBeVisible();
    await page.getByRole('button',{name:'Exit fullscreen'}).click();
  }
  await expect(page.locator('video[data-scare="entrance"]')).toHaveCSS('object-fit','cover');
  await page.getByRole('button',{name:'Begin the day',exact:true}).click({timeout:45000});
  await page.getByRole('button',{name:'Call Mechho Bhoot'}).click({timeout:12000});
  await screenshot('mechho-offer');
  await page.getByRole('button',{name:'Slip him Rs. 2'}).click();
  await expect(page.locator('.bureau-purse')).toContainText('98',{timeout:20000});
  await expect(page.getByText(/Delivered. Listen/)).toBeVisible({timeout:18000});
  await page.getByRole('button',{name:'Dismiss dialogue'}).click();
  const orbit=async(x:number,y:number)=>page.evaluate(([x,y])=>{
    document.querySelector('iframe')!.contentWindow!.postMessage({source:'office-shell',command:{type:'camera',x,y}},location.origin);
  },[x,y]);
  await page.keyboard.down('s');
  await expect.poll(()=>page.evaluate(()=>(window as any).office.player.z),{timeout:20000,intervals:[120]}).toBeGreaterThan(7);
  await page.keyboard.up('s');
  await orbit(-Math.PI/.006,-60);
  await page.waitForTimeout(2300);
  await screenshot('detailed-bhootnath');
  await orbit(Math.PI/.006,60);
  await page.getByRole('button',{name:'Visit the washroom upstairs'}).click();
  await expect(page.locator('main')).toHaveAttribute('data-room','washroom',{timeout:90000});
  for(let i=0;i<3;i++){
    await expect.poll(()=>page.evaluate(()=>{
      const incident=(window as any).office?.incident;
      return !!(incident?.missed || incident?.guest==='brahmadaitya');
    }),{timeout:75000}).toBe(true);
    if(!await page.evaluate(()=>(window as any).office.incident.missed) || i===2)break;
    await go('Upper Floor Landing','upper_hall');
    await go('Upper Floor Washroom','washroom');
  }
  await expect(page.getByText('What happened?')).toBeVisible();
  await screenshot('washroom-witness');
  await page.getByRole('button',{name:/Tell him about Udo/}).click();
  await scene('punishment',35000);
  await page.mouse.move(310,280);
  await page.mouse.down();
  for(let i=0;i<6;i++)await page.mouse.move(i%2?310:930,350,{steps:5});
  await page.mouse.up();
  await expect.poll(()=>page.evaluate(()=>(window as any).office.incident.force)).toBeGreaterThan(.5);
  await expect.poll(()=>page.evaluate(()=>(window as any).songs.length)).toBe(1);
  const track=await page.evaluate(()=>(window as any).songs[0]);
  expect(track.offset).toBeCloseTo(7,0);
  expect(track.offset+track.duration).toBeCloseTo(23,2);
  await page.waitForTimeout(2200);
  await screenshot('brahmadaitya-verdict');
  await scene('free',45000);
  await expect.poll(()=>page.evaluate(()=>(window as any).songStops)).toBe(1);
  await expect(page.locator('main')).toHaveAttribute('data-room','washroom');
  await page.getByRole('button',{name:'Dismiss dialogue'}).click();
  await go('Upper Floor Landing','upper_hall');
  await go('Office Terrace','terrace');
  await page.waitForTimeout(850);
  await screenshot('cistern');
  await page.keyboard.down('w');
  await expect.poll(()=>page.evaluate(()=>(window as any).office.player.z),{timeout:21000,intervals:[80]}).toBeLessThan(-2.31);
  await page.keyboard.up('w');
  await page.keyboard.down('a');
  await scene('kiss',12000);
  await page.keyboard.up('a');
  await screenshot('terrace-kiss');
  await scene('caught');
  await expect(page.getByText(/checking the water/)).toBeVisible();
  await page.getByRole('button',{name:'Continue'}).click();
  await expect(page.getByText('Are you talking about my water?')).toBeVisible();
  await page.getByRole('button',{name:'Hear again'}).waitFor({timeout:10000});
  await screenshot('terrace-surprise');
  for(const caption of [/Calm down now. Nyara-da is here/,/Let whoever's watching watch/,/I really have to go that way/]){
    await page.getByRole('button',{name:'Continue',exact:true}).click();
    await expect(page.getByText(caption)).toBeVisible();
    await expect(page.locator('main')).toHaveAttribute('data-scene','caught');
  }
  await page.getByRole('button',{name:'Back to the roof'}).click();
  await scene('free');
  expect(errors).toEqual([]);
});

test('a saved bribe report can replay the verdict after reloading the office',async({page})=>{
  test.setTimeout(120000);
  const letter={id:'saved-report',phase:'courtroom',task_id:null,fee:5,incident:{state:'reported',bribe_paid:false}};
  let reports=0;
  await page.route('**/api/bureau/session/*',route=>route.fulfill({json:{wallet:100,commissions:[letter],conversations:[]}}));
  await page.route('**/api/bureau/letters/saved-report/advance',route=>route.fulfill({json:letter}));
  await page.route('**/api/bureau/letters/saved-report/incident',route=>{
    expect(route.request().postDataJSON().choice).toBe('report');
    reports++;
    return route.fulfill({json:letter});
  });
  await page.goto('/');
  await page.getByRole('button',{name:'Mute voices'}).click();
  await page.getByRole('button',{name:'Begin the day',exact:true}).click({timeout:45000});
  await page.getByRole('button',{name:'Visit the washroom upstairs'}).click();
  const replay=page.getByRole('button',{name:'Replay Brahmadaitya’s verdict'});
  await expect(replay).toBeEnabled({timeout:50000});
  await replay.click();
  const office=page.locator('main');
  await expect(office).toHaveAttribute('data-scene','punishment',{timeout:20000});
  await expect(page.getByRole('meter',{name:'Whirlwind strength'})).toBeVisible();
  await expect(office).toHaveAttribute('data-scene','free',{timeout:35000});
  await expect(office).toHaveAttribute('data-room','washroom');
  expect(reports).toBe(1);
});

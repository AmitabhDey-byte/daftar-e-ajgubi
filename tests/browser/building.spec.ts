import {test,expect} from '@playwright/test';
test.use({viewport:{width:1280,height:800}});

test('the road returns to the lane and an enclosed office leads upstairs to the terrace and washroom',async({page})=>{
  test.setTimeout(245000);
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
    const view=window as any;
    view.__scares=[];
    let enteredRoom='';
    addEventListener('message',event=>{
      if(event.data?.source!=='office-godot')return;
      const payload=event.data.payload;
      if(payload.event==='snapshot')view.__building=payload.data;
      if(payload.event==='door_crossed')enteredRoom=payload.data.to;
    });
    document.addEventListener('playing',event=>{
      if(event.target instanceof HTMLVideoElement && event.target.classList.contains('bureau-jumpscare')){
        view.__scares.push({room:enteredRoom,clip:event.target.dataset.scare,muted:event.target.muted,duration:event.target.duration});
      }
    },true);
  });
  await page.route('**/api/bureau/session/*',route=>route.fulfill({json:{wallet:100,commissions:[],conversations:[]}}));
  await page.route('**/api/bureau/dialogue',route=>route.fulfill({json:{id:'building-test',source:'scripted',scene:'welcome',lines:[{speaker:'old_man',text:'Welcome, Nyara. Please put your assignment in a letter.',spoken_text:'নেড়াবাবু, আপনার কাজটা চিঠিতে লিখে দিন।',emotion:'talking'}]}}));
  await page.goto('/');
  await page.getByRole('button',{name:'Mute voices'}).click();
  await page.getByRole('button',{name:'Begin the day',exact:true}).click();
  await expect.poll(()=>page.evaluate(()=>(window as any).__building?.room)).toBe('street');
  await page.keyboard.down('Shift');await page.keyboard.down('s');
  await expect.poll(()=>page.evaluate(()=>(window as any).__building.player.z),{timeout:10000,intervals:[100]}).toBeGreaterThan(9.5);
  await page.keyboard.up('s');await page.keyboard.up('Shift');
  await page.keyboard.down('Shift');await page.keyboard.down('w');
  await expect.poll(()=>page.evaluate(()=>(window as any).__building.player.z),{timeout:10000,intervals:[100]}).toBeLessThan(3.5);
  await page.keyboard.up('w');await page.keyboard.up('Shift');
  await page.getByRole('button',{name:'Enable voices'}).click();
  await page.getByRole('button',{name:'Walk to the front door',exact:true}).click();
  const scares=()=>page.evaluate(()=>(window as any).__scares);
  const entranceOverlay=page.locator('video[data-scare="entrance"]');
  const officeOverlay=page.locator('video[data-scare="office"]');
  const entrance={room:'reception',clip:'entrance',muted:false,duration:1.5};
  await expect.poll(scares,{timeout:25000}).toEqual([entrance]);
  await expect(entranceOverlay).toBeHidden({timeout:4500});
  await page.getByRole('button',{name:'Mute voices'}).click();
  await expect(page.getByRole('heading',{name:'Your assignment letter'})).toBeVisible({timeout:25000});
  await page.getByRole('button',{name:'Close this page'}).click();
  await expect.poll(()=>page.evaluate(()=>(window as any).__building.street_visible)).toBe(false);
  await page.screenshot({path:'art-source/quality-review/building-reception.png'});
  const travel=async(name:string,id:string,timeout=25000)=>{
    await page.getByRole('button',{name:'Locations M'}).click();
    await page.getByRole('button',{name:'Walk to '+name,exact:true}).click();
    await expect(page.locator('main')).toHaveAttribute('data-room',id,{timeout});
  };
  await travel('Corridor','corridor');
  await page.screenshot({path:'art-source/quality-review/building-corridor.png'});
  await page.getByRole('button',{name:'Enable voices'}).click();
  await travel('Main Hall','main_hall');
  const hall={room:'main_hall',clip:'office',muted:false,duration:2.6};
  await expect.poll(scares).toEqual([entrance,hall]);
  await expect(officeOverlay).toBeHidden({timeout:5500});
  await page.getByRole('button',{name:'Mute voices'}).click();
  await travel('Corridor','corridor');
  await travel('Upper Floor Landing','upper_hall',35000);
  await expect.poll(()=>page.evaluate(()=>(window as any).__building.floor)).toBe(2);
  await travel('Office Terrace','terrace');
  await page.screenshot({path:'art-source/quality-review/building-terrace.png'});
  await travel('Upper Floor Landing','upper_hall');
  await page.getByRole('button',{name:'Enable voices'}).click();
  await travel('Upper Floor Washroom','washroom');
  await expect.poll(scares).toEqual([entrance,hall,{room:'washroom',clip:'washroom',muted:false,duration:2.6}]);
  await expect(page.locator('video[data-scare="washroom"]')).toBeHidden({timeout:5500});
  await page.getByRole('button',{name:'Mute voices'}).click();
  await expect.poll(()=>page.evaluate(()=>(window as any).__building.street_visible)).toBe(false);
  await page.screenshot({path:'art-source/quality-review/building-washroom.png'});
  await travel('Upper Floor Landing','upper_hall');
  await travel('Corridor','corridor');
  await expect.poll(()=>page.evaluate(()=>(window as any).__building.player.y),{timeout:15000}).toBeLessThan(.15);
  await travel('Accounts','accounting');
  expect(errors).toEqual([]);
});

import {test,expect} from '@playwright/test';

test('walking, camera, rooms, interaction, journal, tasks and hearing work in the browser',async({page})=>{
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  await page.goto('/?legacy=1');
  await page.getByRole('button',{name:'Clock in',exact:true}).click();
  const sound=page.getByRole('button',{name:'Sound on',exact:true});if(await sound.count())await sound.click();
  const stage=page.locator('.shift-stage');
  const initial=Number(await stage.getAttribute('data-x'));
  await page.keyboard.down('a');await page.waitForTimeout(650);await page.keyboard.up('a');
  await expect.poll(async()=>Number(await stage.getAttribute('data-x'))).toBeLessThan(initial-.5);
  await page.keyboard.down('w');await page.waitForTimeout(2200);await page.keyboard.up('w');
  const z=Number(await stage.getAttribute('data-z'));expect(z).toBeGreaterThan(.14);
  const canvas=stage.locator('canvas'),bounds=(await canvas.boundingBox())!;
  await page.mouse.move(bounds.x+bounds.width*.6,bounds.y+bounds.height*.5);
  await page.mouse.down({button:'right'});await page.mouse.move(bounds.x+bounds.width*.6+100,bounds.y+bounds.height*.5+30,{steps:8});await page.mouse.up({button:'right'});
  await page.getByRole('navigation',{name:'Adjacent rooms'}).getByRole('button',{name:'Main Hall',exact:true}).click();
  await expect(stage).toHaveAttribute('data-room','main_hall');
  await page.getByRole('button',{name:'Typewriter',exact:true}).last().click();
  await page.getByRole('button',{name:'Examine',exact:true}).click();
  await expect(page.locator('.shift-notice')).toContainText('machine',{timeout:12000});
  await page.keyboard.press('j');await expect(page.locator('.journal-open')).toBeVisible();await page.keyboard.press('j');
  await page.keyboard.press('Tab');await expect(page.getByRole('region',{name:'Employee and task interface'})).toBeVisible();
  await expect(page.getByLabel('Assignment',{exact:true})).toHaveValue(/Research three possible ways/);
  const health=await (await page.request.get('/api/health')).json();
  if(!health.gemini)await expect(page.getByRole('button',{name:'Submit to Director'})).toBeDisabled();
  await page.getByRole('button',{name:'Close tasks'}).click();
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.screenshot({path:'art-source/quality-review/playable-hall.png'});
  await page.getByRole('button',{name:'End workday',exact:true}).click();
  await expect(page.getByRole('heading',{name:'The hearing is in session'})).toBeVisible();
  await expect(page.getByText('Day report saved in PostgreSQL.',{exact:true})).toBeVisible();
  for(let i=0;i<12;i++){
    const next=page.getByRole('button',{name:/^(Hear the prosecution|Next witness|Answer the court)$/});
    if(!await next.count())break;await next.click();
  }
  await page.getByRole('button',{name:'Question the evidence',exact:true}).click();
  await page.getByRole('button',{name:'Hear the verdict',exact:true}).click();
  await page.getByLabel('Certificate name').fill('Nyara Mukherjee');
  const download=page.waitForEvent('download');await page.getByRole('button',{name:'Download certificate'}).click();
  expect((await download).suggestedFilename()).toBe('bureau-certificate.html');
  await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:'art-source/quality-review/playable-hearing.png'});
  expect(errors).toEqual([]);
});

test('all nine environments can be reached without renderer errors',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/?legacy=1');await page.getByRole('button',{name:'Clock in',exact:true}).click();
  for(const [name,id] of [['Bhootnath Lane','street'],['Side Lane','side_lane'],['Tea Stall','tea_stall'],['Bhootnath Lane','street'],['Reception','reception'],['Main Hall','main_hall'],['Accounts','accounting'],['Archive','archive'],['Corridor','corridor'],['Director’s Chamber','directors_room']] as const){
    await page.getByRole('navigation',{name:'Adjacent rooms'}).getByRole('button',{name,exact:true}).click();
    await expect(page.locator('.shift-stage')).toHaveAttribute('data-room',id);
  }
  expect(errors).toEqual([]);
});

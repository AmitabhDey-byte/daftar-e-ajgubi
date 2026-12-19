import {test,expect} from '@playwright/test';

test('a plain-text server error keeps the letter intact and a second handover succeeds',async({page})=>{
  test.setTimeout(65000);
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/api/bureau/session/*',route=>route.fulfill({json:{wallet:100,commissions:[],conversations:[]}}));
  await page.route('**/api/bureau/dialogue',route=>route.fulfill({json:{id:'test',source:'scripted',lines:[{speaker:'old_man',text:'What have you brought us, Nyara?',spoken_text:'নেড়াবাবু, কী কাজ নিয়ে এসেছেন?',emotion:'talking'}]}}));
  const prompt='Research records management and prepare a practical report.';
  let attempts=0;
  const letter={id:'89f7c19b-07e6-49d8-8c21-c774989fc688',prompt,phase:'letter_ready',task_id:null,fee:5,history:[]};
  await page.route('**/api/bureau/letters',route=>++attempts===1
    ?route.fulfill({status:500,contentType:'text/plain',body:'Internal Server Error'})
    :route.fulfill({json:letter}));
  await page.route('**/api/bureau/letters/*/advance',route=>route.fulfill({json:{...letter,phase:'carrying'}}));
  await page.goto('/');
  await page.getByRole('button',{name:'Mute voices'}).click();
  await page.getByRole('button',{name:'Begin the day',exact:true}).click();
  await page.getByRole('button',{name:'Walk to the front door',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Your assignment letter'})).toBeVisible({timeout:25000});
  const input=page.getByLabel('Sir, I would like you to—');
  await input.fill(prompt);
  const handover=page.getByRole('button',{name:'Hand the letter to the Old Man',exact:true});
  await handover.click();
  await expect(page.getByRole('alert')).toContainText('temporarily unavailable (HTTP 500)');
  await expect(page.getByRole('alert')).not.toContainText('Unexpected token');
  await expect(input).toHaveValue(prompt);
  await expect(handover).toBeEnabled();
  await handover.click();
  await expect(page.getByRole('heading',{name:'Your assignment letter'})).not.toBeVisible();
  await expect(page.locator('main')).toHaveAttribute('data-flow',/handoff|carrying/);
  expect(attempts).toBe(2);expect(errors).toEqual([]);
});

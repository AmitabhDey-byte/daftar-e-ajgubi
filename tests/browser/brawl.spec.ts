import {test,expect} from '@playwright/test';

test('the first fight is visible in the Main Hall from Bhootnath Lane',async({page})=>{
  test.setTimeout(200000);
  await page.route('**/api/bureau/session/*',route=>route.fulfill({json:{
    wallet:100,commissions:[{id:'brawl-test',phase:'working',task_id:null,fee:5,incident:{state:'reported',bribe_paid:false}}],
    conversations:[],
  }}));
  await page.route('**/api/bureau/dialogue',route=>{
    const {scene}=route.request().postDataJSON();
    const line=scene==='chaos'
      ?{speaker:'udo',text:'My file! Give it back!',spoken_text:'আমার ফাইল! ফেরত দে!',emotion:'angry'}
      :{speaker:'ghost',text:'BACK TO WORK. OR JOIN THE DEAD.',spoken_text:'কাজে ফিরে যাও, নইলে মরবে!',emotion:'angry'};
    return route.fulfill({json:{id:'brawl-'+scene,scene,source:'bank',lines:[line],error:null}});
  });
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(/SCRIPT ERROR|Parse Error|Parameter "material" is null/.test(message.text()))errors.push(message.text());});
  await page.goto('/');
  await page.getByRole('button',{name:'Begin the day',exact:true}).click({timeout:45000});
  const main=page.locator('main');
  await expect(main).toHaveAttribute('data-room','street');
  await expect(main).toHaveAttribute('data-chaos','fighting',{timeout:120000});
  await expect(page.getByText('My file! Give it back!',{exact:true})).toBeVisible({timeout:9500});
  await page.screenshot({path:'art-source/quality-review/main-hall-brawl.png'});
  await expect(main).toHaveAttribute('data-chaos','ghost',{timeout:40000});
  await page.screenshot({path:'art-source/quality-review/brawl-ghost.png'});
  await expect(main).toHaveAttribute('data-chaos','returning',{timeout:24000});
  await expect(main).toHaveAttribute('data-room','street');
  expect(errors).toEqual([]);
});

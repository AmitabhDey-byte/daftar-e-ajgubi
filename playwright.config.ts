import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir:'./tests/browser',timeout:60000,workers:1,
  use:{baseURL:'http://127.0.0.1:5173',channel:'chrome',viewport:{width:1536,height:1000},trace:'retain-on-failure'},
  webServer:{command:'npm run dev',url:'http://127.0.0.1:5173',reuseExistingServer:true},
});

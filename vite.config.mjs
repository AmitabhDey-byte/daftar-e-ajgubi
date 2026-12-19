import { defineConfig } from 'vite';

export default defineConfig(() => {
  return {
    build:{rolldownOptions:{output:{codeSplitting:{groups:[
      {name:'physics',test:/node_modules[\\/](@dimforge|@react-three[\\/]rapier)/,priority:30},
      {name:'three',test:/node_modules[\\/](three|three-stdlib)[\\/]/,priority:20,maxSize:500000},
      {name:'react',test:/node_modules[\\/](react|react-dom|scheduler)[\\/]/,priority:10},
    ]}}}},
    server:{
      proxy:{'/api':{target:'http://127.0.0.1:8000',ws:true}},
      fs:{deny:['.env','.env.*','*.{crt,pem}','**/.git/**','**/server/**','**/backend/**','**/.local/**','**/vite.config.mjs']},
    },
    preview:{proxy:{'/api':{target:'http://127.0.0.1:8000',ws:true}}},
  };
});

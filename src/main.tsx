import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import OfficeGame from './game/OfficeGame';
import Bureau from './bureau/Bureau';

function Office() {
  const [studio,setStudio]=useState(false);
  return <>
    <OfficeGame visible={!studio} onStudio={()=>setStudio(true)}/>
    {studio && <>
      <button className="office-mode-back" onClick={()=>setStudio(false)}>Back to OFFICE.EXE</button>
      <App/>
    </>}
  </>;
}

createRoot(document.getElementById('root')!).render(<React.StrictMode>{new URLSearchParams(location.search).has('legacy')?<Office/>:<Bureau/>}</React.StrictMode>);

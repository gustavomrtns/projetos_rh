/* Compact navigation rail; expanding it does not resize the active module. */
(function(w,d){
  'use strict';
  const paths={
    home:'M3 10l9-7 9 7M5 9v12h14V9M9 21v-8h6v8',
    onboarding:'M4 5h10v16H4zM7 9h4M7 13h4M17 5h4M19 3v4M17 12l2 2 3-4',
    'avaliacao-clt':'M9 4H5v17h14V4h-4M9 3h6v4H9zM8 12l2 2 5-5M8 18h7',
    'avaliacao-pj':'M3 9h18v12H3zM8 9V4h8v5M3 13h18M10 13v3h4v-3',
    'tempo-casa':'M12 3a9 9 0 1 0 9 9M12 7v5l4 2M16 3h5v5M21 3l-5 5',
    desligamento:'M10 4H4v16h6M13 12h8M17 8l4 4-4 4',
    engajamento:'M4 4h16v12H9l-5 4V4M8 8h8M8 12h5',
    'riscos-psicossociais':'M12 3l8 3v6c0 5-8 9-8 9S4 17 4 12V6l8-3M8 12h3l1-4 2 8 1-4h2',
    treinamentos:'M2 8l10-5 10 5-10 5L2 8M6 10v7c4 3 8 3 12 0v-7M22 8v8',
    'checklist-5s':'M9 4H5v17h14V4h-4M9 3h6v4H9zM8 11h1M12 11h4M8 16h1M12 16h4',
    headcount:'M3 21h18M6 17v-5M12 17V7M18 17V3',
    carreira:'M3 20h6v-5h6v-5h6V4M16 4h5v5',
    'avaliacoes-comportamentais':'M9 3a4 4 0 0 0-4 5 5 5 0 0 0 0 8 4 4 0 0 0 7 4V5a3 3 0 0 0-3-2M15 3a4 4 0 0 1 4 5 5 5 0 0 1 0 8 4 4 0 0 1-7 4M5 8l3 2M5 16l3-2M19 8l-3 2M19 16l-3-2',
    ats:'M3 6h18v15H3zM8 6V3h8v3M8 12h8M8 16h5'
  };
  const icon=id=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(paths[id]||paths.home)+'"/></svg>';
  function togglePin(){
    const aside=d.getElementById('sidebar'),button=d.getElementById('side-toggle');
    const pinned=aside.classList.toggle('is-pinned');
    button.setAttribute('aria-pressed',String(pinned));
    button.title=pinned?'Soltar menu':'Fixar menu';
    button.setAttribute('aria-label',button.title);
    button.querySelector('.label').textContent=button.title;
    w.demoStore?.setItem('gt360_nav_pinned',pinned?'1':'0');
  }
  function setup(){
    const aside=d.getElementById('sidebar');
    aside.classList.remove('collapsed');
    aside.querySelectorAll('.side-item').forEach(button=>button.setAttribute('aria-label',button.title));
    const button=d.getElementById('side-toggle');
    button.innerHTML='<span class="side-icon">'+icon('pin')+'</span><span class="label">Fixar menu</span>';
    button.querySelector('.side-icon').innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M8 3h8l-1 7 4 4H5l4-4-1-7M12 14v7"/></svg>';
    button.title='Fixar menu';button.setAttribute('aria-label','Fixar menu');button.setAttribute('aria-pressed','false');
    if(w.demoStore?.getItem('gt360_nav_pinned')==='1')togglePin();
  }
  w.GTNavigation={icon,setup,togglePin};
})(window,document);

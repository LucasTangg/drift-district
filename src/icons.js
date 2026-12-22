const paths={
 audio:'M11 4 5.5 9H2v6h3.5l5.5 5z M15 8a5 5 0 0 1 0 8 M18 4a10 10 0 0 1 0 16',
 mute:'M11 4 5.5 9H2v6h3.5l5.5 5z M16 9l6 6m0-6-6 6',
 settings:'M10 2h4l.8 2.6 1.8.8 2.5-1.2 2.7 3.6-1.8 2.1v3.7l1.8 2.3-2.7 3.6-2.7-1.1-1.8.8L14 22h-4l-.8-2.7-2-.9-2.6 1.1-2.4-3.6L4 13.7V10L2.2 7.8l2.6-3.6 2.6 1.2 1.8-.8z M15.6 12a3.6 3.6 0 1 1-7.2 0 3.6 3.6 0 1 1 7.2 0',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 close:'M5 5l14 14m0-14L5 19',next:'m9 5 7 7-7 7',prev:'m15 5-7 7 7 7',down:'m6 9 6 6 6-6',
 car:'M4 10 6.3 5.6Q7 5 8 5h8q1 0 1.7.6L20 10l2 2v6H2v-6z M4 10h16M5 14h3m8 0h3M4 18v2m16-2v2M2 9h2m16 0h2',
 engine:'M4 9h3l2-3h6l2 3h2v2h2v-1h1v8h-3v-2h-2l-2 3H9l-3-3H4z M1 10v5m0-2h3m5-10h6m-3 0v3',
 camera:'M3 7h4l2-3h6l2 3h4q1 0 1 2v10H2V9q0-2 1-2 M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 orbit:'M10 6C5 6.5 2 8.6 2 12s4.4 6 10 6 10-2.7 10-6c0-2.2-2.3-4.2-5.5-5.3M7 3l3.5 3L7 9M14.2 12a2.2 2.2 0 1 1-4.4 0 2.2 2.2 0 0 1 4.4 0',
 light:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
 door:'M3 20V10l6-6h11v16zM6 11l5-5h6v5zm9 4h2',
 map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3z M9 2v17m6-14v17',
 pin:'M12 22s8-7.3 8-13a8 8 0 0 0-16 0c0 5.7 8 13 8 13z M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 gear:'M5 4v16m7-16v16m7-16v8H5 M3 4h4m3 0h4m3 0h4M3 20h4m3 0h4',
 turbo:'M20 10a8.5 8.5 0 1 0-7 11h8v-5h-5M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0M12 8v8m-4-4h8',
 weight:'M7 8h10l4 12H3z M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 check:'m4 12 5 5L20 6',save:'M3 3h14l4 4v14H3z M8 3v6h8V3M7 21v-8h10v8',folder:'M2 6V4h7l3 3h10v13H2z',
 replay:'M3 5v6h6M4 10a8.6 8.6 0 1 1 1 6M11 8l5 4-5 4z',
 pause:'M8 5v14m8-14v14',play:'M6 4v16l14-8z',reset:'M3 11a9 9 0 1 1 2.8 7.5 M3 5v6h6',
 dial:'M3 19a10 10 0 1 1 18 0z M12 14l5-6M14 14a2 2 0 1 1-4 0 2 2 0 1 1 4 0M6 12l-1-1m6-4V5m7 7 2-1',
 keys:'M2 5h20v14H2z M5 9h1m3 0h1m3 0h1m3 0h1M5 12h1m3 0h1m3 0h1m3 0h1M8 15h8',
 tune:'M3 6h7m4 0h7M3 12h11m4 0h3M3 18h3m4 0h11M10 4h4v4h-4zm4 6h4v4h-4zm-8 6h4v4H6z',
 grid:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
 weather:'M5 18a4 4 0 0 1 0-8 7 7 0 0 1 13-1 4.5 4.5 0 1 1 0 9z',
 zoom:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6M7 10h6m-3-3v6',
 power:'M12 2v10M7 5a9 9 0 1 0 10 0',
 wheel:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 11c7-4 13-4 20 0M2 11q9 1 9 11m11-11q-9 1-9 11M11 12h2',
 eye:'M2 12q10-15 20 0-10 15-20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 plus:'M4 12h16M12 4v16',minus:'M4 12h16'
}
export function icon(name,size=20){
 let flag='<path fill="currentColor" stroke="none" d="M4 2h2v20H4zM6 3h4v4H6zm8 0h4v4h-4zM10 7h4v4h-4zm8 0h4v4h-4zM6 11h4v4H6zm8 0h4v4h-4z"/><path d="M5 3h17v12H5" stroke-width="1.3"/>'
 return '<svg class="ico" aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" fill="none">'+(name==='flag'?flag:'<path d="'+(paths[name]||paths.car)+'"/>')+'</svg>'
}
export const esc=v=>String(v).replace(/[&<>'"]/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]))
export const icBtn=(action,glyph,name,on=false)=>'<button class="iconBtn'+(on?' active':'')+'" data-act="'+action+'" aria-label="'+esc(name)+'" title="'+esc(name)+'">'+icon(glyph,21)+'</button>'
export const brand='<span class="brand"><img src="./dd.svg" alt="">DRIFT<span>DISTRICT</span></span>'


'use strict';
// Rounded, two-pixel symbols share a 24-unit grid. Labels carry all meaning.
const glyphs={
 today:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
 me:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2a6 5 0 0 1 6-5h4a6 5 0 0 1 6 5v2',
 baby:'M8 5A8.5 8.5 0 0 1 20 11a2 2 0 0 1 0 4 8.6 8.6 0 0 1-16 0 2 2 0 0 1 0-4q.3-2.5 2.3-4.5M9 5q4-5 5 0 0 3-3 2M9 12v.4m6-.4v.4m-5 3.6q2 1.6 4 0',
 us:'M20.5 5.9a5.6 5.6 0 0 0-8 .1L12 6.6l-.5-.6a5.6 5.6 0 0 0-8 7.8L12 22l8.5-8.2a5.7 5.7 0 0 0 0-7.9Z',
 village:'M13 8a3.7 3.7 0 1 1-7.4 0 3.7 3.7 0 1 1 7.4 0ZM2 20v-1q0-5 7-5t7 5v1M16 5q6 3 0 6m2 4q4 .5 4 5',
 moon:'M21 14A9 9 0 0 1 10 3 9.2 9.2 0 1 0 21 14ZM17 3v4m-2-2h4',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.7 1.7M18.3 18.3 20 20M4 20l1.7-1.7M18.3 5.7 20 4',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',
 shield:'M12 2 3.8 5v6q0 7 8.2 11 8.2-4 8.2-11V5ZM9 12h6m-3-3v6',
 help:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM8 12h8m-4-4v8',
 lock:'M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5ZM12 14v3',
 down:'M6 9l6 6 6-6',plus:'M12 4v16M4 12h16',close:'M5 5l14 14M5 19 19 5',check:'m4 13 5 5L20 6',
 feed:'M10 8l6 6M8 10l6 6M6 12l4 4m-7-2L14 3l2 2q5-3 3 3l2 2-11 11a3 3 0 0 1-4 0l-3-3a3 3 0 0 1 0-4ZM11 6l7 7',
 diaper:'M2 5q10 2 20 0v6q-1 9-10 9T2 11ZM3 11q6 1 6 8m12-8q-6 1-6 8M3 8h4m10 0h4',
 pump:'M5 10h11M7 10V6h7v4m-7 1q0 3-1 4v4q0 2 2 2h5q2 0 2-2v-4q-1-1-1-4M10 6V3h5l5 2M6 16h4',
 growth:'M3 15 15 3l6 6L9 21ZM12 6l3 3m-6 0 2 2m-5 1 3 3',
 calendar:'M4 5h16a1 1 0 0 1 1 1v14H3V6a1 1 0 0 1 1-1ZM7 3v4m10-4v4M3 10h18m-13 4h2m4 0h2m-8 3h2',
 edit:'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1ZM14 6l4 4',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v14',
 note:'M5 3h14l1 1v16l-1 1H5V3Zm4 0v18m3-13h5m-5 4h4',
 chat:'M21 11.5c0 5-4 8.5-9.5 8.5a11 11 0 0 1-4-.8L3 21l1.2-4.5A9 9 0 0 1 3 12q0-9 9-9t9 8.5ZM8 10h8m-8 4h5',
 leaf:'M5 18Q1 5 13 5q6 0 8-3 0 20-14 17M3 22 15 10',
 meal:'M2 12h20q-2 8-10 8t-10-8Zm6 9h8M7 8q-1-1 0-3m5 3q-1-1 0-4m5 4q-1-1 0-3',
 flower:'M12 8C3-1 0 13 8 12c-9 8 5 13 4 4 8 9 13-5 4-4 9-8-5-13-4-4Zm2 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
 hands:'M3 12h4l4 2h4q2 0 2 2t-2 2h-4m6-2 3-2q3-1 2 2l-6 5H9l-6-2m-1-8v9M9 4q1-2 4 0 3-2 4 0 2 2-4 7Q7 6 9 4Z',
 star:'m12 2 3 7 7 .8-5 5 1.1 7L12 18l-6.1 3.8L7 15l-5-5L9 9Z',
 camera:'M3 7h4l2-3h6l2 3h4v13H3Zm13 6a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
 todo:'M20 11v10H3V4h12M7 11l4 4 10-11',
 trash:'M3 6h18M9 6V3h6v3M6 7l1 14h10l1-14m-8 3v7m4-7v7',
 swap:'M4 7h15l-3-3M20 17H5l3 3',
 print:'M6 9V3h12v6m-12 8H3V9h18v8h-3M6 14h12v7H6Z',
 bell:'M5 11V9a7 7 0 1 1 14 0v2l2 6H3l2-6ZM10 20q2 3 4 0',
 work:'M4 7h16v13H4Zm4 0V4h8v3M4 12q8 3 16 0m-8 0v3',
 timer:'M20 14a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM12 6V2M9 2h6M12 14l3-3'
};
function icon(name){
 return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[name]||glyphs.us}"/></svg>`;
}
function face(i){
 const mouths=['M14 28q6-9 12 0','M15 27q5-5 10 0','M15.5 25h9','M14.5 24q5.5 7 11 0','M13.5 23q6.5 11 13 0Z'];
 const eyes=i===4?'M10 17q3-6 6 0m8 0q3-6 6 0':'M13.5 15v2m13-2v2';
 return `<svg viewBox="0 0 40 40" aria-hidden="true" class="face f${i}"><circle cx="20" cy="20" r="19.4" fill="currentColor"/><g fill="none" stroke="#453b30" stroke-width="2.3" stroke-linecap="round"><path d="${eyes}"/><path d="${mouths[i]}"/></g></svg>`;
}

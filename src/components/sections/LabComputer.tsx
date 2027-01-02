"use client";

import { useState } from "react";

export default function LabComputer() {
  const [wink, setWink] = useState(false);
  return <button type="button" aria-label="Make the club computer wink" aria-pressed={wink}
    onClick={() => setWink(!wink)} className="lab-computer cursor-pointer block w-full rounded-3xl">
    <svg viewBox="0 0 620 510" role="img" aria-label="Blue retro computer with a pixel smile, yellow lightning bolt and keyboard"
      stroke="#091529" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" fill="none">
      <defs>
        <pattern id="dots" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.7" fill="#1246b5" stroke="none"/></pattern>
        <pattern id="lines" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 0h5" stroke="#6aa7f7" strokeWidth="1" opacity=".36"/></pattern>
        <path id="spark" d="M0 -27 Q3 -3 24 0 Q3 3 0 27 Q-3 3 -24 0 Q-3 -3 0 -27Z" fill="#ffc540"/>
      </defs>
      <circle cx="308" cy="248" r="205" fill="#d3e3ff" stroke="none"/>
      <circle cx="346" cy="251" r="207" fill="url(#dots)" stroke="none" opacity=".43"/>
      <ellipse cx="310" cy="447" rx="224" ry="25" fill="#142849" stroke="none" opacity=".13"/>
      <path d="M441 354C580 318 612 445 498 428C424 417 495 375 531 411" strokeWidth="8"/>
      <g transform="translate(453 406) rotate(-12)">
        <path d="M0 30Q0 5 38 4T79 30V45Q68 70 9 55L0 45Z" fill="#1246b5"/>
        <path d="M0 30Q0 -3 39 -3T79 30Q64 54 7 42Z" fill="#fff"/>
        <path d="M40 -2V17M4 20H75" strokeWidth="3"/>
      </g>
      <g transform="rotate(-6 315 250)">
        <path d="M188 341H448V399Q448 411 432 411H188Z" fill="#163b87"/>
        <rect x="161" y="347" width="222" height="64" rx="13" fill="#84b8ff"/>
        <path d="M134 94Q138 72 166 72H406L484 96Q505 102 504 130L494 321Q493 342 471 349L403 372H144Z" fill="#1048c1"/>
        <path d="M411 76L481 99Q502 105 501 129L500 147L425 127" stroke="none" fill="#82b8ff"/>
        <g strokeWidth="6">{Array.from({length:6},(_,i)=><path key={i} d={`M${447+i*8} 161v55`} />)}</g>
        <path d="M447 322l32 -8M447 310l32 -8M447 298l32 -8" strokeWidth="4"/>
        <rect x="112" y="72" width="315" height="303" rx="35" fill="#3c85ff"/>
        <rect x="113" y="72" width="305" height="290" rx="34" fill="#72adff" stroke="none"/>
        <path d="M123 293V109Q124 83 152 83H389" stroke="#ddeaFF" strokeWidth="7"/>
        <rect x="112" y="72" width="315" height="303" rx="35"/>
        <rect x="139" y="101" width="260" height="198" rx="28" fill="#174aba"/>
        <rect x="148" y="111" width="242" height="177" rx="26" fill="#091529"/>
        <rect x="155" y="118" width="228" height="163" rx="22" fill="url(#lines)" stroke="none"/>
        <path d="M167 166V144Q167 130 184 130H221" stroke="#436290" strokeWidth="6"/>
        <g fill="#ffca36" stroke="none">
          <rect x="213" y="157" width="21" height="38" rx="4"/>
          {wink ? <path d="M296 183h40v12h-40z"/> : <rect x="303" y="157" width="21" height="38" rx="4"/>}
          <path d="M213 217h15v12h15v10h51v-10h15v-12h15v16h-12v12h-14v9h-59v-9h-14v-12h-12Z"/>
        </g>
        <path d="M183 208h18M337 208h18" stroke="#ff8e89" strokeWidth="9"/>
        <rect x="278" y="321" width="109" height="15" rx="7" fill="#091529" strokeWidth="3"/>
        <circle cx="160" cy="330" r="12" fill="#ffbf20" strokeWidth="4"/>
        <circle cx="195" cy="330" r="8" fill="#eaf3ff" strokeWidth="4"/>
      </g>
      <g transform="translate(112 395) rotate(3)">
        <path d="M26 4H281L322 46V64Q321 73 312 73H-16Q-26 73 -26 62V47Z" fill="#2858c7"/>
        <path d="M20 0H276Q284 0 289 6L321 44Q324 53 315 53H-19Q-31 53 -23 44L10 6Q14 0 20 0Z" fill="#e5eeff"/>
        <g strokeWidth="2.4">{[0,1,2].map(row=>Array.from({length:13},(_,i)=>
          <rect key={row+'-'+i} x={23+i*(19+row*2)-row*12} y={7+row*14} width={15+row*2} height={9} rx="2" fill={i===12?'#ffc332':row===2 && i>2 && i<9?'#488ef4':'white'} />))}</g>
      </g>
      <g className="float-art"><path d="M102 93L35 201L86 193L68 269L151 143L103 150L133 86Z" fill="#091529"/>
        <path d="M95 83L28 191L79 183L61 259L144 133L96 140L126 76Z" fill="#ffbf21"/>
        <path d="M91 107L53 169" stroke="white" strokeWidth="5"/></g>
      <g transform="translate(453 31) rotate(11)">
        <path d="M10 7h110q14 0 14 14v56q0 14-14 14h-58L34 115V91H10Q-4 91-4 77V21Q-4 7 10 7Z" fill="#091529"/>
        <path d="M4 0h110q14 0 14 14v56q0 14-14 14H56L28 108V84H4Q-10 84-10 70V14Q-10 0 4 0Z" fill="white"/>
        <path d="M33 27L14 43L33 58M84 27L103 43L84 58M67 19L49 66" stroke="#1246b5" strokeWidth="9"/>
      </g>
      <use href="#spark" transform="translate(175 49) scale(.7)"/>
      <use href="#spark" transform="translate(555 242) scale(1.1)"/>
      <use href="#spark" transform="translate(65 343) scale(.9)"/>
      <path d="M219 23l11 22M251 16l-1 22M517 290l20 13M519 311l10 16" strokeWidth="6"/>
    </svg>
  </button>;
}

const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const sun = '<circle cx="122" cy="69" r="50" fill="currentColor" opacity=".105" stroke="none"/>';
const clouds =
  '<path d="M6 72h34m-12-5h36m-4-25H38m11 4H20m126-19h24m-20 4h38m-40 31h38m-7-5h22M24 99H2m44-3H16" opacity=".45"/>';
const birds =
  '<path d="M31 54q4-2 8 1 1-5 7-6m-29 14q3-2 6 0 2-4 5-5m38-32q3-1 6 2 2-5 7-5" stroke-width="1.35"/>';
function bank() {
  return `${clouds}${birds}
<g transform="translate(8 0)"><path d="m24 67 87-36 65 27v88H24Z" fill="var(--paper)"/>
<path d="m108 36 68 24v88h-68Z" fill="currentColor" opacity=".16"/>
${repeat(9, (i) => `<path d="M${109 + i * 8} 70v75"/>`)}
<path d="M40 72h109v65H40Z" fill="currentColor" opacity=".18"/>
${repeat(6, (i) => `<g transform="translate(${35 + 20 * i} 0)"><path fill="var(--paper)" d="M0 134l1.8-60h8.5l2 60ZM-1 72h14v4H-1ZM-2 134h16v3H-2Z"/><path d="M3 78l-1 52m4-52v52m2-52 1 52M-1 80h14M0 129h12"/></g>`)}
<path d="M26 61h130v8H26zm2 8h125v4H28zm125 0h25v4h-25M28 138h131v4H28zm-5 4h142v4H23z" fill="var(--paper)"/>
<path d="M19 62 92 25l73 37Zm12-4 61-29 60 29Zm13-3 48-22 48 22Z" fill="var(--paper)" stroke-width="1.6"/>
<path d="M59 54l33-16 34 16ZM93 25l18 5 75 32h-21M26 66h126m-123 5h124" />
${repeat(24, (i) => `<path d="M${32 + i * 5} 62v3"/>`)}
<circle cx="92" cy="47" r="6" fill="var(--paper)"/><circle cx="92" cy="47" r="3"/></g>`;
}
function dome(x, y, w, k) {
  return `<g transform="translate(${x} ${y}) scale(${w / 24})">
<path d="M-8 0v96H8V0Z" fill="var(--paper)"/><path d="M-10 3h20M-8 6H8M-8 25H8M-9 28H9m-18 2h18"/>
${repeat(3, (i) => `<path d="M${-6 + i * 5} 22V10q1.5-4 3 0v12Z" fill="currentColor" opacity=".48"/>`)}
<path d="M0-40v13m-4-10h8m-6 4 4 1M-8 0C-21-14-2-18 0-29 3-18 21-14 8 0Z" fill="var(--paper)" stroke-width="1.4"/>
${k % 2 ? '<path d="M-8 0Q-8-10 5-20M-3 0Q-2-7 9-16M3 0Q4-4 12-11M-12-6Q-12-14 1-24M-8-2H8"/>' : '<path d="M0-27Q-13-10-4 0M0-27Q12-10 4 0M0-26V0M-10-3H10"/>'}
<path d="M-10 0h20v2h-20zM-7 4H7" fill="var(--paper)"/></g>`;
}
function palace() {
  return `${clouds}${birds}
<path d="M59 145V85h83v60Z" fill="var(--paper)"/><g transform="translate(106 18)">
<path d="M-23 121V74L0 19l24 55v47Z" fill="var(--paper)"/>
${repeat(7, (i) => `<path d="M0 19l${-21 + i * 7} 56"/>`)}
${repeat(6, (i) => `<path d="M${-6 - i * 3} ${36 + i * 7}l${6 + i * 3} -4 ${6 + i * 3} 4"/>`)}
<path d="M-23 76h47m-47 5h47" /></g>
${dome(106, 38, 14, 2)}${dome(67, 82, 34, 0)}${dome(149, 76, 28, 1)}${dome(42, 114, 28, 1)}${dome(173, 112, 24, 0)}${dome(83, 110, 26, 1)}${dome(133, 113, 31, 0)}
<path d="M86 149v-20q0-15 20-26 20 11 20 26v20Z" fill="var(--paper)"/><path d="M90 145v-17q1-11 16-20 15 9 16 20v17m-27 0v-16q1-9 11-15 11 6 11 15v16m-17 0v-15q1-6 6-8 6 2 6 8v15" stroke-width="1.6"/>`;
}
function camera() {
  return `${clouds}${birds}
<path d="m8 111 56-58 23 16 25-24 36 32 18-12 35 25M36 83l28-30-8 21 14-12 16 10m3-3 23-24-10 23 13-14 14 9-12-12" opacity=".6"/>
<g transform="translate(22 3) rotate(-12 100 110)" stroke-width="1.4">
<rect x="20" y="74" width="142" height="83" rx="7" fill="var(--paper)"/>
<path d="M20 96h142v52H20Z" fill="currentColor" opacity=".15"/>
${repeat(28, (i) => `<path d="M${24 + 5 * i} 98v46" opacity=".36" stroke-width=".8"/>`)}
<path d="M25 92h132M34 74v-8h27v8m-23-8v-3h18v3m17 8 10-16h39l9 16M136 74v-7h16v7M66 92l14-19h46l8 19" fill="var(--paper)"/>
<rect x="33" y="79" width="17" height="8" rx="1"/><circle cx="145" cy="83" r="3"/>
${[38, 35, 32, 28, 24, 18, 11].map((r, i) => `<circle cx="101" cy="117" r="${r}" fill="${i === 6 ? "currentColor" : "var(--paper)"}"/>`).join("")}
${repeat(36, (i) => `<path d="M101 86v2" transform="rotate(${i * 10} 101 117)" stroke-width=".9"/>`)}
<path d="M84 116q1-12 14-15M103 132q11-3 13-13" stroke-width="2.8"/><circle cx="98" cy="113" r="3" fill="var(--paper)" stroke="none"/>
</g>`;
}
function books() {
  return `${clouds}${birds}<g transform="translate(16 17) rotate(-9 89 92)">
${repeat(3, (i) => `<g transform="translate(${i === 1 ? 21 : 6 * i} ${-i * 23})"><path d="M31 107l75-9 42 11v21l-76 10-41-11Z" fill="var(--paper)"/><path d="m31 107 41 11 76-9m-76 9v22m-40-28 39 11m-39-6 39 11m-39-6 39 11m7-13v16m5-16v15m53-22v16m4-17v16"/><path d="m98 126 23-3" stroke-width="3"/></g>`)}
<path d="M37 59q17-18 53-8 22-19 50-14l21 21q-32-4-70 13-18-15-54-12z" fill="var(--paper)"/><path d="M90 51l1 20m-50-13q31-8 50 12m69-13q-33-9-69 13"/></g>`;
}
export function illustration(i) {
  return `<svg viewBox="0 0 190 148" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${sun}${[bank, palace, camera, books][i]()}</svg>`;
}

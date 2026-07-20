/** The prerequisite-DAG illustration, ported verbatim from the design mockup.
 *  Nodes carry ids (n-arrays…) so PathViz can light them up via the DOM,
 *  exactly like the mockup's runTopo() did. */
export const DAG_SVG = `
<svg id="dag" viewBox="0 0 1040 460" style="width:100%;min-width:820px;display:block" fill="none">
  <g stroke="rgba(255,255,255,.14)" stroke-width="1.5">
    <path d="M 130 210 C 165 210 175 130 210 122"></path>
    <path d="M 130 218 L 210 218"></path>
    <path d="M 130 226 C 165 226 175 310 210 318"></path>
    <path d="M 320 114 L 390 114"></path>
    <path d="M 320 122 C 350 130 360 200 390 208"></path>
    <path d="M 320 214 C 350 200 360 130 390 120"></path>
    <path d="M 320 322 L 390 322"></path>
    <path d="M 500 112 L 566 112"></path>
    <path d="M 500 214 C 530 220 540 250 566 258"></path>
    <path d="M 500 320 C 530 310 540 275 566 266"></path>
    <path d="M 680 258 C 712 250 720 200 748 190"></path>
    <path d="M 680 266 C 712 270 720 320 748 326"></path>
    <path d="M 680 274 C 712 290 720 390 748 396"></path>
    <path d="M 676 110 C 750 110 800 140 858 152"></path>
    <path d="M 862 186 C 878 176 880 172 888 166"></path>
  </g>
  <g id="n-arrays"><rect x="30" y="196" width="100" height="40" rx="12" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.18)"></rect><text x="80" y="221" text-anchor="middle" fill="#f5f5f7" font-size="14" font-family="-apple-system,sans-serif">arrays</text><g class="ord" opacity="0"><circle cx="30" cy="196" r="11" fill="#6c8cff"></circle><text x="30" y="200" text-anchor="middle" fill="#06060a" font-size="11" font-weight="700">1</text></g></g>
  <g id="n-two-pointers"><rect x="210" y="94" width="110" height="40" rx="12" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.18)"></rect><text x="265" y="119" text-anchor="middle" fill="#f5f5f7" font-size="14" font-family="-apple-system,sans-serif">two-pointers</text><g class="ord" opacity="0"><circle cx="210" cy="94" r="11" fill="#6c8cff"></circle><text x="210" y="98" text-anchor="middle" fill="#06060a" font-size="11" font-weight="700">2</text></g></g>
  <g id="n-hashing"><rect x="210" y="198" width="110" height="40" rx="12" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.18)"></rect><text x="265" y="223" text-anchor="middle" fill="#f5f5f7" font-size="14" font-family="-apple-system,sans-serif">hashing</text><g class="ord" opacity="0"><circle cx="210" cy="198" r="11" fill="#6c8cff"></circle><text x="210" y="202" text-anchor="middle" fill="#06060a" font-size="11" font-weight="700">3</text></g></g>
  <g id="n-stack"><rect x="210" y="302" width="110" height="40" rx="12" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.18)"></rect><text x="265" y="327" text-anchor="middle" fill="#f5f5f7" font-size="14" font-family="-apple-system,sans-serif">stack</text><g class="ord" opacity="0"><circle cx="210" cy="302" r="11" fill="#6c8cff"></circle><text x="210" y="306" text-anchor="middle" fill="#06060a" font-size="11" font-weight="700">4</text></g></g>
  <g id="n-sliding-window"><rect x="390" y="94" width="110" height="40" rx="12" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.18)"></rect><text x="445" y="115" text-anchor="middle" fill="#f5f5f7" font-size="13" font-family="-apple-system,sans-serif">sliding</text><text x="445" y="129" text-anchor="middle" fill="#f5f5f7" font-size="13" font-family="-apple-system,sans-serif">window</text><g class="ord" opacity="0"><circle cx="390" cy="94" r="11" fill="#6c8cff"></circle><text x="390" y="98" text-anchor="middle" fill="#06060a" font-size="11" font-weight="700">5</text></g></g>
  <g id="n-binary-search"><rect x="390" y="196" width="110" height="40" rx="12" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.18)"></rect><text x="445" y="221" text-anchor="middle" fill="#f5f5f7" font-size="13.5" font-family="-apple-system,sans-serif">binary-search</text><g class="ord" opacity="0"><circle cx="390" cy="196" r="11" fill="#6c8cff"></circle><text x="390" y="200" text-anchor="middle" fill="#06060a" font-size="11" font-weight="700">6</text></g></g>
  <g id="n-linked-list"><rect x="390" y="302" width="110" height="40" rx="12" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.18)"></rect><text x="445" y="327" text-anchor="middle" fill="#f5f5f7" font-size="13.5" font-family="-apple-system,sans-serif">linked-list</text><g class="ord" opacity="0"><circle cx="390" cy="302" r="11" fill="#6c8cff"></circle><text x="390" y="306" text-anchor="middle" fill="#06060a" font-size="11" font-weight="700">7</text></g></g>
  <g id="n-greedy"><rect x="566" y="92" width="110" height="40" rx="12" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.18)"></rect><text x="621" y="117" text-anchor="middle" fill="#f5f5f7" font-size="14" font-family="-apple-system,sans-serif">greedy</text><g class="ord" opacity="0"><circle cx="566" cy="92" r="11" fill="#6c8cff"></circle><text x="566" y="96" text-anchor="middle" fill="#06060a" font-size="11" font-weight="700">8</text></g></g>
  <g id="n-trees"><rect x="566" y="246" width="114" height="40" rx="12" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.18)"></rect><text x="623" y="271" text-anchor="middle" fill="#f5f5f7" font-size="14" font-family="-apple-system,sans-serif">trees</text><g class="ord" opacity="0"><circle cx="566" cy="246" r="11" fill="#6c8cff"></circle><text x="566" y="250" text-anchor="middle" fill="#06060a" font-size="11" font-weight="700">9</text></g></g>
  <g id="n-backtracking"><rect x="748" y="164" width="114" height="40" rx="12" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.18)"></rect><text x="805" y="189" text-anchor="middle" fill="#f5f5f7" font-size="13.5" font-family="-apple-system,sans-serif">backtracking</text><g class="ord" opacity="0"><circle cx="748" cy="164" r="11" fill="#6c8cff"></circle><text x="748" y="168" text-anchor="middle" fill="#06060a" font-size="11" font-weight="700">10</text></g></g>
  <g id="n-heap" opacity=".8"><rect x="748" y="306" width="114" height="40" rx="12" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.18)"></rect><text x="805" y="331" text-anchor="middle" fill="#f5f5f7" font-size="14" font-family="-apple-system,sans-serif">heap</text></g>
  <g id="n-graphs" opacity=".8"><rect x="748" y="376" width="114" height="40" rx="12" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.18)"></rect><text x="805" y="401" text-anchor="middle" fill="#f5f5f7" font-size="14" font-family="-apple-system,sans-serif">graphs</text></g>
  <g id="n-dp"><rect x="888" y="136" width="140" height="46" rx="14" fill="rgba(95,220,138,.08)" stroke="rgba(95,220,138,.45)"></rect><text x="958" y="158" text-anchor="middle" fill="#5fdc8a" font-size="13" font-family="-apple-system,sans-serif">dynamic</text><text x="958" y="173" text-anchor="middle" fill="#5fdc8a" font-size="13" font-family="-apple-system,sans-serif">programming</text><g class="ord" opacity="0"><circle cx="888" cy="136" r="11" fill="#5fdc8a"></circle><text x="888" y="140" text-anchor="middle" fill="#06060a" font-size="11" font-weight="700">11</text></g></g>
</svg>`;

/** backend topic name → svg node id */
export const TOPIC_TO_NODE = {
  "array": "n-arrays",
  "two pointers": "n-two-pointers",
  "hash table": "n-hashing",
  "stack": "n-stack",
  "sliding window": "n-sliding-window",
  "binary search": "n-binary-search",
  "linked list": "n-linked-list",
  "greedy": "n-greedy",
  "tree": "n-trees",
  "backtracking": "n-backtracking",
  "heap (priority queue)": "n-heap",
  "graph": "n-graphs",
  "dynamic programming": "n-dp",
};

// Skyline drawings, picked per country in the admin ("Hero picture"). To add one, add an entry here.
//
// name:   shown in the admin
// label:  read out by screen readers
// towers: replacements for the five towers in index.html, in order, as [outline path, "x y width height column row"].
//         The second value is the box that gets windows, and the size of one window. null keeps the original tower.
// boat:   replaces the boat. Leave it out to keep the original.
export const SKYLINES = {
  neutral: {
    name: 'Any city skyline',
    label: 'Illustrated city skyline at dusk',
    towers: [
      ['M1112 762V500h20v-30h110v30h20v262z', '1112 470 150 292 9 12'],
      null,
      ['M890 762V260l50-40 50 40v502zM938 222V140h4v82z', '890 220 100 542 10 15'],
      ['M1350 770V380q60-46 130 0v390z', '1350 350 130 420 11 15'],
      ['M510 770V690q90-56 180 0v80z', '510 650 180 120 10 13'],
    ],
    boat: '<path d="M0 840h120q-12 24-34 24H30Q8 862 0 840z" fill="#34102f"/><path d="M60 836V746q50 40 52 90zM54 836v-62q-30 28-38 62z" fill="#ffe2c4"/>',
  },
  dubai: { name: 'Dubai skyline', label: 'Illustrated Dubai skyline at dusk' },
  singapore: {
    name: 'Singapore skyline',
    label: 'Illustrated Singapore skyline at dusk',
    towers: [
      [
        'M1076 762V512h44v250zM1152 762V512h44v250zM1228 762V512h44v250zM1058 512l8-18h226l-6 18z',
        '1076 494 196 268 9 12',
      ],
      null,
      ['M890 762V240h100v522zM900 240l40-30 40 30z', '890 210 100 552 10 15'],
      ['M1350 770V350h56v-24h70v444z', '1350 326 126 444 11 15'],
      ['M505 770c0-84 40-124 90-124s90 40 90 124z', '505 646 180 124 10 13'],
    ],
    boat: '<path d="M0 846h124q-10 18-32 18H28Q8 864 0 846z" fill="#34102f"/><path d="M18 846v-24h84v24zM12 822h96l-8-10H20z" fill="#ffe2c4"/>',
  },
  malaysia: {
    name: 'Kuala Lumpur skyline',
    label: 'Illustrated Kuala Lumpur skyline at dusk',
    towers: [
      ['M1180 762V430h14v332zM1160 432q27-44 54 0zM1168 392h38v40h-38zM1185 392V300h4v92z', '1160 392 54 370 8 12'],
      null,
      [
        'M882 762V310l8-22h6l4-32h4l3-96h2l3 96h4l4 32h6l8 22v452zM952 762V310l8-22h6l4-32h4l3-96h2l3 96h4l4 32h6l8 22v452zM926 480h28v10h-28z',
        '882 256 120 506 9 14',
      ],
      ['M1360 770V420l50-100 50 100v350zM1408 322V226h4v96z', '1360 330 100 440 11 15'],
      ['M520 770V700h160v70zM536 700q64-96 128 0zM596 616V586h8v30z', '520 610 160 160 10 13'],
    ],
    boat: '<path d="M0 840h120q-12 24-34 24H30Q8 862 0 840z" fill="#34102f"/><path d="M60 836V746q50 40 52 90zM54 836v-62q-30 28-38 62z" fill="#ffe2c4"/>',
  },
  thailand: {
    name: 'Bangkok skyline',
    label: 'Illustrated Bangkok skyline at dusk',
    towers: [
      ['M1112 762V500h20v-30h110v30h20v262z', '1112 470 150 292 9 12'],
      null,
      ['M900 762V200h64v40h-10v44h12v44h-8v44h10v390z', '900 200 76 562 10 15'],
      ['M1350 770V380q60-46 130 0v390z', '1350 350 130 420 11 15'],
      ['M512 770l22-44h22l12-44h12l10-60 10-56 10 56 10 60h12l12 44h22l22 44z', '512 566 176 204 10 13'],
    ],
    boat: '<path d="M0 846h132q-14 18-40 18H24Q6 864 0 846z" fill="#34102f"/><path d="M112 846l26-30h4l-24 30z" fill="#ffe2c4"/><circle cx="40" cy="836" r="7" fill="#ffe2c4"/>',
  },
};

import type { Feature, Polygon } from 'geojson';

/**
 * Périmètre géographique officiel et rigoureux de la Ville de Goma (Communes de Goma & Karisimbi).
 * Tracé géométrique haute fidélité englobant :
 * - Le littoral intégral du Lac Kivu (Kituku, Keshero, Himbi, Serena Hotel, Acajou, Hôtel Ihusi, Port Public)
 * - La frontière internationale RDC / Rwanda (Grande Barrière, Petite Barrière, Bujovu, Aéroport)
 * - La limite septentrionale urbaine avec le Territoire de Nyiragongo (Majengo, Kasika, Katoyi, Ndosho)
 * - L'axe Ouest vers Saké (Mugunga, Lac Vert)
 */
export const GOMA_ZONE_GEOJSON: Feature<Polygon> = {
  type: 'Feature',
  properties: {
    nom: 'Délimitation Urbaine Officielle de Goma',
    communes: ['Goma', 'Karisimbi'],
    nb_quartiers: 18,
  },
  geometry: {
    type: 'Polygon',
    coordinates: [
      [
            [
                  29.24457,
                  -1.68169
            ],
            [
                  29.24507,
                  -1.68617
            ],
            [
                  29.24482,
                  -1.69813
            ],
            [
                  29.24266,
                  -1.69876
            ],
            [
                  29.24243,
                  -1.69991
            ],
            [
                  29.2396,
                  -1.7004
            ],
            [
                  29.23854,
                  -1.6989
            ],
            [
                  29.23697,
                  -1.69845
            ],
            [
                  29.23519,
                  -1.69691
            ],
            [
                  29.23261,
                  -1.69684
            ],
            [
                  29.23097,
                  -1.69626
            ],
            [
                  29.23001,
                  -1.69361
            ],
            [
                  29.22944,
                  -1.69344
            ],
            [
                  29.22889,
                  -1.69213
            ],
            [
                  29.22995,
                  -1.69068
            ],
            [
                  29.22759,
                  -1.68942
            ],
            [
                  29.22628,
                  -1.687
            ],
            [
                  29.22655,
                  -1.68617
            ],
            [
                  29.22441,
                  -1.68595
            ],
            [
                  29.22274,
                  -1.68679
            ],
            [
                  29.22085,
                  -1.68604
            ],
            [
                  29.22108,
                  -1.68554
            ],
            [
                  29.22264,
                  -1.6852
            ],
            [
                  29.22378,
                  -1.68351
            ],
            [
                  29.22308,
                  -1.6822
            ],
            [
                  29.22148,
                  -1.68104
            ],
            [
                  29.21832,
                  -1.68287
            ],
            [
                  29.21726,
                  -1.682
            ],
            [
                  29.21427,
                  -1.68182
            ],
            [
                  29.21312,
                  -1.68124
            ],
            [
                  29.21245,
                  -1.68018
            ],
            [
                  29.20935,
                  -1.67929
            ],
            [
                  29.20916,
                  -1.67868
            ],
            [
                  29.20788,
                  -1.67824
            ],
            [
                  29.20569,
                  -1.6759
            ],
            [
                  29.20216,
                  -1.67467
            ],
            [
                  29.20006,
                  -1.67319
            ],
            [
                  29.19842,
                  -1.67297
            ],
            [
                  29.19423,
                  -1.67034
            ],
            [
                  29.19259,
                  -1.67017
            ],
            [
                  29.19221,
                  -1.66968
            ],
            [
                  29.19143,
                  -1.66999
            ],
            [
                  29.18977,
                  -1.66872
            ],
            [
                  29.18504,
                  -1.6696
            ],
            [
                  29.18353,
                  -1.66924
            ],
            [
                  29.18262,
                  -1.66956
            ],
            [
                  29.18172,
                  -1.6688
            ],
            [
                  29.17926,
                  -1.66857
            ],
            [
                  29.17754,
                  -1.66771
            ],
            [
                  29.1751,
                  -1.66571
            ],
            [
                  29.17212,
                  -1.66444
            ],
            [
                  29.17122,
                  -1.66333
            ],
            [
                  29.16916,
                  -1.66326
            ],
            [
                  29.16849,
                  -1.66165
            ],
            [
                  29.16903,
                  -1.65989
            ],
            [
                  29.16829,
                  -1.65875
            ],
            [
                  29.16711,
                  -1.65821
            ],
            [
                  29.16694,
                  -1.65886
            ],
            [
                  29.16618,
                  -1.65891
            ],
            [
                  29.16638,
                  -1.65745
            ],
            [
                  29.16572,
                  -1.65691
            ],
            [
                  29.16725,
                  -1.65647
            ],
            [
                  29.16742,
                  -1.65575
            ],
            [
                  29.16727,
                  -1.65465
            ],
            [
                  29.16585,
                  -1.65405
            ],
            [
                  29.16619,
                  -1.65316
            ],
            [
                  29.16553,
                  -1.65183
            ],
            [
                  29.16589,
                  -1.65099
            ],
            [
                  29.16359,
                  -1.64975
            ],
            [
                  29.16365,
                  -1.64849
            ],
            [
                  29.16321,
                  -1.64832
            ],
            [
                  29.16317,
                  -1.64697
            ],
            [
                  29.16365,
                  -1.64666
            ],
            [
                  29.16322,
                  -1.64586
            ],
            [
                  29.16507,
                  -1.64429
            ],
            [
                  29.16455,
                  -1.6435
            ],
            [
                  29.163,
                  -1.64322
            ],
            [
                  29.16231,
                  -1.64187
            ],
            [
                  29.16172,
                  -1.64204
            ],
            [
                  29.1618,
                  -1.64063
            ],
            [
                  29.15986,
                  -1.63979
            ],
            [
                  29.15938,
                  -1.63859
            ],
            [
                  29.15964,
                  -1.63653
            ],
            [
                  29.15854,
                  -1.63392
            ],
            [
                  29.15793,
                  -1.63393
            ],
            [
                  29.15706,
                  -1.63646
            ],
            [
                  29.15619,
                  -1.6358
            ],
            [
                  29.15417,
                  -1.6356
            ],
            [
                  29.153,
                  -1.63742
            ],
            [
                  29.1509,
                  -1.63766
            ],
            [
                  29.1508,
                  -1.63844
            ],
            [
                  29.14872,
                  -1.63933
            ],
            [
                  29.14693,
                  -1.63869
            ],
            [
                  29.14568,
                  -1.63964
            ],
            [
                  29.1454,
                  -1.6386
            ],
            [
                  29.14417,
                  -1.63865
            ],
            [
                  29.14339,
                  -1.64104
            ],
            [
                  29.14249,
                  -1.64214
            ],
            [
                  29.14124,
                  -1.64272
            ],
            [
                  29.13859,
                  -1.64245
            ],
            [
                  29.13799,
                  -1.64183
            ],
            [
                  29.13729,
                  -1.64216
            ],
            [
                  29.13703,
                  -1.64106
            ],
            [
                  29.1359,
                  -1.64123
            ],
            [
                  29.13498,
                  -1.64032
            ],
            [
                  29.13566,
                  -1.63893
            ],
            [
                  29.13485,
                  -1.63708
            ],
            [
                  29.13521,
                  -1.63612
            ],
            [
                  29.13396,
                  -1.63561
            ],
            [
                  29.1346,
                  -1.63408
            ],
            [
                  29.13324,
                  -1.63174
            ],
            [
                  29.13362,
                  -1.6303
            ],
            [
                  29.13309,
                  -1.63001
            ],
            [
                  29.13166,
                  -1.63036
            ],
            [
                  29.13188,
                  -1.62837
            ],
            [
                  29.13022,
                  -1.62839
            ],
            [
                  29.12839,
                  -1.62972
            ],
            [
                  29.127,
                  -1.63005
            ],
            [
                  29.12586,
                  -1.62916
            ],
            [
                  29.12469,
                  -1.62956
            ],
            [
                  29.1214,
                  -1.62947
            ],
            [
                  29.11947,
                  -1.62871
            ],
            [
                  29.11905,
                  -1.62797
            ],
            [
                  29.11793,
                  -1.62789
            ],
            [
                  29.11868,
                  -1.62365
            ],
            [
                  29.11723,
                  -1.62342
            ],
            [
                  29.11525,
                  -1.6214
            ],
            [
                  29.1159,
                  -1.619
            ],
            [
                  29.11769,
                  -1.61636
            ],
            [
                  29.12265,
                  -1.61199
            ],
            [
                  29.13942,
                  -1.60236
            ],
            [
                  29.15044,
                  -1.5951
            ],
            [
                  29.16233,
                  -1.6027
            ],
            [
                  29.16513,
                  -1.60918
            ],
            [
                  29.17096,
                  -1.6188
            ],
            [
                  29.19389,
                  -1.64316
            ],
            [
                  29.19477,
                  -1.64324
            ],
            [
                  29.20069,
                  -1.64972
            ],
            [
                  29.20526,
                  -1.65039
            ],
            [
                  29.20424,
                  -1.65137
            ],
            [
                  29.21003,
                  -1.65194
            ],
            [
                  29.22191,
                  -1.64629
            ],
            [
                  29.22215,
                  -1.64489
            ],
            [
                  29.22556,
                  -1.64486
            ],
            [
                  29.22953,
                  -1.64254
            ],
            [
                  29.23068,
                  -1.64283
            ],
            [
                  29.23094,
                  -1.64408
            ],
            [
                  29.23371,
                  -1.64689
            ],
            [
                  29.23961,
                  -1.64723
            ],
            [
                  29.24387,
                  -1.64649
            ],
            [
                  29.24389,
                  -1.64864
            ],
            [
                  29.26008,
                  -1.6523
            ],
            [
                  29.25608,
                  -1.65933
            ],
            [
                  29.25071,
                  -1.66418
            ],
            [
                  29.24337,
                  -1.66834
            ],
            [
                  29.24459,
                  -1.67438
            ],
            [
                  29.24457,
                  -1.68169
            ]
      ]
    ],
  },
};

/**
 * Bounding Box (Coin Sud-Ouest / Coin Nord-Est) pour contraindre la navigation
 */
export const GOMA_BOUNDS: [[number, number], [number, number]] = [
  [29.110, -1.705], // Sud-Ouest (Lac Kivu / Kituku / Mugunga)
  [29.265, -1.590], // Nord-Est (Aéroport / Majengo / Frontière)
];

/**
 * Toponymes et repères urbains haute précision de la Ville de Goma
 * (Quartiers, Avenues, Rues et Points d'intérêt majeurs).
 * Utilisé pour afficher des écritures et toponymes grands formats, ultra-lisibles
 * avec halo protecteur noir par-dessus l'imagerie satellite HD.
 */
export const GOMA_REPERES_GEOJSON: any = {
  type: 'FeatureCollection',
  features: [
    // --- QUARTIERS URBAINS ---
    {
      type: 'Feature',
      properties: { nom: 'Les Volcans', categorie: 'quartier', label: 'Quartier Les Volcans' },
      geometry: { type: 'Point', coordinates: [29.2315, -1.6870] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Himbi', categorie: 'quartier', label: 'Quartier Himbi' },
      geometry: { type: 'Point', coordinates: [29.2160, -1.6740] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Kyeshero', categorie: 'quartier', label: 'Quartier Kyeshero' },
      geometry: { type: 'Point', coordinates: [29.1995, -1.6645] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Murara', categorie: 'quartier', label: 'Quartier Murara' },
      geometry: { type: 'Point', coordinates: [29.2325, -1.6715] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Mikeno', categorie: 'quartier', label: 'Quartier Mikeno' },
      geometry: { type: 'Point', coordinates: [29.2360, -1.6855] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Kahembe', categorie: 'quartier', label: 'Quartier Kahembe' },
      geometry: { type: 'Point', coordinates: [29.2365, -1.6650] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Mapendo', categorie: 'quartier', label: 'Quartier Mapendo' },
      geometry: { type: 'Point', coordinates: [29.2405, -1.6905] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Katindo', categorie: 'quartier', label: 'Quartier Katindo' },
      geometry: { type: 'Point', coordinates: [29.2150, -1.6705] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Mabanga Sud', categorie: 'quartier', label: 'Quartier Mabanga Sud' },
      geometry: { type: 'Point', coordinates: [29.2190, -1.6610] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Mabanga Nord', categorie: 'quartier', label: 'Quartier Mabanga Nord' },
      geometry: { type: 'Point', coordinates: [29.2200, -1.6510] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Virunga', categorie: 'quartier', label: 'Quartier Virunga' },
      geometry: { type: 'Point', coordinates: [29.2320, -1.6560] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Majengo', categorie: 'quartier', label: 'Quartier Majengo' },
      geometry: { type: 'Point', coordinates: [29.2350, -1.6450] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Kasika', categorie: 'quartier', label: 'Quartier Kasika' },
      geometry: { type: 'Point', coordinates: [29.2090, -1.6490] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Katoyi', categorie: 'quartier', label: 'Quartier Katoyi' },
      geometry: { type: 'Point', coordinates: [29.2195, -1.6435] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Ndosho', categorie: 'quartier', label: 'Quartier Ndosho' },
      geometry: { type: 'Point', coordinates: [29.1950, -1.6530] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Lac Vert', categorie: 'quartier', label: 'Quartier Lac Vert' },
      geometry: { type: 'Point', coordinates: [29.1840, -1.6575] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Mugunga', categorie: 'quartier', label: 'Quartier Mugunga' },
      geometry: { type: 'Point', coordinates: [29.1780, -1.6440] },
    },

    // --- GRANDES AVENUES & RUES CLÉS ---
    {
      type: 'Feature',
      properties: { nom: 'Bd Kanyamuhanga', categorie: 'avenue', label: 'Boulevard Kanyamuhanga' },
      geometry: { type: 'Point', coordinates: [29.2295, -1.6840] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Avenue de la Paix', categorie: 'avenue', label: 'Avenue de la Paix' },
      geometry: { type: 'Point', coordinates: [29.2310, -1.6875] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Avenue Mont Goma', categorie: 'avenue', label: 'Avenue Mont Goma' },
      geometry: { type: 'Point', coordinates: [29.2275, -1.6890] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Avenue Campus ULPGL', categorie: 'avenue', label: 'Avenue Campus ULPGL' },
      geometry: { type: 'Point', coordinates: [29.2215, -1.6780] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Avenue du Commerce', categorie: 'avenue', label: 'Avenue du Commerce' },
      geometry: { type: 'Point', coordinates: [29.2350, -1.6880] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Avenue Kasavubu', categorie: 'avenue', label: 'Avenue Kasavubu' },
      geometry: { type: 'Point', coordinates: [29.2300, -1.6730] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Avenue Kilijiwe', categorie: 'avenue', label: 'Avenue Kilijiwe' },
      geometry: { type: 'Point', coordinates: [29.2340, -1.6640] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Route Saké (RN2)', categorie: 'avenue', label: 'Route Saké (RN2)' },
      geometry: { type: 'Point', coordinates: [29.1890, -1.6580] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Avenue Mobutu', categorie: 'avenue', label: 'Avenue Mobutu' },
      geometry: { type: 'Point', coordinates: [29.2310, -1.6750] },
    },
    {
      type: 'Feature',
      properties: { nom: "Avenue de l'Aéroport", categorie: 'avenue', label: "Avenue de l'Aéroport" },
      geometry: { type: 'Point', coordinates: [29.2360, -1.6620] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Avenue de la Frontière', categorie: 'avenue', label: 'Avenue de la Frontière' },
      geometry: { type: 'Point', coordinates: [29.2410, -1.6915] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Avenue Lusambo', categorie: 'avenue', label: 'Avenue Lusambo' },
      geometry: { type: 'Point', coordinates: [29.2130, -1.6720] },
    },

    // --- REPÈRES MAJEURS & INFRASTRUCTURES ---
    {
      type: 'Feature',
      properties: { nom: 'Campus Salomon (ULPGL)', categorie: 'repere', label: '🎓 Campus Salomon ULPGL — Siège Flotte (061, Goma)' },
      geometry: { type: 'Point', coordinates: [29.18286, -1.65854] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Stade de l’Unité', categorie: 'repere', label: '🏟️ Stade de l’Unité' },
      geometry: { type: 'Point', coordinates: [29.2325, -1.6595] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Rond-Point Rutshuru', categorie: 'repere', label: '🔄 Rond-Point Rutshuru' },
      geometry: { type: 'Point', coordinates: [29.2290, -1.6780] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Hôpital Provincial Nord-Kivu', categorie: 'repere', label: '🏥 Hôpital Provincial' },
      geometry: { type: 'Point', coordinates: [29.2210, -1.6635] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Marché Central Virunga', categorie: 'repere', label: '🛒 Marché Central Virunga' },
      geometry: { type: 'Point', coordinates: [29.2310, -1.6570] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Port Public de Goma (Lac Kivu)', categorie: 'repere', label: '🚢 Port Public de Goma' },
      geometry: { type: 'Point', coordinates: [29.2340, -1.6965] },
    },
    {
      type: 'Feature',
      properties: { nom: 'Grande Barrière RDC / Rwanda', categorie: 'repere', label: '🛂 Grande Barrière' },
      geometry: { type: 'Point', coordinates: [29.2425, -1.6945] },
    },
  ],
};

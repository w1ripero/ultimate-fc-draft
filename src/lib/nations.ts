/** Nation name -> 3-letter code chip. Falls back to initials. */
const CODES: Record<string, string> = {
  france: 'FRA', england: 'ENG', spain: 'ESP', germany: 'GER', italy: 'ITA',
  portugal: 'POR', netherlands: 'NED', belgium: 'BEL', croatia: 'CRO',
  argentina: 'ARG', brazil: 'BRA', uruguay: 'URU', colombia: 'COL', chile: 'CHI',
  mexico: 'MEX', 'united states': 'USA', usa: 'USA', canada: 'CAN',
  norway: 'NOR', denmark: 'DEN', sweden: 'SWE', finland: 'FIN', iceland: 'ISL',
  poland: 'POL', austria: 'AUT', switzerland: 'SUI', 'czech republic': 'CZE',
  czechia: 'CZE', slovakia: 'SVK', hungary: 'HUN', romania: 'ROU', serbia: 'SRB',
  ukraine: 'UKR', russia: 'RUS', turkey: 'TUR', 'türkiye': 'TUR', greece: 'GRE',
  scotland: 'SCO', wales: 'WAL', ireland: 'IRL', 'republic of ireland': 'IRL',
  'northern ireland': 'NIR', morocco: 'MAR', algeria: 'ALG', tunisia: 'TUN',
  egypt: 'EGY', nigeria: 'NGA', ghana: 'GHA', senegal: 'SEN', cameroon: 'CMR',
  'ivory coast': 'CIV', "côte d'ivoire": 'CIV', mali: 'MLI', 'south africa': 'RSA',
  japan: 'JPN', 'korea republic': 'KOR', 'south korea': 'KOR', australia: 'AUS',
  iran: 'IRN', 'saudi arabia': 'KSA', qatar: 'QAT', iraq: 'IRQ', uzbekistan: 'UZB',
  'new zealand': 'NZL', peru: 'PER', ecuador: 'ECU', paraguay: 'PAR', venezuela: 'VEN',
  bolivia: 'BOL', jamaica: 'JAM', 'costa rica': 'CRC', panama: 'PAN', honduras: 'HON',
  georgia: 'GEO', armenia: 'ARM', azerbaijan: 'AZE', kazakhstan: 'KAZ',
  slovenia: 'SVN', bosnia: 'BIH', 'bosnia and herzegovina': 'BIH', albania: 'ALB',
  'north macedonia': 'MKD', montenegro: 'MNE', bulgaria: 'BUL', lithuania: 'LTU',
  latvia: 'LVA', estonia: 'EST', belarus: 'BLR', moldova: 'MDA', cyprus: 'CYP',
  luxembourg: 'LUX', malta: 'MLT', china: 'CHN', india: 'IND', thailand: 'THA',
  vietnam: 'VIE', indonesia: 'IDN', philippines: 'PHI', 'dr congo': 'COD',
  congo: 'CGO', angola: 'ANG', zambia: 'ZAM', zimbabwe: 'ZIM', kenya: 'KEN',
  guinea: 'GUI', gabon: 'GAB', 'burkina faso': 'BFA', mozambique: 'MOZ',
  'cape verde': 'CPV', 'cabo verde': 'CPV', gambia: 'GAM', togo: 'TOG', benin: 'BEN',
  'sierra leone': 'SLE', liberia: 'LBR', ethiopia: 'ETH', sudan: 'SDN', libya: 'LBY',
  'united arab emirates': 'UAE', oman: 'OMA', jordan: 'JOR', lebanon: 'LBN',
  syria: 'SYR', palestine: 'PLE', kuwait: 'KUW', bahrain: 'BHR', yemen: 'YEM',
  afghanistan: 'AFG', pakistan: 'PAK', bangladesh: 'BAN', nepal: 'NEP',
  'sri lanka': 'SRI', myanmar: 'MYA', cambodia: 'CAM', laos: 'LAO', malaysia: 'MAS',
  singapore: 'SGP', 'hong kong': 'HKG', 'chinese taipei': 'TPE', taiwan: 'TPE',
  'korea dpr': 'PRK', 'north korea': 'PRK', mongolia: 'MNG', kyrgyzstan: 'KGZ',
  tajikistan: 'TJK', turkmenistan: 'TKM', fiji: 'FIJ', 'papua new guinea': 'PNG',
  'solomon islands': 'SOL', tahiti: 'TAH', 'trinidad and tobago': 'TRI', cuba: 'CUB',
  haiti: 'HAI', 'dominican republic': 'DOM', guatemala: 'GUA', 'el salvador': 'SLV',
  nicaragua: 'NCA', curacao: 'CUW', 'curaçao': 'CUW', suriname: 'SUR', guyana: 'GUY',
  kosovo: 'KVX', faroe: 'FRO', 'faroe islands': 'FRO', andorra: 'AND', gibraltar: 'GIB',
  liechtenstein: 'LIE', 'san marino': 'SMR', 'guinea-bissau': 'GNB', madagascar: 'MAD',
  uganda: 'UGA', tanzania: 'TAN', rwanda: 'RWA', namibia: 'NAM', botswana: 'BOT',
  malawi: 'MWI', comoros: 'COM', mauritania: 'MTN', niger: 'NIG', chad: 'CHA',
  eritrea: 'ERI', somalia: 'SOM', djibouti: 'DJI', 'central african republic': 'CTA',
  'equatorial guinea': 'EQG', 'south sudan': 'SSD', lesotho: 'LES', eswatini: 'SWZ',
  'sao tome and principe': 'STP', seychelles: 'SEY', mauritius: 'MRI',
};

export function nationCode(nat: string): string {
  if (!nat) return '—';
  const hit = CODES[nat.trim().toLowerCase()];
  if (hit) return hit;
  const words = nat.replace(/[^A-Za-z ]/g, '').split(/\s+/).filter(Boolean);
  if (words.length >= 2) return ((words[0]?.[0] ?? '') + (words[1]?.[0] ?? '') + (words[1]?.[1] ?? '')).toUpperCase();
  return nat.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || '—';
}

export function clubInitials(club: string): string {
  if (!club) return '?';
  const words = club.replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return (words[0] as string).slice(0, 3).toUpperCase();
  return words.slice(0, 3).map((w) => w[0]).join('').toUpperCase();
}

export function playerInitials(name: string): string {
  const words = name.replace(/[^A-Za-zÀ-ÿ ]/g, '').split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return (words[0] as string).slice(0, 2).toUpperCase();
  return ((words[0]?.[0] ?? '') + (words[words.length - 1]?.[0] ?? '')).toUpperCase();
}

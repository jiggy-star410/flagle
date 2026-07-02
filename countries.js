// countries.js - country dataset for Flagle
// code = ISO 3166-1 alpha-2 (lowercase), used for flag images via flagcdn.com
// aliases = additional accepted answers (name itself is always accepted)

const COUNTRIES = [
  { code: 'af', name: 'Afghanistan', aliases: [] },
  { code: 'al', name: 'Albania', aliases: [] },
  { code: 'dz', name: 'Algeria', aliases: [] },
  { code: 'ad', name: 'Andorra', aliases: [] },
  { code: 'ao', name: 'Angola', aliases: [] },
  { code: 'ag', name: 'Antigua and Barbuda', aliases: ['antigua', 'antigua & barbuda'] },
  { code: 'ar', name: 'Argentina', aliases: [] },
  { code: 'am', name: 'Armenia', aliases: [] },
  { code: 'au', name: 'Australia', aliases: [] },
  { code: 'at', name: 'Austria', aliases: [] },
  { code: 'az', name: 'Azerbaijan', aliases: [] },
  { code: 'bs', name: 'Bahamas', aliases: ['the bahamas'] },
  { code: 'bh', name: 'Bahrain', aliases: [] },
  { code: 'bd', name: 'Bangladesh', aliases: [] },
  { code: 'bb', name: 'Barbados', aliases: [] },
  { code: 'by', name: 'Belarus', aliases: [] },
  { code: 'be', name: 'Belgium', aliases: [] },
  { code: 'bz', name: 'Belize', aliases: [] },
  { code: 'bj', name: 'Benin', aliases: [] },
  { code: 'bt', name: 'Bhutan', aliases: [] },
  { code: 'bo', name: 'Bolivia', aliases: [] },
  { code: 'ba', name: 'Bosnia and Herzegovina', aliases: ['bosnia', 'bosnia & herzegovina'] },
  { code: 'bw', name: 'Botswana', aliases: [] },
  { code: 'br', name: 'Brazil', aliases: ['brasil'] },
  { code: 'bn', name: 'Brunei', aliases: ['brunei darussalam'] },
  { code: 'bg', name: 'Bulgaria', aliases: [] },
  { code: 'bf', name: 'Burkina Faso', aliases: [] },
  { code: 'bi', name: 'Burundi', aliases: [] },
  { code: 'kh', name: 'Cambodia', aliases: [] },
  { code: 'cm', name: 'Cameroon', aliases: [] },
  { code: 'ca', name: 'Canada', aliases: [] },
  { code: 'cv', name: 'Cape Verde', aliases: ['cabo verde'] },
  { code: 'cf', name: 'Central African Republic', aliases: ['car'] },
  { code: 'td', name: 'Chad', aliases: [] },
  { code: 'cl', name: 'Chile', aliases: [] },
  { code: 'cn', name: 'China', aliases: ['peoples republic of china', 'prc'] },
  { code: 'co', name: 'Colombia', aliases: [] },
  { code: 'km', name: 'Comoros', aliases: [] },
  { code: 'cg', name: 'Republic of the Congo', aliases: ['congo', 'congo brazzaville'] },
  { code: 'cd', name: 'Democratic Republic of the Congo', aliases: ['drc', 'dr congo', 'congo kinshasa'] },
  { code: 'cr', name: 'Costa Rica', aliases: [] },
  { code: 'ci', name: 'Ivory Coast', aliases: ['cote divoire', "cote d'ivoire"] },
  { code: 'hr', name: 'Croatia', aliases: [] },
  { code: 'cu', name: 'Cuba', aliases: [] },
  { code: 'cy', name: 'Cyprus', aliases: [] },
  { code: 'cz', name: 'Czech Republic', aliases: ['czechia'] },
  { code: 'dk', name: 'Denmark', aliases: [] },
  { code: 'dj', name: 'Djibouti', aliases: [] },
  { code: 'dm', name: 'Dominica', aliases: [] },
  { code: 'do', name: 'Dominican Republic', aliases: [] },
  { code: 'ec', name: 'Ecuador', aliases: [] },
  { code: 'eg', name: 'Egypt', aliases: [] },
  { code: 'sv', name: 'El Salvador', aliases: [] },
  { code: 'gq', name: 'Equatorial Guinea', aliases: [] },
  { code: 'er', name: 'Eritrea', aliases: [] },
  { code: 'ee', name: 'Estonia', aliases: [] },
  { code: 'sz', name: 'Eswatini', aliases: ['swaziland'] },
  { code: 'et', name: 'Ethiopia', aliases: [] },
  { code: 'fj', name: 'Fiji', aliases: [] },
  { code: 'fi', name: 'Finland', aliases: [] },
  { code: 'fr', name: 'France', aliases: [] },
  { code: 'ga', name: 'Gabon', aliases: [] },
  { code: 'gm', name: 'Gambia', aliases: ['the gambia'] },
  { code: 'ge', name: 'Georgia', aliases: [] },
  { code: 'de', name: 'Germany', aliases: ['deutschland'] },
  { code: 'gh', name: 'Ghana', aliases: [] },
  { code: 'gr', name: 'Greece', aliases: [] },
  { code: 'gd', name: 'Grenada', aliases: [] },
  { code: 'gt', name: 'Guatemala', aliases: [] },
  { code: 'gn', name: 'Guinea', aliases: [] },
  { code: 'gw', name: 'Guinea-Bissau', aliases: ['guinea bissau'] },
  { code: 'gy', name: 'Guyana', aliases: [] },
  { code: 'ht', name: 'Haiti', aliases: [] },
  { code: 'hn', name: 'Honduras', aliases: [] },
  { code: 'hu', name: 'Hungary', aliases: [] },
  { code: 'is', name: 'Iceland', aliases: [] },
  { code: 'in', name: 'India', aliases: [] },
  { code: 'id', name: 'Indonesia', aliases: [] },
  { code: 'ir', name: 'Iran', aliases: [] },
  { code: 'iq', name: 'Iraq', aliases: [] },
  { code: 'ie', name: 'Ireland', aliases: [] },
  { code: 'il', name: 'Israel', aliases: [] },
  { code: 'it', name: 'Italy', aliases: [] },
  { code: 'jm', name: 'Jamaica', aliases: [] },
  { code: 'jp', name: 'Japan', aliases: [] },
  { code: 'jo', name: 'Jordan', aliases: [] },
  { code: 'kz', name: 'Kazakhstan', aliases: [] },
  { code: 'ke', name: 'Kenya', aliases: [] },
  { code: 'ki', name: 'Kiribati', aliases: [] },
  { code: 'kp', name: 'North Korea', aliases: ['dprk'] },
  { code: 'kr', name: 'South Korea', aliases: ['korea', 'republic of korea'] },
  { code: 'kw', name: 'Kuwait', aliases: [] },
  { code: 'kg', name: 'Kyrgyzstan', aliases: [] },
  { code: 'la', name: 'Laos', aliases: [] },
  { code: 'lv', name: 'Latvia', aliases: [] },
  { code: 'lb', name: 'Lebanon', aliases: [] },
  { code: 'ls', name: 'Lesotho', aliases: [] },
  { code: 'lr', name: 'Liberia', aliases: [] },
  { code: 'ly', name: 'Libya', aliases: [] },
  { code: 'li', name: 'Liechtenstein', aliases: [] },
  { code: 'lt', name: 'Lithuania', aliases: [] },
  { code: 'lu', name: 'Luxembourg', aliases: [] },
  { code: 'mg', name: 'Madagascar', aliases: [] },
  { code: 'mw', name: 'Malawi', aliases: [] },
  { code: 'my', name: 'Malaysia', aliases: [] },
  { code: 'mv', name: 'Maldives', aliases: [] },
  { code: 'ml', name: 'Mali', aliases: [] },
  { code: 'mt', name: 'Malta', aliases: [] },
  { code: 'mh', name: 'Marshall Islands', aliases: [] },
  { code: 'mr', name: 'Mauritania', aliases: [] },
  { code: 'mu', name: 'Mauritius', aliases: [] },
  { code: 'mx', name: 'Mexico', aliases: [] },
  { code: 'fm', name: 'Micronesia', aliases: ['federated states of micronesia'] },
  { code: 'md', name: 'Moldova', aliases: [] },
  { code: 'mc', name: 'Monaco', aliases: [] },
  { code: 'mn', name: 'Mongolia', aliases: [] },
  { code: 'me', name: 'Montenegro', aliases: [] },
  { code: 'ma', name: 'Morocco', aliases: [] },
  { code: 'mz', name: 'Mozambique', aliases: [] },
  { code: 'mm', name: 'Myanmar', aliases: ['burma'] },
  { code: 'na', name: 'Namibia', aliases: [] },
  { code: 'nr', name: 'Nauru', aliases: [] },
  { code: 'np', name: 'Nepal', aliases: [] },
  { code: 'nl', name: 'Netherlands', aliases: ['holland', 'the netherlands'] },
  { code: 'nz', name: 'New Zealand', aliases: [] },
  { code: 'ni', name: 'Nicaragua', aliases: [] },
  { code: 'ne', name: 'Niger', aliases: [] },
  { code: 'ng', name: 'Nigeria', aliases: [] },
  { code: 'mk', name: 'North Macedonia', aliases: ['macedonia'] },
  { code: 'no', name: 'Norway', aliases: [] },
  { code: 'om', name: 'Oman', aliases: [] },
  { code: 'pk', name: 'Pakistan', aliases: [] },
  { code: 'pw', name: 'Palau', aliases: [] },
  { code: 'ps', name: 'Palestine', aliases: [] },
  { code: 'pa', name: 'Panama', aliases: [] },
  { code: 'pg', name: 'Papua New Guinea', aliases: ['png'] },
  { code: 'py', name: 'Paraguay', aliases: [] },
  { code: 'pe', name: 'Peru', aliases: [] },
  { code: 'ph', name: 'Philippines', aliases: ['the philippines'] },
  { code: 'pl', name: 'Poland', aliases: [] },
  { code: 'pt', name: 'Portugal', aliases: [] },
  { code: 'qa', name: 'Qatar', aliases: [] },
  { code: 'ro', name: 'Romania', aliases: [] },
  { code: 'ru', name: 'Russia', aliases: ['russian federation'] },
  { code: 'rw', name: 'Rwanda', aliases: [] },
  { code: 'kn', name: 'Saint Kitts and Nevis', aliases: ['st kitts and nevis', 'saint kitts', 'st kitts'] },
  { code: 'lc', name: 'Saint Lucia', aliases: ['st lucia'] },
  { code: 'vc', name: 'Saint Vincent and the Grenadines', aliases: ['st vincent', 'saint vincent'] },
  { code: 'ws', name: 'Samoa', aliases: [] },
  { code: 'sm', name: 'San Marino', aliases: [] },
  { code: 'st', name: 'Sao Tome and Principe', aliases: ['sao tome'] },
  { code: 'sa', name: 'Saudi Arabia', aliases: ['ksa'] },
  { code: 'sn', name: 'Senegal', aliases: [] },
  { code: 'rs', name: 'Serbia', aliases: [] },
  { code: 'sc', name: 'Seychelles', aliases: [] },
  { code: 'sl', name: 'Sierra Leone', aliases: [] },
  { code: 'sg', name: 'Singapore', aliases: [] },
  { code: 'sk', name: 'Slovakia', aliases: [] },
  { code: 'si', name: 'Slovenia', aliases: [] },
  { code: 'sb', name: 'Solomon Islands', aliases: [] },
  { code: 'so', name: 'Somalia', aliases: [] },
  { code: 'za', name: 'South Africa', aliases: ['rsa'] },
  { code: 'ss', name: 'South Sudan', aliases: [] },
  { code: 'es', name: 'Spain', aliases: ['espana'] },
  { code: 'lk', name: 'Sri Lanka', aliases: [] },
  { code: 'sd', name: 'Sudan', aliases: [] },
  { code: 'sr', name: 'Suriname', aliases: [] },
  { code: 'se', name: 'Sweden', aliases: [] },
  { code: 'ch', name: 'Switzerland', aliases: [] },
  { code: 'sy', name: 'Syria', aliases: [] },
  { code: 'tw', name: 'Taiwan', aliases: [] },
  { code: 'tj', name: 'Tajikistan', aliases: [] },
  { code: 'tz', name: 'Tanzania', aliases: [] },
  { code: 'th', name: 'Thailand', aliases: [] },
  { code: 'tl', name: 'Timor-Leste', aliases: ['east timor', 'timor leste'] },
  { code: 'tg', name: 'Togo', aliases: [] },
  { code: 'to', name: 'Tonga', aliases: [] },
  { code: 'tt', name: 'Trinidad and Tobago', aliases: ['trinidad', 'trinidad & tobago'] },
  { code: 'tn', name: 'Tunisia', aliases: [] },
  { code: 'tr', name: 'Turkey', aliases: ['turkiye'] },
  { code: 'tm', name: 'Turkmenistan', aliases: [] },
  { code: 'tv', name: 'Tuvalu', aliases: [] },
  { code: 'ug', name: 'Uganda', aliases: [] },
  { code: 'ua', name: 'Ukraine', aliases: [] },
  { code: 'ae', name: 'United Arab Emirates', aliases: ['uae', 'emirates'] },
  { code: 'gb', name: 'United Kingdom', aliases: ['uk', 'great britain', 'britain', 'england'] },
  { code: 'us', name: 'United States', aliases: ['usa', 'united states of america', 'america', 'us'] },
  { code: 'uy', name: 'Uruguay', aliases: [] },
  { code: 'uz', name: 'Uzbekistan', aliases: [] },
  { code: 'vu', name: 'Vanuatu', aliases: [] },
  { code: 'va', name: 'Vatican City', aliases: ['vatican', 'holy see'] },
  { code: 've', name: 'Venezuela', aliases: [] },
  { code: 'vn', name: 'Vietnam', aliases: ['viet nam'] },
  { code: 'ye', name: 'Yemen', aliases: [] },
  { code: 'zm', name: 'Zambia', aliases: [] },
  { code: 'zw', name: 'Zimbabwe', aliases: [] },
];

// Normalize: lowercase, strip diacritics, remove punctuation, collapse spaces
function normalize(s) {
  return String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Build lookup: normalized answer -> country code
const ANSWERS = new Map();
for (const c of COUNTRIES) {
  ANSWERS.set(normalize(c.name), c.code);
  for (const a of c.aliases) ANSWERS.set(normalize(a), c.code);
}

function isCorrect(guess, code) {
  const n = normalize(guess);
  if (!n) return false;
  return ANSWERS.get(n) === code;
}

// Difficulty tiers: 1 = easy (famous flags), 3 = hard (obscure), 2 = everything else
const EASY = new Set(['us','gb','ca','au','fr','de','it','es','jp','cn','in','br','mx','ru','kr','nl','se','no','dk','fi','ch','at','be','pt','gr','ie','pl','tr','eg','za','ar','cl','co','nz','th','vn','id','sa','il','ua','my','sg','ph','pk','ng','ke','cu','jm']);
const HARD = new Set(['ad','ag','bj','bt','bn','bf','bi','cv','cf','td','km','cg','dj','dm','gq','er','sz','ga','gm','gn','gw','gy','ki','kg','ls','li','mh','mr','mu','fm','md','mc','me','mz','na','nr','ne','pw','pg','kn','lc','vc','ws','sm','st','sc','sl','sb','sr','tj','tl','tg','to','tv','vu','tm','mk','mw','ss','tz','zm']);

function tierOf(c) {
  if (EASY.has(c.code)) return 1;
  if (HARD.has(c.code)) return 3;
  return 2;
}

// Pick one flag per requested tier, no repeats across the match
function randomByTiers(tiers) {
  const usedCodes = new Set();
  const picked = [];
  for (const tier of tiers) {
    let pool = COUNTRIES.filter((c) => tierOf(c) === tier && !usedCodes.has(c.code));
    if (!pool.length) pool = COUNTRIES.filter((c) => !usedCodes.has(c.code));
    const c = pool[Math.floor(Math.random() * pool.length)];
    usedCodes.add(c.code);
    picked.push(c);
  }
  return picked;
}

function randomCountries(count, excludeCodes = new Set()) {
  const pool = COUNTRIES.filter((c) => !excludeCodes.has(c.code));
  const picked = [];
  const used = new Set();
  while (picked.length < count && used.size < pool.length) {
    const i = Math.floor(Math.random() * pool.length);
    if (used.has(i)) continue;
    used.add(i);
    picked.push(pool[i]);
  }
  return picked;
}

module.exports = { COUNTRIES, normalize, isCorrect, randomCountries, randomByTiers, tierOf };

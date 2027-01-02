// Relève les prix publics Azure et écrit src/contenus/prix/france-centre.json. Lancer : npm run prix
import { writeFileSync } from 'node:fs';

const API = 'https://prices.azure.com/api/retail/prices', REGION = 'francecentral', SORTIE = 'src/contenus/prix/france-centre.json', HEURES_AN = 8760;

async function lire(filtre, essais = 4) {
  const lignes = [];
  let url = `${API}?${new URLSearchParams({ 'api-version': '2023-01-01-preview', currencyCode: "'EUR'", $filter: filtre })}`;
  while (url) {
    let r;
    for (let i = 0; ; i++) {
      r = await fetch(url);
      if (r.ok) break;
      if (i >= essais) throw new Error(`${r.status} pour ${filtre}`);
      await new Promise((f) => setTimeout(f, 2000 * 2 ** i));
    }
    const page = await r.json();
    lignes.push(...page.Items);
    url = page.NextPageLink;
  }
  return lignes;
}
/** Un seul prix attendu : mieux vaut s'arrêter que publier un prix deviné. */
function unique(lignes, quoi, test) {
  const l = lignes.filter((x) => x.type === 'Consumption' && test(x)), prix = [...new Set(l.map((x) => x.retailPrice))];
  if (prix.length !== 1) throw new Error(`${quoi} : ${prix.length} prix trouvés. ${l.map((x) => `${x.productName} | ${x.skuName} | ${x.meterName} | ${x.unitOfMeasure} | ${x.tierMinimumUnits} | ${x.retailPrice}`).join('\n')}`);
  return prix[0];
}
const ici = (suite) => lire(`armRegionName eq '${REGION}' and ${suite}`);

// Mémoire en Go par processeur de chaque série. L'API ne la donne pas.
const SERIES = [
  ['B', 'Virtual Machines Bsv2 Series', /^Standard_B(\d+)(l?)s_v2$/, (l) => (l ? 2 : 4)], ['Dl', 'Virtual Machines Dlsv5 Series', /^Standard_D(\d+)(l)s_v5$/, () => 2],
  ['D', 'Virtual Machines Dsv5 Series', /^Standard_D(\d+)()s_v5$/, () => 4], ['E', 'Virtual Machines Esv5 Series', /^Standard_E(\d+)()s_v5$/, () => 8],
];
const COEURS_MAX = 64;
async function tailles([serie, produit, forme, memoireParCoeur]) {
  const [linux, windows] = await Promise.all([ici(`productName eq '${produit}'`), ici(`productName eq '${produit} Windows'`)]);
  const ordinaire = (x) => !/Spot|Low Priority/.test(x.skuName + x.meterName);
  return [...new Set(linux.map((x) => x.armSkuName))].filter((sku) => forme.test(sku)).map((sku) => {
    const [, coeurs, leger] = forme.exec(sku), siens = linux.filter((x) => x.armSkuName === sku && ordinaire(x)), vcpu = Number(coeurs);
    const normal = (x) => x.armSkuName === sku && ordinaire(x), base = siens.find((x) => x.type === 'Consumption');
    const reservation = (terme, ans) => { const r = siens.find((x) => x.type === 'Reservation' && x.reservationTerm === terme); return r && r.retailPrice / (HEURES_AN * ans); };
    const plan = (terme) => base.savingsPlan?.find((p) => p.term === terme)?.retailPrice;
    const arrondi = (n) => (n === undefined ? undefined : Number(n.toFixed(6)));
    return {
      nom: sku.replace('Standard_', '').replace('_', ' '), serie, vcpu, memoire: vcpu * memoireParCoeur(leger),
      linux: unique(linux, `${sku} Linux`, normal), windows: unique(windows, `${sku} Windows`, normal),
      reservation1: arrondi(reservation('1 Year', 1)), reservation3: arrondi(reservation('3 Years', 3)), plan1: plan('1 Year'), plan3: plan('3 Years'),
    };
  }).filter((t) => t.vcpu <= COEURS_MAX).sort((a, b) => a.vcpu - b.vcpu || a.memoire - b.memoire);
}

const GO = { 4: 32, 6: 64, 10: 128, 15: 256, 20: 512, 30: 1024, 40: 2048, 50: 4096, 60: 8192, 70: 16384, 80: 32767 };
const disques = async (produit, lettre) => { const l = await ici(`productName eq '${produit}'`); return Object.entries(GO).map(([n, go]) => ({ nom: `${lettre}${n}`, go, mois: unique(l, `${lettre}${n}`, (x) => x.meterName === `${lettre}${n} LRS Disk`) })); };
const tranches = (l, test) => l.filter((x) => x.type === 'Consumption' && test(x)).map((x) => ({ depuis: x.tierMinimumUnits, go: x.retailPrice })).sort((a, b) => a.depuis - b.depuis);

const [series, premium, standard, hdd, secours, ip, vpn, feu, bastion, equilibreur, trafic, defender, journaux, sql] = await Promise.all([
  Promise.all(SERIES.map(tailles)), disques('Premium SSD Managed Disks', 'P'), disques('Standard SSD Managed Disks', 'E'), ici("productName eq 'Standard HDD Managed Disks' and skuName eq 'Snapshots LRS'"),
  ici("serviceName eq 'Backup'"), ici("productName eq 'IP Addresses'"), ici("serviceName eq 'VPN Gateway'"), ici("serviceName eq 'Azure Firewall'"), ici("serviceName eq 'Azure Bastion'"),
  lire("serviceName eq 'Load Balancer' and armRegionName eq 'Global'"), ici("serviceName eq 'Bandwidth'"), ici("productName eq 'Microsoft Defender for Servers'"), ici("serviceName eq 'Log Analytics'"),
  lire("productName eq 'SQL Server Standard' and skuName eq '8 vCPU VM'"),
]);
const compteur = (l, nom) => unique(l, nom, (x) => x.meterName === nom);
const releve = {
  releveLe: new Date().toISOString().slice(0, 10), region: 'France Centre', source: API,
  tailles: series.flat(), disques: { premium, standard }, sqlCoeurHeure: Number((compteur(sql, '8 vCPU VM License') / 8).toFixed(6)),
  sauvegarde: { instanceMois: compteur(secours, 'Azure VM Protected Instance'), lrsGo: compteur(secours, 'Standard LRS Data Stored'), grsGo: compteur(secours, 'Standard GRS Data Stored') },
  reseau: {
    ipHeure: compteur(ip, 'Standard IPv4 Static Public IP'), vpnHeure: compteur(vpn, 'VpnGw1AZ'), pareFeuHeure: compteur(feu, 'Basic Deployment'), bastionHeure: compteur(bastion, 'Basic Gateway'),
    equilibreurHeure: compteur(equilibreur, 'Standard Included LB Rules and Outbound Rules'), sortie: tranches(trafic, (x) => x.productName === 'Rtn Preference: MGN' && x.meterName === 'Standard Data Transfer Out'),
  },
  securite: { p1Heure: compteur(defender, 'Standard P1 Node'), p2Heure: compteur(defender, 'Standard P2 Node'), journaux: tranches(journaux, (x) => x.meterName === 'Analytics Logs Data Ingestion') },
  snapshotGo: compteur(hdd, 'LRS Snapshots'),
};
if (releve.tailles.length < 30 || releve.reseau.sortie.length < 2 || releve.securite.journaux.length < 2) throw new Error('Relevé incomplet : fichier non écrit.');
writeFileSync(SORTIE, `${JSON.stringify(releve, null, 1)}\n`);
console.log(`${releve.tailles.length} tailles de machines, prix du ${releve.releveLe} : ${SORTIE}`);

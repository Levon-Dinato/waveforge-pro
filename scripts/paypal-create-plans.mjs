// scripts/paypal-create-plans.mjs
// Crée un Product + 2 plans (mensuel 9.99 € + annuel 99 €) via l'API PayPal Subscriptions.
//
// Utilisation (PowerShell, depuis la racine du projet) :
//   $env:PAYPAL_CLIENT_ID="TON_CLIENT_ID"; $env:PAYPAL_CLIENT_SECRET="TON_SECRET"; node scripts/paypal-create-plans.mjs
//
// Le Secret reste en local : ne le colle jamais dans le chat ni dans un commit.

import { spawnSync } from 'child_process';

const CLIENT_ID = process.env.PAYPAL_CLIENT_ID;
const CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET;
const API = 'https://api-m.paypal.com'; // Live

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error('❌ Définis PAYPAL_CLIENT_ID et PAYPAL_CLIENT_SECRET en variables d\'environnement.');
  process.exit(1);
}

function curl(args) {
  const r = spawnSync('curl.exe', args, { encoding: 'utf8' });
  if (r.error) throw r.error;
  return r.stdout || '';
}

function parse(out) {
  try { return JSON.parse(out); } catch { return { raw: out }; }
}

function api(method, path, token, body) {
  const args = ['-s', '-X', method, `${API}${path}`];
  if (token) args.push('-H', `Authorization: Bearer ${token}`);
  if (body) args.push('-H', 'Content-Type: application/json', '-d', JSON.stringify(body));
  return parse(curl(args));
}

// 1) Access token
console.log('1/4 Obtention du token d\'accès...');
const tokOut = curl(['-s', '-X', 'POST', `${API}/v1/oauth2/token`, '-u', `${CLIENT_ID}:${CLIENT_SECRET}`, '-d', 'grant_type=client_credentials']);
const token = parse(tokOut).access_token;
if (!token) { console.error('❌ Token non obtenu. Réponse PayPal :', tokOut); process.exit(1); }
console.log('   ✓ token OK');

// 2) Product
console.log('2/4 Création du Product...');
const product = api('POST', '/v1/catalogs/products', token, {
  name: 'ELEKTRAQ Premium',
  description: 'Abonnement ELEKTRAQ Premium',
  type: 'SERVICE',
  category: 'SOFTWARE',
});
const productId = product.id;
if (!productId) { console.error('❌ Product non créé :', product); process.exit(1); }
console.log('   ✓ product_id =', productId);

// 3) Plan mensuel
console.log('3/4 Création du plan MENSUEL (9.99 €)...');
const monthly = api('POST', '/v1/billing/plans', token, {
  product_id: productId,
  name: 'ELEKTRAQ Premium Mensuel',
  description: 'Abonnement mensuel ELEKTRAQ Premium',
  status: 'ACTIVE',
  billing_cycles: [{
    frequency: { interval_unit: 'MONTH', interval_count: 1 },
    tenure_type: 'REGULAR',
    sequence: 1,
    total_cycles: 0,
    pricing_scheme: { fixed_price: { value: '9.99', currency_code: 'EUR' } },
  }],
  payment_preferences: {
    auto_bill_outstanding: true,
    setup_fee: { value: '0', currency_code: 'EUR' },
    setup_fee_failure_action: 'CONTINUE',
    payment_failure_threshold: 3,
  },
});
const monthlyId = monthly.id;
if (!monthlyId) { console.error('❌ Plan mensuel non créé :', monthly); process.exit(1); }
console.log('   ✓ plan mensuel =', monthlyId);

// 4) Plan annuel
console.log('4/4 Création du plan ANNUEL (99.00 €)...');
const annual = api('POST', '/v1/billing/plans', token, {
  product_id: productId,
  name: 'ELEKTRAQ Premium Annuel',
  description: 'Abonnement annuel ELEKTRAQ Premium',
  status: 'ACTIVE',
  billing_cycles: [{
    frequency: { interval_unit: 'YEAR', interval_count: 1 },
    tenure_type: 'REGULAR',
    sequence: 1,
    total_cycles: 0,
    pricing_scheme: { fixed_price: { value: '99.00', currency_code: 'EUR' } },
  }],
  payment_preferences: {
    auto_bill_outstanding: true,
    setup_fee: { value: '0', currency_code: 'EUR' },
    setup_fee_failure_action: 'CONTINUE',
    payment_failure_threshold: 3,
  },
});
const annualId = annual.id;
if (!annualId) { console.error('❌ Plan annuel non créé :', annual); process.exit(1); }
console.log('   ✓ plan annuel =', annualId);

console.log('\n✅ Terminé. Copie ces deux ID :');
console.log('PLAN MENSUEL :', monthlyId);
console.log('PLAN ANNUEL  :', annualId);

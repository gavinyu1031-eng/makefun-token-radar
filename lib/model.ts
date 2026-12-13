// Token launch radar — the model (radar-3, "peer multiple, shrunk"; farm playbooks
// deepened in the final entry: every category on the board now has its own core and
// second action, with amounts, cadences and the failure mode to avoid, instead of
// falling back to generic deposit text. The value model itself is unchanged).
//
// One sealed DefiLlama snapshot in, one ranked board out. The board ranks protocols that
// record no token yet by what a token would be worth if the protocol's record stayed as it
// is. Nothing here predicts whether or when a token is issued, and no protocol's name is
// ever special-cased: one function scores every row from the snapshot's own figures.
//
// The base multiple is not a constant. For each category the model reads the snapshot's
// own live-token protocols — the ones whose token already trades — and takes the median
// of their market-cap / TVL ratios: the multiple the market itself pays for a dollar of
// TVL in that kind of protocol. A category with at least the peer floor of priced peers
// is taken at its own median. Below the floor the category's own median is not thrown
// away (radar-2 threw it away and priced the whole category off the global median):
// it is shrunk toward the global median, the global entering the blend as a fixed
// number of pseudo-peers, so one real peer moves the multiple a fifth of the way from
// the global figure toward its own. A category with no priced peers at all takes the
// global median whole. Every blend is stated on the dashboard next to the multiple it
// produced. On top of the base, three factors, each from the protocol's own record:
//
//   growth    its TVL's 7-day change, clamped, moves the value by up to ±60% of it
//   maturity  a protocol that has run longer with no token is worth more of its base:
//             the factor climbs from 0.65 toward 1.00 over three years of record
//   breadth   each chain it runs on, up to five extra, adds 3%: surface a farmer can use
//
//   implied = TVL x category multiple x growth x maturity x breadth   (whole dollars)
//
// The board is the watchlist (the floor, every slug) plus every other rankable pre-token
// protocol in the snapshot — the early rows. Rankable excludes the products of a token
// that already trades (bridges, canonical bridges, liquid staking and restaking, wrapped
// or staked names, exchange-fronted names, CEX) and versioned pools of another protocol:
// a wrapped bitcoin is not a launch that has not happened yet. Protocols whose token
// already trades are never ranked; the dashboard shows them apart, at the market's own
// market cap.

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The model's constants, as the dashboard states them. */
export interface ModelConstants {
  growth_weight: number;
  growth_floor_pct: number;
  growth_cap_pct: number;
  growth_min_mult: number;
  maturity_base: number;
  maturity_span: number;
  maturity_days: number;
  unknown_age_maturity: number;
  breadth_per_chain: number;
  breadth_cap: number;
  multiple_min: number;
  multiple_max: number;
  peer_min_sample: number;
  peer_prior_weight: number;
}

export const MODEL: ModelConstants = {
  growth_weight: 0.6,
  growth_floor_pct: -50,
  growth_cap_pct: 100,
  growth_min_mult: 0.55,
  maturity_base: 0.65,
  maturity_span: 0.35,
  maturity_days: 1095,
  unknown_age_maturity: 0.8,
  breadth_per_chain: 0.03,
  breadth_cap: 1.15,
  multiple_min: 0.04,
  multiple_max: 1.25,
  peer_min_sample: 4,
  peer_prior_weight: 4,
};

/** The model's version label: the dashboard names it and the board's rows carry it. */
export const MODEL_VERSION = 'radar-3';

/** How many live-token protocols the dashboard's Live view carries, by market cap. */
export const LIVE_ROWS = 32;

/**
 * One category's base multiple: the value used, where it came from, and the two medians
 * behind it — the category's own (null when it has no priced peers) and the global one —
 * so a shrunk multiple can be checked against both of its ingredients.
 */
export interface CategoryMultiple {
  category: string;
  multiple: number;
  peers: number;
  source: 'category' | 'shrunk' | 'global';
  category_median: number | null;
  global_median: number;
}

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** One row of board.json: the ranked board's row, with its whole derivation. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  on_watchlist: boolean;
  age_days: number | null;
  implied_value_usd: number;
  model: {
    category_multiple: number;
    multiple_peers: number;
    multiple_source: 'category' | 'shrunk' | 'global';
    growth_pct: number;
    growth_multiplier: number;
    maturity_multiplier: number;
    breadth_multiplier: number;
    age_days: number | null;
  };
  farm_steps: string[];
}

/** The dashboard's view of one board row: the figures, the factors and the plan. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  listed_at: string | null;
  age_days: number | null;
  on_watchlist: boolean;
  implied_value_usd: number;
  category_multiple: number;
  multiple_peers: number;
  multiple_source: 'category' | 'shrunk' | 'global';
  growth_multiplier: number;
  maturity_multiplier: number;
  breadth_multiplier: number;
  farm_steps: string[];
}

/** A live-token protocol: it already trades, so it is shown at the market's own value. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
  symbol: string | null;
}

/** Everything the dashboard renders, from the snapshot. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  multiples: CategoryMultiple[];
  rows: RadarRow[];
  live: LiveRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;
const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;
const bySlugAsc = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** The median of a non-empty list, taken the plain way so two runs agree to the digit. */
function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** The key a protocol's category prices under: its name, or a label for none recorded. */
function categoryKey(p: SnapshotProtocol): string {
  return p.category ?? 'Uncategorised';
}

/**
 * The base multiples: for every category, the median market-cap / TVL of the snapshot's
 * live-token protocols in it (those with both figures recorded), clamped to the model's
 * bounds. At or over the peer floor the category's own median is the multiple. Under
 * the floor the category's own median is shrunk toward the global median — the global
 * figure enters as `peer_prior_weight` pseudo-peers beside the category's real ones,
 * so a thin sample still speaks, at the volume its size earns. No priced peers at all:
 * the global median, whole.
 */
export function categoryMultiples(snapshot: Snapshot, model: ModelConstants = MODEL): Map<string, CategoryMultiple> {
  const ratios = new Map<string, number[]>();
  const all: number[] = [];
  for (const p of snapshot.protocols) {
    if (isPreToken(p)) continue;
    if (p.mcap_usd === null || p.mcap_usd <= 0 || p.tvl_usd <= 0) continue;
    const ratio = p.mcap_usd / p.tvl_usd;
    const key = categoryKey(p);
    const list = ratios.get(key);
    if (list === undefined) ratios.set(key, [ratio]);
    else list.push(ratio);
    all.push(ratio);
  }
  const globalMedian = all.length > 0 ? median(all) : model.multiple_min;
  const clamp = (n: number): number => Math.min(model.multiple_max, Math.max(model.multiple_min, n));
  const out = new Map<string, CategoryMultiple>();
  for (const p of snapshot.protocols) {
    const key = categoryKey(p);
    if (out.has(key)) continue;
    const list = ratios.get(key) ?? [];
    const ownMedian = list.length > 0 ? median(list) : null;
    if (ownMedian !== null && list.length >= model.peer_min_sample) {
      out.set(key, { category: key, multiple: clamp(ownMedian), peers: list.length, source: 'category', category_median: ownMedian, global_median: globalMedian });
    } else if (ownMedian !== null) {
      const shrunk = (list.length * ownMedian + model.peer_prior_weight * globalMedian) / (list.length + model.peer_prior_weight);
      out.set(key, { category: key, multiple: clamp(shrunk), peers: list.length, source: 'shrunk', category_median: ownMedian, global_median: globalMedian });
    } else {
      out.set(key, { category: key, multiple: clamp(globalMedian), peers: 0, source: 'global', category_median: null, global_median: globalMedian });
    }
  }
  return out;
}

/** The factors and the implied value one protocol gets under `model`. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  multiples: Map<string, CategoryMultiple>,
  model: ModelConstants = MODEL,
): { implied: number; multiple: CategoryMultiple; growthPct: number; growthMult: number; maturityMult: number; breadthMult: number; age: number | null } {
  const age = ageDays(asOf, protocol.listed_at);
  const multiple = multiples.get(categoryKey(protocol))!;
  const growthPct = Math.min(model.growth_cap_pct, Math.max(model.growth_floor_pct, finite(protocol.change_7d, 0)));
  const growthMult = Math.max(model.growth_min_mult, 1 + (growthPct / 100) * model.growth_weight);
  const maturityMult =
    age === null
      ? model.unknown_age_maturity
      : model.maturity_base + (Math.min(Math.max(age, 0), model.maturity_days) / model.maturity_days) * model.maturity_span;
  const breadthMult = Math.min(model.breadth_cap, 1 + model.breadth_per_chain * Math.max(0, protocol.chains.length - 1));
  const implied = Math.max(1, Math.round(protocol.tvl_usd * multiple.multiple * growthMult * maturityMult * breadthMult));
  return { implied, multiple, growthPct, growthMult, maturityMult, breadthMult, age };
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;

/** Categories that are a product of a token that already trades, never a launch of their own. */
const PRODUCT_CATEGORIES = new Set(['Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC', 'CEX']);

/** Names that begin with an exchange: the exchange's own product, not a launch candidate. */
const EXCHANGE_PREFIXES = ['Binance', 'Coinbase', 'Bybit', 'Kraken', 'Bitget', 'OKX', 'Bitfinex', 'Gemini'];

/** Whether a protocol is a wrapped, staked or exchange product of a token that already trades. */
export function isProductOfLiveToken(p: SnapshotProtocol): boolean {
  if (p.category !== null && PRODUCT_CATEGORIES.has(p.category)) return true;
  if (/\b(wrapped|staked|staking)\b/i.test(p.name)) return true;
  return EXCHANGE_PREFIXES.some((x) => p.name.startsWith(x));
}

/** Whether a protocol is one the board may rank: pre-token, and a launch of its own to come. */
export function isRankable(p: SnapshotProtocol): boolean {
  return isPreToken(p) && !isProductOfLiveToken(p) && !VERSIONED.test(p.name);
}

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(snapshot: Snapshot, model: ModelConstants = MODEL): BoardRow[] {
  const multiples = categoryMultiples(snapshot, model);
  const index = new Map(snapshot.protocols.map((p) => [p.slug, p]));
  const watchlist = new Set(snapshot.watchlist);
  const chosen = new Map<string, SnapshotProtocol>();
  // The watchlist is the floor: every slug on it is ranked, whatever the model's own rule says.
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  // The early radar: every other rankable pre-token protocol in the snapshot, at any TVL.
  for (const p of snapshot.protocols) {
    if (!chosen.has(p.slug) && isRankable(p)) chosen.set(p.slug, p);
  }
  const scored = [...chosen.values()].map((p) => ({ p, ...impliedValue(p, snapshot.as_of, multiples, model) }));
  scored.sort((a, b) => b.implied - a.implied || b.p.tvl_usd - a.p.tvl_usd || bySlugAsc(a.p.slug, b.p.slug));
  return scored.map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token' as const,
    on_watchlist: watchlist.has(s.p.slug),
    age_days: s.age,
    implied_value_usd: s.implied,
    model: {
      category_multiple: round4(s.multiple.multiple),
      multiple_peers: s.multiple.peers,
      multiple_source: s.multiple.source,
      growth_pct: s.growthPct,
      growth_multiplier: round4(s.growthMult),
      maturity_multiplier: round4(s.maturityMult),
      breadth_multiplier: round4(s.breadthMult),
      age_days: s.age,
    },
    farm_steps: farmSteps(s.p, s.age).map(stepText),
  }));
}

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** What one transaction costs on a chain, in the tiers a farmer actually pays. */
function gasFor(chain: string): string {
  if (chain === 'Ethereum') return 'about $12 of ETH gas';
  if (chain === 'Solana') return 'under $0.50 of SOL fees';
  if (['Base', 'Arbitrum', 'OP Mainnet', 'Optimism', 'Polygon', 'Scroll', 'Linea', 'zkSync Era', 'Blast', 'Mantle', 'Mode'].includes(chain)) return 'about $1 of gas';
  if (['BNB Chain', 'Avalanche', 'Gnosis', 'Fantom', 'Cronos'].includes(chain)) return 'about $0.80 of gas';
  return 'about $2 of gas';
}

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 500;
  if (p.tvl_usd >= 1_000_000_000) return 300;
  if (p.tvl_usd >= 250_000_000) return 200;
  if (p.tvl_usd >= 50_000_000) return 100;
  return 50;
}

/** How long to hold, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 45;
  if (age < 180) return 60;
  if (age < 365) return 45;
  if (age < 730) return 35;
  return 30;
}

/** The category's core action, in the words a farmer can follow. */
function coreAction(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const n = p.name;
  if (c.includes('risk curator') || c.includes('allocator') || c.includes('curator')) return `Deposit $${capital} of USDC into a ${n} curated vault on ${chain}; curators route it, and vault shares are the position a points program counts.`;
  if (c.includes('cdp')) return `Deposit $${capital} of collateral in ${n} on ${chain} and mint its stablecoin against it at a conservative ratio, keeping the debt position open.`;
  if (c.includes('lend')) return `Supply $${capital} of USDC to ${n} on ${chain}, then borrow about 40% against it and re-supply the borrow once, so both sides of the market count; keep the health factor above 1.8 so a bad week cannot liquidate the farm.`;
  if (c.includes('dex')) return `Provide $${capital} split between USDC and the chain's main asset in ${n}'s busiest pool on ${chain}, in a range about 20% either side of spot that you check every Friday; a position that sits in range for weeks earns the fees a snapshot can see.`;
  if (c.includes('derivative') || c.includes('perpetual')) return `Deposit $${capital} of USDC as margin on ${n} and open one small hedged pair (long one market, short a correlated one) at 2x or less, so volume and open interest both count and one bad hour cannot close the account.`;
  if (c.includes('option')) return `Deposit $${capital} into one of ${n}'s option vaults on ${chain} and let it roll through a full weekly expiry cycle.`;
  if (c.includes('basis')) return `Deposit $${capital} of USDC into ${n}'s basis vault on ${chain}; the vault holds the hedged position, your shares are the farm.`;
  if (c.includes('leveraged')) return `Open a $${capital} leveraged farming position in ${n} on ${chain} at the lowest leverage tier, so the position survives a bad week.`;
  if (c.includes('yield')) return `Deposit $${capital} of USDC into ${n}'s main vault on ${chain} and keep the vault shares in the same wallet.`;
  if (c.includes('rwa')) return `Complete ${n}'s onboarding or KYC if it asks, then mint $${capital} of its real-world-asset token on ${chain} and hold it.`;
  if (c.includes('launchpad')) return `Register the wallet with ${n} and take part in one sale or allocation round with up to $${capital}, following its own eligibility rules.`;
  if (c.includes('prediction')) return `Fund $${capital} and hold one position in a liquid market on ${n} until it settles, rather than trading in and out.`;
  if (c.includes('gaming') || c.includes('nft')) return `Mint or buy one of ${n}'s in-app assets for up to $${capital} on ${chain} and use it in the app weekly, so the wallet reads as a player, not a flipper.`;
  if (c.includes('payment')) return `Route $${capital} of real payments or transfers through ${n} over the month, in amounts you would send anyway.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${n} on ${chain} and keep the policy to expiry.`;
  if (c.includes('stable')) return `Mint or deposit $${capital} of the stable asset through ${n} on ${chain} and hold it in the farming wallet.`;
  if (c.includes('staking pool') || c.includes('restaking')) return `Stake $${capital} of the base asset through ${n} on ${chain} and keep the staking receipt in the wallet; the receipt ageing in place is the position a snapshot counts.`;
  if (c.includes('liquidity manager')) return `Deposit $${capital} split between USDC and the chain's main asset into ${n}'s managed vault on ${chain}; the manager keeps it in range, your shares are the farm.`;
  if (c.includes('bridge')) return `Bridge $${capital} to a second chain through ${n} and leave the funds working there (supplied or staked), rather than bridging straight back; both crossings and the stay count.`;
  if (c.includes('chain')) return `Bridge $${capital} onto ${n} and stake half of it in the chain's own staking program; a wallet that secures the chain and pays its fees is a native user, not a visitor.`;
  if (c.includes('index')) return `Buy $${capital} of ${n}'s index basket on ${chain} through its own mint and hold the basket token; do not redeem inside the first rebalance cycle.`;
  if (c.includes('card')) return `Order ${n}'s card if your region is served, load $${capital} and route ordinary spending through it for the month; card volume is the usage it records.`;
  if (c.includes('otc')) return `Request one quote for a $${capital} trade through ${n} on ${chain} and settle it through its own escrow or RFQ flow; a settled trade with a counterparty is the record an OTC desk can verify, an open quote is not.`;
  if (c.includes('cedefi')) return `Deposit $${capital} of USDC into ${n} on ${chain} and keep the balance earning through one full interest cycle; withdraw nothing in the first two weeks, so the account reads as a depositor, not a passer-through.`;
  if (c.includes('farm')) return `Stake $${capital} of LP tokens in ${n}'s main farm pool on ${chain} and compound the rewards back into the same pool weekly instead of harvesting to a second wallet.`;
  if (c.includes('governance')) return `Acquire $${capital} of the asset ${n} governs on ${chain}, delegate its voting power to an active delegate, and vote in the next two proposals yourself.`;
  if (c.includes('btc')) return `Mint $${capital} of ${n}'s bitcoin-backed token on ${chain} through its own bridge or mint page and hold it in the farming wallet; never buy it on a secondary market, because the mint is the usage its bridge records.`;
  if (c.includes('collateral')) return `Post $${capital} of collateral in ${n} on ${chain} at under half its maximum loan-to-value and draw a small loan against it, keeping both sides of the position open.`;
  return `Deposit $${capital} of USDC into ${n}'s core product on ${chain} and keep the position open; one real position counts for more than ten empty transactions.`;
}

/** The category's second qualifying action: the step that separates a farmer from a drive-by. */
function secondAction(p: SnapshotProtocol, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const n = p.name;
  if (c.includes('collateral')) return `Top the collateral up by $25 after two weeks from the same wallet and log the loan-to-value every Friday; a position that is tended, not just opened, is the record a collateral market can score.`;
  if (c.includes('lend') || c.includes('cdp')) return `Vote in one ${n} governance poll or delegate to an active delegate, and post one genuine comment in its forum.`;
  if (c.includes('dex')) return `Make two swaps a week through ${n}'s own interface on ${chain}, $20 to $50 each in size you would trade anyway, so the wallet shows flow as well as liquidity; never swap back and forth inside one block, which reads as wash volume.`;
  if (c.includes('derivative') || c.includes('perpetual')) return `Trade one small contract a week on ${n} and keep total fees under $10 a month; consistency over weeks is what snapshots reward, and a blown account ends the history.`;
  if (c.includes('risk curator') || c.includes('allocator') || c.includes('curator') || c.includes('yield')) return `Split a second, smaller deposit across a second ${n} vault on ${chain} so the wallet holds more than one strategy.`;
  if (c.includes('rwa')) return `Hold the asset through one full distribution or reporting cycle and save ${n}'s monthly attestation in the farm log; RWA programs reward holders who sat through a cycle, not mint-and-run wallets.`;
  if (c.includes('basis')) return `Log the vault's funding rate and your share price every Friday; a basis farm is scored on unbroken time in the vault, so never redeem inside the hold window even when funding dips negative for a week.`;
  if (c.includes('staking pool') || c.includes('restaking')) return `After two weeks, stake a second, smaller amount from the same wallet, so its staking history is a pattern of deposits over time rather than one drive-by transaction.`;
  if (c.includes('liquidity manager')) return `Check the managed range every week; if it drifts out, top up $25 from the same wallet instead of withdrawing, so the position's history is continuous.`;
  if (c.includes('prediction')) return `Hold a second position in a different market on ${n} until it settles too; settled positions are the record a rewards snapshot can verify, open ones can be washed.`;
  if (c.includes('leveraged')) return `Check the position's health factor twice a week and keep it in the safer half of its range; a leveraged farm that liquidates loses the position and the history with it.`;
  if (c.includes('bridge')) return `Bridge one small transfer back the other way once a month through ${n}, so the wallet shows two-way use of the bridge rather than a single crossing.`;
  if (c.includes('chain')) return `Use two of ${n}'s native apps every week — its main exchange and one lending market — in amounts you would use anyway, so the wallet reads as a resident of the chain.`;
  if (c.includes('payment')) return `Send one small payment a week through ${n} to a second wallet you control and note the fee each time; steady weekly volume in ordinary amounts is what a payments snapshot can tell from a single wash transfer.`;
  if (c.includes('insurance')) return `Let the policy run to expiry without cancelling, and file no claim you cannot document; an expired-and-renewed policy is the history an insurance program rewards.`;
  if (c.includes('stable')) return `Use the minted stable asset once a week in a real swap or payment on ${chain} and top the balance back up, so the wallet shows circulation, not a mint that sat untouched.`;
  if (c.includes('index')) return `Hold the basket through one full rebalance and log its composition before and after; redeeming mid-cycle forfeits the holding record the index can verify.`;
  if (c.includes('card')) return `Keep at least eight ordinary purchases a month on the card and never load-and-withdraw in the same week; spending cadence, not loaded balance, is the usage a card program scores.`;
  if (c.includes('otc')) return `Settle a second, smaller trade a fortnight later from the same wallet; repeat counterparties over weeks are what separate a client of the desk from a one-off quote.`;
  if (c.includes('cedefi')) return `Add $25 a week for four weeks from the same wallet instead of one lump sum, so the deposit history shows a saver arriving on a schedule.`;
  if (c.includes('farm')) return `Check the pool's reward rate every Friday and log it; if it halves, stay one more week before moving, because farm snapshots count unbroken staking time, not rate-chasing.`;
  if (c.includes('governance')) return `Post one genuine comment in ${n}'s forum thread for a live proposal; votes plus a written record are what a governance snapshot can score.`;
  if (c.includes('btc')) return `Use the bitcoin-backed token once as collateral or in a pool on ${chain} and leave it there a fortnight, so the wallet shows the asset working, not just minted.`;
  if (c.includes('option')) return `Let the vault roll through a second weekly expiry without withdrawing between cycles; consecutive expiries are the record an options program counts.`;
  if (c.includes('launchpad')) return `Take part in a second allocation round from the same registered wallet, even at the minimum size; repeat participation is the launchpad's own eligibility signal.`;
  return `Use one more of ${n}'s features on ${chain} — a second product, a referral-free second deposit, or its governance page — so the wallet is a user, not a single transaction.`;
}

/**
 * A protocol's farm plan: six steps, each an action with a cost and a time, derived from
 * the protocol's own record (category, chains, TVL, age), never from a list of names.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  const chain = chainOf(p);
  const gas = gasFor(chain);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const bridge =
    chain === 'Ethereum' || chain === 'Solana'
      ? `Fund the wallet with $${capital + 50} on ${chain} directly from an exchange withdrawal.`
      : `Fund the wallet on Ethereum, then bridge $${capital + 50} to ${chain} through the chain's canonical bridge.`;
  return [
    {
      text: `Set up a fresh wallet for ${p.name} alone and keep its seed phrase offline; one wallet per protocol keeps a Sybil screen from linking your farms.`,
      cost: 'nothing to create, and never reuse a wallet that holds other assets',
      time: '10 minutes',
    },
    {
      text: bridge,
      cost: `${gas} for the funding transactions`,
      time: '15 minutes',
    },
    {
      text: coreAction(p, capital, chain),
      cost: `$${capital} of capital and ${gas}`,
      time: '20 minutes to set up',
    },
    {
      text: secondAction(p, chain),
      cost: 'about $2 of gas a week',
      time: '10 minutes a week',
    },
    {
      text: `Hold the position for at least ${hold} days and touch it weekly, so the activity appears in more than one weekly snapshot of the protocol.`,
      cost: `the $${capital} stays in the position; expect no yield promise from farming itself`,
      time: `${hold} days`,
    },
    {
      text: `Every Friday, open ${p.name}'s own points or rewards page and claim only from the link it publishes; log the wallet, dates and transaction hashes in a farm log.`,
      cost: 'no fee to check, and never pay anyone to claim for you',
      time: '10 minutes a week',
    },
  ];
}

/** The live-token protocols, by market cap, for the dashboard's Live view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd || bySlugAsc(a.slug, b.slug))
    .slice(0, LIVE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
      symbol: p.symbol,
    }));
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const board = buildBoard(snapshot, model);
  const multiples = categoryMultiples(snapshot, model);
  const live = liveRows(snapshot);
  const early = board.filter((r) => !r.on_watchlist).length;
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    live_size: live.length,
    multiples: [...multiples.values()].sort((a, b) => bySlugAsc(a.category, b.category)),
    rows: board.map((r) => ({
      rank: r.rank,
      slug: r.slug,
      name: r.name,
      category: r.category,
      chains: r.chains,
      tvl_usd: r.tvl_usd,
      change_7d: r.change_7d,
      listed_at: r.listed_at,
      age_days: r.age_days,
      on_watchlist: r.on_watchlist,
      implied_value_usd: r.implied_value_usd,
      category_multiple: r.model.category_multiple,
      multiple_peers: r.model.multiple_peers,
      multiple_source: r.model.multiple_source,
      growth_multiplier: r.model.growth_multiplier,
      maturity_multiplier: r.model.maturity_multiplier,
      breadth_multiplier: r.model.breadth_multiplier,
      farm_steps: r.farm_steps,
    })),
    live,
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, size, ranks, order, values, farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  if (board.length < 100 || board.length > 4000) return `the board holds ${board.length} rows: the gate takes 100 to 4000`;
  const slugs = new Set(board.map((r) => r.slug));
  if (slugs.size !== board.length) return 'a slug appears on the board twice';
  const known = new Set(snapshot.protocols.map((p) => p.slug));
  for (const r of board) if (!known.has(r.slug)) return `${r.slug} is not one of the snapshot's protocols`;
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) {
      const t = s.trim();
      if (t.length < 20 || t.length > 600) return `${r.slug} has a farm step of ${t.length} characters`;
    }
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}

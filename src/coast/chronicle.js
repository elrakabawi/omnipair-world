// The murals are allegorical still illustrations. The people pictured do not speak.
const mural = (era, title, text, art, source, credit) => ({ era, title, text, art, source, credit });
export const vaultMemory = mural('2019', 'The keeper’s pledge',
  'The shards stay in the vault while you use the seals. Robert Leshner and Geoffrey Hayes described this idea in Compound’s paper. Here, the tide stands in for the risk of liquidation.',
  'builders2','https://compound.finance/documents/Compound.Whitepaper.pdf','Compound whitepaper');
export const chronicle = [
  mural('2016','The question in three pieces',
    'On Reddit, Vitalik Buterin asked how a market could trade on its own. A later edit credits Martin Köppelmann with a rule for the two reserves. Keep their product constant.',
    'builders0','https://www.reddit.com/r/ethereum/comments/55m04x/lets_run_onchain_decentralized_exchanges_the_way/','Original post'),
  mural('2018','The engineer’s pool',
    'Hayden Adams took up the idea after losing his engineering job. On November 2, Uniswap went live. The two bowls you filled are its reserves.',
    'builders1','https://blog.uniswap.org/uniswap-history','Adams’s account'),
  mural('2020','A shorter crossing',
    'Each sale left fewer seals in the pool. Uniswap v2 let two tokens share a pool directly. Like your skiff, a trade could cross without a detour through ETH.',
    'isles0','https://blog.uniswap.org/launch-uniswap-v2','Uniswap v2 launch'),
  mural('SUMMER 2020','The mask of Summer Isle',
    'The Vampire drains a farm. Its inspiration was a choice. SushiSwap, launched by the pseudonymous Chef Nomi, offered rewards to move liquidity over from Uniswap.',
    'isles1','https://sushichef.medium.com/the-sushiswap-project-dd6eb80c6ba2','Sushi’s migration plan'),
  mural('2021','Between two flames',
    'Your fires marked the edges of a current. On May 5, Uniswap v3 let liquidity providers pick the price range where their funds would work.',
    'isles2','https://blog.uniswap.org/launch-uniswap-v3','Uniswap v3 launch'),
  mural('OMNIPAIR','Two paths, one stake',
    'The fork tested how much you could risk. Omnipair uses isolated collateral. On this road, a failed bet costs the shards on the altar and leaves the pack alone.',
    'isles3','https://docs.omnipair.fi/','Omnipair documentation'),
  mural('DUSK V2','Three flames, one light',
    'The pools, the pledge and the fork meet here. Dusk brings borrowing and leveraged liquidity positions together on Solana without relying on an external price oracle.',
    'builders3','https://github.com/omnipair/dusk','Dusk repository'),
];
chronicle[3].extra = ['Chef Nomi’s role','https://medium.com/the-coinbase-blog/around-the-block-9-dawn-of-the-defi-protocol-wars-5118c23a0d49'];
export function paintPortrait(element, story) {
  const tile = Number(story.art.slice(-1));
  element.style.backgroundImage = 'url("./murals/' + story.art.slice(0,-1) + '.webp")';
  element.style.backgroundPosition = (tile % 2 ? '99.6%' : '.4%') + ' ' + (tile > 1 ? '99.6%' : '.4%');
}

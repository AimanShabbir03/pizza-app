export const CRUST = { 'Classic Hand-tossed': '#E3A94E', 'Thin Crust': '#D9A04A', 'Cheese Burst': '#E8B35A', 'Whole Wheat': '#B9854A', Multigrain: '#C99556' };
export const SAUCE = { 'Tomato Marinara': '#C8372D', 'Spicy Arrabbiata': '#A52317', 'Basil Pesto': '#7BA53F', 'White Garlic': '#F3E7C6', 'Smoky BBQ': '#6E2E1B' };
export const CHEESE = { Mozzarella: '#FBEBB0', Cheddar: '#F5B93E', Parmesan: '#F7EBC6', 'Vegan Cheese': '#F1E4B5' };
export const EMOJI = { Onion: '🧅', Capsicum: '🫑', Tomato: '🍅', Mushroom: '🍄', 'Black Olives': '🫒', 'Sweet Corn': '🌽', Jalapeno: '🌶️', Paneer: '🧀' };
export const HERO = {
  base: { name: 'Classic Hand-tossed' }, sauce: { name: 'Tomato Marinara' }, cheese: { name: 'Mozzarella' },
  veggies: [{ name: 'Tomato' }, { name: 'Mushroom' }, { name: 'Capsicum' }, { name: 'Black Olives' }],
};

const rnd = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

function Topping({ name, x, y, r }) {
  const t = `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(0)})`;
  switch (name) {
    case 'Onion': return <g transform={t}><circle r="8" fill="none" stroke="#D9B8E8" strokeWidth="2.6" /><circle r="4" fill="none" stroke="#EBDAF3" strokeWidth="1.5" /></g>;
    case 'Capsicum': return <path transform={t} d="M-9 0 Q0 -10 9 0" fill="none" stroke="#3E9142" strokeWidth="4" strokeLinecap="round" />;
    case 'Tomato': return <g transform={t}><circle r="8" fill="#D9412F" /><circle r="4.5" fill="#EE6B55" /></g>;
    case 'Mushroom': return <g transform={t}><path d="M-8 2 Q0 -10 8 2 Z" fill="#CDB08A" /><rect x="-2.5" y="2" width="5" height="5" rx="1.5" fill="#E8D6B8" /></g>;
    case 'Black Olives': return <circle transform={t} r="5.5" fill="none" stroke="#2A2422" strokeWidth="3.2" />;
    case 'Sweet Corn': return <circle transform={t} r="3.2" fill="#F7C514" />;
    case 'Jalapeno': return <g transform={t}><circle r="5.5" fill="#6DB33F" stroke="#3F7D26" strokeWidth="1.5" /><circle r="1.8" fill="#C9E6A6" /></g>;
    case 'Paneer': return <rect transform={t} x="-5" y="-5" width="10" height="10" rx="2" fill="#FFF6DC" stroke="#E4D7B0" />;
    default: return <circle transform={t} r="4" fill="#8CBF5A" />;
  }
}

// Layers appear as the customer chooses them: dough -> sauce -> cheese -> toppings
export function PizzaArt({ base, sauce, cheese, veggies = [], className = '', label = 'Pizza' }) {
  const thin = base?.name === 'Thin Crust';
  const burst = base?.name === 'Cheese Burst';
  const crust = CRUST[base?.name] || '#E8B866';
  const bits = [];
  veggies.forEach((v, vi) => {
    const rand = rnd(97 + vi * 31 + v.name.length * 7);
    const n = veggies.length > 4 ? 6 : 9;
    for (let j = 0; j < n; j++) {
      const a = rand() * Math.PI * 2, d = 12 + Math.sqrt(rand()) * 58;
      bits.push({ name: v.name, x: 100 + Math.cos(a) * d, y: 100 + Math.sin(a) * d, r: rand() * 360, k: `${vi}-${j}` });
    }
  });
  const melt = (() => { const rand = rnd(11); return Array.from({ length: 9 }, (_, i) => ({ k: i, x: 100 + (rand() - .5) * 120, y: 100 + (rand() - .5) * 120, r: 5 + rand() * 9 })); })();
  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label={label}>
      <circle cx="104" cy="106" r="96" fill="rgba(0,0,0,.14)" />
      <circle cx="100" cy="100" r="96" fill={crust} />
      <circle cx="100" cy="100" r="89" fill="none" stroke="rgba(255,255,255,.28)" strokeWidth="3" />
      {burst && Array.from({ length: 18 }, (_, i) => <circle key={i} cx={100 + Math.cos(i * Math.PI / 9) * 90} cy={100 + Math.sin(i * Math.PI / 9) * 90} r="5" fill="rgba(255,255,255,.3)" />)}
      <circle cx="100" cy="100" r={thin ? 88 : 82} fill={sauce ? SAUCE[sauce.name] || '#C8372D' : 'rgba(255,255,255,.28)'} />
      {cheese && <circle cx="100" cy="100" r={thin ? 84 : 78} fill={CHEESE[cheese.name] || '#FBEBB0'} />}
      {cheese && melt.map(m => <circle key={m.k} cx={m.x} cy={m.y} r={m.r} fill="rgba(226,160,30,.28)" />)}
      {bits.map(b => <Topping key={b.k} {...b} />)}
    </svg>
  );
}

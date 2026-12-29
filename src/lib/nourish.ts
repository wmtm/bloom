import type { Slot } from './types'
export const SLOTS: { id: Slot; name: string }[] = [{ id: 'breakfast', name: 'Breakfast' }, { id: 'lunch', name: 'Lunch' }, { id: 'dinner', name: 'Dinner' }, { id: 'snack', name: 'Snacks' }]
export const PROTEIN = ['None', 'A little', 'A palm', 'Two palms']
export interface Idea { name: string; slots: Slot[]; protein: 0 | 1 | 2 | 3; where: 'Supermarket' | 'Takeaway' | 'At home' | 'Restaurant'; tip: string }
const I = (name: string, slots: string, protein: Idea['protein'], where: Idea['where'], tip: string): Idea => ({ name, slots: slots.split(' ') as Slot[], protein, where, tip })
export const IDEAS: Idea[] = [
  I('Eggs, wholegrain toast, Greek yoghurt and milk tea', 'breakfast', 2, 'At home', 'Two or three eggs keep this satisfying until lunch.'),
  I('High-protein yoghurt with fruit and oats', 'breakfast snack', 2, 'Supermarket', 'Papaya, mango or banana all work beautifully.'),
  I('Omelette with a slice of toast', 'breakfast dinner', 2, 'At home', 'Add tomato, spinach or a little cheese.'),
  I('Protein smoothie', 'breakfast snack', 2, 'At home', 'Whey, milk, banana and a handful of oats.'),
  I('Bakery bread with eggs or tuna', 'breakfast', 2, 'Takeaway', 'Fresh bread is part of the pleasure; the filling keeps you full.'),
  I('Chicken, salmon or tuna poke bowl', 'lunch dinner', 3, 'Restaurant', 'Ask for extra protein and plenty of crunchy vegetables.'),
  I('Chicken and avocado sandwich', 'lunch', 2, 'Takeaway', 'Pair it with a yoghurt if you’re training this afternoon.'),
  I('Prawn salad with a generous portion of prawns', 'lunch dinner', 2, 'Restaurant', 'Prawns are light, so ask for extra or add an egg.'),
  I('Grilled chicken with vegetables and rice', 'lunch dinner', 3, 'Restaurant', 'Your plate guide, ready-made.'),
  I('Tuna and egg salad', 'lunch dinner', 3, 'Supermarket', 'A tin of tuna, two boiled eggs and a salad bag. Done.'),
  I('Chicken, fish or egg salad', 'dinner', 2, 'Restaurant', 'Add bread or potatoes if you’re hungry.'),
  I('Grilled fish with vegetables', 'dinner lunch', 3, 'Restaurant', 'Lovely with rice or breadfruit.'),
  I('Omelette and salad', 'dinner', 2, 'At home', 'Ten minutes, one pan.'),
  I('Rotisserie chicken and a salad bag', 'lunch dinner', 3, 'Supermarket', 'No cooking, and there’s enough for tomorrow.'),
  I('Bol renversé with chicken and egg', 'lunch dinner', 3, 'Takeaway', 'Ask for extra vegetables and enjoy every layer.'),
  I('Mine frite with chicken and extra greens', 'lunch dinner', 2, 'Takeaway', 'Ask for more chicken and an egg on top.'),
  I('Dholl puri with cari gros pois, plus eggs or chicken', 'lunch', 2, 'Takeaway', 'The beans bring fibre; an egg or chicken rounds it out.'),
  I('Fish vindaye with rice and salad', 'lunch dinner', 2, 'Takeaway', 'Tangy, bright and full of flavour.'),
  I('Chicken curry, rice, lentils and brèdes', 'lunch dinner', 3, 'Takeaway', 'Lentils and greens make this a wonderfully complete plate.'),
  I('Chicken briani with cucumber salad', 'lunch dinner', 2, 'Takeaway', 'Add plain yoghurt on the side.'),
  I('Boulettes soup with greens and an egg', 'lunch dinner', 2, 'Takeaway', 'Warm and light; choose fish or chicken boulettes.'),
  I('Octopus salad with bread', 'lunch dinner', 2, 'Restaurant', 'Protein, the sea, and something to soak up the dressing.'),
  I('Halim with extra meat', 'dinner lunch', 2, 'Takeaway', 'Hearty and high in fibre.'),
  I('Fruit', 'snack', 0, 'Supermarket', 'Pineapple, lychee, mango: whatever is in season.'),
  I('Whey protein shake', 'snack', 2, 'At home', 'Handy on training days, never compulsory.'),
  I('A small portion of cheese', 'snack', 1, 'Supermarket', 'Nice with fruit or crackers.'),
  I('A handful of nuts', 'snack', 1, 'Supermarket', 'Easy to keep in both homes.'),
  I('Boiled eggs', 'snack breakfast', 2, 'At home', 'Boil four at once and keep them in the fridge.'),
]
export const CRAVINGS: { id: string; name: string; text: string; ideas: string[] }[] = [
  { id: 'bread', name: 'Bread', text: 'Bread is a lovely part of many good meals. Have it, and if you’re hungry too, add something with protein so it carries you further.', ideas: ['Toast with eggs', 'Fresh bread with tuna or chicken', 'Bread with cheese and tomato'] },
  { id: 'pastry', name: 'Pastries', text: 'Craving a pastry? You can absolutely enjoy one. If you’re also hungry, consider having something protein-rich alongside it so you stay satisfied for longer.', ideas: ['The pastry you really want, sitting down', 'Pastry with Greek yoghurt', 'Pastry and milk tea, then lunch as usual'] },
  { id: 'cheese', name: 'Cheese', text: 'Cheese brings protein, calcium and plenty of flavour. Choose one you love and pair it with something fresh.', ideas: ['Cheese with fruit', 'Cheese on wholegrain toast', 'Cheese omelette'] },
  { id: 'chocolate', name: 'Chocolate', text: 'Enjoy it properly: pick your favourite, put it on a plate and taste every bite. No making up for it later.', ideas: ['A few squares after lunch', 'Chocolate with a banana', 'Hot chocolate made with milk'] },
  { id: 'salty', name: 'Something salty', text: 'After a hot day or a workout, wanting salt is common. Have some water and something savoury that fills you up.', ideas: ['Nuts or popcorn', 'Boulettes soup', 'Eggs with a pinch of salt'] },
  { id: 'sweet', name: 'Something sweet', text: 'Sweet cravings are normal, and sometimes a little stronger around a period or on a tired day. Have something sweet you’ll truly enjoy.', ideas: ['Mango or lychees', 'Yoghurt with honey', 'The dessert you’re thinking about'] },
  { id: 'hungry', name: 'I’m just hungry', text: 'Then it’s time to eat. Hunger is useful information, and answering it is part of taking care of yourself.', ideas: ['A full meal, even if it’s early', 'Rotisserie chicken, bread and salad', 'A smoothie with oats while you decide'] },
]

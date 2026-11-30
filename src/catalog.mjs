export const groups = {
  Kitchen: ['Sandstone Mug', 'Sunday Pour-Over', 'Breakfast Bowl', 'Stoneware Pitcher', 'Pinch Bowl Set', 'Olive Serving Plate', 'Café Tumbler', 'Salt Cellar'],
  Lighting: ['Arc Desk Lamp', 'Dune Table Lamp', 'Studio Task Light', 'Linen Bedside Lamp', 'Halo Reading Lamp', 'Dusk Accent Lamp', 'Beam Wall Light', 'Cove Floor Lamp'],
  Carry: ['Market Tote', 'Everyday Pouch', 'Studio Sling', 'Weekender Bag', 'Garden Tote', 'Canvas Tool Roll', 'Transit Pack', 'Foldaway Shopper'],
  Textiles: ['Cloud Throw', 'Windowpane Blanket', 'Cotton Bath Mat', 'Ribbed Cushion', 'Washed Linen Runner', 'Waffle Hand Towels', 'Woven Picnic Blanket', 'The Oversized Brushed Cotton All-Season Woven Throw'],
  Outdoors: ['Trail Bottle', 'Summit Flask', 'Camp Cup', 'Daybreak Cooler', 'Trail Lunch Jar', 'Ridge Bottle', 'Picnic Flask', 'Camp Lantern'],
  Workspace: ['Walnut Desk Clock', 'Daily Planner', 'Desk Tray', 'Studio Notebook', 'Pencil Cup', 'Oak Bookend', 'Analog Wall Clock', 'Desktop Catchall']
};

const descriptions = {
  Kitchen: 'Simple, tactile pieces for daily rituals and slow mornings.',
  Lighting: 'A warm light for quiet corners and late work sessions.',
  Carry: 'Practical shapes and durable materials for days on the move.',
  Textiles: 'Soft, textured layers for a space that feels lived in.',
  Outdoors: 'Made for fresh air, weekend escapes, and everyday outings.',
  Workspace: 'Functional details that make a desk feel like your own.'
};

export const categories = Object.keys(groups);
export const products = groups.Kitchen.flatMap((_, index) => categories.map((category, group) => {
  const name = groups[category][index];
  const id = name.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-');
  return {
    id,
    name,
    category,
    price: [24, 86, 38, 68, 32, 56][group] + index * [4, 7, 5, 6, 3, 4][group],
    stock: index === 2 && group === 4 ? 0 : 8 + index,
    image: `/images/products/${id}.jpg`,
    description: descriptions[category],
    finishes: ['Original', 'Natural', 'Slate']
  };
}));

/* What the app knows about homes: the things in one, the upkeep they need, and which recalls to look for.
   Every interval has a source, linked on screen. A job without a trustworthy one isn't given an interval here: the owner can
   add it with their own (OWN). Typical intervals only; the product's manual wins, and the screens say so. */

const STAR = ['ENERGY STAR', 'https://www.energystar.gov/saveathome/heating-cooling/maintenance-checklist'];
const FIRE = ['US Fire Administration', 'https://www.usfa.fema.gov/prevention/home-fires/prepare-for-fire/smoke-alarms/'];
const TANK = ['A. O. Smith, a water heater maker', 'https://www.hotwater.com/info-center/water-heater-maintenance.html'];

/* The stops on the walk around the house. label: where the maker's label usually is. recall: what the federal recall
   service calls it, and the words that must be in a recall for it to be about this kind of thing. */
export const KINDS = {
  hvac: { name: 'Heating and cooling', one: 'heating or cooling unit', icon: 'air', label: 'Look on the side of the outdoor unit, and inside the front panel of the furnace or air handler. Don’t remove anything held on with screws.', recall: ['furnace', 'air conditioner', 'heat pump', 'boiler'] },
  tank: { name: 'Water heater (tank)', one: 'water heater', icon: 'drop', label: 'It’s the big sticker on the side of the tank.', recall: ['water heater'] },
  tankless: { name: 'Water heater (tankless)', one: 'tankless water heater', icon: 'drop', label: 'It’s usually on the side of the box on the wall.', recall: ['water heater'] },
  alarm: { name: 'Smoke and CO alarms', one: 'alarm', icon: 'alarm', label: 'Twist the alarm off its base. The label and the date it was made are on the back.', recall: ['smoke alarm', 'carbon monoxide alarm', 'smoke detector'] },
  fridge: { name: 'Refrigerator', one: 'refrigerator', icon: 'fridge', label: 'Look inside, on a side wall near the top or behind a drawer.', recall: ['refrigerator', 'freezer'] },
  range: { name: 'Stove or oven', one: 'stove or oven', icon: 'range', label: 'Open the oven door or the drawer under it and look around the frame.', recall: ['range', 'oven', 'cooktop', 'stove'] },
  dishwasher: { name: 'Dishwasher', one: 'dishwasher', icon: 'dish', label: 'Open the door and look along its top or side edge.', recall: ['dishwasher'] },
  washer: { name: 'Clothes washer', one: 'washer', icon: 'washer', label: 'Open the lid or door and look around the opening.', recall: ['washing machine', 'clothes washer', 'washer'] },
  dryer: { name: 'Clothes dryer', one: 'dryer', icon: 'dryer', label: 'Open the door and look around the opening.', recall: ['dryer'] },
  dehumid: { name: 'Dehumidifier', one: 'dehumidifier', icon: 'drop', label: 'Look on the back or the side.', recall: ['dehumidifier'] },
  other: { name: 'Something else', one: 'thing', icon: 'repair', label: 'Look on the back, the bottom or inside the door.', recall: [] },
};
export const WALK = ['alarm', 'hvac', 'tank', 'tankless', 'fridge', 'range', 'dishwasher', 'washer', 'dryer', 'dehumid', 'other'];

/* for: the kinds it belongs to, or null when every home has it. self: most people can do it. */
export const TASKS = {
  test: { name: 'Test the smoke alarms', months: 1, for: null, self: true, icon: 'alarm', src: FIRE, what: 'Hold the test button on each one until it sounds. An alarm that stays quiet can’t wake anyone.' },
  batt: { name: 'Change smoke alarm batteries', months: 12, for: null, self: true, icon: 'alarm', src: FIRE, what: 'Do every alarm on the same day, including the ones wired to the house: they have a backup battery. Skip alarms with a sealed 10-year battery.' },
  alarms: { name: 'Replace the smoke alarms', months: 120, for: ['alarm'], self: true, icon: 'alarm', src: FIRE, what: 'Smoke alarms wear out even when the test button works. The date it was made is on the back. For a sealed one, go by what its maker says.' },
  filter: { name: 'Look at the air filter', months: 1, for: ['hvac'], self: true, icon: 'air', src: STAR, what: 'If it’s gray and you can’t see light through it, change it. The size is printed on its frame. A clogged filter makes the system work harder.' },
  cool: { name: 'Cooling check-up', months: 12, trade: 'hvac', for: ['hvac'], icon: 'air', src: STAR, when: 'Spring is the time, before the heat.', what: 'A technician cleans the coils, checks the refrigerant and makes sure the drain is clear.', ask: 'A yearly check-up on my air conditioning. Please clean the coils, check the refrigerant and the drain, and show me anything you want to replace.' },
  heat: { name: 'Heating check-up', months: 12, trade: 'hvac', for: ['hvac'], icon: 'flame', src: STAR, when: 'Fall is the time, before the cold.', what: 'A technician checks the burner, the gas connections and the part that keeps fumes out of your air.', ask: 'A yearly check-up on my heating. Please check the gas connections, the burner and the heat exchanger, and show me anything you want to replace.' },
  flush: { name: 'Flush the water heater', months: 12, trade: 'plumber', for: ['tank'], icon: 'drop', src: TANK, what: 'Grit from the water settles in the bottom of the tank. Rinsing it out helps the heater last. The water is hot enough to burn, so have a plumber do it if you’re not sure.', ask: 'Please flush my water heater, test the pressure relief valve, and check the anode rod.' },
  anode: { name: 'Check the water heater’s anode rod', months: 12, trade: 'plumber', for: ['tank'], icon: 'drop', src: TANK, what: 'It’s a metal rod inside the tank that rusts so the tank doesn’t. Once it’s used up, the tank is next.', ask: 'Please check the anode rod in my water heater, and show it to me before you replace it.' },
};

// Jobs worth a reminder that have no interval we can stand behind. The owner picks how often.
export const OWN = ['Clean the gutters', 'Clean out the dryer vent', 'Test the carbon monoxide alarms', 'Have the roof looked at', 'Pest treatment', 'Pump the septic tank', 'Service the garage door'];
export const EVERY = { 1: 'Every month', 3: 'Every 3 months', 6: 'Twice a year', 12: 'Once a year', 24: 'Every 2 years', 36: 'Every 3 years', 60: 'Every 5 years' };

export const SHUTOFFS = {
  water: { name: 'Main water', icon: 'drop', why: 'For a burst pipe. It’s often where the water pipe enters the house, or in a box near the street.' },
  power: { name: 'Electrical panel', icon: 'bolt', why: 'For a spark, a burning smell or water near an outlet. Look for a gray metal door.' },
  gas: { name: 'Gas', icon: 'flame', why: 'Know where it is. If you smell gas, leave first, then call the gas company or 911 from outside.' },
};

export const TRADES = { plumber: 'Plumber', electric: 'Electrician', hvac: 'Heating and cooling', roof: 'Roofer', appliance: 'Appliance repair', handy: 'Handyman', yard: 'Yard and gutters', pest: 'Pest control', other: 'Other' };

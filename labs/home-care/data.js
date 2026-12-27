/* What the app knows about homes: the things in one, the upkeep they need, and which recalls to look for.
   Every interval has a source, linked on screen. A job without a trustworthy one isn't given an interval here: the owner can
   add it with their own (OWN). Typical intervals only; the product's manual wins, and the screens say so. */

const STAR = ['ENERGY STAR', 'https://www.energystar.gov/saveathome/heating-cooling/maintenance-checklist'];
const STAR_HOME = ['ENERGY STAR', 'https://www.energystar.gov/sites/default/files/tools/13040-ES%20Homeowner%20Manual_2018_No%20CoBrand_Final-v1_REVISED.pdf'];
const FIRE = ['US Fire Administration', 'https://www.usfa.fema.gov/prevention/home-fires/prepare-for-fire/smoke-alarms/'];
const DUCT = ['US Fire Administration', 'https://www.usfa.fema.gov/prevention/home-fires/prevent-fires/basement-and-garage/'];
const HEATERS = ['US Fire Administration', 'https://www.usfa.fema.gov/prevention/home-fires/prevent-fires/heating/'];
const CPSC = ['US Consumer Product Safety Commission', 'https://www.cpsc.gov/Safety-Education/Neighborhood-Safety-Network/Toolkits/Carbon-Monoxide/Carbon-Monoxide-Safety-Toolkit'];
const FEMA = ['FEMA', 'https://www.fema.gov/sites/default/files/documents/fema_dr-4749-il-winterizing-your-home.pdf'];
const EPA = ['US Environmental Protection Agency', 'https://www.epa.gov/septic/how-care-your-septic-system'];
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

/* for: the kinds of thing it belongs to, or null when it starts on every home's list. An empty list means only some homes have
   it, so the owner adds it. Any job can be taken off the list or put on it (due.js), except one marked `always`.
   self: most people can do it. counts: another job that covers this one. srcFor: what the source is for, when it isn't how often. */
export const TASKS = {
  test: { name: 'Test the smoke alarms', months: 1, for: null, always: true, self: true, icon: 'alarm', src: FIRE, what: 'Hold the test button on each one until it sounds. An alarm that stays quiet can’t wake anyone.' },
  batt: { name: 'Change smoke alarm batteries', months: 12, for: null, always: true, self: true, icon: 'alarm', src: FIRE, what: 'Do every alarm on the same day, including the ones wired to the house: they have a backup battery. Skip alarms with a sealed 10-year battery.' },
  alarms: { name: 'Replace the smoke alarms', months: 120, for: ['alarm'], self: true, icon: 'alarm', src: FIRE, what: 'Smoke alarms wear out even when the test button works. The date it was made is on the back. For a sealed one, go by what its maker says.' },
  co: { name: 'Test the carbon monoxide alarms', months: 1, for: null, self: true, icon: 'alarm', src: CPSC, what: 'Hold the test button until it sounds. You can’t see or smell carbon monoxide. It comes from things that burn fuel, like a gas furnace, a gas water heater, a fireplace or a car in the garage.' },
  filter: { name: 'Look at the air filter', months: 1, for: null, counts: 'newfilter', self: true, icon: 'air', src: STAR, what: 'If it’s gray and you can’t see light through it, change it. The size is printed on its frame. A clogged filter makes the system work harder.' },
  newfilter: { name: 'Replace the air filter', months: 3, for: null, self: true, icon: 'air', src: STAR_HOME, what: 'This is the longest to leave one in. Turn the system off, slide the old filter out, and put the new one in with the arrow pointing the way the air flows. Save the size in your notes so you can buy a few at once.' },
  cool: { name: 'Cooling check-up', months: 12, trade: 'hvac', for: null, icon: 'air', src: STAR, when: 'Spring is the time, before the heat.', what: 'A technician cleans the coils, checks the refrigerant and makes sure the drain is clear.', ask: 'A yearly check-up on my air conditioning. Please clean the coils, check the refrigerant and the drain, and show me anything you want to replace.' },
  heat: { name: 'Heating check-up', months: 12, trade: 'hvac', for: null, icon: 'flame', src: STAR, when: 'Fall is the time, before the cold.', what: 'A technician checks the burner, the gas connections and the part that keeps fumes out of your air.', ask: 'A yearly check-up on my heating. Please check the gas connections, the burner and the heat exchanger, and show me anything you want to replace.' },
  gutters: { name: 'Clean the gutters', months: 6, trade: 'yard', for: null, icon: 'drop', src: STAR_HOME, when: 'Spring and fall are the times.', what: 'Leaves block the water, and it runs down the walls or toward the foundation instead. It means working on a ladder, so hire someone if you’re not sure.', ask: 'Please clean my gutters and downspouts, and tell me if any are loose or leaking.' },
  duct: { name: 'Clean out the dryer vent', months: 12, trade: 'appliance', for: null, icon: 'dryer', src: DUCT, what: 'This is the pipe from the dryer to the outside, not the lint screen you clean after every load. Lint in it can catch fire. If clothes take longer to dry than they used to, do it sooner.', ask: 'Please clean out my dryer vent, all the way from the dryer to the outside.' },
  winter: { name: 'Get the house ready for winter', months: 12, for: null, self: true, icon: 'flame', src: FEMA, srcFor: 'What to do', when: 'Fall is the time, before the first freeze.', what: 'Take the hoses off the outside faucets and drain them. Cover the faucets. Wrap pipes in cold places like a crawl space, garage or attic. Clear the gutters. Make sure you know where the main water shutoff is. If it never freezes where you live, you don’t need this one.' },
  chimney: { name: 'Chimney cleaning and inspection', months: 12, for: [], icon: 'flame', src: HEATERS, when: 'Do it before you start using the fireplace or wood stove for the year.', what: 'Burning wood leaves a tar on the inside of the chimney that can catch fire.', ask: 'Please inspect my chimney, clean it if it needs it, and show me anything that needs repair.' },
  septic: { name: 'Septic tank inspection', months: 36, for: [], icon: 'drop', src: EPA, what: 'For homes that aren’t on a city sewer. Most tanks also need pumping every 3 to 5 years, and the inspection tells you if it’s time.', ask: 'Please inspect my septic system, and tell me if the tank needs pumping.' },
  flush: { name: 'Flush the water heater', months: 12, trade: 'plumber', for: ['tank'], icon: 'drop', src: TANK, what: 'Grit from the water settles in the bottom of the tank. Rinsing it out helps the heater last. The water is hot enough to burn, so have a plumber do it if you’re not sure.', ask: 'Please flush my water heater, test the pressure relief valve, and check the anode rod.' },
  anode: { name: 'Check the water heater’s anode rod', months: 12, trade: 'plumber', for: ['tank'], icon: 'drop', src: TANK, what: 'It’s a metal rod inside the tank that rusts so the tank doesn’t. Once it’s used up, the tank is next.', ask: 'Please check the anode rod in my water heater, and show it to me before you replace it.' },
};

// Jobs worth a reminder that have no interval we can stand behind. The owner picks how often.
export const OWN = ['Have the roof looked at', 'Pest treatment', 'Service the garage door', 'Pump the septic tank', 'Check the caulk around tubs and windows', 'Clean behind the refrigerator'];
export const EVERY = { 1: 'Every month', 3: 'Every 3 months', 6: 'Twice a year', 12: 'Once a year', 24: 'Every 2 years', 36: 'Every 3 years', 60: 'Every 5 years' };

export const SHUTOFFS = {
  water: { name: 'Main water', icon: 'drop', why: 'For a burst pipe. It’s often where the water pipe enters the house, or in a box near the street.' },
  power: { name: 'Electrical panel', icon: 'bolt', why: 'For a spark, a burning smell or water near an outlet. Look for a gray metal door.' },
  gas: { name: 'Gas', icon: 'flame', why: 'Know where it is. If you smell gas, leave first, then call the gas company or 911 from outside.' },
};

export const TRADES = { plumber: 'Plumber', electric: 'Electrician', hvac: 'Heating and cooling', roof: 'Roofer', appliance: 'Appliance repair', handy: 'Handyman', yard: 'Yard and gutters', pest: 'Pest control', other: 'Other' };

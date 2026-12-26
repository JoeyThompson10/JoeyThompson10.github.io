/* What the app knows: services, quote lines, dashboard lights, trouble codes, climate.
   Intervals are typical ones, not any manufacturer's schedule. The screens say so. */

/* ---------- Services the app tracks. gas: true means a fully electric car skips it. ---------- */

export const SERVICES = {
  oil: { name: 'Oil change', miles: 5000, months: 6, gas: true, what: 'Oil keeps the engine’s moving parts from grinding on each other. Old oil stops protecting it, and engine damage is one of the most expensive repairs there is.', ask: 'An oil and filter change, using the oil type my owner’s manual lists.' },
  rotate: { name: 'Tire rotation', miles: 6000, months: 6, what: 'The shop swaps your tires between positions so they wear evenly and last longer.', ask: 'A tire rotation, and tell me how much tread is left.' },
  brakes: { name: 'Brake inspection', miles: 12000, months: 12, what: 'Brake pads wear thin with use. Catching it early costs much less than waiting for grinding.', ask: 'A brake inspection. Show me the pad measurements before you recommend anything.' },
  air: { name: 'Engine air filter', miles: 15000, months: 24, gas: true, what: 'It keeps dirt out of the engine. On many cars you can change it at home without tools.', ask: 'Show me the old filter. If it’s dirty, replace it.' },
  wipers: { name: 'Wiper blades', months: 12, what: 'The rubber cracks and starts to smear, right when you need to see.', ask: 'New wiper blades in my car’s size. Many parts stores put them on for free.' },
  battery: { name: 'Battery test', months: 12, what: 'A weak battery gives little warning before the car won’t start.', ask: 'A battery test, and a printout of the result.' },
  rinse: { name: 'Underbody rinse', months: 3, what: 'Washing the underside stops rust from eating into the parts you can’t see.', ask: 'A car wash that includes the underbody.' },
};
export const BASE = ['oil', 'rotate', 'brakes', 'air'];

export const RENEWALS = {
  reg: { name: 'Registration', months: 12 },
  ins: { name: 'Insurance', months: 6 },
  emis: { name: 'Emissions or safety test', months: 12 },
};

/* ---------- Lines on a shop's quote. The first match wins, so narrow names come first. ----------
   kind: upkeep (has an interval), repair (needs proof), extra (often optional). */

export const JOBS = [
  { name: 'Engine flush', kind: 'extra', re: /engine (oil )?flush|motor flush|crankcase flush/i, note: 'Most owner’s manuals don’t call for this. Regular oil changes do the job.', ask: 'Where does my owner’s manual ask for an engine flush?' },
  { name: 'Fuel system cleaning', kind: 'extra', re: /fuel (system|injector|injection)s? (clean|serv|flush|treat)|injector clean|induction|throttle body clean|decarbon/i, note: 'Rarely on a maintenance schedule. It makes sense when it fixes a problem you can feel, like a rough idle.', ask: 'What problem will the fuel system cleaning fix, and how will we know it worked?' },
  { name: 'Fluid additive', kind: 'extra', re: /additive|oil treatment|protection (kit|package)|nitrogen/i, note: 'An add-on. Your car runs fine without it.', ask: 'Can we leave the add-on off?' },
  { name: 'Leak or gasket repair', kind: 'repair', re: /gasket|\bseals?\b|\bleak/i, note: 'Leaks run from a slow seep to urgent, so see it before you say yes.', ask: 'Can you show me the leak, and how fast it’s losing fluid?' },
  { name: 'Brake fluid', kind: 'upkeep', re: /brake (fluid|flush|system flush)|bleed/i, miles: 30000, months: 36, ask: 'Did you test the brake fluid? What was the reading?' },
  { name: 'Brake pads or rotors', kind: 'repair', re: /\b(pads?|rotors?|calipers?|brake shoes?|drums?)\b|brake (job|replace)/i, note: 'Brakes are a safety item, so don’t put off a real need. New pads are around 10 to 12 mm thick, and many shops replace them near 3 mm.', ask: 'What do my brake pads measure, in millimeters?' },
  { name: 'Brake inspection', kind: 'upkeep', key: 'brakes', re: /brake.*(inspect|check)|inspect.*brake/i, miles: 12000, months: 12, ask: 'Will you write down the pad measurements?' },
  { name: 'Transmission fluid', kind: 'upkeep', re: /trans(mission|\.)?\b.*(fluid|flush|service|filter|exchange)|\b(atf|cvt)\b/i, miles: 60000, months: 72, ask: 'What does my owner’s manual say about transmission fluid, and is this a drain or a flush?' },
  { name: 'Coolant', kind: 'upkeep', re: /coolant|antifreeze|radiator (flush|serv)|cooling system (flush|serv)/i, miles: 60000, months: 60, ask: 'Did you test the coolant? What did it show?' },
  { name: 'Power steering fluid', kind: 'upkeep', re: /power steering.*(fluid|flush|serv)/i, miles: 75000, months: 84, ask: 'Does my car have power steering fluid? Many newer cars don’t.' },
  { name: 'Cabin air filter', kind: 'upkeep', re: /cabin|pollen filter/i, miles: 15000, months: 12, ask: 'Can I see the old cabin filter? Many cars let you swap it at home.' },
  { name: 'Engine air filter', kind: 'upkeep', key: 'air', gas: true, re: /air filter|air cleaner/i, miles: 15000, months: 24, ask: 'Can I see the old air filter?' },
  { name: 'Spark plugs', kind: 'upkeep', gas: true, re: /spark ?plugs?|tune.?up/i, miles: 60000, months: 84, ask: 'What mileage does my manual give for spark plugs?' },
  { name: 'Timing belt', kind: 'upkeep', gas: true, re: /timing belt/i, miles: 90000, months: 96, ask: 'Does my engine have a timing belt or a chain? When is it due?' },
  { name: 'Drive belt', kind: 'upkeep', re: /serpentine|drive belt|accessory belt|\bv.?belt/i, miles: 60000, months: 60, ask: 'Can you show me the cracks or wear on the belt?' },
  { name: 'Wheel alignment', kind: 'repair', re: /align/i, note: 'Worth it if the car pulls to one side, the tires wear unevenly, or you just bought tires.', ask: 'Can I get the before and after alignment printout?' },
  { name: 'Tire rotation', kind: 'upkeep', key: 'rotate', re: /rotat/i, miles: 6000, months: 6, ask: 'How much tread is left on each tire?' },
  { name: 'Wheel balance', kind: 'repair', re: /balanc/i, note: 'Makes sense with new tires, or if the steering wheel shakes at highway speed.', ask: 'What made you suggest balancing?' },
  { name: 'New tires', kind: 'repair', re: /\btires?\b/i, note: 'Tires are a safety item. They’re legally worn out at 2/32 of an inch, and many shops suggest new ones near 4/32.', ask: 'What’s the tread depth on each tire, and how old are they?' },
  { name: 'Wiper blades', kind: 'upkeep', key: 'wipers', re: /wiper/i, miles: 0, months: 12, ask: 'What do the blades cost if I put them on myself?' },
  { name: 'New battery', kind: 'repair', re: /batter/i, note: 'A battery often lasts 3 to 5 years. A test takes minutes, and many parts stores do it for free.', ask: 'Can I see the battery test result?' },
  { name: 'Shocks or struts', kind: 'repair', re: /shocks?\b|struts?\b/i, note: 'Worn ones leak or let the car keep bouncing.', ask: 'Which ones are worn, and can you show me?' },
  { name: 'Oil change', kind: 'upkeep', key: 'oil', gas: true, re: /\b(oil|lube|lof)\b/i, miles: 5000, months: 6, ask: 'Is this the oil type my owner’s manual lists?' },
  { name: 'Diagnosis', kind: 'repair', re: /diagnos|scan\b|inspection/i, note: 'Paying a shop to find the cause is normal, and it beats guessing with parts.', ask: 'Does the diagnosis fee come off the price if you do the repair?' },
];

/* ---------- Dashboard lights ---------- */

export const LIGHTS = {
  oil: { name: 'Oil pressure', tone: 'stop', go: 'Pull over and turn the engine off', what: 'The engine may not be getting oil. Running it even for a few minutes can ruin it.', act: 'Once it’s off and cool, check the dipstick. If the light stays on, have it towed.' },
  temp: { name: 'Engine too hot', tone: 'stop', go: 'Pull over and turn the engine off', what: 'The engine is overheating, which can warp it.', act: 'Let it cool for at least 30 minutes. Never open the radiator cap while it’s hot. Then call for help.' },
  brake: { name: 'Brakes', tone: 'stop', go: 'Don’t drive if it stays on', what: 'It may only mean the parking brake is on. If it isn’t, the brakes could be low on fluid or failing.', act: 'Release the parking brake fully. If the light stays on, or the pedal feels soft, have it towed.' },
  battery: { name: 'Charging system', tone: 'stop', go: 'Head somewhere safe now', what: 'The battery isn’t being charged, so the car can stall once it runs down.', act: 'Turn off the AC, radio and heated seats, and drive straight to a shop or a safe place to stop.' },
  engine: { name: 'Check engine', tone: 'soon', go: 'OK to drive if it’s steady', what: 'The car’s computer found a problem, from a loose gas cap to something bigger. If it’s flashing, stop driving: the engine is misfiring and can wreck an expensive part.', act: 'Tighten the gas cap, then get the code read this week. Many parts stores do it for free, and this app can explain the code.' },
  abs: { name: 'Anti-lock brakes', tone: 'soon', go: 'OK to drive gently', what: 'Your normal brakes usually still work, but the wheels could lock up in a hard stop.', act: 'Leave extra room and book a shop soon. If the red brake light is on too, don’t drive.' },
  airbag: { name: 'Airbag', tone: 'soon', go: 'The car drives, but get it fixed soon', what: 'The airbags may not go off in a crash.', act: 'Book a shop or dealer soon. Ask if there’s a recall, since airbag recalls are fixed for free.' },
  eps: { name: 'Power steering', tone: 'soon', go: 'Drive slowly to a shop', what: 'The steering can suddenly get heavy, which is hardest when parking or turning slowly.', act: 'If it already feels heavy, stop somewhere safe and call for help.' },
  tpms: { name: 'Low tire pressure', tone: 'soon', go: 'OK to drive to the nearest air pump', what: 'At least one tire is low. Cold mornings can set it off too.', act: 'Fill to the number on the sticker inside the driver’s door. If the light blinks first and then stays on, a sensor needs a look.' },
  traction: { name: 'Traction control', tone: 'soon', go: 'OK to drive carefully', what: 'Blinking means it’s helping you on a slippery road. Staying on means it’s switched off or has a fault.', act: 'Look for a button with the same picture. If the light won’t go off, book a shop.' },
  glow: { name: 'Glow plugs (diesel)', tone: 'soon', go: 'Wait for it to go out, then start', what: 'A diesel engine is warming up. That’s normal on a cold start.', act: 'If it blinks or stays on while you drive, book a shop.' },
  wrench: { name: 'Maintenance due', tone: 'fine', go: 'OK to drive', what: 'On many cars this is a timer for an oil change or other service. On some it means a fault, so check your manual.', act: 'See what’s due here, and ask the shop to reset the light.' },
  fuel: { name: 'Low fuel', tone: 'fine', go: 'Fill up soon', what: 'Running the tank dry can strand you and is hard on the fuel pump.', act: 'Stop at the next gas station.' },
  washer: { name: 'Washer fluid', tone: 'fine', go: 'OK to drive', what: 'The windshield washer tank is low.', act: 'Top it up with washer fluid. Plain water can freeze.' },
  belt: { name: 'Seat belt', tone: 'fine', go: 'Buckle up first', what: 'Someone isn’t buckled, or there’s something heavy on a seat.', act: 'Buckle up, or move the bag off the seat.' },
  door: { name: 'Door open', tone: 'fine', go: 'Close it first', what: 'A door, the trunk or the hood isn’t fully shut.', act: 'Stop, then close each one firmly.' },
};

/* ---------- Trouble codes ---------- */

const EVAP = ['Fuel vapor system fault', 'fine', 'The system that keeps gas fumes from escaping isn’t sealing right. The car drives normally.', 'A loose or worn gas cap, a cracked hose, or a stuck valve', 'Did you smoke test it to find the leak?'];
const HEATER = ['Oxygen sensor heater', 'fine', 'A sensor in the exhaust isn’t warming up as it should. You may use a bit more gas.', 'A worn sensor, a fuse or its wiring', 'Which sensor is it, and did you check the fuse and wiring first?'];
const O2 = ['Oxygen sensor reading', 'soon', 'A sensor in the exhaust is giving odd readings, so the engine can’t fine-tune its fuel.', 'A worn sensor, an exhaust leak, or an engine running rich or lean', 'How do you know it’s the sensor and not what it’s measuring?'];
const LEAN = ['Too much air, not enough fuel', 'soon', 'The engine is running lean. It may idle rough or hesitate, and it can do damage over time.', 'An air leak, a dirty airflow sensor, or weak fuel pressure', 'Did you check for vacuum leaks and clean the airflow sensor before replacing parts?'];
const RICH = ['Too much fuel', 'soon', 'The engine is running rich. That wastes gas and can ruin the catalytic converter.', 'A leaking injector, a faulty sensor, or high fuel pressure', 'What was the fuel pressure, and did you test the injectors?'];
const CAT = ['Catalytic converter working poorly', 'soon', 'The part that cleans your exhaust isn’t doing enough. It’s rarely an emergency, but it’s an expensive part, so make sure of the cause.', 'A worn converter, a bad oxygen sensor, an exhaust leak, or an older misfire that caused it', 'What did you test to rule out a sensor or an exhaust leak? Is the converter still under the federal emissions warranty?'];
const VVT = ['Valve timing', 'soon', 'The system that adjusts the engine’s breathing isn’t moving as asked. Old or low oil is a common reason.', 'Low or dirty oil, a stuck control valve, or a worn timing part', 'Did you check the oil level and condition first?'];
const THROTTLE = ['Gas pedal or throttle signal', 'stop', 'The car can’t trust the signal between the gas pedal and the engine, so it may drop into a slow “limp” mode.', 'A failing pedal or throttle sensor, or its wiring', 'Which sensor failed the test, and is there a recall for it?'];
const CRANK = ['Engine position sensor', 'soon', 'The engine is losing track of where it is in its cycle. It may stall or not start.', 'A failing crankshaft or camshaft sensor, or its wiring', 'Did you test the sensor and its wiring?'];
const GEAR = ['Transmission', 'soon', 'The transmission isn’t shifting or gripping as it should. Driving hard can make it worse.', 'Low or old fluid, a sticking solenoid, or internal wear', 'What’s the fluid level and condition? What’s the smallest repair you’d try first?'];
const EGR = ['Exhaust recirculation', 'fine', 'A valve that cuts pollution isn’t flowing right. You might notice a rough idle or a knock.', 'Carbon buildup, or a stuck valve', 'Can it be cleaned instead of replaced?'];
const IDLE = ['Idle speed', 'soon', 'The engine idles too fast or too slow, and it may stall at a stop.', 'A dirty throttle body, or an air leak', 'Can you clean the throttle body first?'];
const AIRFLOW = ['Air sensor', 'soon', 'The engine is getting a bad reading of the air coming in, so it can run rough.', 'A dirty or failing sensor, or a loose air hose', 'Can the sensor be cleaned first?'];
const COOLSENSE = ['Coolant temperature sensor', 'soon', 'The car can’t read how hot the engine is, so the gauge may be wrong.', 'A failing sensor, or its wiring', 'Did you confirm the engine isn’t really overheating?'];
const OILP = ['Oil pressure reading', 'stop', 'Either the oil pressure is off or its sensor is. Low oil pressure can ruin an engine fast.', 'Low oil, a failing sensor, or a worn oil pump', 'Did you measure the oil pressure with a gauge?'];
const TALK = ['Computers not talking', 'soon', 'One of the car’s computers stopped answering another. It can be as simple as a weak battery.', 'A weak battery, a loose connector, or a failed module', 'Did you test the battery and connections before suggesting a new module?'];

const CODES = {
  P0010: VVT, P0011: VVT, P0012: VVT, P0013: VVT, P0014: VVT, P0021: VVT, P0022: VVT,
  P0016: ['Timing out of step', 'stop', 'Two parts that must turn together don’t line up. If the timing chain or belt slips further, it can wreck the engine.', 'A stretched timing chain, low oil, or a faulty sensor', 'Did you check the timing chain itself, not only the sensor?'],
  P0100: AIRFLOW, P0101: AIRFLOW, P0102: AIRFLOW, P0103: AIRFLOW, P0106: AIRFLOW, P0107: AIRFLOW, P0108: AIRFLOW, P0110: AIRFLOW, P0111: AIRFLOW, P0112: AIRFLOW, P0113: AIRFLOW,
  P0115: COOLSENSE, P0116: COOLSENSE, P0117: COOLSENSE, P0118: COOLSENSE,
  P0120: THROTTLE, P0121: THROTTLE, P0122: THROTTLE, P0123: THROTTLE, P0220: THROTTLE, P0221: THROTTLE, P2135: THROTTLE, P2138: THROTTLE,
  P0125: ['Engine slow to warm up', 'soon', 'The engine isn’t reaching the right temperature. You may have weak cabin heat and use more gas.', 'A thermostat stuck open, or low coolant', 'Did you check the coolant level first?'],
  P0128: ['Engine running too cool', 'soon', 'The engine isn’t reaching the right temperature. You may have weak cabin heat and use more gas.', 'A thermostat stuck open, or low coolant', 'Did you check the coolant level first?'],
  P0130: O2, P0131: O2, P0132: O2, P0133: O2, P0134: O2, P0136: O2, P0137: O2, P0138: O2, P0140: O2, P0150: O2, P0151: O2, P0152: O2, P0153: O2, P0154: O2, P0156: O2, P0157: O2, P0158: O2, P2195: O2, P2196: O2, P2270: O2, P2271: O2,
  P0030: HEATER, P0031: HEATER, P0032: HEATER, P0036: HEATER, P0037: HEATER, P0038: HEATER, P0053: HEATER, P0135: HEATER, P0141: HEATER, P0155: HEATER, P0161: HEATER,
  P0171: LEAN, P0174: LEAN, P2187: LEAN, P2189: LEAN, P0172: RICH, P0175: RICH,
  P0217: ['Engine overheated', 'stop', 'The engine got hotter than it should. Driving it hot can ruin it.', 'Low coolant, a stuck thermostat, or a failed water pump or fan', 'Where did the coolant go, and did the heat damage anything?'],
  P0218: ['Transmission overheated', 'stop', 'The transmission fluid got too hot, which wears the transmission out fast.', 'Low fluid, heavy towing, or a blocked cooler', 'What’s the fluid level and condition?'],
  P0234: ['Turbo pushing too hard', 'stop', 'The turbo is making more pressure than the engine should take.', 'A stuck wastegate, or a sensor fault', 'Did you check the wastegate and its hoses?'],
  P0299: ['Turbo not pushing enough', 'soon', 'The turbo isn’t making full pressure, so the car feels slow.', 'A leaking hose, a stuck wastegate, or a worn turbo', 'Did you check the hoses before suggesting a new turbo?'],
  P0316: ['Misfire at startup', 'soon', 'The engine stumbled in its first moments running.', 'Spark plugs, ignition coils, or a fuel problem', 'Which cylinder is it, and did you swap coils to test it?'],
  P0325: ['Knock sensor', 'soon', 'The sensor that listens for harmful engine knock isn’t reporting right.', 'A failing sensor, or its wiring', 'Is the engine actually knocking, or is it only the sensor?'],
  P0335: CRANK, P0336: CRANK, P0340: CRANK, P0341: CRANK,
  P0401: EGR, P0402: EGR, P0403: EGR, P0404: EGR,
  P0410: ['Extra air pump for cold starts', 'fine', 'A pump that cleans up the exhaust on cold starts isn’t working. The car drives normally.', 'A failed pump, valve or relay', 'Is it the pump, the valve or just the relay?'],
  P0411: ['Extra air pump for cold starts', 'fine', 'A pump that cleans up the exhaust on cold starts isn’t working. The car drives normally.', 'A failed pump, valve or relay', 'Is it the pump, the valve or just the relay?'],
  P0420: CAT, P0430: CAT,
  P0440: EVAP, P0441: EVAP, P0442: EVAP, P0443: EVAP, P0446: EVAP, P0449: EVAP, P0451: EVAP, P0452: EVAP, P0453: EVAP, P0455: EVAP, P0456: EVAP, P0496: EVAP,
  P0457: ['Gas cap loose or missing', 'fine', 'The car noticed fuel vapor escaping, most likely at the gas cap.', 'A loose, cracked or missing gas cap', 'I tightened the cap. Can you clear the code and see if it comes back?'],
  P0460: ['Fuel gauge reading', 'fine', 'The fuel gauge may be wrong, so don’t trust it to tell you when you’re low.', 'A worn sensor in the fuel tank', 'Is it the sensor, the wiring or the gauge?'],
  P0461: ['Fuel gauge reading', 'fine', 'The fuel gauge may be wrong, so don’t trust it to tell you when you’re low.', 'A worn sensor in the fuel tank', 'Is it the sensor, the wiring or the gauge?'],
  P0480: ['Cooling fan', 'soon', 'The fan that cools the engine may not switch on. Watch the temperature gauge in slow traffic.', 'A failed fan, relay or fuse', 'Did you check the relay and fuse before the fan?'],
  P0500: ['Speed sensor', 'soon', 'The car isn’t sure how fast it’s going. The speedometer, shifting or cruise control may act up.', 'A failing sensor, or its wiring', 'Which sensor is it, and did you check the wiring?'],
  P0505: IDLE, P0506: IDLE, P0507: IDLE,
  P0520: OILP, P0521: OILP, P0522: OILP, P0523: OILP, P0524: OILP,
  P0562: ['Low battery voltage', 'soon', 'The car isn’t getting enough power. It may not start next time.', 'A weak battery, a failing alternator, or a loose cable', 'Can I see test results for both the battery and the alternator?'],
  P0563: ['Battery voltage too high', 'soon', 'The car is getting too much power, which can damage electronics.', 'A failing alternator or voltage regulator', 'What voltage did you measure with the engine running?'],
  P0601: ['Car computer fault', 'soon', 'The engine computer found a problem in itself.', 'A weak battery, a needed software update, or a failed computer', 'Is there a software update to try before replacing it?'],
  P0606: ['Car computer fault', 'soon', 'The engine computer found a problem in itself.', 'A weak battery, a needed software update, or a failed computer', 'Is there a software update to try before replacing it?'],
  P0700: ['Transmission has its own code', 'soon', 'This one only says that the transmission computer stored another code. That second code is the one that matters.', 'Many things, so get the other code read', 'What other codes are stored in the transmission computer?'],
  P0715: GEAR, P0720: GEAR, P0730: GEAR, P0731: GEAR, P0732: GEAR, P0733: GEAR, P0734: GEAR, P0740: GEAR, P0741: GEAR, P0750: GEAR, P0755: GEAR, P0776: GEAR, P0841: GEAR, P0868: GEAR,
  P0A80: ['Hybrid battery worn', 'soon', 'The hybrid battery is weak. The car may still drive but use more gas and lose power.', 'An aging battery pack, or a few weak cells', 'Is it under the hybrid battery warranty? Those often run 8 years or longer.'],
  U0100: TALK, U0101: TALK, U0121: TALK, U0140: TALK,
};

const AREAS = {
  P: ['Engine or transmission', 'It’s about how the car runs or shifts.'],
  B: ['Body', 'It’s about things like airbags, seats, windows or climate control.'],
  C: ['Chassis', 'It’s about things like brakes, steering or suspension.'],
  U: ['Network', 'It’s about the car’s computers talking to each other.'],
};

export function lookUpCode(raw) {
  const code = raw.toUpperCase().replace(/[\s-]/g, '').replace(/^([PBCU])O/, '$10');
  if (!/^[PBCU][0-3][0-9A-F]{3}$/.test(code)) return null;
  const misfire = code.match(/^P03(0\d|1[0-2])$/);
  const row = misfire ? ['Engine misfire', 'stop', `${misfire[1] === '00' ? 'More than one cylinder is' : `Cylinder ${Number(misfire[1])} is`} not burning its fuel right, so the engine shakes or loses power. If the check engine light is flashing, stop driving: raw fuel can wreck the catalytic converter.`, 'Worn spark plugs, a failed ignition coil, or a fuel injector', 'Did you swap the coil to another cylinder to see if the misfire moves?'] : CODES[code];
  if (row) return { code, known: true, name: row[0], tone: row[1], what: row[2], causes: row[3], ask: row[4] };
  const [area, about] = AREAS[code[0]];
  const maker = code[1] === '1' || (code[0] !== 'P' && code[1] === '2') || /^P3[0-3]/.test(code);
  return { code, known: false, name: `${area} code`, tone: 'soon', what: `This one isn’t in our list yet. ${about}${maker ? ' Its meaning depends on who made the car.' : ''}`, causes: '', ask: `What does ${code} mean on my car, and what did you test to find the cause?` };
}

/* ---------- Climate ----------
   STAND-IN DATA. These 0 to 3 scores are rough guesses by state, made to show the idea.
   Replace RISK with real numbers per ZIP code when the GIS data is ready: nothing else
   has to change as long as risksFor(zip) still returns { heat, sun, salt, cold }. */

export const RISKS = {
  heat: { name: 'Heat', key: 'battery', why: 'Long hot summers wear a battery out early.' },
  sun: { name: 'Sun', key: 'wipers', why: 'Strong sun dries out the rubber before the rain comes back.' },
  salt: { name: 'Road salt', key: 'rinse', why: 'Winter road salt sits under the car and starts rust.' },
  cold: { name: 'Deep cold', key: 'battery', why: 'Deep cold is when a weak battery gives up.' },
};

// state: [name, map column, map row, heat, sun, salt, cold]
export const STATES = {
  AK: ['Alaska', 0, 0, 0, 0, 1, 3], ME: ['Maine', 10, 0, 0, 0, 3, 3],
  VT: ['Vermont', 9, 1, 0, 0, 3, 3], NH: ['New Hampshire', 10, 1, 0, 0, 3, 3],
  WA: ['Washington', 0, 2, 0, 1, 1, 1], ID: ['Idaho', 1, 2, 1, 2, 1, 2], MT: ['Montana', 2, 2, 0, 1, 1, 3], ND: ['North Dakota', 3, 2, 0, 1, 2, 3], MN: ['Minnesota', 4, 2, 0, 0, 3, 3], IL: ['Illinois', 5, 2, 1, 1, 3, 2], WI: ['Wisconsin', 6, 2, 0, 0, 3, 3], MI: ['Michigan', 7, 2, 0, 0, 3, 2], NY: ['New York', 8, 2, 0, 0, 3, 2], RI: ['Rhode Island', 9, 2, 0, 0, 3, 1], MA: ['Massachusetts', 10, 2, 0, 0, 3, 2],
  OR: ['Oregon', 0, 3, 0, 1, 0, 1], NV: ['Nevada', 1, 3, 3, 3, 0, 1], WY: ['Wyoming', 2, 3, 0, 2, 1, 3], SD: ['South Dakota', 3, 3, 1, 1, 2, 3], IA: ['Iowa', 4, 3, 1, 1, 3, 3], IN: ['Indiana', 5, 3, 1, 1, 3, 2], OH: ['Ohio', 6, 3, 1, 0, 3, 2], PA: ['Pennsylvania', 7, 3, 1, 0, 3, 2], NJ: ['New Jersey', 8, 3, 1, 1, 2, 1], CT: ['Connecticut', 9, 3, 0, 0, 3, 2],
  CA: ['California', 0, 4, 2, 3, 0, 0], UT: ['Utah', 1, 4, 2, 3, 2, 2], CO: ['Colorado', 2, 4, 1, 3, 1, 2], NE: ['Nebraska', 3, 4, 1, 1, 2, 2], MO: ['Missouri', 4, 4, 2, 1, 2, 1], KY: ['Kentucky', 5, 4, 1, 1, 2, 1], WV: ['West Virginia', 6, 4, 1, 0, 3, 1], VA: ['Virginia', 7, 4, 1, 1, 1, 1], MD: ['Maryland', 8, 4, 1, 1, 2, 1], DE: ['Delaware', 9, 4, 1, 1, 2, 1],
  AZ: ['Arizona', 1, 5, 3, 3, 0, 0], NM: ['New Mexico', 2, 5, 2, 3, 0, 1], KS: ['Kansas', 3, 5, 2, 2, 1, 2], AR: ['Arkansas', 4, 5, 2, 1, 0, 0], TN: ['Tennessee', 5, 5, 2, 1, 1, 1], NC: ['North Carolina', 6, 5, 2, 1, 1, 0], SC: ['South Carolina', 7, 5, 3, 2, 0, 0], DC: ['Washington, DC', 8, 5, 2, 1, 2, 1],
  OK: ['Oklahoma', 3, 6, 3, 2, 1, 1], LA: ['Louisiana', 4, 6, 3, 2, 0, 0], MS: ['Mississippi', 5, 6, 3, 2, 0, 0], AL: ['Alabama', 6, 6, 3, 2, 0, 0], GA: ['Georgia', 7, 6, 3, 2, 0, 0],
  HI: ['Hawaii', 0, 7, 2, 3, 0, 0], TX: ['Texas', 3, 7, 3, 3, 0, 0], FL: ['Florida', 8, 7, 3, 3, 0, 0],
};

// First three ZIP digits where each state's range starts.
const ZIPS = '000NY 006PR 010MA 028RI 030NH 039ME 050VT 060CT 070NJ 100NY 150PA 197DE 200DC 206MD 220VA 247WV 270NC 290SC 300GA 320FL 350AL 370TN 386MS 398GA 400KY 430OH 460IN 480MI 500IA 530WI 550MN 570SD 580ND 590MT 600IL 630MO 660KS 680NE 700LA 716AR 730OK 750TX 800CO 820WY 832ID 840UT 850AZ 870NM 885TX 889NV 900CA 967HI 969GU 970OR 980WA 995AK'
  .split(' ').map(x => [x.slice(0, 3), x.slice(3)]);

export const stateOf = zip => { const s = ZIPS.filter(([from]) => from <= String(zip || '').slice(0, 3)).at(-1)?.[1]; return STATES[s] ? s : null; };

export function risksFor(zip) {
  const row = STATES[stateOf(zip)] || ['', 0, 0, 2, 2, 0, 0];
  return { heat: row[3], sun: row[4], salt: row[5], cold: row[6] };
}

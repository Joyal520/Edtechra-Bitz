import { KnowledgeBitzFact } from './knowledgeBitzTypes';

const CREATED_AT = '2026-12-24T00:00:00.000Z';

export const KNOWLEDGE_BITZ_FACTS_PART_1: Omit<KnowledgeBitzFact, 'thumbnail_url'>[] = [
  // =========================================================================
  // 1. 🔬 Science Wonders (1–10)
  // =========================================================================
  {
    id: 'kb-001',
    number: 1,
    category_id: 'science-wonders',
    title: 'Can Water Boil and Freeze at the Same Time?',
    quick_fact:
      'Water can boil and freeze at the same time under special pressure and temperature conditions. This happens at the triple point, where solid, liquid, and gas can exist together.',
    learn_more: `Imagine water boiling while ice is still forming! This can happen at a special condition called the triple point.
First, water must be kept at a very exact temperature.
Second, the pressure must also be carefully controlled.
Third, ice, liquid water, and water vapour can then exist together in balance.
This does not happen in an ordinary kitchen, because normal air pressure is not right for it. Scientists use the triple point to study matter and make accurate temperature measurements.
This shows how pressure changes the states of water around us.`,
    image_search_keywords: 'ice water steam boiling science',
    created_at: CREATED_AT
  },
  {
    id: 'kb-002',
    number: 2,
    category_id: 'science-wonders',
    title: 'Why Does Metal Feel Colder Than Wood?',
    quick_fact:
      'Metal feels colder than wood because it takes heat from your hand much faster. Both may be the same room temperature, but metal carries heat away more quickly than wood.',
    learn_more: `Imagine touching two objects that have been in the same room, yet one feels much colder!
Metal and wood may have the same temperature.
First, metal carries heat away from your skin quickly.
Second, wood is a poor conductor, so it takes heat more slowly.
Third, your skin senses the speed of heat moving, not just the object's temperature.
That is why a metal spoon can feel colder than a wooden spoon beside it. Neither object needs to be colder.
This simple test teaches us about heat transfer.
That is why metal feels colder than wood at the same temperature.`,
    image_search_keywords: 'metal spoon wooden spoon kitchen',
    created_at: CREATED_AT
  },
  {
    id: 'kb-003',
    number: 3,
    category_id: 'science-wonders',
    title: 'Can Fire Exist Without Oxygen?',
    quick_fact:
      'Some fires can burn without the oxygen in air. They use other chemicals that supply oxygen or help the burning reaction continue. This is why some materials sometimes burn underwater.',
    learn_more: `Can a fire burn without the oxygen in the air? Surprisingly, some flames can!
First, burning needs fuel and a chemical reaction that releases energy.
Second, many fires use oxygen from the air, but some chemicals can provide another oxidiser.
Third, special reactions can therefore continue in places where ordinary flames would go out.
This does not mean fire can burn without any oxidising substance. For example, certain materials can burn underwater when the right chemicals are present. Scientists study these reactions for safety and engineering.
Fire needs fuel and an oxidiser, which may come from chemicals other than air.`,
    image_search_keywords: 'bright fire flame spark dark',
    created_at: CREATED_AT
  },
  {
    id: 'kb-004',
    number: 4,
    category_id: 'science-wonders',
    title: 'Why Does Lightning Look Like a Giant Flash?',
    quick_fact:
      'A lightning flash heats the air around it extremely quickly. The hot air expands with a sudden shock, creating thunder. The bright flash is the electrical energy we see clearly.',
    learn_more: `A lightning flash can light up the sky in a split second. But why is it so bright?
First, a powerful electrical discharge moves through the air.
Second, it heats the air to an extremely high temperature.
Third, the hot air gives off intense light as the energy spreads along the lightning channel.
The air then expands very quickly, producing a shock wave that we hear as thunder. A flash may look like one bright line, but it can branch into many paths. Lightning is a natural electrical event.
That is why lightning shines brightly and heats the surrounding air.`,
    image_search_keywords: 'lightning storm night sky thunder',
    created_at: CREATED_AT
  },
  {
    id: 'kb-005',
    number: 5,
    category_id: 'science-wonders',
    title: 'Can Scientists Turn Liquid into Glass?',
    quick_fact:
      'Scientists can turn some liquids into glass by cooling them so quickly that their particles cannot form crystals. The result is a solid with a disordered structure, like ordinary glass.',
    learn_more: `Can a liquid become glass without turning into crystals? Yes, some liquids can!
First, their particles normally move around freely.
Second, if the liquid cools very quickly, the particles may not have enough time to arrange themselves into an orderly crystal pattern.
Third, the material becomes a hard solid with a disordered structure.
This is called an amorphous solid. Ordinary window glass is a familiar example. Scientists use special cooling methods to make and study different glassy materials. The process depends on the material and how quickly it cools.
This is how some liquids become glass without forming crystals.`,
    image_search_keywords: 'glass blowing molten glass laboratory',
    created_at: CREATED_AT
  },
  {
    id: 'kb-006',
    number: 6,
    category_id: 'science-wonders',
    title: 'Why Does Popcorn Explode?',
    quick_fact:
      'Popcorn kernels contain a little water inside a hard shell. When heated, the water becomes steam and pressure builds. The shell breaks, and the soft inside quickly turns outward quickly.',
    learn_more: `A popcorn kernel can suddenly explode into a fluffy snack! What causes this tiny blast?
First, each kernel has a hard outer shell and a small amount of water inside.
Second, heating turns the water into steam, so pressure rises inside the kernel.
Third, when the shell breaks, the hot soft starch expands and cools into the familiar popcorn shape.
Not every kernel pops; some may have damaged shells or too little water. Popcorn is a small lesson in pressure and heat.
Remember, steam pressure makes each hard kernel burst open, creating the fluffy snack we enjoy at home together.`,
    image_search_keywords: 'popcorn kernels popping bowl',
    created_at: CREATED_AT
  },
  {
    id: 'kb-007',
    number: 7,
    category_id: 'science-wonders',
    title: 'Can Sound Travel Through Water?',
    quick_fact:
      'Sound travels through water, and it often travels faster there than through air. Water particles are close together, so they pass sound vibrations along very well indeed.',
    learn_more: `Could you hear a sound underwater? Yes, sound travels through water very well.
First, sound is a vibration that moves from particle to particle.
Second, water particles are close together, so they pass these vibrations along efficiently.
Third, sound usually travels faster in water than in air because water is less easy to compress.
Whales and dolphins use sound to communicate, and ships can use sound signals to explore underwater surroundings. Sound does not travel through empty space because there are no particles to carry the vibrations.
Sound carries messages underwater well.`,
    image_search_keywords: 'underwater water ripples blue ocean',
    created_at: CREATED_AT
  },
  {
    id: 'kb-008',
    number: 8,
    category_id: 'science-wonders',
    title: 'Why Do Magnets Attract Some Metals?',
    quick_fact:
      'Magnets attract materials such as iron, nickel, and cobalt. Inside these metals, tiny magnetic regions can line up. When many regions point the same way, the material is strongly magnetic.',
    learn_more: `Why does a magnet pull some metals but ignore others? The answer is inside the material.
First, iron, nickel, and cobalt can show strong magnetic behaviour.
Second, each contains tiny regions that act like small magnets.
Third, in a suitable material, many of these regions can line up and create a strong overall magnetic effect.
Most metals, such as copper and aluminium, are not strongly attracted to an ordinary magnet. The material's structure matters more than its shiny appearance. This is why a magnet can pick up an iron nail but not every metal object.
Atoms decide how metals respond.`,
    image_search_keywords: 'magnet iron filings metal science',
    created_at: CREATED_AT
  },
  {
    id: 'kb-009',
    number: 9,
    category_id: 'science-wonders',
    title: 'Can Light Bend Around Objects?',
    quick_fact:
      'Light can bend around the edges of objects. This effect is called diffraction. It is easiest to notice when light passes through a small opening or around a tiny edge.',
    learn_more: `Can light travel around a tiny object instead of making a perfectly sharp shadow? Yes!
First, light behaves like a wave.
Second, when it passes an edge or a very small opening, it can spread and bend slightly; this is called diffraction.
Third, the effect becomes easier to see when the opening or obstacle is close in size to the light's wavelength.
Diffraction is important in science and technology, including microscopes and optical instruments.
Diffraction shows light can spread around tiny edges in surprising and beautiful ways to our eyes.`,
    image_search_keywords: 'light prism rainbow diffraction beam',
    created_at: CREATED_AT
  },
  {
    id: 'kb-010',
    number: 10,
    category_id: 'science-wonders',
    title: 'What Is the Coldest Thing in the Universe?',
    quick_fact:
      'One of the coldest natural places is the Boomerang Nebula. Its gas is about one degree above absolute zero, making it colder than the background temperature of deep outer space.',
    learn_more: `Can a place in space be colder than the space around it? Yes.
The Boomerang Nebula is one of the coldest known natural places.
First, it is a cloud of gas flowing away from a dying star.
Second, the gas expands as it moves outward, and expansion can cool it.
Third, measurements show that parts of this nebula are about one degree above absolute zero, colder than the cosmic microwave background.
Absolute zero is the lowest possible temperature, but the nebula does not reach it. This distant cloud helps scientists study how stars change.
The nebula is remarkably cold indeed.`,
    image_search_keywords: 'nebula space stars cosmic blue',
    created_at: CREATED_AT
  },

  // =========================================================================
  // 2. 🌍 Nature & Earth (11–20)
  // =========================================================================
  {
    id: 'kb-011',
    number: 11,
    category_id: 'nature-earth',
    title: 'Why Does the Earth Have Different Colours?',
    quick_fact:
      'Earth has many colours because of its different natural materials. Oceans look blue, forests look green, deserts look brown, and snow-covered places look white from space.',
    learn_more: `Have you ever wondered why our planet looks like a beautiful painting from space?
First, oceans often look blue because water absorbs and scatters sunlight in different ways.
Second, forests look green because plants contain a substance called chlorophyll, which helps them make food using sunlight.
Third, deserts often look brown or yellow because of sand, rocks, and dry soil. Snow and ice make some places look white.
Clouds also add white patterns across the planet.
Earth has many colours because it contains different materials, plants, water, and natural landscapes. Our planet is truly colourful!`,
    image_search_keywords: 'planet earth from space continents ocean',
    created_at: CREATED_AT
  },
  {
    id: 'kb-012',
    number: 12,
    category_id: 'nature-earth',
    title: 'Can a Lake Explode?',
    quick_fact:
      'Some deep lakes contain large amounts of trapped carbon dioxide gas. If the gas suddenly escapes, it can create a dangerous cloud that spreads across nearby land.',
    learn_more: `Can a quiet lake suddenly become dangerous? Surprisingly, yes!
First, some deep volcanic lakes collect carbon dioxide gas from underground sources.
Second, the gas can stay trapped in deep water under high pressure.
Third, if the water suddenly moves and pressure drops, large amounts of gas may escape into the air. This event is called a limnic eruption.
The gas can spread near the ground and push away the oxygen in the air. People and animals nearby may struggle to breathe.
Some lakes can be dangerous even when their surfaces look completely peaceful.`,
    image_search_keywords: 'volcanic crater lake mountains',
    created_at: CREATED_AT
  },
  {
    id: 'kb-013',
    number: 13,
    category_id: 'nature-earth',
    title: 'Why Do Some Beaches Glow at Night?',
    quick_fact:
      'Some beaches glow blue at night because of tiny sea organisms called dinoflagellates. They produce light when disturbed by waves, boats, or people moving through the water.',
    learn_more: `Imagine walking along a beach and seeing the waves shine bright blue!
First, some tiny sea organisms called dinoflagellates live in ocean water.
Second, these organisms can produce light through a natural process called bioluminescence.
Third, when waves move or people disturb the water, these tiny organisms may create beautiful blue flashes.
This light is a way some organisms respond to changes around them. The effect is not seen on every beach because these organisms need suitable conditions.
Nature can turn an ordinary beach into a magical light show!`,
    image_search_keywords: 'bioluminescent beach glowing blue night waves',
    created_at: CREATED_AT
  },
  {
    id: 'kb-014',
    number: 14,
    category_id: 'nature-earth',
    title: 'Is There a Waterfall Under the Ocean?',
    quick_fact:
      'The ocean has underwater waterfalls! They form when cold, salty water sinks below warmer, lighter water. Some create huge underwater currents that move through deep ocean areas.',
    learn_more: `Did you know that some of the world's biggest waterfalls are hidden underwater?
First, seawater can have different temperatures and salt levels.
Second, cold and salty water is usually denser than warm, less salty water, so it can sink.
Third, when this heavy water moves down the underwater slopes, it creates currents that look like waterfalls.
One famous example is found near the Denmark Strait between Greenland and Iceland. It is much larger than many waterfalls on land.
The ocean holds amazing secrets beneath its surface!`,
    image_search_keywords: 'deep blue ocean water aerial',
    created_at: CREATED_AT
  },
  {
    id: 'kb-015',
    number: 15,
    category_id: 'nature-earth',
    title: 'Can It Rain Animals?',
    quick_fact:
      'Reports of fish and frogs falling from the sky exist. Strong waterspouts or storms may lift small animals from water and carry them before dropping them elsewhere.',
    learn_more: `Can animals really fall from the sky like rain? There are reports of this strange event!
First, strong winds and waterspouts can lift small animals from shallow water.
Second, these winds may carry fish or frogs over some distance.
Third, when the wind becomes weaker, the animals may fall back to the ground with rain.
People have reported such events in different parts of the world. However, scientists cannot confirm the cause of every report.
Although it sounds unbelievable, strong weather can move small animals through the air. Nature can surprise us!`,
    image_search_keywords: 'waterspout tornado ocean storm clouds',
    created_at: CREATED_AT
  },
  {
    id: 'kb-016',
    number: 16,
    category_id: 'nature-earth',
    title: 'Why Does the Sahara Desert Have Snow Sometimes?',
    quick_fact:
      'The Sahara Desert can sometimes receive snow. Cold winter air and the right weather conditions can bring snowfall to parts of this hot, dry desert.',
    learn_more: `Would you believe that snow can sometimes cover parts of the Sahara Desert?
First, the Sahara is very hot during many days, but winter nights can become very cold.
Second, when cold air meets enough moisture, snow can form under the right conditions.
Third, places with higher ground, such as areas near the Atlas Mountains, may experience snowfall.
Snow in the Sahara is rare, but it has happened several times. The white snow creates a beautiful contrast against the golden sand.
Even the world's largest hot desert can sometimes become a winter wonderland!`,
    image_search_keywords: 'desert sand dunes sahara landscape',
    created_at: CREATED_AT
  },
  {
    id: 'kb-017',
    number: 17,
    category_id: 'nature-earth',
    title: 'Can Trees Live for Thousands of Years?',
    quick_fact:
      'Some trees can live for thousands of years. Ancient bristlecone pines in the United States are among the oldest known non-clonal trees, surviving harsh conditions for centuries.',
    learn_more: `Imagine standing beside a tree that was alive thousands of years ago!
First, some tree species can survive for an extremely long time.
Second, bristlecone pines grow in dry mountain areas of the United States, where life is difficult.
Third, their slow growth and strong natural protection help them survive harsh conditions.
Some of these trees are more than 4,000 years old. They have lived through many changes in the world, including different climates and human generations.
Ancient trees are living records of Earth's history. They remind us how powerful and patient nature can be.`,
    image_search_keywords: 'ancient pine tree mountain forest',
    created_at: CREATED_AT
  },
  {
    id: 'kb-018',
    number: 18,
    category_id: 'nature-earth',
    title: 'Why Do Rivers Sometimes Change Colour?',
    quick_fact:
      'Rivers can change colour because of minerals, mud, tiny plants, and pollution. Heavy rain can also carry soil into rivers, making their water look brown.',
    learn_more: `Have you ever seen a river that suddenly changed its colour?
First, heavy rain can wash soil and mud from the land into rivers, making the water brown.
Second, tiny plants called algae can grow in water and sometimes make it look green.
Third, minerals and natural materials can give rivers unusual colours, such as red or yellow.
Human activities can also change river colours through pollution. A colour change may be natural, but it can sometimes warn us about water problems.
Rivers change colour for many reasons, and scientists study these changes to understand our environment.`,
    image_search_keywords: 'colorful river aerial landscape nature',
    created_at: CREATED_AT
  },
  {
    id: 'kb-019',
    number: 19,
    category_id: 'nature-earth',
    title: 'What Happens When Two Oceans Meet?',
    quick_fact:
      'When different ocean waters meet, they may look like separate colours. Differences in temperature, salt, and tiny particles can create visible boundaries, but the waters still mix.',
    learn_more: `Have you ever seen two different colours of ocean water meeting without mixing immediately?
First, ocean water can have different temperatures and salt levels.
Second, rivers, ocean currents, and tiny particles can change the colour of the water.
Third, these differences can create visible lines where two water masses meet. However, they are not completely separate walls. The waters continue to mix over time.
These boundaries are sometimes easy to see from boats or satellites.
The meeting of ocean waters shows how complex and beautiful our planet's oceans can be!`,
    image_search_keywords: 'ocean sea waves meeting blue green aerial',
    created_at: CREATED_AT
  },
  {
    id: 'kb-020',
    number: 20,
    category_id: 'nature-earth',
    title: 'Can a Desert Turn Green Again?',
    quick_fact:
      'Some deserts can become greener when rainfall increases. With enough water, plants can grow, flowers can appear, and dry land can support more wildlife.',
    learn_more: `Can a dry desert become a green landscape again? Yes, under the right conditions!
First, rainfall gives seeds and plants the water they need to grow.
Second, suitable soil and healthy plant life help support more vegetation.
Third, some animals return when food and water become available. People can also restore dry land by planting suitable trees and protecting the soil.
However, not every desert can become a forest. Climate, water supply, and soil conditions are important.
Nature can change over time, and careful human action can help damaged land become healthy again.`,
    image_search_keywords: 'desert oasis green plants flowers rain',
    created_at: CREATED_AT
  },

  // =========================================================================
  // 3. 🚀 Space & Universe (21–30)
  // =========================================================================
  {
    id: 'kb-021',
    number: 21,
    category_id: 'space-universe',
    title: 'What Happens If You Fall Into a Black Hole?',
    quick_fact:
      'A black hole has gravity so strong that even light cannot escape from inside its event horizon. Anything crossing this boundary cannot return to the outside universe.',
    learn_more: `Imagine falling into a place where even light cannot escape!
First, a black hole has extremely strong gravity because a large amount of matter is packed into a small space.
Second, its event horizon is a boundary beyond which nothing can escape, not even light.
Third, if you fell towards a black hole, gravity could stretch your body like a long piece of spaghetti. Scientists call this effect spaghettification.
Black holes are among the strangest objects in space. They remind us that the universe still holds many secrets waiting to be discovered.`,
    image_search_keywords: 'black hole space galaxy universe',
    created_at: CREATED_AT
  },
  {
    id: 'kb-022',
    number: 22,
    category_id: 'space-universe',
    title: 'Can You Hear Sounds in Space?',
    quick_fact:
      'Space is almost empty, so ordinary sound cannot travel through it. Sound needs particles to carry vibrations. Astronauts communicate using radios because sound cannot travel through space.',
    learn_more: `Imagine watching a huge explosion in space but hearing absolutely nothing!
First, sound is a vibration that needs particles to travel from one place to another.
Second, space is almost empty, so there are not enough particles to carry ordinary sound waves.
Third, astronauts use radios to talk because radio waves can travel through the empty space between them.
However, sound can travel inside spacecraft because they contain air. Scientists can also change signals from space into sounds that humans can hear.
Space may look noisy in films, but real space is mostly silent!`,
    image_search_keywords: 'astronaut outer space earth floating',
    created_at: CREATED_AT
  },
  {
    id: 'kb-023',
    number: 23,
    category_id: 'space-universe',
    title: 'Is There a Planet Made of Diamonds?',
    quick_fact:
      'Scientists have studied planets that may contain large amounts of carbon. Under extreme pressure, carbon can form diamonds. However, no planet made entirely of diamonds is confirmed.',
    learn_more: `What if you could find a planet filled with diamonds?
First, diamonds are made from carbon, an element found in many places in the universe.
Second, scientists study distant planets that may have large amounts of carbon.
Third, extreme pressure and temperature inside some planets may allow carbon to form diamond-like materials.
One famous example is the planet 55 Cancri e, which was once suggested to have a carbon-rich interior. However, scientists still study its true structure.
The universe may contain unusual materials, but a planet made entirely of diamonds remains unconfirmed.`,
    image_search_keywords: 'diamond crystal sparkle blue light',
    created_at: CREATED_AT
  },
  {
    id: 'kb-024',
    number: 24,
    category_id: 'space-universe',
    title: 'Why Does the Moon Follow Us?',
    quick_fact:
      'The Moon does not really follow you. It is very far away, so its position seems almost unchanged as you move. Nearby objects appear to move much faster.',
    learn_more: `Have you ever felt that the Moon was following you on your journey home?
First, the Moon is very far away from Earth, about 384,400 kilometres on average.
Second, when you move, nearby trees and buildings seem to move quickly behind you.
Third, the Moon is so far away that its position appears almost unchanged. This creates the feeling that it is following you.
The Moon is not moving with you. It is travelling around Earth in its own orbit.
Sometimes, distance can trick our eyes and make ordinary things look mysterious!`,
    image_search_keywords: 'full moon night sky trees silhouette',
    created_at: CREATED_AT
  },
  {
    id: 'kb-025',
    number: 25,
    category_id: 'space-universe',
    title: 'Can You Walk on Jupiter?',
    quick_fact:
      'You cannot walk on Jupiter because it is a giant gas planet without a solid surface like Earth. Its deep atmosphere has powerful winds and extreme pressure.',
    learn_more: `Would you like to walk on the biggest planet in our Solar System?
First, Jupiter is a gas giant made mostly of hydrogen and helium.
Second, it does not have a solid surface like Earth where you could stand.
Third, its atmosphere has powerful winds, huge storms, and pressure that increases deeper inside the planet.
Jupiter also has a giant storm called the Great Red Spot. It has been observed for hundreds of years.
Jupiter is an amazing world, but it is not a place where humans can walk!`,
    image_search_keywords: 'jupiter planet space solar system',
    created_at: CREATED_AT
  },
  {
    id: 'kb-026',
    number: 26,
    category_id: 'space-universe',
    title: 'What Happens When Two Galaxies Collide?',
    quick_fact:
      'When two galaxies collide, their stars usually pass without hitting each other because space is enormous. Their gravity changes their shapes, and they may eventually form one galaxy.',
    learn_more: `Imagine two giant cities in space slowly moving into each other!
First, galaxies contain billions of stars, planets, gas, and dust.
Second, when galaxies meet, their gravity pulls and stretches them into new shapes.
Third, most stars do not crash into each other because the distances between them are enormous. Over millions or billions of years, the galaxies may join together to form a larger galaxy.
Our Milky Way is expected to merge with the Andromeda Galaxy in the distant future.
Galaxy collisions may look violent, but they are usually very slow events!`,
    image_search_keywords: 'spiral galaxy milky way stars space',
    created_at: CREATED_AT
  },
  {
    id: 'kb-027',
    number: 27,
    category_id: 'space-universe',
    title: 'How Big Is the Universe?',
    quick_fact:
      'The observable universe is about 93 billion light-years wide. A light-year is the distance light travels in one year. The entire universe may be much bigger.',
    learn_more: `Can you imagine a place so big that we cannot see its end?
First, the observable universe is the part of the universe whose light has had time to reach us.
Second, scientists estimate that it is about 93 billion light-years wide.
Third, one light-year is the distance light travels in a year, which is about 9.46 trillion kilometres.
The entire universe may be much larger than the part we can observe. Scientists are still studying its size and shape.
The universe is so enormous that our discoveries may only be the beginning!`,
    image_search_keywords: 'deep space universe stars nebula cosmos',
    created_at: CREATED_AT
  },
  {
    id: 'kb-028',
    number: 28,
    category_id: 'space-universe',
    title: 'Can Stars Disappear?',
    quick_fact:
      'Stars can seem to disappear when they run out of fuel, change their brightness, or explode. Some massive stars may collapse into black holes after their final stages.',
    learn_more: `Have you ever wondered what happens when a star disappears from the sky?
First, stars shine because nuclear reactions inside them release energy.
Second, as stars use their fuel, they change and enter different stages of life.
Third, some massive stars explode as supernovae, while others may collapse into black holes. Smaller stars can become white dwarfs.
Stars do not all die in the same way. Their final stages depend mainly on their mass.
Even stars have a life story, and scientists study them to understand how the universe changes.`,
    image_search_keywords: 'supernova star explosion space night',
    created_at: CREATED_AT
  },
  {
    id: 'kb-029',
    number: 29,
    category_id: 'space-universe',
    title: 'Is There Another Earth Somewhere?',
    quick_fact:
      'Scientists have discovered thousands of planets outside our Solar System. Some are rocky and may have conditions suitable for liquid water, but no second Earth with confirmed life is known.',
    learn_more: `Could there be another planet like Earth somewhere in the universe?
First, planets outside our Solar System are called exoplanets.
Second, scientists have discovered thousands of them using powerful telescopes and other scientific tools.
Third, some exoplanets are rocky and orbit at a distance where liquid water may exist. This is called the habitable zone.
However, being in this zone does not mean that a planet has life. Scientists have not confirmed life beyond Earth.
The search for another Earth continues, and every new discovery brings exciting questions!`,
    image_search_keywords: 'exoplanet planet horizon space sunrise',
    created_at: CREATED_AT
  },
  {
    id: 'kb-030',
    number: 30,
    category_id: 'space-universe',
    title: 'What Would Happen If the Sun Disappeared?',
    quick_fact:
      'If the Sun suddenly disappeared, Earth would remain in darkness after about eight minutes. Its temperature would slowly fall, and plants could no longer make food using sunlight.',
    learn_more: `What would happen if the Sun suddenly disappeared from our Solar System?
First, Earth would not become dark immediately. Sunlight takes about eight minutes to reach us.
Second, without sunlight, plants could no longer make food through photosynthesis. This would affect animals and humans that depend on plants.
Third, Earth would slowly become colder, making life extremely difficult.
The Sun also provides the gravity that keeps Earth in its orbit. Without it, Earth would move away along a different path.
The Sun is not just a bright light. It is essential for life on Earth!`,
    image_search_keywords: 'sun solar flare space eclipse',
    created_at: CREATED_AT
  },

  // =========================================================================
  // 4. 🐾 Animal Kingdom (31–40)
  // =========================================================================
  {
    id: 'kb-031',
    number: 31,
    category_id: 'animal-kingdom',
    title: 'Can Octopuses Recognise Human Faces?',
    quick_fact:
      'Octopuses are very intelligent sea animals. Studies show that some octopuses can recognise individual human caretakers. They may even react differently to different people.',
    learn_more: `Imagine an animal in the ocean that can remember your face!
First, octopuses have large brains and very developed nervous systems for invertebrates.
Second, researchers have found that some octopuses can recognise different human caretakers.
Third, they may behave differently towards people they know. Some may even react differently to people who have treated them in different ways.
Octopuses also solve puzzles, open containers, and explore their surroundings.
These animals are much more intelligent than many people think. The ocean is full of amazing creatures with surprising abilities!`,
    image_search_keywords: 'octopus underwater ocean sea creature',
    created_at: CREATED_AT
  },
  {
    id: 'kb-032',
    number: 32,
    category_id: 'animal-kingdom',
    title: 'Why Do Flamingos Stand on One Leg?',
    quick_fact:
      'Flamingos often stand on one leg to help control heat loss. This position may also help them rest while standing in water for long periods.',
    learn_more: `Have you ever wondered why flamingos often stand on one leg?
First, flamingos spend a lot of time standing in water while looking for food.
Second, standing on one leg may help them keep their body warm by reducing the amount of body exposed to cold water.
Third, their special leg structure allows them to rest while standing without using much muscle energy.
Scientists continue to study exactly how this behaviour works.
Flamingos are not simply trying to look beautiful. Their unusual standing position helps them survive in their natural homes!`,
    image_search_keywords: 'pink flamingo standing one leg water',
    created_at: CREATED_AT
  },
  {
    id: 'kb-033',
    number: 33,
    category_id: 'animal-kingdom',
    title: 'Can Dolphins Call Each Other by Name?',
    quick_fact:
      'Dolphins use special sounds called signature whistles. Each dolphin develops its own whistle, and other dolphins can copy it to communicate with that individual.',
    learn_more: `Did you know that dolphins have their own special sound identities?
First, dolphins make many different sounds to communicate with each other.
Second, each dolphin develops a special sound called a signature whistle.
Third, other dolphins can copy that whistle when they want to communicate with a particular dolphin.
This behaviour is similar to using names when talking to friends. Dolphins also use sounds to share information and stay connected with their groups.
Scientists study these sounds to understand dolphin communication.
The ocean has its own language, and dolphins are some of its most interesting speakers!`,
    image_search_keywords: 'dolphins swimming ocean water blue',
    created_at: CREATED_AT
  },
  {
    id: 'kb-034',
    number: 34,
    category_id: 'animal-kingdom',
    title: 'Which Animal Can Survive Without Its Head?',
    quick_fact:
      'Cockroaches can survive for days or sometimes weeks without their heads. They breathe through small openings in their bodies, not through their mouths or noses.',
    learn_more: `Can you imagine an animal surviving without its head?
First, cockroaches breathe through small openings along the sides of their bodies.
Second, their blood does not carry oxygen in the same way human blood does.
Third, they can continue living for days or sometimes weeks without a head. However, they eventually die because they cannot drink water or eat food.
Their bodies also have nerve centres that control many movements without the brain.
Cockroaches have some surprising survival abilities. They remind us that insects work very differently from humans!`,
    image_search_keywords: 'insect beetle macro nature close up',
    created_at: CREATED_AT
  },
  {
    id: 'kb-035',
    number: 35,
    category_id: 'animal-kingdom',
    title: 'Can Crows Remember Human Faces?',
    quick_fact:
      'Crows can remember human faces. Research shows they may recognise people who threaten them and remember those faces for years, sometimes warning other crows about them.',
    learn_more: `Would you believe that a crow could remember your face for years?
First, crows have excellent memories and are very intelligent birds.
Second, studies show that they can recognise people who have treated them as a threat.
Third, they may warn other crows by making special sounds when they see those people again.
Crows can also use tools to find food and solve simple problems. These abilities help them survive in different environments.
Crows are not ordinary birds. Their memories and problem-solving skills make them some of the most fascinating animals in the world!`,
    image_search_keywords: 'black crow raven bird branch',
    created_at: CREATED_AT
  },
  {
    id: 'kb-036',
    number: 36,
    category_id: 'animal-kingdom',
    title: 'Why Do Cats Bring Dead Animals Home?',
    quick_fact:
      'Cats are natural hunters. Mother cats often bring prey to their kittens as food or teaching material. Some pet cats may show similar behaviour towards their owners.',
    learn_more: `Have you ever received a strange gift from your pet cat?
First, cats are natural hunters, even when they have enough food at home.
Second, mother cats bring captured animals to their kittens to provide food and help them learn hunting skills.
Third, some pet cats may bring their prey home because these natural hunting behaviours remain strong. Scientists cannot say that every cat does this for the same reason.
Cats may be showing natural behaviour rather than trying to upset their owners.
Even a small house cat still carries the instincts of a wild hunter!`,
    image_search_keywords: 'domestic cat hunter alert eyes',
    created_at: CREATED_AT
  },
  {
    id: 'kb-037',
    number: 37,
    category_id: 'animal-kingdom',
    title: 'Can Axolotls Grow New Body Parts?',
    quick_fact:
      'Axolotls are amazing water animals that can regrow lost legs, parts of their tails, and even parts of their hearts and brains without major scars.',
    learn_more: `What if you could grow a new arm after losing one? Some animals can do something similar!
First, axolotls are unusual salamanders that live in water.
Second, they can regrow lost body parts, including legs, tails, and parts of some important organs.
Third, their bodies can repair damaged areas with very little scarring. Scientists study these animals to understand how healing and regeneration work.
Axolotls are especially interesting because they can keep their young-looking features throughout their lives.
These amazing animals may help scientists discover new ways to understand human healing!`,
    image_search_keywords: 'salamander amphibian water nature',
    created_at: CREATED_AT
  },
  {
    id: 'kb-038',
    number: 38,
    category_id: 'animal-kingdom',
    title: 'Why Do Elephants Never Forget?',
    quick_fact:
      'Elephants have large brains and strong memories. They can remember familiar elephants, important places, and water sources, helping them find food and survive difficult conditions.',
    learn_more: `Have you heard that elephants never forget? Their memory skills are truly impressive!
First, elephants have large brains with complex areas that help them learn and remember.
Second, they can recognise other elephants and remember familiar members of their groups.
Third, they may remember important places, such as water sources, even after many years.
These memories help them find food, water, and safe places during difficult times. They also help elephants maintain strong social relationships.
Elephants do not remember everything, but their powerful memories play an important role in their survival!`,
    image_search_keywords: 'elephants herd savanna water wildlife',
    created_at: CREATED_AT
  },
  {
    id: 'kb-039',
    number: 39,
    category_id: 'animal-kingdom',
    title: 'Can Some Animals See Ultraviolet Light?',
    quick_fact:
      'Some animals can see ultraviolet light, which humans cannot normally see. Bees use this ability to find patterns on flowers and locate food more easily.',
    learn_more: `Imagine seeing colours that human eyes cannot normally detect!
First, ultraviolet light is a type of light that humans cannot usually see.
Second, some animals, including bees and certain birds, can detect ultraviolet light.
Third, bees use ultraviolet patterns on flowers to find food. These patterns can guide them towards nectar.
Some flowers may look completely different to bees than they do to humans. Their eyes help them see information that we cannot notice.
The animal world has many hidden colours, and ultraviolet vision helps some creatures explore their environment!`,
    image_search_keywords: 'honey bee flower pollen macro',
    created_at: CREATED_AT
  },
  {
    id: 'kb-040',
    number: 40,
    category_id: 'animal-kingdom',
    title: 'Which Animal Has Three Hearts?',
    quick_fact:
      'An octopus has three hearts. Two hearts send blood to the gills, while the third pumps blood around the rest of its body.',
    learn_more: `Can you imagine having three hearts instead of one?
First, an octopus has three hearts that work together to move blood around its body.
Second, two hearts pump blood towards the gills, where it receives oxygen from the water.
Third, the remaining heart sends oxygen-rich blood to the rest of the body.
Interestingly, the main heart stops beating for a short time when the octopus swims. This is one reason why octopuses often prefer crawling.
The octopus is a truly unusual animal. Its three hearts make life underwater even more fascinating!`,
    image_search_keywords: 'octopus tentacles coral reef ocean',
    created_at: CREATED_AT
  },

  // =========================================================================
  // 5. 🏛️ Weird History (41–50)
  // =========================================================================
  {
    id: 'kb-041',
    number: 41,
    category_id: 'weird-history',
    title: 'Did Ancient Romans Use Urine to Wash Clothes?',
    quick_fact:
      'Ancient Romans sometimes used urine to wash clothes. It contains ammonia-forming substances that help remove dirt and grease. Public collection pots supplied laundry workers with urine.',
    learn_more: `Would you believe that ancient Romans used urine to clean their clothes?
First, Roman laundry workers collected urine from public pots placed around busy streets.
Second, urine contains substances that can produce ammonia, which helps remove grease and dirt from fabric.
Third, workers mixed it with water and used it to clean clothes by washing and rubbing them.
This unusual method was common in some Roman towns. Emperor Vespasian even introduced a tax connected to urine collection.
Today, we use modern cleaning products instead. Ancient Romans found surprising ways to keep their clothes clean!`,
    image_search_keywords: 'ancient rome ruins columns history',
    created_at: CREATED_AT
  },
  {
    id: 'kb-042',
    number: 42,
    category_id: 'weird-history',
    title: 'Why Did Ancient Egyptians Worship Cats?',
    quick_fact:
      'Ancient Egyptians respected cats because they protected homes and stored food from rats and snakes. Cats were also connected to Bastet, a goddess of protection.',
    learn_more: `Imagine living in a world where cats were treated like special animals!
First, ancient Egyptians valued cats because they helped protect homes and food stores from rats and mice.
Second, cats were connected to a goddess called Bastet, who represented protection, family, and motherhood.
Third, people often made cat statues and paintings to show their respect for these animals. Some cats were even buried with great care.
Cats became an important part of Egyptian culture and daily life.
This is why cats held such a special place in ancient Egyptian history!`,
    image_search_keywords: 'egyptian cat statue ancient egypt',
    created_at: CREATED_AT
  },
  {
    id: 'kb-043',
    number: 43,
    category_id: 'weird-history',
    title: 'Did People Once Use Bread as Money?',
    quick_fact:
      'In ancient Egypt, workers sometimes received bread and beer as payment. These foods were important parts of daily life and helped support workers and their families.',
    learn_more: `What if your salary was paid in bread instead of money?
First, workers in ancient Egypt sometimes received food as payment for their work.
Second, bread and beer were common foods, so they were useful forms of payment.
Third, workers who helped build royal projects could receive regular food supplies to support themselves and their families.
This system was different from the money we use today. Food was an important part of the economy because people needed it every day.
Ancient Egyptians showed that payment does not always have to come in coins!`,
    image_search_keywords: 'rustic ancient bread loaf bakery',
    created_at: CREATED_AT
  },
  {
    id: 'kb-044',
    number: 44,
    category_id: 'weird-history',
    title: 'Why Did Medieval Doctors Wear Bird Masks?',
    quick_fact:
      'Some plague doctors wore bird-shaped masks with long beaks. They filled them with sweet-smelling herbs because they believed bad smells caused diseases.',
    learn_more: `Imagine visiting a doctor who looks like a giant bird!
First, some doctors during plague outbreaks wore special clothes to protect themselves.
Second, their masks had long beaks filled with herbs and flowers.
Third, they believed that bad smells could spread disease, so they used sweet-smelling materials to protect themselves.
However, their ideas about how diseases spread were not correct. We now know that germs, including bacteria and viruses, cause many diseases.
These strange masks remind us how much medical science has changed over time. What once seemed like protection may not have worked!`,
    image_search_keywords: 'venice bird mask antique medieval',
    created_at: CREATED_AT
  },
  {
    id: 'kb-045',
    number: 45,
    category_id: 'weird-history',
    title: 'Was Napoleon Really Very Short?',
    quick_fact:
      'Napoleon was not unusually short for his time. His recorded height was about 1.68 metres, close to the average height of many French men then.',
    learn_more: `Did you know that one of history's most famous leaders may not have been short at all?
First, Napoleon Bonaparte was a French military leader who became emperor.
Second, historical records suggest that he was about 1.68 metres tall.
Third, confusion about French and British measurement systems helped create the story that he was very short. Some British cartoons also made him look smaller to make fun of him.
People still use the phrase Napoleon complex today, but the popular story about his height is misleading.
History teaches us not to believe every famous story!`,
    image_search_keywords: 'french palace paris historic architecture',
    created_at: CREATED_AT
  },
  {
    id: 'kb-046',
    number: 46,
    category_id: 'weird-history',
    title: 'Did Ancient People Use Honey as Medicine?',
    quick_fact:
      'Ancient Egyptians used honey to treat wounds. Modern research also shows that certain medical-grade honey products can help protect wounds from infection when used correctly.',
    learn_more: `Can a sweet food also help protect a wound?
First, ancient Egyptians used honey in some medical treatments thousands of years ago.
Second, honey has natural properties that can slow the growth of some harmful bacteria.
Third, modern scientists have studied special medical-grade honey products for wound care. These products are prepared and tested for medical use.
However, ordinary kitchen honey should not be placed on serious wounds. Medical advice is important when treating injuries.
Honey is more than a sweet food. Its long history shows how people have used nature in medicine!`,
    image_search_keywords: 'golden honey jar honeycomb natural',
    created_at: CREATED_AT
  },
  {
    id: 'kb-047',
    number: 47,
    category_id: 'weird-history',
    title: 'Why Did People Once Wear Giant Wigs?',
    quick_fact:
      'In the 17th and 18th centuries, wealthy European men and women wore large wigs. These wigs showed fashion, social status, and sometimes helped hide hair loss.',
    learn_more: `Imagine going to school wearing a huge wig that reaches above your head!
First, large wigs became fashionable among wealthy Europeans during the 17th century.
Second, some people wore them because they wanted to look rich and important.
Third, wigs could also hide hair loss and help people follow popular fashion styles. Some were made from human hair or other materials.
Wig styles became very large and expensive during certain periods. Today, they may look unusual, but they were once signs of beauty and power.
Fashion changes over time, and history proves it!`,
    image_search_keywords: 'vintage baroque portrait palace museum',
    created_at: CREATED_AT
  },
  {
    id: 'kb-048',
    number: 48,
    category_id: 'weird-history',
    title: 'Did Ancient Egyptians Have Board Games?',
    quick_fact:
      'Ancient Egyptians played a board game called Senet. It used a board with thirty squares, and people moved small pieces across it using throwing sticks.',
    learn_more: `What if people played board games thousands of years before modern video games?
First, ancient Egyptians enjoyed a game called Senet.
Second, the game used a board with thirty squares arranged in three rows.
Third, players moved small pieces across the board using throwing sticks to decide how far to move. The game was popular among different groups of people.
Some Egyptians also believed that Senet had connections with life after death. This made the game more than simple entertainment.
Ancient people enjoyed games just like we do today!`,
    image_search_keywords: 'wooden board game chess antique pieces',
    created_at: CREATED_AT
  },
  {
    id: 'kb-049',
    number: 49,
    category_id: 'weird-history',
    title: 'Why Were Pineapples Once a Sign of Wealth?',
    quick_fact:
      'Pineapples were once extremely expensive in Europe. They travelled long distances from tropical regions and needed special greenhouses to grow in colder European climates.',
    learn_more: `Would you believe that people once rented pineapples just to show off their wealth?
First, pineapples originally came from tropical parts of South America.
Second, Europeans found them unusual and exciting when they arrived through long-distance trade.
Third, growing pineapples in colder countries was difficult and expensive because they needed warmth and special greenhouses.
As a result, rich families sometimes displayed pineapples at parties as signs of wealth. Some people even rented them for special events!
Today, pineapples are common in many shops. Their history shows how much trade and farming have changed our world.`,
    image_search_keywords: 'fresh pineapple tropical fruit golden',
    created_at: CREATED_AT
  },
  {
    id: 'kb-050',
    number: 50,
    category_id: 'weird-history',
    title: 'Did People Really Believe Tomatoes Were Poisonous?',
    quick_fact:
      'Some Europeans once feared tomatoes were poisonous. Their acidity could react with lead in certain pewter plates, causing lead poisoning and creating a false belief about tomatoes.',
    learn_more: `Imagine being afraid to eat a tomato because you think it is poisonous!
First, tomatoes came to Europe from the Americas many centuries ago.
Second, some Europeans were afraid of eating them because they belonged to a plant family that includes some poisonous species.
Third, acidic tomato juice could react with lead in certain pewter plates, causing lead poisoning. This may have helped create fears about tomatoes.
Today, we know that ripe tomatoes are safe to eat when properly prepared.
A food that once caused fear is now enjoyed around the world!`,
    image_search_keywords: 'ripe red tomatoes vine fresh',
    created_at: CREATED_AT
  }
];

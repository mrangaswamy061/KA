import type { Adventure, EventRecord, TrekLeader } from "@/types/database";

export const SEED_TREK_LEADERS: TrekLeader[] = [
  {
    id: "l1111111-1111-4111-8111-111111111101",
    full_name: "Kaggadu Lead Guide",
    slug: "kaggadu-lead-guide",
    specialisation: "Western Ghats Expeditions & Trail Safety",
    experience: "6+ years in Western Ghats",
    bio: "Certified outdoor trek leaders guiding small-group mountain ridges, waterfall trails, and forest camps across Karnataka since 2020 with a focus on safety, local ecology, and memorable experiences.",
    avatar_url: "/images/intro-trail.jpg",
    avatar_alt: "Kaggadu Adventures trek leader on a misty Western Ghats trail",
    is_published: true,
    sort_order: 0,
    created_at: "2026-11-25T10:00:00.000Z",
    updated_at: "2026-11-25T10:00:00.000Z",
  },
];

export const SEED_ADVENTURES: Adventure[] = [
  {
    id: "a1111111-1111-4111-8111-111111111101",
    category: "trek",
    title: "Kudremukh Peak Ridge Trek",
    slug: "kudremukh-peak-ridge-trek",
    short_description:
      "Ascend rolling shola grasslands, bamboo forests, and misty mountain ridges in Chikmagalur's iconic Kudremukh National Park.",
    description:
      "Experience one of Karnataka's most scenic Western Ghats trails. Guided by experienced local trek leaders, this journey traverses stream crossings, shola forest patches, and panoramic emerald ridges rising to 1,894 meters.",
    location: "Kudremukh, Chikmagalur, Karnataka",
    difficulty: "Moderate",
    distance: "20 km (Round Trip)",
    duration: "2 Days / 1 Night",
    elevation: "1,894 m",
    price: 3499,
    age_requirement: "14+ years",
    highlights: [
      "Guided forest permit and check-post entry",
      "Shola grasslands and perennial stream crossings",
      "Authentic Malnad homestay accommodation & meals",
      "First-aid equipped trek leaders",
    ],
    itinerary: [
      {
        day: "Day 0",
        title: "Overnight Departure",
        description:
          "Evening departure toward Kalasa and Mullodi trailhead\nOvernight transit with brief highway refreshment stops",
      },
      {
        day: "Day 1",
        title: "Kudremukh Peak Ascent",
        description:
          "Reach Mullodi base and freshen up\nHot Malnad breakfast and forest check-post briefing\nAscend shola grasslands and stream crossings to Kudremukh Peak\nDescend by dusk for campfire and dinner at homestay",
      },
      {
        day: "Day 2",
        title: "Waterfall Visit & Return",
        description:
          "Morning visit to nearby cascading waterfall\nFresh Malnad breakfast and pack-up\nReturn journey with lunch en route",
      },
    ],
    inclusions: [
      "Forest department entry permits",
      "2 breakfasts, 1 packed trail lunch, 1 Malnad dinner",
      "Certified trek leaders & local guide",
      "Shared homestay accommodation",
    ],
    exclusions: [
      "Personal trekking shoes and rainwear",
      "Evening snacks during transit",
    ],
    safety_guidelines:
      "Carry sturdy trekking footwear, at least 2 litres of water, and follow Leave No Trace principles inside the national park.",
    facilities: "Homestay washrooms, changing rooms, and basic first-aid kit at base.",
    accommodation_info: "Clean shared rooms at a traditional Mullodi homestay.",
    travel_arrangements: "Pickup options available or self-drive to Kalasa / Mullodi base.",
    supervision_info: null,
    cover_image_url: "/images/category-treks.jpg",
    cover_image_alt: "Misty mountain ridges of Kudremukh in the Western Ghats",
    is_published: true,
    created_at: "2026-11-25T10:00:00.000Z",
    updated_at: "2026-11-25T10:00:00.000Z",
  },
  {
    id: "a1111111-1111-4111-8111-111111111102",
    category: "trek",
    title: "Kodachadri & Hidlumane Falls Trek",
    slug: "kodachadri-hidlumane-falls-trek",
    short_description:
      "Trek past cascading Hidlumane waterfalls and ancient forest shrines to the sunlit summit of Kodachadri.",
    description:
      "A rewarding Western Ghats classic combining lush jungle trails, refreshing waterfall dips at Hidlumane, and sweeping sunset views over the Arabian Sea horizon from Kodachadri peak.",
    location: "Shimoga, Karnataka",
    difficulty: "Moderate",
    distance: "14 km",
    duration: "2 Days / 1 Night",
    elevation: "1,343 m",
    price: 3299,
    age_requirement: "12+ years",
    highlights: [
      "Hidlumane Falls forest trail",
      "Sarvajna Peetha summit views",
      "4x4 jeep descent option",
      "Nagara Fort heritage stop",
    ],
    itinerary: [
      {
        day: "Day 1",
        title: "Hidlumane Falls & Summit",
        description:
          "Arrive at base village and enjoy breakfast\nForest trail ascent past cascading Hidlumane Falls\nSummit sunset views from Kodachadri Peak\nDinner and overnight homestay rest",
      },
      {
        day: "Day 2",
        title: "Nagara Fort & Return",
        description:
          "Morning ridge views and breakfast\nExplore historic Nagara Fort heritage stop\nReturn journey",
      },
    ],
    inclusions: [
      "Guided trek & jeep transfer",
      "Homestay stay & traditional meals",
      "First-aid support",
    ],
    exclusions: ["Personal gear & beverages"],
    safety_guidelines:
      "Leech socks recommended during post-monsoon months. Stay with the lead and sweep guides.",
    facilities: "Homestay stay and dining hall at base village.",
    accommodation_info: "Shared village homestay.",
    travel_arrangements: "Group transport or base-point meetup.",
    supervision_info: null,
    cover_image_url: "/images/intro-trail.jpg",
    cover_image_alt: "Trekkers walking through misty Kodachadri forest trail",
    is_published: true,
    created_at: "2026-11-25T10:00:00.000Z",
    updated_at: "2026-11-25T10:00:00.000Z",
  },
  {
    id: "a1111111-1111-4111-8111-111111111103",
    category: "trip",
    title: "Gokarna Coastal Cliff & Beach Trail",
    slug: "gokarna-coastal-cliff-beach-trail",
    short_description:
      "Explore Gokarna's hidden coves, rocky coastal headlands, and palm-fringed beaches on a curated weekend escape.",
    description:
      "Walk from Belekan through Paradise Beach, Half Moon Beach, Om Beach, and Kudle Beach along dramatic sea cliffs, paired with coastal cuisine and sunset reflections.",
    location: "Gokarna, Uttara Kannada, Karnataka",
    difficulty: "Easy to Moderate",
    distance: "9 km coastal walk",
    duration: "2 Days / 1 Night",
    elevation: "Sea Level",
    price: 3999,
    age_requirement: "10+ years",
    highlights: [
      "Five-beach cliff-top coastal trek",
      "Mirjan Fort & Honnavar backwater stop",
      "Sunset at Kudle Beach",
      "Beachside stay & local seafood/veg meals",
    ],
    itinerary: [
      {
        day: "Day 1",
        title: "Five-Beach Coastal Trail",
        description:
          "Arrive at Gokarna base and start from Belekan\nCliff-top coastal hike across Paradise, Half Moon, and Om beaches\nSunset relaxation at Kudle Beach\nDinner and coastal cottage stay",
      },
      {
        day: "Day 2",
        title: "Mirjan Fort & Return",
        description:
          "Morning coastal breakfast\nExplore Mirjan Fort and Honnavar backwaters\nReturn journey",
      },
    ],
    inclusions: [
      "Guided coastal walk",
      "1 night stay & 3 meals",
      "Ferry / local transfers",
    ],
    exclusions: ["Water sports charges", "Personal expenses"],
    safety_guidelines:
      "Carry sun protection, light cotton wear, and avoid swimming in deep surf zones.",
    facilities: "Beachside cottages with clean restrooms.",
    accommodation_info: "Twin/triple sharing coastal cottages.",
    travel_arrangements: "Group transit or Gokarna meetup.",
    supervision_info: null,
    cover_image_url: "/images/category-trips.jpg",
    cover_image_alt: "Coastal cliffs and turquoise waves along Gokarna shoreline",
    is_published: true,
    created_at: "2026-11-25T10:00:00.000Z",
    updated_at: "2026-11-25T10:00:00.000Z",
  },
  {
    id: "a1111111-1111-4111-8111-111111111104",
    category: "camping",
    title: "Sakleshpur Forest Ridge & Stargazing Camp",
    slug: "sakleshpur-forest-ridge-stargazing-camp",
    short_description:
      "Unplug in coffee-estate wilderness with cosy canvas tents, warm campfires, guided night walks, and crisp mountain sunrises.",
    description:
      "Set in a quiet private clearing bordering the Sakleshpur hills, our weekend camp brings you slow mornings, nature trails, acoustic campfire evenings, and stargazing away from city lights.",
    location: "Sakleshpur, Hassan, Karnataka",
    difficulty: "Easy",
    distance: "4 km nature walk",
    duration: "2 Days / 1 Night",
    elevation: "950 m",
    price: 2499,
    age_requirement: "All ages",
    highlights: [
      "Weatherproof pitched tents with sleeping gear",
      "Campfire stories & acoustic evening",
      "Guided morning birding & stream walk",
      "Home-cooked Malnad dinner & breakfast",
    ],
    itinerary: [
      {
        day: "Day 1",
        title: "Campsite & Stargazing",
        description:
          "Check in to alpine tents at the forest clearing\nGuided sunset ridge walk\nCampfire evening, Malnad dinner, and stargazing",
      },
      {
        day: "Day 2",
        title: "Sunrise Trail & Checkout",
        description:
          "Morning estate coffee walk and birding\nShort forest stream trail\nBreakfast and campsite checkout",
      },
    ],
    inclusions: [
      "Tent stay with sleeping mats & blankets",
      "Evening tea/snacks, dinner, and breakfast",
      "Guided nature walk",
    ],
    exclusions: ["Personal travel to campsite"],
    safety_guidelines:
      "Do not litter or carry single-use plastics. Follow campsite quiet hours after 10:30 PM.",
    facilities: "Dedicated permanent washrooms, solar lighting, and secure parking.",
    accommodation_info: "2-person and 3-person alpine tents.",
    travel_arrangements: "Easy road access for cars and group vans.",
    supervision_info: null,
    cover_image_url: "/images/category-camping.jpg",
    cover_image_alt: "Warm glowing tents under twilight forest trees in Sakleshpur",
    is_published: true,
    created_at: "2026-11-25T10:00:00.000Z",
    updated_at: "2026-11-25T10:00:00.000Z",
  },
  {
    id: "a1111111-1111-4111-8111-111111111105",
    category: "kids",
    title: "Young Naturalists Stream & Forest Discovery",
    slug: "young-naturalists-stream-forest-discovery",
    short_description:
      "Hands-on outdoor learning for kids featuring stream ecology, knot tying, map reading, and safe guided trail exploration.",
    description:
      "Specially curated for young explorers aged 7 to 14, this day-and-overnight nature program blends fun wilderness skills with curiosity about insects, birds, native trees, and teamwork.",
    location: "Western Ghats Eco-Base, Karnataka",
    difficulty: "Beginner Friendly",
    distance: "3 km guided nature trail",
    duration: "1 Day / Optional Overnight",
    elevation: "780 m",
    price: 1799,
    age_requirement: "7–14 years (parents welcome)",
    highlights: [
      "Shallow stream biodiversity exploration",
      "Basic compass navigation & tent-pitching workshop",
      "Nature journaling & leaf-craft session",
      "High adult-to-child safety ratio",
    ],
    itinerary: [
      {
        day: "Morning",
        title: "Forest Sensory Walk",
        description:
          "Group icebreakers and safety briefing\nGuided forest sensory walk\nShallow stream ecology discovery",
      },
      {
        day: "Afternoon",
        title: "Wilderness Skills & Wrap-Up",
        description:
          "Nutritious lunch break\nKnot-tying, tent pitching, and compass games\nCampfire snacks and reflection wrap-up",
      },
    ],
    inclusions: [
      "Activity kit & nature journal",
      "Nutritious snacks & lunch",
      "Trained outdoor educators & first-aid",
    ],
    exclusions: ["Personal water bottle & extra change of clothes"],
    safety_guidelines:
      "Strict 1:6 instructor-to-child ratio, life-vests near water edges, and zero-plastic policy.",
    facilities:
      "Child-safe eco-campus with enclosed restrooms and shaded activity pavilion.",
    accommodation_info: "Day program or family-friendly eco-cottages.",
    travel_arrangements: "Direct parent drop-off or supervised group shuttle.",
    supervision_info: "Led by certified outdoor youth mentors and female chaperones.",
    cover_image_url: "/images/category-kids.jpg",
    cover_image_alt: "Children exploring a gentle forest stream with an outdoor mentor",
    is_published: true,
    created_at: "2026-11-25T10:00:00.000Z",
    updated_at: "2026-11-25T10:00:00.000Z",
  },
];

export const SEED_EVENTS: EventRecord[] = [
  {
    id: "e1111111-1111-4111-8111-111111111101",
    adventure_id: "a1111111-1111-4111-8111-111111111101",
    category: "trek",
    title: "Kudremukh Peak Winter Batch",
    slug: "kudremukh-peak-winter-batch-2026-12-05",
    short_description:
      "Join our guided winter ridge trek to Kudremukh Peak with crisp mountain views and Malnad hospitality.",
    description:
      "Departure batch for Kudremukh Peak Trek. Includes forest entry permits, Mullodi homestay, local meals, and experienced Kaggadu trek leaders.",
    location: "Kudremukh, Chikmagalur, Karnataka",
    map_url: "https://maps.google.com/?q=Kudremukh+National+Park",
    latitude: 13.225,
    longitude: 75.252,
    start_date: "2026-12-05",
    end_date: "2026-12-06",
    start_time: "06:00 AM",
    end_time: "06:00 PM",
    price: 3499,
    max_participants: 20,
    registration_deadline: "2026-12-03",
    status: "published",
    registration_instructions:
      "Carry valid government photo ID for forest permit verification.",
    cover_image_url: "/images/category-treks.jpg",
    cover_image_alt: "Kudremukh mountain trail",
    created_at: "2026-11-25T10:00:00.000Z",
    updated_at: "2026-11-25T10:00:00.000Z",
  },
  {
    id: "e1111111-1111-4111-8111-111111111102",
    adventure_id: "a1111111-1111-4111-8111-111111111104",
    category: "camping",
    title: "Sakleshpur Stargazing & Forest Camp",
    slug: "sakleshpur-stargazing-camp-2026-12-12",
    short_description:
      "Overnight wilderness tent camp in Sakleshpur with campfire dinner, sunrise ridge walk, and clear winter skies.",
    description:
      "Weekend forest camp perfect for solo travellers, friends, and families looking to slow down and reconnect with nature.",
    location: "Sakleshpur, Hassan, Karnataka",
    map_url: "https://maps.google.com/?q=Sakleshpur+Karnataka",
    latitude: 12.944,
    longitude: 75.786,
    start_date: "2026-12-12",
    end_date: "2026-12-13",
    start_time: "03:00 PM",
    end_time: "11:00 AM",
    price: 2499,
    max_participants: 25,
    registration_deadline: "2026-12-10",
    status: "published",
    registration_instructions:
      "Carry warm fleece/jacket for chilly evening temperatures.",
    cover_image_url: "/images/category-camping.jpg",
    cover_image_alt: "Evening forest campsite",
    created_at: "2026-11-25T10:00:00.000Z",
    updated_at: "2026-11-25T10:00:00.000Z",
  },
  {
    id: "e1111111-1111-4111-8111-111111111103",
    adventure_id: "a1111111-1111-4111-8111-111111111103",
    category: "trip",
    title: "Gokarna Five-Beach Coastal Trail",
    slug: "gokarna-coastal-trail-2026-12-19",
    short_description:
      "Walk scenic coastal cliffs connecting Gokarna's quiet coves, watch the sunset, and explore historic Mirjan Fort.",
    description:
      "Guided weekend coastal getaway covering Gokarna's classic headland trail and heritage stops.",
    location: "Gokarna, Uttara Kannada, Karnataka",
    map_url: "https://maps.google.com/?q=Gokarna+Karnataka",
    latitude: 14.547,
    longitude: 74.318,
    start_date: "2026-12-19",
    end_date: "2026-12-20",
    start_time: "07:00 AM",
    end_time: "05:00 PM",
    price: 3999,
    max_participants: 18,
    registration_deadline: "2026-12-17",
    status: "published",
    registration_instructions:
      "Carry sunscreen, cap, and light walking sandals or trail shoes.",
    cover_image_url: "/images/category-trips.jpg",
    cover_image_alt: "Gokarna coastal cliff trail",
    created_at: "2026-11-25T10:00:00.000Z",
    updated_at: "2026-11-25T10:00:00.000Z",
  },
  {
    id: "e1111111-1111-4111-8111-111111111104",
    adventure_id: "a1111111-1111-4111-8111-111111111105",
    category: "kids",
    title: "Kids Winter Nature & Stream Camp",
    slug: "kids-winter-nature-camp-2026-12-26",
    short_description:
      "Holiday outdoor discovery session for children aged 7–14 featuring stream ecology, tent skills, and nature games.",
    description:
      "A fun, screen-free winter nature camp designed to spark curiosity and confidence outdoors under trained mentorship.",
    location: "Western Ghats Eco-Base, Karnataka",
    map_url: null,
    latitude: null,
    longitude: null,
    start_date: "2026-12-26",
    end_date: "2026-12-26",
    start_time: "08:30 AM",
    end_time: "04:30 PM",
    price: 1799,
    max_participants: 20,
    registration_deadline: "2026-12-24",
    status: "published",
    registration_instructions:
      "Parents should mention any food allergies in the registration notes.",
    cover_image_url: "/images/category-kids.jpg",
    cover_image_alt: "Kids exploring forest stream",
    created_at: "2026-11-25T10:00:00.000Z",
    updated_at: "2026-11-25T10:00:00.000Z",
  },
  {
    id: "e1111111-1111-4111-8111-111111111105",
    adventure_id: null,
    category: "volunteer",
    title: "Western Ghats Trail Cleanup & Sapling Drive",
    slug: "western-ghats-trail-cleanup-2026-12-27",
    short_description:
      "Community conservation drive focused on plastic cleanup along trek trails and planting native saplings.",
    description:
      "Join fellow nature lovers and Kaggadu trek leaders for a morning of trail restoration, waste segregation, and native sapling care.",
    location: "Charmadi Ghat Trailhead, Karnataka",
    map_url: "https://maps.google.com/?q=Charmadi+Ghat+Karnataka",
    latitude: 13.079,
    longitude: 75.448,
    start_date: "2026-12-27",
    end_date: "2026-12-27",
    start_time: "07:00 AM",
    end_time: "01:00 PM",
    price: 0,
    max_participants: 35,
    registration_deadline: "2026-12-25",
    status: "published",
    registration_instructions:
      "Reusable gloves and collection sacks will be provided at the trailhead.",
    cover_image_url: "/images/volunteer-cleanup.jpg",
    cover_image_alt: "Volunteers restoring Western Ghats forest trail",
    created_at: "2026-11-25T10:00:00.000Z",
    updated_at: "2026-11-25T10:00:00.000Z",
  },
];

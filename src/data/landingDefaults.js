/** Client fallback when the API is unavailable — mirrors backend DEFAULT_LANDING. */
export const landingDefaults = {
  hero: {
    slides: [
      {
        image_url:
          'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=800&q=80',
      },
      {
        image_url:
          'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=800&q=80',
      },
      {
        image_url:
          'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80',
      },
      {
        image_url:
          'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?auto=format&fit=crop&w=800&q=80',
      },
    ],
  },
  booking_bar: {
    name_placeholder: "Enter a doctor's name",
    location_placeholder: 'Select your location',
    service_placeholder: 'Select a service',
    location_options: [
      { value: 'north', label: 'North wing' },
      { value: 'south', label: 'South clinic' },
      { value: 'virtual', label: 'Virtual' },
    ],
    service_options: [
      { value: 'primary', label: 'Primary care' },
      { value: 'cardiology', label: 'Cardiology' },
      { value: 'dermatology', label: 'Dermatology' },
    ],
  },
  services_section: {
    tag: 'Our services',
    title: 'High quality services for you',
  },
  services: [
    {
      title: 'Allergic care',
      body:
        'Comprehensive evaluation and treatment plans tailored to your immune health and daily comfort.',
      tone: 'blue',
      read_more_url: '/login',
    },
    {
      title: 'Dental care',
      body: 'Preventive visits, restorative work, and gentle coordination with your broader care team.',
      tone: 'cream',
      read_more_url: '/login',
    },
    {
      title: 'Eye care',
      body: 'Vision screening, chronic condition support, and referrals when specialized care is needed.',
      tone: 'mint',
      read_more_url: '/login',
    },
  ],
  team_section: {
    tag: '— Our team —',
    title: 'Our dedicated doctors',
  },
  team: [
    {
      name: 'Dr. Jessy Hanna',
      role: 'Radiology specialist',
      image_url:
        'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80',
      card_bg: 'beige',
    },
    {
      name: 'Dr. Mary Joe',
      role: 'Cardiology specialist',
      image_url:
        'https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=400&q=80',
      card_bg: 'blue',
    },
    {
      name: 'Dr. Khaled Hasan',
      role: 'Cardiology specialist',
      image_url:
        'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=400&q=80',
      card_bg: 'beige',
    },
    {
      name: 'Thomas Jack',
      role: 'Neurology specialist',
      image_url:
        'https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&w=400&q=80',
      card_bg: 'teal',
    },
  ],
  clients_section: {
    tag: 'Testimonials',
    title: 'What our clients say',
  },
  clients: [
  {
    name: "Sarah Ahmed",
    title: "Patient",
    quote:
      "Booking appointments became so simple and fast.",
  },
  {
    name: "Dr. Karim Hassan",
    title: "Cardiologist",
    quote:
      "BMC helps me manage appointments and patient reports without stress or confusion.",
  },
  {
    name: "Lina Khoury",
    title: "Patient",
    quote:
      "The system feels modern, smooth, and very easy to use for both doctors and patients.",
  },
],
  news_section: {
    title: 'Latest news & events',
    view_all_url: '/login',
  },
  news: [
    {
      date: 'January 15, 2021',
      category: 'Research',
      title: 'Finding meaning in the intersection between marriage and medicine…',
      views: 233,
      likes: 33,
      image_url:
        'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=200&q=80',
      read_more_url: '/login',
    },
    {
      date: 'January 12, 2021',
      category: 'Care',
      title: 'Telemedicine and antibiotics: what patients should ask every visit…',
      views: 198,
      likes: 28,
      image_url:
        'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=200&q=80',
      read_more_url: '/login',
    },
    {
      date: 'January 8, 2021',
      category: 'Lab',
      title: 'From symptom timeline to diagnosis: how structured intake helps…',
      views: 176,
      likes: 21,
      image_url:
        'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=200&q=80',
      read_more_url: '/login',
    },
    {
      date: 'January 3, 2021',
      category: 'Community',
      title: 'Building trust in busy clinics with transparent scheduling…',
      views: 142,
      likes: 19,
      image_url:
        'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=200&q=80',
      read_more_url: '/login',
    },
  ],
};

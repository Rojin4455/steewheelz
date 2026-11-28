/**
 * Editable site content — single source of truth.
 *
 * Each section is stored as one JSON row in `site_content` (key = section key).
 * `fields` drives the admin form; `defaults` is what the site shows until the
 * admin saves a change (and the fallback if Supabase is unreachable).
 *
 * Field types: text · textarea · url · email · tel · icon · product
 *              strings (list of text) · list (list of objects, see `of`)
 */

const env = import.meta.env

const feature = (max) => ({ type: 'list', max, of: { icon: { type: 'icon', label: 'Icon' }, title: { type: 'text', label: 'Title' }, text: { type: 'textarea', label: 'Text', rows: 2 } } })
const heading = (prefix = '') => ({
  [`${prefix}eyebrow`]: { type: 'text', label: 'Eyebrow', hint: 'Small label above the heading' },
  [`${prefix}title`]: { type: 'text', label: 'Heading' },
  [`${prefix}titleAccent`]: { type: 'text', label: 'Heading accent', hint: 'Shown in italic after the heading. Optional.', optional: true },
})

export const CONTENT_GROUPS = [
  { id: 'site', label: 'Site & contact' },
  { id: 'home', label: 'Home page' },
  { id: 'pages', label: 'Other pages' },
  { id: 'shared', label: 'Shared sections' },
]

export const CONTENT = {
  /* ------------------------------------------------------------ site */
  settings: {
    group: 'site',
    label: 'Contact & social',
    description: 'WhatsApp number, email, location and social links used across the site.',
    fields: {
      whatsappNumber: { type: 'tel', label: 'WhatsApp number', hint: 'International format, digits only — e.g. 919876543210' },
      whatsappGreeting: { type: 'textarea', label: 'Default WhatsApp message', rows: 2, hint: 'Pre-filled text for general enquiries' },
      email: { type: 'email', label: 'Contact email' },
      location: { type: 'text', label: 'Location' },
      instagram: { type: 'url', label: 'Instagram URL' },
      youtube: { type: 'url', label: 'YouTube URL', hint: 'Leave empty to hide the YouTube icon', optional: true },
      tagline: { type: 'text', label: 'Brand tagline' },
      description: { type: 'textarea', label: 'Brand description', rows: 2, hint: 'Shown in the footer' },
    },
    defaults: {
      whatsappNumber: (env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, ''),
      whatsappGreeting: "Hi Steewheelz! I'd love to know more about your miniature dioramas.",
      email: env.VITE_CONTACT_EMAIL || 'hello@steewheelz.com',
      location: 'Kochi, India',
      instagram: env.VITE_INSTAGRAM_URL || 'https://www.instagram.com/steewheelz/',
      youtube: env.VITE_YOUTUBE_URL || '',
      tagline: 'Handcrafted miniature dioramas',
      description:
        'Scale-model fuel stations, drive-thrus, garages and storefronts — hand-built, hand-weathered and made to be collected.',
    },
  },

  seo: {
    group: 'site',
    label: 'SEO',
    description: 'Browser-tab titles and search-engine descriptions for each page.',
    fields: {
      homeTitle: { type: 'text', label: 'Home — title', max: 70 },
      homeDescription: { type: 'textarea', label: 'Home — description', rows: 2, max: 160 },
      shopTitle: { type: 'text', label: 'Shop — title', max: 70 },
      shopDescription: { type: 'textarea', label: 'Shop — description', rows: 2, max: 160 },
      customTitle: { type: 'text', label: 'Custom builds — title', max: 70 },
      customDescription: { type: 'textarea', label: 'Custom builds — description', rows: 2, max: 160 },
      aboutTitle: { type: 'text', label: 'Our story — title', max: 70 },
      aboutDescription: { type: 'textarea', label: 'Our story — description', rows: 2, max: 160 },
    },
    defaults: {
      homeTitle: 'Steewheelz — Handcrafted Miniature Dioramas',
      homeDescription:
        'Steewheelz — handcrafted miniature dioramas. Fuel stations, drive-thrus, garages, corner shops and custom scale scenes, built piece by piece.',
      shopTitle: 'Shop miniature dioramas — Steewheelz',
      shopDescription: 'Browse hand-built 1:64 fuel stations, diners, garages, storefronts and landmarks for your diecast collection.',
      customTitle: 'Custom miniature builds — Steewheelz',
      customDescription: 'Turn a place you love into a one-of-a-kind miniature diorama, built by hand from your photos.',
      aboutTitle: 'Our story — Steewheelz',
      aboutDescription: 'How a box of diecast cars became a workshop of hand-built miniature dioramas.',
    },
  },

  /* ------------------------------------------------------------ home */
  home_hero: {
    group: 'home',
    label: 'Hero',
    description: 'Top of the home page. The rotating images come from products marked “Featured”.',
    fields: {
      eyebrow: { type: 'text', label: 'Eyebrow' },
      title: { type: 'text', label: 'Heading — line 1' },
      titleAccent: { type: 'text', label: 'Heading — line 2 (italic)' },
      lead: { type: 'textarea', label: 'Intro paragraph', rows: 3 },
      primaryCta: { type: 'text', label: 'Main button label', hint: 'Links to the shop' },
      secondaryCta: { type: 'text', label: 'WhatsApp button label' },
      secondaryMessage: { type: 'textarea', label: 'WhatsApp button message', rows: 2 },
      chip: { type: 'text', label: 'Floating chip text' },
      stats: { type: 'list', label: 'Stats', max: 3, of: { value: { type: 'text', label: 'Value' }, label: { type: 'text', label: 'Label' } } },
    },
    defaults: {
      eyebrow: 'Handcrafted miniature dioramas',
      title: 'Little worlds,',
      titleAccent: 'built by hand.',
      lead: 'Scale-model fuel stations, drive-thrus, garages and storefronts — designed, built and weathered piece by piece for collectors who notice the details.',
      primaryCta: 'Explore the collection',
      secondaryCta: 'Commission a build',
      secondaryMessage: "Hi Steewheelz! I'd like to discuss a custom diorama.",
      chip: 'Made to be collected',
      stats: [
        { value: '1:64', label: 'Collector scale' },
        { value: '100%', label: 'Hand-built' },
        { value: 'Pan-India', label: 'Insured shipping' },
      ],
    },
  },

  home_craft: {
    group: 'home',
    label: 'Craft ruler',
    description: 'The four craft points on the measuring ruler under the hero.',
    fields: { items: { ...feature(4), label: 'Items' } },
    defaults: {
      items: [
        { icon: 'Scissors', title: 'Hand-cut', text: 'Foam board & styrene, cut piece by piece' },
        { icon: 'Paintbrush', title: 'Hand-painted', text: 'Signage, weathering & road markings' },
        { icon: 'Gem', title: 'Heirloom plinth', text: 'Walnut-stained base with brass plaque' },
        { icon: 'Lightbulb', title: 'LED-ready', text: 'Optional warm lighting, USB powered' },
      ],
    },
  },

  home_sections: {
    group: 'home',
    label: 'Section headings',
    description: 'Headings for the Collections, Featured and New arrivals sections.',
    fields: {
      ...heading('collections_'),
      collections_subtitle: { type: 'textarea', label: 'Collections — subtitle', rows: 2 },
      collections_link: { type: 'text', label: 'Collections — link label' },
      featured_eyebrow: { type: 'text', label: 'Featured — eyebrow' },
      featured_title: { type: 'text', label: 'Featured — heading' },
      featured_subtitle: { type: 'textarea', label: 'Featured — subtitle', rows: 2 },
      featured_link: { type: 'text', label: 'Featured — link label' },
      new_eyebrow: { type: 'text', label: 'New arrivals — eyebrow' },
      new_title: { type: 'text', label: 'New arrivals — heading' },
      new_subtitle: { type: 'textarea', label: 'New arrivals — subtitle', rows: 2 },
    },
    defaults: {
      collections_eyebrow: 'Shop by collection',
      collections_title: 'Pick a street.',
      collections_titleAccent: 'We’ll build the town.',
      collections_subtitle: 'Every collection is designed at collector scale, so each piece sits perfectly alongside the next.',
      collections_link: 'Browse everything',
      featured_eyebrow: 'Collector favourites',
      featured_title: 'The pieces everyone asks about',
      featured_subtitle: 'Our most-requested builds — each one cut, assembled, painted and weathered by hand in our workshop.',
      featured_link: 'View all miniatures',
      new_eyebrow: 'Fresh off the bench',
      new_title: 'New arrivals',
      new_subtitle: 'The latest additions to the Steewheelz collection.',
    },
  },

  home_story: {
    group: 'home',
    label: 'Workshop story',
    description: 'The “Small scale. Serious craft.” section with four numbered steps.',
    fields: {
      ...heading(),
      subtitle: { type: 'textarea', label: 'Paragraph', rows: 3 },
      steps: { ...feature(4), label: 'Steps' },
      link: { type: 'text', label: 'Link label', hint: 'Links to Our story' },
    },
    defaults: {
      eyebrow: 'The Steewheelz workshop',
      title: 'Small scale.',
      titleAccent: 'Serious craft.',
      subtitle:
        'Steewheelz started with a shelf of diecast cars that deserved somewhere to park. Today every diorama still leaves our bench the same way — one at a time, made by hand.',
      steps: [
        { icon: 'Ruler', title: 'Designed to scale', text: 'Every façade is drawn up at true 1:64 so your diecast cars fit perfectly.' },
        { icon: 'Hammer', title: 'Built by hand', text: 'Cut from foam board and styrene, then assembled piece by tiny piece.' },
        { icon: 'Paintbrush', title: 'Painted & weathered', text: 'Hand-painted signage, oil stains, dusty kerbs — the details that make it real.' },
        { icon: 'Lightbulb', title: 'Lit & finished', text: 'Optional LED lighting, mounted on a walnut plinth with a brass name plaque.' },
      ],
      link: 'Read our story',
    },
  },

  home_spotlight: {
    group: 'home',
    label: 'Spotlight',
    description: 'The dark full-width product feature. Leave on “Automatic” to show the first Limited product.',
    fields: {
      productSlug: { type: 'product', label: 'Spotlight product', optional: true },
      ribbon: { type: 'text', label: 'Ribbon text', hint: 'Used when the product has no “Edition” spec' },
      cta: { type: 'text', label: 'WhatsApp button label' },
    },
    defaults: { productSlug: '', ribbon: 'Limited edition', cta: 'Reserve on WhatsApp' },
  },

  home_promises: {
    group: 'home',
    label: 'Promises strip',
    description: 'Four promises shown at the bottom of the home page.',
    fields: { items: { ...feature(4), label: 'Promises' } },
    defaults: {
      items: [
        { icon: 'Hammer', title: 'Hand-built', text: 'No mass production. Every model is assembled by hand.' },
        { icon: 'PackageCheck', title: 'Packed with care', text: 'Custom foam-lined boxes keep every tiny part safe.' },
        { icon: 'Truck', title: 'Ships India-wide', text: 'Tracked, insured delivery to your door.' },
        { icon: 'Gift', title: 'Gift-ready', text: 'Add a handwritten note — we’ll wrap it beautifully.' },
      ],
    },
  },

  /* ------------------------------------------------------------ pages */
  about_page: {
    group: 'pages',
    label: 'Our story page',
    description: 'Copy for the About page. The photo strip uses Featured products.',
    fields: {
      eyebrow: { type: 'text', label: 'Eyebrow' },
      title: { type: 'text', label: 'Heading — line 1' },
      titleAccent: { type: 'text', label: 'Heading — line 2 (italic)' },
      paragraphs: { type: 'strings', label: 'Intro paragraphs', rows: 3 },
      valuesEyebrow: { type: 'text', label: 'Values — eyebrow' },
      valuesTitle: { type: 'text', label: 'Values — heading' },
      values: { type: 'list', label: 'Values', max: 6, of: { title: { type: 'text', label: 'Title' }, text: { type: 'textarea', label: 'Text', rows: 2 } } },
      endTitle: { type: 'text', label: 'Closing heading' },
      endCta: { type: 'text', label: 'Closing button label' },
    },
    defaults: {
      eyebrow: 'Our story',
      title: 'We build the places',
      titleAccent: 'your cars call home.',
      paragraphs: [
        'Steewheelz began on a kitchen table with a box of diecast cars and nowhere to park them. A cardboard garage became a foam-board fuel station, then a drive-thru, then a whole street.',
        'Today we design and hand-build miniature dioramas for collectors, gift-givers and businesses who want a tiny, perfect version of a place that matters.',
      ],
      valuesEyebrow: 'What we believe',
      valuesTitle: 'Three rules on the workbench.',
      values: [
        { title: 'Patience', text: 'A single diorama can take three weeks. We never rush the details that make it feel real.' },
        { title: 'Honesty', text: 'What you see in the photos is what we build — and we’ll send progress shots along the way.' },
        { title: 'Play', text: 'These are collectibles, but they should still make you smile like you did at eight years old.' },
      ],
      endTitle: 'Ready to start your collection?',
      endCta: 'Shop the collection',
    },
  },

  custom_page: {
    group: 'pages',
    label: 'Custom builds page',
    description: 'Hero and FAQ intro. Questions themselves are managed under FAQs.',
    fields: {
      ...heading(),
      lead: { type: 'textarea', label: 'Intro paragraph', rows: 2 },
      faqEyebrow: { type: 'text', label: 'FAQ — eyebrow' },
      faqTitle: { type: 'text', label: 'FAQ — heading' },
      faqLead: { type: 'textarea', label: 'FAQ — paragraph', rows: 2 },
      faqCta: { type: 'text', label: 'FAQ — button label' },
      faqMessage: { type: 'textarea', label: 'FAQ — WhatsApp message', rows: 2 },
    },
    defaults: {
      eyebrow: 'Custom builds',
      title: 'Your place,',
      titleAccent: 'in miniature.',
      lead: 'One-of-a-kind dioramas built from your photos — the perfect gift, keepsake or showroom centrepiece.',
      faqEyebrow: 'Questions',
      faqTitle: 'Good to know',
      faqLead: 'Still curious? Message us — we usually reply within a few hours.',
      faqCta: 'Ask on WhatsApp',
      faqMessage: 'Hi Steewheelz! I have a question about custom builds.',
    },
  },

  product_page: {
    group: 'pages',
    label: 'Product page',
    description: 'Text shared by every product page.',
    fields: {
      buyNote: { type: 'textarea', label: 'Note under the buy buttons', rows: 2 },
      trust: {
        type: 'list',
        label: 'Trust badges',
        max: 3,
        of: { icon: { type: 'icon', label: 'Icon' }, strong: { type: 'text', label: 'Bold text' }, text: { type: 'text', label: 'Text' } },
      },
      shipping: { type: 'textarea', label: 'Shipping', rows: 3 },
      care: { type: 'textarea', label: 'Care', rows: 3 },
      payment: { type: 'textarea', label: 'Payment', rows: 3 },
      relatedEyebrow: { type: 'text', label: 'Related — eyebrow' },
      relatedTitle: { type: 'text', label: 'Related — heading' },
    },
    defaults: {
      buyNote:
        'Tapping “Buy now” opens WhatsApp with this model’s details pre-filled — we’ll confirm availability, delivery and payment there.',
      trust: [
        { icon: 'Hammer', strong: 'Hand-built', text: 'in our workshop' },
        { icon: 'ShieldCheck', strong: 'Foam-lined', text: 'protective packing' },
        { icon: 'Truck', strong: 'Insured', text: 'pan-India delivery' },
      ],
      shipping:
        'Every diorama is packed in a custom foam-lined box and shipped with tracking and insurance across India. In-stock pieces dispatch within 2–3 working days; made-to-order pieces ship once complete.',
      care: 'Display away from direct sunlight and moisture. Dust gently with a soft make-up brush or a can of compressed air. Handle by the plinth, never the building.',
      payment:
        'No checkout, no sign-up. Orders are confirmed personally over WhatsApp, where we’ll share payment options and an exact delivery date.',
      relatedEyebrow: 'Complete the street',
      relatedTitle: 'You might also like',
    },
  },

  /* ------------------------------------------------------------ shared */
  commission: {
    group: 'shared',
    label: 'Custom commission panel',
    description: 'The dark “Have a place you love?” panel on Home, Custom builds and Our story.',
    fields: {
      ...heading(),
      body: { type: 'textarea', label: 'Paragraph', rows: 3 },
      cta: { type: 'text', label: 'Button label' },
      message: { type: 'textarea', label: 'WhatsApp message', rows: 2 },
      steps: { ...feature(4), label: 'Steps' },
    },
    defaults: {
      eyebrow: 'Custom commissions',
      title: 'Have a place you love?',
      titleAccent: 'We’ll shrink it.',
      body: 'From a grandparent’s corner shop to your company’s first showroom — we build one-of-a-kind dioramas from your photos. Perfect for anniversaries, retirements, office lobbies and collectors.',
      cta: 'Start your custom build',
      message: "Hi Steewheelz! I'd like to commission a custom miniature. Here's what I have in mind:",
      steps: [
        { icon: 'Camera', title: 'Share your photos', text: 'Send us pictures of the place — your family shop, a favourite petrol pump, your first garage.' },
        { icon: 'MessageCircle', title: 'Get a quote', text: 'We’ll suggest a scale, size and level of detail, and confirm a price and timeline.' },
        { icon: 'Hammer', title: 'We build it', text: 'Progress photos on WhatsApp as your diorama comes to life on our bench.' },
        { icon: 'PackageOpen', title: 'Unbox the memory', text: 'Delivered in a foam-lined gift box, ready for the shelf.' },
      ],
    },
  },

  footer: {
    group: 'shared',
    label: 'Footer',
    description: 'Call-to-action and small print at the bottom of every page.',
    fields: {
      ctaTitle: { type: 'text', label: 'Heading' },
      ctaAccent: { type: 'text', label: 'Heading accent (italic)' },
      ctaButton: { type: 'text', label: 'Button label' },
      copyright: { type: 'text', label: 'Copyright line', hint: '“© {year} Steewheelz.” is added automatically' },
      disclaimer: { type: 'text', label: 'Disclaimer' },
    },
    defaults: {
      ctaTitle: 'Let’s build your',
      ctaAccent: 'little world.',
      ctaButton: 'Start a conversation',
      copyright: 'Handcrafted with tiny tools & big patience.',
      disclaimer: 'All models are hand-built and may vary slightly from photos.',
    },
  },
}

export const CONTENT_KEYS = Object.keys(CONTENT)

/** Defaults merged with saved values (saved wins; empty strings fall back). */
export function mergeContent(key, saved) {
  const defaults = CONTENT[key]?.defaults ?? {}
  const fields = CONTENT[key]?.fields ?? {}
  if (!saved) return defaults
  const out = { ...defaults }
  for (const [k, v] of Object.entries(saved)) {
    if (!(k in defaults)) continue // ignore stale fields
    if (Array.isArray(defaults[k])) out[k] = Array.isArray(v) ? v : defaults[k]
    else if (typeof v === 'string') out[k] = v.trim() === '' && !fields[k]?.optional ? defaults[k] : v
    else if (v !== null && v !== undefined) out[k] = v
  }
  return out
}
